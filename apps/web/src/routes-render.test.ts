/**
 * Every route mounts.
 *
 * The app had no test that mounts a screen, so a route that crashes on arrival
 * could reach staging before anyone saw it. This one builds the app with its
 * own Vite config once per wiki channel (test/build-app.ts): staging as the
 * preview builds it, with the reader's workshop switch on, and release as
 * production does, without Making Never Die Guy, whose address it replaces
 * with About's. The brawler's cabinet is /play on both and the dice table
 * /play/table (cloud task 80, December 5, 2026). It then mounts Root, the tree main.tsx mounts, in jsdom
 * (test/dom.ts) once per address and viewport, with fixed seeds. A route fails
 * when anything throws: an error that reaches an error boundary, an uncaught
 * render or effect error, an error jsdom reports from a handler or a timer, an
 * unhandled rejection. It also fails when it is still on a route loader once
 * the page has settled (React's scheduler idle and the DOM unchanged for a
 * moment), shows NaN or undefined, or lands on the 404 page when it should
 * not; the reader fails when its page line is not the number the build
 * gave the spread; and a page fails when it lands without a title of its own
 * (a plain phrase with no separator in it, or the name alone on the home
 * page; data/page-titles.ts).
 *
 * App builds its own BrowserRouter, so the test sets the window's URL before
 * each mount instead of wrapping App in a MemoryRouter (a router inside a
 * router throws).
 *
 * NEVER DIE GUY
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import type { ComponentType } from 'react';
import type { Spread } from '../../../content/wiki/types';
import { numberPages, type SnapshotSpread } from '../../../scripts/wiki/content.mjs';
import { ownTitle } from './data/title-rule.ts';
import { WIKI_MOVED } from './screens/wiki/moved.ts';
import { browseGroups } from './screens/wiki/comic/groups.ts';
import { appSource, routePaths, srcDir } from './test/route-table.ts';
import { buildApp } from './test/build-app.ts';
import { DESKTOP, PHONE, installBrowser, stackOf } from './test/dom.ts';

const readJson = (file: string) => JSON.parse(readFileSync(join(srcDir, '../../..', file), 'utf8'));
const hostedSlots = (readJson('content/wiki/hosted-art.json') as { slots: Record<string, { width: number; height: number }> }).slots;

/**
 * A hosting build's two wiki channels, each with the preview's switch as
 * that host has it. Release mounts at the phone only: its code is staging's
 * and only the snapshot and the workshop switch differ, and a second viewport
 * would take the test from about 23 to about 27 seconds.
 */
const CHANNELS = [
  { name: 'staging', dir: 'content/wiki/staging', preview: true, viewports: [DESKTOP, PHONE] },
  { name: 'release', dir: 'content/wiki', preview: false, viewports: [PHONE] },
];

/** What one channel's build is mounted at, from its snapshot. */
function channelRoutes(dir: string) {
  const { articles, spreads } = (readJson(`${dir}/published.json`) as {
    content: { articles: { route: string }[]; spreads: SnapshotSpread[] };
  }).content;
  // The spreads as the build numbers them, in reading order.
  const book = [...numberPages(spreads, hostedSlots)].sort((a, b) => a.order - b.order);
  const [first, last] = [book[0], book[book.length - 1]];
  /** The first article of each category. One component renders them all, but the categories lay out differently (issue guides, characters, places). */
  const leads = new Map<string, string>();
  for (const { route } of articles) if (!leads.has(route.split('/')[2])) leads.set(route.split('/')[2], route);
  /** A concrete address for each route pattern in App.tsx that is not one already. */
  const examples: Record<string, string[]> = {
    '/read': ['/read', `/read?spread=${first.id}`, `/read?spread=${last.id}`],
    '/read/window': [`/read/window?spread=${first.id}`],
    '/wiki/:category': Object.keys(browseGroups).map((group) => `/wiki/${group}`),
    '/wiki/:category/:id': [...leads.values()],
    '/help/guide/*': ['/help/guide/table'],
    '*': ['/no-such-page'],
  };
  const addresses = [...new Set([...routePaths.flatMap((path) => examples[path] ?? [path]), ...Object.keys(WIKI_MOVED)])];
  /** The spread each reader address opens on, whose page line the test reads. */
  const opens = new Map<string, Spread>();
  for (const address of [...examples['/read'], ...examples['/read/window']]) {
    const id = new URLSearchParams(address.split('?')[1]).get('spread');
    const spread = book.find((s) => s.id === id);
    if (spread) opens.set(address, spread);
  }
  // The reader counts a chapter's pages, from 1 in each (December 6, 2026).
  const chapterPages = (spread: Spread) => book.filter((s) => s.issue === spread.issue).reduce((n, s) => n + s.pages, 0);
  return { examples, addresses, opens, chapterPages };
}

const NOT_FOUND = new Set(['/404', '/no-such-page']);
/** The creator's dev blog, which a production build does not carry until his next pass at it. */
const MAKING = '/making-never-die-guy';

/** App.tsx's Suspense fallbacks, RouteLoader and ReaderLoader, by their text. */
const ROUTE_LOADERS = ['Loading', 'Opening Volume 1'];
const NOT_FOUND_TEXT = 'Page not found';

/** How long a page must go without a DOM change, with React idle, to count as settled; and the most any route may take. */
const QUIET_MS = 50;
const LIMIT_MS = 5000;

/**
 * The reader's page line for a spread: "1–2 of 60" for a whole spread, or the
 * one page showing when a phone splits it. Anything else, NaN included, fails.
 */
function pageLine(spread: Spread, pageCount: number): RegExp {
  const labels = spread.pages === 2 ? [`${spread.page}–${spread.page + 1}`, `${spread.page}`, `${spread.page + 1}`] : [`${spread.page}`];
  return new RegExp(`(?<![\\d–])(?:${labels.join('|')}) of ${pageCount}(?!\\d)`);
}

test('every route pattern in App.tsx has an address to render', () => {
  for (const { name, dir } of CHANNELS) {
    const { examples } = channelRoutes(dir);
    const missing = routePaths.filter((path) => /[:*]/.test(path) && !examples[path]);
    assert.deepEqual(missing, [], `add an address for ${missing.join(', ')} to the examples (${name})`);
  }
});

test('the markers this test reads are still in the app', () => {
  for (const text of ROUTE_LOADERS) assert.match(appSource, new RegExp(`>\\s*${text}\\s*<`), `App.tsx no longer shows "${text}" while a route loads`);
  for (const file of ['NotFound.tsx', 'NotFoundStandalone.tsx']) {
    assert.ok(readFileSync(join(srcDir, 'screens', file), 'utf8').includes(NOT_FOUND_TEXT), `${file} no longer says "${NOT_FOUND_TEXT}"`);
  }
});

test('every route renders', async (t) => {
  const started = performance.now();
  // vite.config.ts and the wiki plugins read these when a build loads them.
  process.env.VITE_VACATION = '0';
  const builds = [];
  for (const channel of CHANNELS) {
    process.env.NDG_WIKI_CHANNEL = channel.name;
    process.env.VITE_WORKSHOP_ART = channel.preview ? '1' : '0';
    // Making Never Die Guy is a preview's and staging's page until the creator's next pass (`__MAKING__`, vite.config.ts).
    process.env.VITE_MAKING = channel.preview ? '1' : '0';
    builds.push({ ...channel, ...channelRoutes(channel.dir), rootUrl: await buildApp(channel.name) });
  }
  const built = performance.now();
  // React and MUI load in production mode, as on staging (and the mounts run
  // about a quarter faster than in development).
  process.env.NODE_ENV = 'production';
  const browser = installBrowser();
  const { window, failures } = browser;
  const { createElement } = await import('react');
  const { createRoot } = await import('react-dom/client');
  // React renders a navigation (every redirect) as a transition, in slices
  // that yield to timers. A page can look quiet between two slices; it has
  // settled only when the scheduler react-dom uses has nothing queued.
  const scheduler = createRequire(createRequire(import.meta.url).resolve('react-dom'))('scheduler') as {
    unstable_scheduleCallback(priority: number, callback: () => void): unknown;
    unstable_IdlePriority: number;
  };
  /** Resolves once that scheduler has nothing else queued, or after `ms`. */
  const reactIdle = (ms: number) => new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms);
    scheduler.unstable_scheduleCallback(scheduler.unstable_IdlePriority, () => {
      clearTimeout(timer);
      resolve();
    });
  });

  const loaderShowing = (node: Element) =>
    [...node.querySelectorAll('*')].some((el) => el.childElementCount === 0 && ROUTE_LOADERS.includes(el.textContent?.trim() ?? ''));

  /** Waits until React is idle and the page stops changing, or until something fails. */
  async function settle(container: HTMLElement) {
    const deadline = performance.now() + LIMIT_MS;
    let seen = '';
    let quietSince = performance.now();
    while (performance.now() < deadline && failures.length === 0) {
      await sleep(10);
      await reactIdle(Math.max(0, deadline - performance.now()));
      const now = window.location.href + container.innerHTML;
      if (now !== seen || loaderShowing(container)) {
        seen = now;
        quietSince = performance.now();
      } else if (performance.now() - quietSince >= QUIET_MS) {
        return;
      }
    }
  }

  const consoleError = console.error;
  const lines: string[] = [];
  try {
    for (const { name, preview, viewports, rootUrl, addresses, opens, chapterPages } of builds) {
      const { Root } = (await import(rootUrl)) as { Root: ComponentType };
      for (const viewport of viewports) for (const address of addresses) {
        await t.test(`${address} (${name}, ${viewport.name})`, async () => {
          const logged: string[] = [];
          console.error = (...args: unknown[]) => { logged.push(args.map(stackOf).join(' ')); };
          browser.reset(address, viewport);
          // Cleared, so a page that sets no title cannot pass on the last one's.
          window.document.title = '';
          const entries = window.history.length;
          const container = window.document.createElement('div');
          container.id = 'root';
          window.document.body.appendChild(container);
          const root = createRoot(container, {
            onCaughtError: (error, info) => failures.push(`error boundary: ${stackOf(error)}${info.componentStack ?? ''}`),
            onUncaughtError: (error, info) => failures.push(`uncaught: ${stackOf(error)}${info.componentStack ?? ''}`),
            onRecoverableError: (error) => failures.push(`recovered: ${stackOf(error)}`),
          });
          try {
            root.render(createElement(Root));
            await settle(container);
            const landed = window.location.pathname + window.location.search + window.location.hash;
            const text = container.textContent ?? '';
            const report = () => [...failures, ...logged.map((line) => `console.error: ${line}`)].join('\n\n');
            assert.equal(failures.length, 0, `${address} threw:\n\n${report()}`);
            assert.ok(!loaderShowing(container), `${address} is still loading after ${LIMIT_MS} ms`);
            assert.ok(text.trim(), `${address} rendered nothing`);
            assert.doesNotMatch(text, /\bNaN\b/, `${address} shows NaN`);
            assert.doesNotMatch(text, /\bundefined\b/, `${address} shows undefined`);
            // No control mounts MUI's ripple (theme.ts, MuiButtonBase): a
            // press draws nothing, and the keyboard pulse went with it.
            assert.equal(container.querySelector('.MuiTouchRipple-root'), null, `${address} mounts a ripple`);
            assert.equal(text.includes(NOT_FOUND_TEXT), NOT_FOUND.has(address), `${address} landed on ${landed}${NOT_FOUND.has(address) ? ', not the 404 page' : ', the 404 page'}`);
            const home = window.location.pathname === '/' || window.location.pathname === '/home';
            assert.equal(ownTitle(window.document.title, home), true,
              `${address} landed on ${landed} without a title of its own (${JSON.stringify(window.document.title)})`);
            // Making Never Die Guy is off production until the creator's next pass (December 6, 2026): a preview
            // and staging open the page and About links to it; production replaces its address once with About's,
            // so Back leaves the site's old link behind, and About's list does not offer it.
            if (address === MAKING) {
              assert.equal(window.location.pathname, preview ? MAKING : '/about', `${address} landed on ${landed} (${name})`);
              assert.equal(text.includes('Making Never Die Guy'), preview, `${address} ${preview ? 'does not show' : 'shows'} the page (${name})`);
              assert.equal(window.history.length, entries, `${address} added a history entry on its way to ${landed}`);
            }
            if (address === '/about') {
              assert.equal(container.querySelector(`a[href="${MAKING}"]`) !== null, preview, `About ${preview ? 'has no' : 'has a'} link to ${MAKING} (${name})`);
              assert.equal(text.includes('Making Never Die Guy'), preview, `About ${preview ? 'does not name' : 'names'} the page (${name})`);
            }
            const spread = opens.get(address);
            if (spread) {
              const pageCount = chapterPages(spread);
              const line = text.match(pageLine(spread, pageCount));
              assert.ok(line, `${address} does not show ${spread.id} as page ${spread.page} of ${pageCount}`);
              lines.push(`${name} ${address} (${viewport.name}): ${line[0]}`);
            }
          } finally {
            root.unmount();
            container.remove();
            await sleep(0);
            console.error = consoleError;
          }
          assert.equal(failures.length, 0, `${address} threw while unmounting:\n\n${failures.join('\n\n')}`);
        });
      }
    }
  } finally {
    console.error = consoleError;
    browser.close();
  }
  for (const line of lines) t.diagnostic(line);
  const mounts = builds.map((b) => `${b.name} ${b.addresses.length} addresses at ${b.viewports.map((v) => v.name).join(' and ')}`);
  t.diagnostic(`${mounts.join(', ')}; builds ${Math.round(built - started)} ms, mounts ${Math.round(performance.now() - built)} ms`);
});
