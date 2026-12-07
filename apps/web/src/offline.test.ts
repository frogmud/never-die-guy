/**
 * The standalone game, built in memory, read, and opened.
 *
 * The computer's build (vite.offline.config.ts) leaves one HTML file that
 * must open from disk with nothing of the site in it: no module script,
 * nothing fetched over the network, no path from the root, no battle, no
 * wiki, no byte of the licensed font kit, the company's own faces inlined,
 * and the publisher's name and the wordmark in the page. The committed zip
 * under public/downloads must match its record in releases.json, so a stale
 * record or a rebuilt zip without its record fails CI (October 17, 2026).
 *
 * Since cloud task 43 (November 21, 2026) the file carries the comic's shelf
 * and reader, and the pages are a folder beside it. So the file is also
 * opened, in a jsdom of its own at a file: address, with a pretend folder
 * that answers or does not: the reader draws a spread from `./comic/`, and
 * the start screen offers the comic only when the folder is there and the
 * build has a book on its shelf. What is in the file is read twice over: as
 * text, and as the list of every module the build loaded.
 *
 * Three builds, one after another (each reads its switches from the
 * environment), about five seconds each: the computer's on the release
 * channel, the computer's on staging, where the shelf has its issues, and
 * the iPhone's folder.
 *
 * The newest release may also list the zip with the comic, which is too
 * large to commit: its record must be what the committed zip and the
 * committed pages give (apps/game-computer/site-download.mjs), so pages that
 * changed without their record fail here too (November 21, 2026).
 *
 * NEVER DIE GUY
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { build, type Plugin } from 'vite';
import { srcDir } from './test/route-table.ts';
import { workspaceSources } from './test/build-app.ts';
import { parseReleases } from './data/releases.ts';
import { PUBLISHER } from './data/publisher.ts';
import { comicDownload } from '../../game-computer/site-download.mjs';
import { comicPages } from '../../game-computer/offline-build.mjs';

const webRoot = join(srcDir, '..');
const repo = join(webRoot, '../..');
const OFFLINE_FILE = 'NEVER DIE GUY.html';
/**
 * The file's ceiling. 1,000,000 until November 21, 2026, when the file was
 * 963,573 bytes; the shelf and the reader (their code, the reader's slice of
 * the release and the pages' manifest, about 134,000 bytes together, 33,000
 * gzipped) took it to 1,097,621 on the release channel and 1,099,430 on
 * staging. Raised on purpose, to that plus a tenth, rounded up.
 */
const CEILING = 1_210_000;
/** A face declared: the minifier drops the quotes around the family name. */
const FACE = /font-family:"?(NDG (?:Sans|Mono|Pixel))"?;src:url\(("?)data:font\/woff2;base64,/g;
/** The way into the comic on the start screen (StandaloneRoot.tsx's COMIC_LINK). */
const COMIC_LINK = 'Read Volume 1';

interface Output { fileName: string; type: 'asset' | 'chunk'; source?: string | Uint8Array; code?: string }
interface Built { output: Output[]; modules: string[] }
type Channel = 'release' | 'staging';

/**
 * One build: the config's own switches, the workspace packages from source
 * (CI has no dist yet), and a plugin that only listens, for every module the
 * build loaded, tree-shaken or not.
 */
async function buildStandalone(target: 'computer' | 'ios', channel: Channel): Promise<Built> {
  const before = { target: process.env.NDG_TARGET, channel: process.env.NDG_WIKI_CHANNEL };
  // vite.offline.config.ts and the wiki's plugin read these when a build loads them.
  process.env.NDG_TARGET = target;
  process.env.NDG_WIKI_CHANNEL = channel;
  const modules: string[] = [];
  const listen: Plugin = { name: 'offline-test-modules', buildEnd() { modules.push(...this.getModuleIds()); } };
  try {
    const result = await build({
      configFile: join(webRoot, 'vite.offline.config.ts'),
      root: webRoot,
      logLevel: 'error',
      build: { write: false },
      resolve: { alias: workspaceSources(webRoot) },
      plugins: [listen],
    });
    const bundle = (Array.isArray(result) ? result[0] : result) as { output: Output[] };
    return { output: bundle.output, modules: modules.map((id) => id.split('?')[0].replace(/\\/g, '/')) };
  } finally {
    for (const [key, value] of [['NDG_TARGET', before.target], ['NDG_WIKI_CHANNEL', before.channel]] as const) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  }
}

// The builds share the environment, so each waits for the one before it.
let line: Promise<unknown> = Promise.resolve();
const builds = new Map<string, Promise<Built>>();
function built(target: 'computer' | 'ios', channel: Channel): Promise<Built> {
  const key = `${target}:${channel}`;
  let pending = builds.get(key);
  if (!pending) {
    pending = line.then(() => buildStandalone(target, channel));
    line = pending.catch(() => undefined);
    builds.set(key, pending);
  }
  return pending;
}

const text = (o: Output) => (o.type === 'chunk' ? o.code! : typeof o.source === 'string' ? o.source : Buffer.from(o.source!).toString('utf8'));

/** The computer's one file, on a channel. */
async function buildPage(channel: Channel = 'release'): Promise<string> {
  const { output } = await built('computer', channel);
  assert.deepEqual(output.map((o) => o.fileName), [OFFLINE_FILE], 'the offline build must leave exactly one file');
  return text(output[0]);
}

// ---------------------------------------------------------------- the file, opened

type DOMWindow = Window & typeof globalThis;
interface VirtualConsole { on(event: 'jsdomError', listener: (error: Error) => void): void }
interface Jsdom {
  JSDOM: new (html: string, options: object) => { window: DOMWindow };
  VirtualConsole: new () => VirtualConsole;
}
const { JSDOM, VirtualConsole } = createRequire(import.meta.url)('jsdom') as Jsdom;

interface Opened {
  window: DOMWindow;
  /** Every picture address the page asked for that is not in the page itself. */
  asked: string[];
  /** Whatever jsdom reported: an uncaught error, or a call to something it lacks. */
  failures: string[];
  /** Waits until `ready` holds, or fails with `what`. */
  until(ready: () => boolean, what: string): Promise<void>;
  /** The page left alone for a moment, for something that must not appear. */
  settle(): Promise<void>;
  close(): void;
}

/**
 * The file as a browser opens it from a disk: its own scripts run, at a
 * file: address, in a window of its own. jsdom lacks a few things the page
 * touches (test/dom.ts has the same list for the routes), and two are the
 * point here: storage, which jsdom refuses at a file: address and every
 * browser gives, and pictures, which load when they are in the page (data:)
 * or when `comic` says the folder is beside the file, and fail otherwise.
 */
function open(html: string, { hash = '', comic, width = 1440, height = 900 }: { hash?: string; comic: boolean; width?: number; height?: number }): Opened {
  const failures: string[] = [];
  const asked: string[] = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', (error) => failures.push(error.stack ?? error.message));
  const { window } = new JSDOM(html, {
    url: `file:///ndg/NEVER%20DIE%20GUY.html${hash}`,
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole,
    beforeParse(window: DOMWindow) {
      for (const [key, value] of [['innerWidth', width], ['innerHeight', height]] as const) Object.defineProperty(window, key, { configurable: true, value });
      const query = (media: string) => media.split(/\s+and\s+/).every((part) => {
        const m = part.trim().match(/^\(\s*([a-z-]+)\s*:\s*([^)]+?)\s*\)$/);
        if (!m) return false;
        const px = parseFloat(m[2]);
        return m[1] === 'min-width' ? width >= px : m[1] === 'max-width' ? width <= px
          : m[1] === 'orientation' ? m[2] === (height >= width ? 'portrait' : 'landscape')
          : m[1] === 'hover' ? m[2] === 'hover' : m[1] === 'pointer' ? m[2] === 'fine' : false;
      });
      window.matchMedia = (media: string) => ({ matches: query(media), media, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false });
      class Observer { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } }
      Object.assign(window, { ResizeObserver: Observer, IntersectionObserver: Observer });
      window.scrollTo = () => {};
      window.Element.prototype.scrollTo = () => {};
      window.Element.prototype.scrollIntoView = () => {};
      const storage = () => {
        const kept = new Map<string, string>();
        return {
          getItem: (key: string) => kept.get(key) ?? null,
          setItem: (key: string, value: string) => { kept.set(key, String(value)); },
          removeItem: (key: string) => { kept.delete(key); },
          clear: () => kept.clear(),
          key: (i: number) => [...kept.keys()][i] ?? null,
          get length() { return kept.size; },
        };
      };
      for (const name of ['localStorage', 'sessionStorage']) Object.defineProperty(window, name, { configurable: true, value: storage() });

      // A picture answers on the next tick: loaded, or failed.
      const image = window.HTMLImageElement.prototype;
      const loaded = new WeakSet<HTMLImageElement>();
      const answer = (img: HTMLImageElement) => {
        loaded.delete(img);
        const src = img.getAttribute('src');
        if (!src) return;
        const inPage = src.startsWith('data:');
        if (!inPage) asked.push(src);
        window.setTimeout(() => {
          if (img.getAttribute('src') !== src) return;
          const ok = inPage || (comic && src.startsWith('./comic/'));
          if (ok) loaded.add(img);
          img.dispatchEvent(new window.Event(ok ? 'load' : 'error'));
        }, 0);
      };
      const src = Object.getOwnPropertyDescriptor(image, 'src')!;
      Object.defineProperty(image, 'src', { ...src, set(this: HTMLImageElement, value: string) { this.setAttribute('src', value); } });
      const setAttribute = window.Element.prototype.setAttribute;
      image.setAttribute = function (this: HTMLImageElement, name: string, value: string) {
        setAttribute.call(this, name, value);
        if (name === 'src') answer(this);
      };
      for (const [key, value] of [['complete', true], ['naturalWidth', 1024], ['naturalHeight', 768]] as const) {
        const own = Object.getOwnPropertyDescriptor(image, key)!;
        Object.defineProperty(image, key, { ...own, get(this: HTMLImageElement) { return loaded.has(this) ? value : own.get!.call(this); } });
      }
      image.decode = () => Promise.resolve();
    },
  });
  const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
  return {
    window,
    asked,
    failures,
    async until(ready, what) {
      for (let waited = 0; waited < 5000; waited += 20) {
        if (ready()) return;
        await wait(20);
      }
      assert.fail(`${what} did not appear in 5 s${failures.length ? `; the page reported: ${failures[0]}` : ''}`);
    },
    settle: () => wait(250),
    close: () => window.close(),
  };
}

/** The words of every link and button on the page, as a reader finds them. */
const controls = (window: DOMWindow) => [...window.document.querySelectorAll('a, button')].map((el) => (el.textContent ?? '').trim() || el.getAttribute('aria-label') || '');
const hasControl = (window: DOMWindow, label: string) => controls(window).includes(label);

// ---------------------------------------------------------------- the tests

test('the offline build is one self-contained page', async () => {
  const html = await buildPage();
  assert.match(html, /<title>NEVER DIE GUY<\/title>/);
  assert.equal(html.match(/<title>/g)?.length, 1, 'one title');
  assert.doesNotMatch(html, /type="module"/, 'a module script');
  assert.doesNotMatch(html, /<(script|link)[^>]*\scrossorigin/, 'a crossorigin tag');
  assert.doesNotMatch(html, /<script[^>]*\ssrc=/, 'a script beside the page');
  assert.doesNotMatch(html, /\s(src|href)="\//, 'a reference from the root');
  assert.doesNotMatch(html, /url\(\s*["']?\//, 'a stylesheet reference from the root');
  assert.doesNotMatch(html, /<link[^>]*rel="(stylesheet|preload|modulepreload)"/, 'a stylesheet or preload link');
  // The pre-paint settings script in the head, and the game: one script chunk, one stylesheet (the build refuses a second of either).
  // Counted in the parsed page, not the text: React's own code spells a script tag.
  const { document } = new JSDOM(html, {}).window;
  assert.equal(document.querySelectorAll('script').length, 2, 'the pre-paint script and the one script of the game');
  assert.equal(document.querySelectorAll('script[src]').length, 0, 'a script beside the page');
  assert.equal(document.querySelectorAll('style').length, 1, 'one stylesheet');
  assert.ok(!html.includes('_vercel'), 'the analytics endpoint');
  assert.ok(html.includes('<noscript>'), 'the noscript line');
  assert.ok(html.includes('m6x11plus') && html.includes('data:font/ttf;base64,'), 'the pixel fallback, inlined');
  assert.ok(html.includes(PUBLISHER.legalName), "the publisher's legal name");
  assert.ok(html.includes('aria-label":"Never Die Guy"') || html.includes('aria-label="Never Die Guy"'), 'the wordmark by name');
  assert.ok(html.includes('data:image/svg+xml'), 'the wordmark, inlined');
  // The footer reads `v{__APP_VERSION__}`: the define lands as its own string in the script.
  const version = JSON.parse(readFileSync(join(webRoot, 'package.json'), 'utf8')).version as string;
  assert.ok(html.includes(`"${version}"`), 'the version');
  for (const channel of ['release', 'staging'] as const) {
    const size = (await buildPage(channel)).length;
    assert.ok(size < CEILING, `${size} bytes on ${channel} is over the ceiling of ${CEILING}`);
  }
});

/** What must not be in the file, by the module it would come in. The build has its own list (`NOT_STANDALONE`); this one is the test's. */
const KEPT_OUT: [string, RegExp][] = [
  ['the battle', /\/screens\/battle\//],
  ['the brawler or its cabinet', /\/screens\/play\/|\/game-brawler\/|ndg-brawler/],
  ["the website's App", /\/src\/App\.tsx$/],
  ["the wiki's content", /^\0ndg-wiki$/],
  ["the wiki's index, articles and search", /\/screens\/wiki\/[^/]+$/],
  ["the wiki's article renderer", /\/screens\/wiki\/comic\/(ComicWiki|LinkPreview|WikiImage|WikiLightbox|EquipmentDetails)\.tsx$/],
  ["the wiki's pictures", /\/screens\/wiki\/comic\/(in-app-art|wiki-art|character-art)\.ts$/],
  ["the wiki's art ledgers", /\/content\/wiki\/(subject-art|character-art|equipment)[^/]*\.json$/],
  ["the website's reader host", /\/screens\/wiki\/comic\/reader-host\.ts$/],
  ['the workshop pages', /\/comic-workshop\//],
];

test('the offline build carries nothing of the site, and none of the licensed kit', async () => {
  for (const channel of ['release', 'staging'] as const) {
    const html = await buildPage(channel);
    assert.ok(!html.includes('Four five six'), `${channel}: the battle's words`);
    // The route's title is in the titles' one table, which the download reads too; nothing else of the brawler is.
    assert.ok(!html.includes('Head out') && !html.includes('Back to the K-Crew') && !html.includes('Skyway clear'), `${channel}: the brawler's words`);
    // Staging's snapshot has the articles; the reader's slice of it has an issue's name and lead and no more.
    assert.ok(!html.includes('Det. Dr. Clausen'), `${channel}: a wiki article`);
    assert.ok(!html.includes('assets/wiki'), `${channel}: a wiki picture`);
    assert.ok(!html.includes('The cover of issue'), `${channel}: the wiki's art ledger`);
    assert.ok(!html.includes('Explore the wiki') && !html.includes('Explore Diepedia') && !html.includes('Issue guide'), `${channel}: a way to the wiki`);
    assert.ok(!html.includes('/read/window') && !html.includes('Open in a separate window') && !html.includes('Copy link'), `${channel}: the reader's second window, or a link to copy`);
    assert.ok(!html.includes('Workshop art') && !html.includes('comic/workshop'), `${channel}: the workshop edition`);
    assert.ok(!html.includes('fonts/pp'), `${channel}: a kit path`);
    assert.ok(!html.includes('Site analytics') && !html.includes('Help is here.'), `${channel}: the website's settings lines`);
    // A page of the book is an address under ./comic, never one from the website's root.
    assert.ok(!html.includes('/comic/v1'), `${channel}: a page at the website's address`);

    const { modules } = await built('computer', channel);
    for (const [what, pattern] of KEPT_OUT) {
      const found = modules.filter((id) => pattern.test(id));
      assert.deepEqual(found, [], `${channel}: the build loaded ${what}`);
    }
    // And what must be: the shelf, the reader, their slice of the release, and this build's own host in the website's place.
    for (const needed of ['/screens/wiki/comic/ComicShelf.tsx', '/screens/wiki/comic/ComicReader.tsx', '/standalone/reader-host.ts', '/screens/table/TableScreen.tsx']) {
      assert.ok(modules.some((id) => id.endsWith(needed)), `${channel}: the build did not load ${needed}`);
    }
    assert.ok(modules.includes('\0ndg-reader'), `${channel}: the reader's slice of the release`);
  }
});

test("the offline build carries the company's own faces, inlined", async () => {
  const html = await buildPage();
  const families = [...html.matchAll(FACE)].map((m) => m[1]);
  // Four weights of the sans, two of the mono and the pixel face: what the table and the reader set.
  assert.deepEqual([...new Set(families)].sort(), ['NDG Mono', 'NDG Pixel', 'NDG Sans']);
  assert.equal(families.length, 7, `${families.length} faces are inlined`);
  assert.ok(!html.includes('fonts/ndg'), 'a path to a face remains');
  assert.doesNotMatch(html, /font-style:italic[^}]*data:font\/woff2/, 'an italic rode along');
  // The pixel face itself, by its first bytes, as the kit's is held out by its own.
  const pixel = readFileSync(join(webRoot, 'public/fonts/ndg/NDGPixel-Bold.woff2')).subarray(0, 63).toString('base64');
  assert.ok(html.includes(pixel), 'the pixel face is not in the file');
});

/** The hosted ledger, as the website serves it: the test reads the page's address and its version from here. */
const hosted = JSON.parse(readFileSync(join(repo, 'content/wiki/hosted-art.json'), 'utf8')) as { base: string; slots: Record<string, { image: string; sha256: string; sliver?: string; sliverSha256?: string }> };

test('the reader opens a spread from the folder beside the file', async () => {
  // The first drawn page with a hosted file, on the channel the download is cut from.
  const slot = Object.keys(hosted.slots).find((name) => name.startsWith('reader:'));
  assert.ok(slot, 'no spread is hosted');
  const id = slot.slice('reader:'.length);
  const entry = hosted.slots[slot];
  const beside = `./comic${entry.image.slice(hosted.base.length)}?v=${entry.sha256.slice(0, 8)}`;
  assert.match(beside, /^\.\/comic\/reader-[\w-]+\.webp\?v=[0-9a-f]{8}$/);

  const page = open(await buildPage(), { hash: `#/read?spread=${id}`, comic: true });
  try {
    const stage = () => page.window.document.querySelector('.book-canvas img')?.getAttribute('src');
    await page.until(() => !!stage(), 'the page on the stage');
    assert.equal(stage(), beside);
    // The filmstrip is the open chapter's (December 6, 2026): its cover, leaves and spreads.
    await page.until(() => page.window.document.querySelectorAll('.book-filmstrip img').length > 10, 'the filmstrip');
    // Every picture is in the file or under ./comic: nothing from the root, a site or a wiki.
    const outside = page.asked.filter((src) => !src.startsWith('./comic/'));
    assert.deepEqual(outside, [], 'a picture was asked for from outside the folder');
    assert.ok(page.asked.includes(beside), 'the page was not asked for');
    // The reader is the reader: the shelf behind it, its contents and its bookmark, and no second window to open.
    for (const label of ['Back to the shelf', 'Open contents', 'Bookmark this spread', 'Next page']) assert.ok(hasControl(page.window, label), `the reader has no "${label}"`);
    for (const label of ['Open reader in a separate window', 'Read full screen', 'Return to website']) assert.ok(!hasControl(page.window, label), `the reader offers "${label}"`);
    assert.deepEqual([...page.window.document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')).filter((href) => href!.startsWith('/')), [], 'a link from the root');
    assert.equal(page.window.location.hash, `#/read?spread=${id}`);
    assert.deepEqual(page.failures, []);
  } finally {
    page.close();
  }
});

test('the start screen offers the comic when the pages are beside the file and the shelf has a book', async () => {
  const staging = await buildPage('staging');

  // The folder is there: the link, the shelf with its issues, an issue opened from ./comic.
  const withComic = open(staging, { comic: true });
  try {
    const { window } = withComic;
    await withComic.until(() => hasControl(window, 'New game'), 'the start screen');
    await withComic.until(() => hasControl(window, COMIC_LINK), `"${COMIC_LINK}"`);
    assert.equal(withComic.asked.length, 1, 'the start screen asks the folder for one picture');
    assert.match(withComic.asked[0], /^\.\/comic\/slivers\/reader-[\w-]+\.webp\?v=[0-9a-f]{8}$/);
    [...window.document.querySelectorAll('button')].find((b) => b.textContent === COMIC_LINK)!.click();
    await withComic.until(() => !!window.document.querySelector('.comic-shelf__grid'), 'the shelf');
    assert.equal(window.location.hash, '#/read');
    assert.equal(window.document.querySelector('.comic-shelf h1')?.textContent, 'Volume 1');
    const issues = window.document.querySelectorAll('.comic-shelf__grid > li');
    assert.equal(issues.length, 8, 'the eight issues of Volume 1');
    // No cover is drawn from the wiki: each issue shows its own cover page, from the folder beside the file.
    assert.equal(window.document.querySelectorAll('.comic-shelf__fallback').length, 0);
    const covers = [...window.document.querySelectorAll('.comic-shelf img')].map((img) => img.getAttribute('src') ?? '');
    assert.equal(covers.length, 8);
    assert.ok(covers.every((src) => /^\.\/comic\/thumbs\/matter-v1-c[1-8]-cover\.webp\?v=[0-9a-f]{8}$/.test(src)), covers.join(' '));
    assert.ok(!controls(window).some((label) => label.startsWith('More for')), 'an issue has a menu with nothing in it');
    assert.ok(hasControl(window, 'Back to the game'), 'the shelf has no way back to the game');
    assert.ok(!withComic.asked.some((src) => !src.startsWith('./comic/')), 'a picture from outside the folder');
    assert.deepEqual(withComic.failures, []);
  } finally {
    withComic.close();
  }

  // The game alone: the folder does not answer, and the start screen says nothing of the comic.
  const alone = open(staging, { comic: false });
  try {
    await alone.until(() => hasControl(alone.window, 'New game'), 'the start screen');
    await alone.until(() => alone.asked.length === 1, 'the question to the folder');
    await alone.settle();
    assert.ok(!hasControl(alone.window, COMIC_LINK), 'the comic is offered with no pages beside the file');
    for (const label of ['New game', 'Settings', 'How to play', 'Pass and play']) assert.ok(hasControl(alone.window, label), `the start screen lost "${label}"`);
    assert.deepEqual(alone.failures, []);
  } finally {
    alone.close();
  }

  // The release channel's shelf has the eight issues since the wiki's promotion of December 6, 2026, as the
  // website's has: the committed download asks the folder its one question and offers the comic.
  const released = open(await buildPage('release'), { comic: true });
  try {
    await released.until(() => hasControl(released.window, 'New game'), 'the start screen');
    await released.until(() => hasControl(released.window, COMIC_LINK), `"${COMIC_LINK}" on the release channel`);
    assert.equal(released.asked.length, 1, 'the start screen asks the folder for one picture');
    assert.deepEqual(released.failures, []);
  } finally {
    released.close();
  }
});

test('the iPhone target is the same game as an ordinary folder', async () => {
  const { output, modules } = await built('ios', 'release');
  const names = output.map((o) => o.fileName);
  assert.ok(names.includes('index.html'), `no index.html among ${names.join(', ')}`);
  assert.ok(!names.includes(OFFLINE_FILE) && !names.includes('offline.html'), 'the page is not named index.html alone');
  const html = text(output.find((o) => o.fileName === 'index.html')!);
  // A module script and a stylesheet beside the page, at addresses relative to it.
  const script = html.match(/<script type="module"[^>]*\ssrc="([^"]+)"/)?.[1];
  const sheet = html.match(/<link rel="stylesheet"[^>]*\shref="([^"]+)"/)?.[1];
  assert.match(script ?? '', /^\.\/assets\/[\w.-]+\.js$/);
  assert.match(sheet ?? '', /^\.\/assets\/[\w.-]+\.css$/);
  for (const file of [script!, sheet!]) assert.ok(names.includes(file.slice(2)), `${file} is not in the folder`);
  assert.equal(html.match(/<link rel="stylesheet"/g)?.length, 1, 'one stylesheet');
  assert.doesNotMatch(html, /\s(src|href)="\//, 'a reference from the root');
  assert.ok(output.every((o) => o.fileName === 'index.html' || /^assets\/[\w.-]+\.(js|css)$/.test(o.fileName)), `something else is in the folder: ${names.join(', ')}`);
  // The same things kept out, and the same pages' addresses.
  const all = output.map(text).join('\n');
  for (const [what, pattern] of KEPT_OUT) assert.deepEqual(modules.filter((id) => pattern.test(id)), [], `the build loaded ${what}`);
  assert.ok(!all.includes('fonts/pp') && !all.includes('assets/wiki') && !all.includes('/comic/v1') && !all.includes('_vercel'));
  assert.doesNotMatch(all, /url\(\s*["']?\//, 'a stylesheet reference from the root');
  assert.ok(all.includes('./comic/reader-'), "the pages' addresses under ./comic");
  assert.ok(all.includes(PUBLISHER.legalName), "the publisher's legal name");
});

test('a target the build does not have is refused', async () => {
  const before = process.env.NDG_TARGET;
  await line;
  process.env.NDG_TARGET = 'switch';
  try {
    await assert.rejects(build({ configFile: join(webRoot, 'vite.offline.config.ts'), root: webRoot, logLevel: 'silent', build: { write: false } }), /NDG_TARGET is "switch"/);
  } finally {
    if (before === undefined) delete process.env.NDG_TARGET; else process.env.NDG_TARGET = before;
  }
});

test('every recorded release is the committed zip', () => {
  const records = parseReleases(JSON.parse(readFileSync(join(srcDir, 'data/releases.json'), 'utf8')));
  assert.ok(records.length >= 1, 'no release is recorded; run pnpm build:offline');
  for (const r of records) {
    assert.equal(r.file, `never-die-guy-${r.version}.zip`, 'the zip is named for its version');
    const file = join(webRoot, 'public/downloads', r.file);
    assert.ok(existsSync(file), `${r.file} is not under public/downloads`);
    const bytes = readFileSync(file);
    assert.equal(bytes.length, r.size, `${r.file}: recorded as ${r.size} bytes, the file is ${bytes.length}`);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), r.sha256, `${r.file}: the recorded sha256 is stale`);
    for (const name of [OFFLINE_FILE, 'README.txt']) assert.ok(bytes.includes(Buffer.from(name)), `${r.file} does not carry ${name}`);
  }
  // Newest first, so the page's headline is the latest build.
  for (let i = 1; i < records.length; i++) assert.ok(records[i - 1].date >= records[i].date);
});

test('the zip with the comic is recorded as the committed parts give it', () => {
  const records = parseReleases(JSON.parse(readFileSync(join(srcDir, 'data/releases.json'), 'utf8')));
  const [latest, ...earlier] = records;
  // Only the newest zip can be built from the pages as they are now, so no earlier record keeps one.
  for (const r of earlier) assert.ok(!r.withComic, `${r.version} lists a zip with the comic and is not the newest release`);
  // A cut whose shelf has no book records the game alone (apps/game-computer/offline-build.mjs): nothing more to hold.
  if (!latest.withComic) return;
  assert.ok(comicPages().length > 0, 'no page is hosted and a zip with the comic is recorded');
  assert.equal(latest.withComic.file, `never-die-guy-${latest.version}-with-comic.zip`, 'the zip is named for its version');
  assert.ok(!existsSync(join(webRoot, 'public/downloads', latest.withComic.file)), `${latest.withComic.file} is committed; the site's build writes it`);
  // Built here as the site's build builds it; a record behind the pages or the game throws with the command that mends it.
  const zip = comicDownload();
  assert.equal(zip?.file, latest.withComic.file);
  assert.equal(zip?.bytes.length, latest.withComic.size);
});
