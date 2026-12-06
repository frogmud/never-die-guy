/**
 * The installable site's pure parts (cloud task 49, November 22, 2026).
 *
 * A service worker cannot run under node and jsdom has none, so what the
 * worker decides lives in modules that do load here: which request gets which
 * answer (`answers.ts`), and what a build keeps, carries over and drops
 * (`build-list.ts`). The built worker itself is read in `bundle.test.ts`.
 * The manifest, its icons and the hosting headers are held here too.
 *
 * NEVER DIE GUY
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { srcDir } from '../test/route-table.ts';
import { answerFor, cacheFor, keepable, type Asked } from './answers.ts';
import { INSTALLED_HOME, buildList, carriedOver, entryClosure, leftBehind, listIn, shellClosure, stemOf, type Built } from './build-list.ts';
import { CACHE_PREFIX, OFF_WORKER, retire, workerOff } from './off.ts';
import { installPlugin, WORKER_FILE } from './plugin.ts';
import { CACHES, SHELL_PREFIX } from './answers.ts';
import { ICON_SIZES, MANIFEST_PATH, NAME_UNDER_ICON_PLACEHOLDER, TOUCH_ICON, webManifest } from './manifest.ts';
import { PUBLISHER } from '../data/publisher.ts';
import { tokens } from '../../../../packages/tokens/src/index.ts';

const webRoot = join(srcDir, '..');
const repoRoot = join(webRoot, '../..');
const ORIGIN = 'https://neverdieguy.com';
const ask = (path: string, more: Partial<Asked> = {}): Asked => ({ method: 'GET', url: path.startsWith('http') ? path : ORIGIN + path, mode: 'cors', range: false, ...more });
const answer = (path: string, more: Partial<Asked> = {}) => answerFor(ask(path, more), ORIGIN);

test('a navigation goes to the network first and falls back on the kept page', () => {
  for (const path of ['/', '/read', '/read/window?spread=v1-001', '/wiki/characters/never-die-guy', '/play', '/play/table', '/settings']) {
    assert.equal(answer(path, { mode: 'navigate' }), 'shell', path);
  }
  // A navigation to a file is that file's own business: the download is never answered with the page.
  for (const path of ['/downloads/never-die-guy-1.0.0.zip', '/robots.txt', '/sw.js', '/manifest.webmanifest', '/comic/v1/v1-001.webp']) {
    assert.equal(answer(path, { mode: 'navigate' }), 'pass', path);
  }
});

test('hashed bundles, the faces and the comic are answered from the cache', () => {
  for (const path of [
    '/assets/index-eK5KxDJM.js', '/assets/index-Bon46nlA.css', '/assets/ComicReader-a_b-C1d2.js', '/assets/clip-poster-AbCd1234.webp',
    '/fonts/ndg/NDGSans-Regular.woff2?v=45870aed', '/fonts/m6x11plus.ttf',
    '/comic/v1/v1-001.webp?v=0a1b2c3d', '/comic/v1/thumbs/v1-001.webp', '/comic/workshop/w-001.webp?v=0a1b2c3d',
  ]) assert.equal(answer(path, { mode: path.includes('/comic/') ? 'no-cors' : 'cors' }), 'kept', path);
});

test('a picture that can be redrawn under its address is fetched as before, with a copy kept', () => {
  for (const path of ['/assets/wiki/characters/never-die-guy.webp', '/assets/help/table.webp', '/assets/before/scan-01.webp', '/logos/ndg-skull-dome.svg', '/icons/icon-192.png']) {
    assert.equal(answer(path, { mode: 'no-cors' }), 'fresh', path);
  }
});

test('the worker leaves everything else alone', () => {
  assert.equal(answer('/assets/index-eK5KxDJM.js', { method: 'POST' }), 'pass', 'not a GET');
  assert.equal(answer('/assets/clip-AbCd1234.mp4'), 'pass', 'a clip');
  assert.equal(answer('/comic/v1/v1-001.webp', { range: true }), 'pass', 'a range');
  assert.equal(answer('https://va.vercel-scripts.com/v1/script.js'), 'pass', 'another origin');
  assert.equal(answer('https://herocorpusa.com/assets/index-eK5KxDJM.js'), 'pass', 'the sibling site');
  for (const path of ['/_vercel/insights/script.js', '/downloads/never-die-guy-1.0.0.zip', '/robots.txt', '/sw.js', MANIFEST_PATH, '/assets/unhashed.js']) {
    assert.equal(answer(path), 'pass', path);
  }
  assert.equal(answerFor({ method: 'GET', url: 'not an address', mode: 'cors', range: false }, ORIGIN), 'pass');
});

test('a page served where a file should be is never kept', () => {
  // The host answers a bundle that has left the deploy with index.html and a 200.
  assert.equal(keepable('kept', 200, 'text/html; charset=utf-8'), false);
  assert.equal(keepable('fresh', 200, 'text/html'), false);
  assert.equal(keepable('kept', 200, 'text/javascript'), true);
  assert.equal(keepable('kept', 200, null), true);
  assert.equal(keepable('shell', 200, 'text/html; charset=utf-8'), true);
  for (const status of [0, 206, 304, 404, 500]) assert.equal(keepable('kept', status, 'image/webp'), false, String(status));
});

test('only the page itself is kept under the build\'s name', () => {
  assert.equal(cacheFor('shell', 'abc12345'), 'ndg-shell-abc12345');
  assert.equal(cacheFor('kept', 'abc12345'), cacheFor('kept', 'zzz99999'));
  assert.equal(cacheFor('fresh', 'abc12345'), cacheFor('fresh', 'zzz99999'));
  assert.notEqual(cacheFor('kept', 'a'), cacheFor('fresh', 'a'));
  assert.equal(cacheFor('pass', 'abc12345'), null);
});

const html = (entry: string) => `<!DOCTYPE html><html><head>
<link rel="preload" href="/logos/ndg-skull-dome.svg" as="image" />
<link rel="preload" href="/fonts/ndg/NDGSans-Regular.woff2?v=45870aed" as="font" type="font/woff2" crossorigin />
<script type="module" crossorigin src="/${entry}"></script>
<link rel="modulepreload" crossorigin href="/assets/vendor-VVVVVVVV.js">
</head><body></body></html>`;

function built(hashes: { index: string; reader: string }, { shelf = true } = {}): Built {
  const chunks = [
    { fileName: 'sw.js', isEntry: true, imports: [], css: [] },
    { fileName: `assets/index-${hashes.index}.js`, isEntry: true, imports: ['assets/vendor-VVVVVVVV.js'], css: ['assets/index-CCCCCCCC.css'] },
    { fileName: 'assets/vendor-VVVVVVVV.js', isEntry: false, imports: [], css: [] },
    { fileName: `assets/ComicReader-${hashes.reader}.js`, isEntry: false, imports: ['assets/vendor-VVVVVVVV.js'], css: ['assets/ComicReader-RRRRRRRR.css'], facadeModuleId: `/repo/apps/web/src/screens/wiki/comic/ComicReader.tsx` },
    // The shelf: split out for its screen, over the vendor chunk and a chunk it shares with the reader.
    ...(shelf ? [{ fileName: 'assets/ComicShelf-SSSSSSSS.js', isEntry: false, imports: ['assets/vendor-VVVVVVVV.js', 'assets/reader-host-HHHHHHHH.js'], css: ['assets/ComicShelf-TTTTTTTT.css'], facadeModuleId: `/repo/apps/web/${INSTALLED_HOME}` }] : []),
    { fileName: 'assets/reader-host-HHHHHHHH.js', isEntry: false, imports: [], css: [], facadeModuleId: null },
  ];
  return {
    html: html(chunks[1].fileName),
    chunks,
    fileNames: [...chunks.map((c) => c.fileName), 'assets/index-CCCCCCCC.css', 'assets/ComicReader-RRRRRRRR.css', ...(shelf ? ['assets/ComicShelf-TTTTTTTT.css'] : []), 'assets/clip-MMMMMMMM.mp4', 'index.html', 'manifest.webmanifest'],
    worker: 'sw.js',
  };
}
const hash = (text: string) => String(text.length);

test('the shell is the page, what the first screen runs, what the page preloads, and the shelf an installed copy opens on', () => {
  const first = built({ index: 'AAAAAAAA', reader: 'BBBBBBBB' });
  assert.deepEqual(entryClosure(first).map((c) => c.fileName), ['assets/index-AAAAAAAA.js', 'assets/vendor-VVVVVVVV.js'], 'the entry is the chunk the page loads, never the worker');
  assert.deepEqual(shellClosure(first).map((c) => c.fileName), ['assets/index-AAAAAAAA.js', 'assets/vendor-VVVVVVVV.js', 'assets/ComicShelf-SSSSSSSS.js', 'assets/reader-host-HHHHHHHH.js'], 'the shelf and what it imports follow the entry, each once');
  const list = buildList(first, hash);
  assert.deepEqual(list.shell, ['/', '/assets/index-AAAAAAAA.js', '/assets/vendor-VVVVVVVV.js', '/assets/ComicShelf-SSSSSSSS.js', '/assets/reader-host-HHHHHHHH.js', '/assets/index-CCCCCCCC.css', '/assets/ComicShelf-TTTTTTTT.css', '/logos/ndg-skull-dome.svg', '/fonts/ndg/NDGSans-Regular.woff2?v=45870aed']);
  // Every hashed file but the clip; never the worker, the page or the manifest.
  assert.deepEqual(list.files, ['/assets/ComicReader-BBBBBBBB.js', '/assets/ComicReader-RRRRRRRR.css', '/assets/ComicShelf-SSSSSSSS.js', '/assets/ComicShelf-TTTTTTTT.css', '/assets/index-AAAAAAAA.js', '/assets/index-CCCCCCCC.css', '/assets/reader-host-HHHHHHHH.js', '/assets/vendor-VVVVVVVV.js']);
  // Everything on either list is something the worker answers from a cache of its own.
  for (const path of [...list.shell.slice(1), ...list.files]) assert.notEqual(answer(path), 'pass', path);
  assert.throws(() => buildList({ ...first, html: '<html></html>' }, hash), /loads no chunk/);
  // A build with no chunk for the shelf is refused: a worker that kept the entry alone installed, and an
  // installed copy opened with no connection before the shelf was ever seen showed the error page (November 23, 2026 review).
  assert.throws(() => buildList(built({ index: 'AAAAAAAA', reader: 'BBBBBBBB' }, { shelf: false }), hash), /no chunk for src\/screens\/wiki\/comic\/ComicShelf\.tsx/);
});

test('the shelf kept on install is the screen installed `/` opens on, and the plugin hands the list each chunk\'s module', () => {
  const app = readFileSync(join(srcDir, 'App.tsx'), 'utf8');
  assert.match(app, /isInstalled\(\) \? <Navigate to="\/read" replace \/>/, 'installed, / no longer opens on /read');
  assert.match(app, new RegExp(`import\\('\\./${INSTALLED_HOME.replace(/^src\//, '').replace(/\.tsx$/, '').replace(/\//g, '\\/')}'\\)`), `App.tsx no longer loads ${INSTALLED_HOME} as the shelf`);
  assert.ok(existsSync(join(webRoot, INSTALLED_HOME)), `${INSTALLED_HOME} is not a file`);
  assert.match(readFileSync(join(srcDir, 'install/plugin.ts'), 'utf8'), /facadeModuleId: c\.facadeModuleId/, 'the plugin drops the module a chunk was split out for');
});

test('a deploy changes the list\'s id, carries over what was kept and drops the rest', () => {
  const before = buildList(built({ index: 'AAAAAAAA', reader: 'BBBBBBBB' }), hash);
  const after = buildList(built({ index: 'DDDDDDDD', reader: 'EEEEEEEE' }), (text) => `${hash(text)}x`);
  assert.notEqual(before.id, after.id);
  assert.equal(stemOf('/assets/ComicReader-BBBBBBBB.js'), '/assets/ComicReader.js');
  assert.equal(stemOf('/fonts/ndg/NDGSans-Regular.woff2?v=45870aed'), '/fonts/ndg/NDGSans-Regular.woff2?v=45870aed');
  // The reader had opened under the last deploy, and a page of the comic and a face were seen.
  const kept = ['/assets/index-AAAAAAAA.js', '/assets/vendor-VVVVVVVV.js', '/assets/index-CCCCCCCC.css', '/assets/ComicReader-BBBBBBBB.js', '/comic/v1/v1-001.webp?v=0a1b2c3d', '/fonts/ndg/NDGSans-Regular.woff2?v=45870aed'];
  // The new worker fetches the reader's new chunk on install, and nothing of a route never opened.
  assert.deepEqual(carriedOver(kept, after), ['/assets/ComicReader-EEEEEEEE.js', '/assets/index-DDDDDDDD.js']);
  // When it takes over, the last deploy's bundles go. The comic's page and the face stay: their addresses never change.
  assert.deepEqual(leftBehind([...kept, '/assets/ComicReader-EEEEEEEE.js', '/assets/index-DDDDDDDD.js'], after), ['/assets/index-AAAAAAAA.js', '/assets/ComicReader-BBBBBBBB.js']);
  assert.deepEqual(leftBehind(kept, before), [], 'a worker drops nothing of its own build');
  assert.deepEqual(carriedOver(kept, before), [], 'and fetches nothing it has');
});

test('the list written into a worker reads back', () => {
  const list = buildList(built({ index: 'AAAAAAAA', reader: 'BBBBBBBB' }), hash);
  assert.deepEqual(listIn(`const B=JSON.parse(${JSON.stringify(JSON.stringify(list))});`), list);
  assert.throws(() => listIn('const B=1;'), /no build list/);
});

/** A PNG's width and height, from its header. */
function pngSize(file: string): [number, number] {
  const bytes = readFileSync(file);
  assert.equal(bytes.subarray(1, 4).toString('latin1'), 'PNG', `${file} is not a PNG`);
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
}

test('the manifest installs the site standalone, on the tokens\' ground, with icons that exist', () => {
  const ground = tokens.colors.background.default;
  const manifest = webManifest({ ground });
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.name, PUBLISHER.mark);
  assert.equal(manifest.short_name, NAME_UNDER_ICON_PLACEHOLDER);
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.scope, '/');
  assert.equal(manifest.background_color, ground);
  assert.equal(manifest.theme_color, ground);
  // The page's own theme colour is the same ground.
  assert.ok(readFileSync(join(webRoot, 'index.html'), 'utf8').includes(`<meta name="theme-color" content="${ground}" />`), 'index.html and the manifest disagree on the theme colour');
  // An install needs 192 and 512, and a maskable cut.
  assert.deepEqual([...ICON_SIZES], [192, 512]);
  assert.ok(manifest.icons.some((icon) => icon.purpose === 'maskable'));
  for (const icon of manifest.icons) {
    const size = Number(icon.sizes.split('x')[0]);
    assert.deepEqual(pngSize(join(webRoot, 'public', icon.src)), [size, size], icon.src);
  }
  assert.deepEqual(pngSize(join(webRoot, 'public', TOUCH_ICON)), [180, 180]);
  // Nothing in the folder but what the script cuts and the manifest or the page names.
  assert.deepEqual(readdirSync(join(webRoot, 'public/icons')).sort(), ['apple-touch-icon.png', ...ICON_SIZES.map((size) => `icon-${size}.png`)].sort());
});

test('the host never caches the worker, and serves the manifest as one', () => {
  const rules = (JSON.parse(readFileSync(join(repoRoot, 'vercel.json'), 'utf8')) as { headers: { source: string; headers: { key: string; value: string }[] }[] }).headers;
  const header = (source: string, key: string) => rules.find((rule) => rule.source === source)?.headers.find((h) => h.key === key)?.value;
  assert.equal(header('/sw.js', 'Cache-Control'), 'no-cache, no-store, must-revalidate');
  assert.equal(header(MANIFEST_PATH, 'Content-Type'), 'application/manifest+json');
  assert.match(header(MANIFEST_PATH, 'Cache-Control') ?? '', /max-age=0/);
  assert.ok(header('/icons/(.*)', 'Cache-Control'), 'the icons have no cache rule');
});

test('the website registers the worker when idle, and the download and the iPhone app register nothing', () => {
  const main = readFileSync(join(srcDir, 'main.tsx'), 'utf8');
  assert.match(main, /import\.meta\.env\.PROD\) whenIdle\(\(\) => \{ void import\('\.\/install\/register'\)/, 'main.tsx no longer registers the worker at idle, in a built site only');
  assert.ok(!/^import .*install\//m.test(main), 'main.tsx imports the registration eagerly');
  const standalone = join(srcDir, 'standalone');
  for (const file of readdirSync(standalone)) {
    const text = readFileSync(join(standalone, file), 'utf8');
    assert.ok(!/serviceWorker|install\/register|\.\.\/main/.test(text), `standalone/${file} reaches the service worker`);
  }
  for (const page of ['offline.html']) {
    if (existsSync(join(webRoot, page))) assert.ok(!/manifest|serviceWorker/.test(readFileSync(join(webRoot, page), 'utf8')), `${page} names the manifest or the worker`);
  }
});

/** Runs the plugin's build hooks with a context that records what it emits. */
function emitted(off: boolean) {
  const plugin = installPlugin({ off }) as unknown as {
    configResolved(config: { build: { ssr: boolean } }): void;
    buildStart(this: unknown): void;
  };
  const files: { type: string; fileName: string; id?: string; source?: string }[] = [];
  plugin.configResolved({ build: { ssr: false } });
  plugin.buildStart.call({ emitFile: (file: { type: string; fileName: string }) => { files.push(file); return file.fileName; } });
  return files;
}

test('the off switch is one variable, read as VITE_VACATION is', () => {
  assert.equal(workerOff({ VITE_WORKER_OFF: '1' }), true);
  for (const value of [undefined, '', '0', 'true']) assert.equal(workerOff({ VITE_WORKER_OFF: value }), false, `VITE_WORKER_OFF=${value}`);
});

test('every cache the worker writes is one the off switch empties', () => {
  for (const name of [SHELL_PREFIX, CACHES.kept, CACHES.fresh]) assert.ok(name.startsWith(CACHE_PREFIX), `${name} would outlive the off switch`);
});

test('the off worker takes over, empties the caches, unregisters itself and answers nothing', () => {
  assert.match(OFF_WORKER, /skipWaiting\(\)/);
  assert.match(OFF_WORKER, /caches\.delete\(name\)/);
  assert.ok(OFF_WORKER.includes(`startsWith(${JSON.stringify(CACHE_PREFIX)})`));
  assert.match(OFF_WORKER, /self\.registration\.unregister\(\)/);
  assert.ok(!/'fetch'|\bimport\b|reload|navigate/.test(OFF_WORKER), 'the off worker answers requests, imports something or reloads a page');
  // It is a script a browser can parse.
  assert.doesNotThrow(() => new Function(OFF_WORKER));
});

test('an off build writes the off worker as /sw.js; a normal build writes sw.ts', () => {
  const normal = emitted(false).find((file) => file.fileName === WORKER_FILE);
  assert.equal(normal?.type, 'chunk');
  assert.match(normal?.id ?? '', /sw\.ts$/);
  const off = emitted(true).find((file) => file.fileName === WORKER_FILE);
  assert.equal(off?.type, 'asset');
  assert.equal(off?.source, OFF_WORKER);
});

test('the page takes every worker off and empties only the site\'s caches', async () => {
  let unregistered = 0;
  const kept = new Set(['ndg-shell-abc12345', 'ndg-kept', 'ndg-fresh', 'someone-elses']);
  const gone = await retire({
    container: { getRegistrations: async () => [1, 2].map(() => ({ unregister: async () => { unregistered += 1; return true; } })) },
    caches: { keys: async () => [...kept], delete: async (name) => kept.delete(name) },
  });
  assert.equal(gone, 2);
  assert.equal(unregistered, 2);
  assert.deepEqual([...kept], ['someone-elses']);
  assert.equal(await retire({ container: { getRegistrations: async () => [] } }), 0);
});

test('the registration reads the off switch before it registers anything', () => {
  const register = readFileSync(join(srcDir, 'install', 'register.ts'), 'utf8');
  const off = register.indexOf('workerOff(import.meta.env)');
  assert.ok(off > 0, 'register.ts does not read VITE_WORKER_OFF');
  assert.ok(off < register.indexOf('.register('), 'register.ts registers before it reads the off switch');
});
