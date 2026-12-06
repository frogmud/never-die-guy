/**
 * ScrollMemory under a router (November 17, 2026): the real component in
 * jsdom, with React Router's own keys. The memory keeps sixty entries and
 * the reader's page turns are each a REPLACE with a fresh key, so filing one
 * entry per turn pushed the article's and the index's places out after sixty
 * turns, and Back from a long read landed at the top of the article. A
 * replaced entry now moves its place to the new key or is dropped.
 *
 * NEVER DIE GUY
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h, act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { BrowserRouter, Routes, Route, useLocation, useNavigate, type Location, type NavigateOptions } from 'react-router-dom';
import { DESKTOP, installBrowser } from '../test/dom.ts';

const browser = installBrowser();
(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
const { ScrollMemory } = await import('./ScrollMemory.tsx');
const { recallScroll, resetScrollMemory } = await import('../utils/scroll-memory.ts');
const { sheetEntry } = await import('../screens/wiki/comic/citations.ts');

let nav: ReturnType<typeof useNavigate>;
let loc: Location;
function Probe() {
  nav = useNavigate();
  loc = useLocation();
  return h('div', null, loc.pathname);
}

let root: Root | null = null;
after(async () => { await unmount(); browser.close(); });

const unmount = () => act(async () => { root?.unmount(); root = null; });

/** The window scrolled to `y`, as the browser reports it. */
function scrollTo(y: number) {
  for (const key of ['scrollY', 'pageYOffset']) Object.defineProperty(window, key, { configurable: true, writable: true, value: y });
  window.dispatchEvent(new window.Event('scroll'));
}

async function mount() {
  browser.reset('/wiki', DESKTOP);
  resetScrollMemory();
  await unmount();
  root = createRoot(document.body.appendChild(document.createElement('div')));
  const r = root;
  await act(async () => { r.render(h(BrowserRouter, null, h(ScrollMemory), h(Routes, null, h(Route, { path: '*', element: h(Probe) })))); });
}

const go = (to: string, options?: NavigateOptions) => act(async () => { nav(to, options); });
/** A history move: jsdom fires popstate on a later task. */
const move = (step: -1 | 1) => act(async () => { window.history.go(step); await new Promise((r) => setTimeout(r, 20)); });

test('a hundred page turns in the reader keep where the article and the index were', async () => {
  await mount();
  await act(async () => { scrollTo(3000); });
  const index = loc;
  await go('/wiki/travelers/stitch-up-girl');
  await act(async () => { scrollTo(1840); });
  const article = loc;
  assert.equal(recallScroll(index), 3000);
  assert.equal(recallScroll(article), 1840);
  // The reader, opened from a citation on a phone, then the turns: each a REPLACE, as ComicReader's setPosition makes them.
  await go('/read?spread=v1-001', { state: { fromArticle: true } });
  const keys = new Set<string>();
  for (let n = 2; n <= 101; n += 1) {
    await go(`/read?spread=v1-${String(n).padStart(3, '0')}`, { replace: true });
    keys.add(loc.key);
  }
  assert.equal(keys.size, 100, 'every REPLACE has a key of its own');
  assert.equal(recallScroll(article), 1840, 'Back from the reader lands at the sentence');
  assert.equal(recallScroll(index), 3000, 'and Back again at the index\'s place');
});

test('a replaced entry carries its scroll to the new key, and Back and Forward still find their places', async () => {
  await mount();
  await go('/wiki/travelers/stitch-up-girl');
  await act(async () => { scrollTo(1840); });
  const article = loc;
  await go('/read?spread=v1-001');
  await act(async () => { scrollTo(120); });
  const opened = loc;
  await go('/read?spread=v1-002', { replace: true });
  const turned = loc;
  assert.equal(recallScroll(opened), undefined, 'the replaced key is forgotten');
  assert.equal(recallScroll(turned), 120, 'its place moved to the entry that took it over');
  // Back to the article, Forward to the reader: both remembered.
  await move(-1);
  assert.equal(loc.key, article.key);
  assert.equal(recallScroll(loc), 1840);
  await move(1);
  assert.equal(loc.key, turned.key);
  assert.equal(recallScroll(loc), 120);
});

test('a link out of the citation sheet replaces the sheet\'s entry, not the article\'s: Back still lands at the sentence', async () => {
  await mount();
  await go('/wiki/travelers/stitch-up-girl');
  await act(async () => { scrollTo(1840); });
  const article = loc;
  // The sheet's entry is pushed outside the router (LinkPreview), and Read this page replaces it.
  await act(async () => { window.history.pushState(sheetEntry(window.history.state), ''); });
  await go('/read?spread=v1-010', { replace: true, state: { fromArticle: true } });
  assert.equal(loc.pathname, '/read');
  assert.equal(recallScroll(article), 1840, 'the article\'s place survives the replace');
  await move(-1);
  assert.equal(loc.key, article.key);
  assert.equal(recallScroll(loc), 1840);
  // The sheet's line to the References entry: the same page, another hash.
  await act(async () => { window.history.pushState(sheetEntry(window.history.state), ''); });
  await go('/wiki/travelers/stitch-up-girl#ref-3', { replace: true });
  assert.equal(recallScroll(article), 1840);
  await move(-1);
  assert.equal(loc.key, article.key);
  assert.equal(recallScroll(loc), 1840);
});

test('a search typed on the first page of the tab does not lose its place: Back from an article lands where the index was', async () => {
  // The index writes `?q=` into its entry in place, outside the router
  // (WikiIndex, November 14, 2026), and so does an open picture with `?art=`.
  // The router's location keeps the address it mounted on, so the scrolls
  // are filed under that; the entry Back returns to carries the search.
  await mount();
  assert.equal(loc.key, 'default', 'the first entry of a tab has no key of its own');
  await act(async () => { scrollTo(2600); });
  const index = loc;
  await act(async () => { window.history.replaceState(window.history.state, '', '/wiki?q=stitch'); });
  await act(async () => { scrollTo(2700); });
  await go('/wiki/travelers/stitch-up-girl');
  await move(-1);
  assert.equal(loc.pathname, '/wiki');
  assert.equal(loc.search, '?q=stitch', 'Back returns to the search');
  assert.equal(recallScroll(loc), 2700, 'and to where the index was (November 21, 2026 review, W1)');
  assert.equal(recallScroll(index), 2700, 'the place is one, under the entry, whatever its address says');
});
