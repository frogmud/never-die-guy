/**
 * QA cases from the November 21, 2026 logic review
 * (`docs/handoff/2026-11-21-logic-review.md`) that need the built app: the
 * wiki's moved routes and an article's arrival on a hash, which run through
 * App.tsx's own route table and the router. The pure and component cases
 * sit beside the code they hold (moved.test.ts, saved.test.ts,
 * hash-target.test.ts, dice-row.test.ts, back-to-top.test.ts,
 * error-boundary.test.ts, scroll-memory-entries.test.ts, marquee-ring.test.ts).
 *
 * The app is built the way routes-render.test.ts builds it (test/build-app.ts),
 * once, on the staging snapshot, under its own cache name so the files can
 * build side by side. Run one case alone with `--test-name-pattern="W2"`.
 *
 * NEVER DIE GUY
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import type { ComponentType } from 'react';
import { buildApp } from './test/build-app.ts';
import { DESKTOP, installBrowser, stackOf, type Browser, type Viewport } from './test/dom.ts';

/** App.tsx's Suspense fallbacks, by their text. */
const ROUTE_LOADERS = ['Loading', 'Opening Volume 1'];
const QUIET_MS = 100;
const LIMIT_MS = 5000;

const consoleError = console.error;
let browser: Browser | null = null;
let built: Promise<ComponentType> | null = null;

async function ready() {
  if (!built) {
    built = (async () => {
      process.env.VITE_VACATION = '0';
      process.env.NDG_WIKI_CHANNEL = 'staging';
      const url = await buildApp('review-2026-11-21-staging');
      process.env.NODE_ENV = 'production';
      browser = installBrowser();
      console.error = () => {};
      return ((await import(url)) as { Root: ComponentType }).Root;
    })();
  }
  const Root = await built;
  return { browser: browser!, Root };
}

after(() => {
  console.error = consoleError;
  browser?.close();
});

async function mountApp(browser: Browser, Root: ComponentType, address: string, viewport: Viewport, seed?: (storage: Storage) => void) {
  const { window, failures } = browser;
  const { createElement } = await import('react');
  const { createRoot } = await import('react-dom/client');
  browser.reset(address, viewport);
  // What the reader's browser already holds: `reset` empties storage, so a case seeds it here.
  seed?.(window.localStorage);
  const container = window.document.createElement('div');
  container.id = 'root';
  window.document.body.appendChild(container);
  const root = createRoot(container, {
    onCaughtError: (error, info) => failures.push(`error boundary: ${stackOf(error)}${info.componentStack ?? ''}`),
    onUncaughtError: (error, info) => failures.push(`uncaught: ${stackOf(error)}${info.componentStack ?? ''}`),
  });
  root.render(createElement(Root));
  const loaderShowing = () => [...container.querySelectorAll('*')].some((el) => el.childElementCount === 0 && ROUTE_LOADERS.includes(el.textContent?.trim() ?? ''));
  // An address that forwards shows neither a loader nor a page while the page it lands on loads: the router
  // keeps the screen it is leaving until the next one is ready, and a forward draws nothing. So an empty main
  // (`MAIN_ID` in components/SkipLink.tsx) is a page still arriving, never a settled one. On a busy machine
  // that moment outlasts the quiet this waits for.
  const mainEmpty = () => { const main = container.querySelector('#main'); return main !== null && (main.textContent ?? '').trim() === '' && main.querySelector('img, svg, canvas, video') === null; };
  const deadline = performance.now() + LIMIT_MS;
  let seen = '';
  let quietSince = performance.now();
  while (performance.now() < deadline && failures.length === 0) {
    await sleep(20);
    const now = window.location.href + container.innerHTML;
    if (now !== seen || loaderShowing() || mainEmpty()) { seen = now; quietSince = performance.now(); }
    else if (performance.now() - quietSince >= QUIET_MS) break;
  }
  assert.equal(failures.length, 0, `${address} threw:\n\n${failures.join('\n\n')}`);
  return {
    container,
    async unmount() { root.unmount(); container.remove(); await sleep(0); },
  };
}

test('finding W2: a link to a section of a renamed chapter lands on that section of the live guide', async () => {
  const { browser, Root } = await ready();
  const page = await mountApp(browser, Root, '/wiki/issues/put-it-on-their-tabs#references', DESKTOP);
  try {
    assert.equal(browser.window.location.pathname, '/wiki/issues/throw-bones', 'the old address forwards');
    assert.equal(browser.window.location.hash, '#references', 'and keeps the section it named');
    assert.ok(page.container.querySelector('#references'), 'which the guide has');
    assert.ok(page.container.textContent?.includes('Throw Bones'));
  } finally {
    await page.unmount();
  }
});

test('finding W2: the old route with a trailing slash, or in another case, still forwards (the router matches both)', async () => {
  const { browser, Root } = await ready();
  for (const address of ['/wiki/issues/put-it-on-their-tabs/#references', '/wiki/issues/Put-It-On-Their-Tabs']) {
    const page = await mountApp(browser, Root, address, DESKTOP);
    try {
      assert.equal(browser.window.location.pathname, '/wiki/issues/throw-bones', address);
      assert.ok(page.container.textContent?.includes('Throw Bones'), address);
    } finally {
      await page.unmount();
    }
  }
});

test('finding W2: a shared picture under the old name of the event opens on the live article', async () => {
  const { browser, Root } = await ready();
  const page = await mountApp(browser, Root, '/wiki/events/hero-corp-massacre?art=portrait', DESKTOP);
  try {
    assert.equal(browser.window.location.pathname, '/wiki/events/hell-gate');
    assert.equal(new URLSearchParams(browser.window.location.search).get('art'), 'portrait', 'the shared picture rides along');
    assert.ok(page.container.textContent?.includes('Hell Hole'));
    assert.ok(browser.window.document.querySelector('[aria-label="Artwork"] .lightbox'), 'and the gallery opens on it');
  } finally {
    await page.unmount();
  }
});

test('a section that summarises another article names it under its heading, as a link', async () => {
  const { browser, Root } = await ready();
  const page = await mountApp(browser, Root, '/wiki/travelers/keith-man', DESKTOP);
  try {
    const note = page.container.querySelector('#the-k-crew + .article-hatnote');
    assert.equal(note?.textContent, 'Main article: K-Crew');
    assert.equal(note?.querySelector('a')?.getAttribute('href'), '/wiki/organizations/k-crew');
    const two = page.container.querySelector('#the-dying-saucer + .article-hatnote');
    assert.equal(two?.textContent, 'Main articles: The Dying Saucer and Point Pleasant Disaster');
    assert.equal(page.container.querySelector('#personality + .article-hatnote'), null, 'a section with no main article has no line');
  } finally {
    await page.unmount();
  }
});

test('finding W4: an article opened on a hash that cannot be decoded still renders, and nothing throws on arrival', async () => {
  const { browser, Root } = await ready();
  // An error thrown in a frame callback is nobody's but the window's: jsdom
  // reports it there, as a browser prints Uncaught URIError in the console.
  const errors: string[] = [];
  const onError = (event: ErrorEvent) => errors.push(String(event.error ?? event.message));
  browser.window.addEventListener('error', onError);
  const page = await mountApp(browser, Root, '/wiki/issues/throw-bones#%E0%A4%A', DESKTOP);
  try {
    // The arrival effect looks for the element a frame later; give it the frames.
    await sleep(60);
    assert.equal(browser.failures.length, 0, browser.failures.join('\n\n'));
    assert.deepEqual(errors, [], 'the arrival threw');
    assert.ok(page.container.textContent?.includes('Throw Bones'));
  } finally {
    browser.window.removeEventListener('error', onError);
    await page.unmount();
  }
});

// The index's empty state and the Saved tab (creator, November 21, 2026): one
// skull for every list with nothing in it, and the bookmarked pages in the
// grid with the saved articles, each with its own spread's thumbnail.
test('the Saved tab with nothing saved shows the skull, says how to fill it and offers three more to try', async () => {
  const { browser, Root } = await ready();
  const page = await mountApp(browser, Root, '/wiki/saved', DESKTOP);
  try {
    const text = page.container.textContent ?? '';
    assert.ok(text.includes('Saved (0)'));
    assert.ok(text.includes('Nothing saved yet'));
    assert.equal(page.container.querySelectorAll('main svg[viewBox="0 0 74 102.3"] path').length, 2, 'the skull and its jaw');
    const labels = [...page.container.querySelectorAll('main button')].map((button) => button.textContent);
    assert.ok(labels.includes('Refresh suggestions'), 'the one button draws three more');
    assert.equal(page.container.querySelector('main table'), null, 'no header row over an empty list');
  } finally {
    await page.unmount();
  }
});

test('a search that finds nothing names the words, and its button draws three more and moves the jaw again', async () => {
  const { browser, Root } = await ready();
  const page = await mountApp(browser, Root, '/wiki?q=asdasqq', DESKTOP);
  try {
    assert.ok(page.container.textContent?.includes('No articles match “asdasqq”'));
    const buttons = () => [...page.container.querySelectorAll('main button')];
    assert.ok(!buttons().some((button) => button.textContent === 'Clear search'), 'one button, and it is the suggestions\'');
    const refresh = buttons().find((button) => button.textContent === 'Refresh suggestions');
    assert.ok(refresh, 'the empty state offers three more');
    const jaw = () => page.container.querySelectorAll('main svg[viewBox="0 0 74 102.3"] path')[1];
    const before = jaw();
    (refresh as HTMLButtonElement).click();
    await sleep(QUIET_MS);
    // The jaw is keyed on the replay, so a fresh element is a fresh bite.
    assert.equal(jaw() === before, false, 'the jaw did not move again');
    assert.equal(page.container.querySelectorAll('main a[href^="/wiki/"]').length >= 1, true, 'the suggestions are still offered');
    assert.equal(new URLSearchParams(browser.window.location.search).get('q'), 'asdasqq', 'the words stay in the field');
  } finally {
    await page.unmount();
  }
});

test('a bookmarked page sits in the Saved grid beside a saved article, with its thumbnail', async () => {
  const { browser, Root } = await ready();
  const page = await mountApp(browser, Root, '/wiki/saved', DESKTOP, (storage) => {
    storage.setItem('ndg-wiki-saved-v1', JSON.stringify(['/wiki/travelers/never-die-guy']));
    storage.setItem('ndg-reader-bookmarks-v1', JSON.stringify(['v1-040']));
  });
  try {
    assert.ok(page.container.textContent?.includes('Saved (2)'), 'the count is the articles and the pages');
    const cards = [...page.container.querySelectorAll('main a.wiki-card')].map((card) => card.getAttribute('href'));
    assert.deepEqual(cards, ['/wiki/travelers/never-die-guy', '/read?spread=v1-040']);
    const bookmark = page.container.querySelector('main a.wiki-card[href="/read?spread=v1-040"]');
    assert.match(bookmark?.querySelector('img')?.getAttribute('src') ?? '', /^\/comic\/v1\/thumbs\/.+\?v=[0-9a-f]{8}$/, "the spread's own thumbnail");
    assert.ok(bookmark?.textContent?.includes('Comic page'));
    assert.ok(!page.container.textContent?.includes('Nothing saved yet'));
  } finally {
    await page.unmount();
  }
});
