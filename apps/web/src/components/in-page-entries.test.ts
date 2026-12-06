/**
 * A link to a place on the page under the router (InPageEntries, November 23,
 * 2026 review): the browser pushes an entry of its own with no state, so the
 * installed chrome's Back, which reads the router's number of the entry
 * (canGoBack), went away after a note mark or a Contents link, and the
 * router's next entry counted from nothing. The real components in jsdom,
 * which navigates to a fragment as a browser does: a new entry, no state,
 * and hashchange on a later task.
 *
 * NEVER DIE GUY
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h, act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom';
import { DESKTOP, installBrowser } from '../test/dom.ts';
import { registerLoaders } from '../test/components.ts';

registerLoaders();

const browser = installBrowser();
(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
const { InPageEntries } = await import('./InPageEntries.tsx');
const { BackButton } = await import('./layout/BackButton.tsx');

let nav: ReturnType<typeof useNavigate>;
/** An article's shape: the installed bar's Back, a note mark, and the note it jumps to. */
function Page() {
  nav = useNavigate();
  return h('div', null,
    h(BackButton),
    h('p', null, h('sup', null, h('a', { id: 'mark', href: '#note-a' }, '[a]'))),
    h('ol', null, h('li', { id: 'note-a', tabIndex: -1 }, h('a', { id: 'up', href: '#mark' }, '^'))),
  );
}

let root: Root | null = null;
after(async () => { await act(async () => { root?.unmount(); }); browser.close(); });

const back = () => Boolean(document.querySelector('button[aria-label="Back"]'));
const idx = () => (window.history.state as { idx?: unknown } | null)?.idx;
/** The router's name for the entry, which ScrollMemory files a place under. */
const key = () => (window.history.state as { key?: unknown } | null)?.key;
/** A fragment navigation or a history move lands on a later task in jsdom. */
const settle = () => act(async () => { await new Promise((r) => setTimeout(r, 30)); });
const click = (id: string) => act(async () => { document.getElementById(id)!.click(); });
const go = (step: -1 | 1) => act(async () => { window.history.go(step); await new Promise((r) => setTimeout(r, 30)); });

async function mount(url: string) {
  browser.reset(url, DESKTOP);
  await act(async () => { root?.unmount(); });
  root = createRoot(document.body.appendChild(document.createElement('div')));
  const r = root;
  await act(async () => { r.render(h(BrowserRouter, null, h(InPageEntries), h(Routes, null, h(Route, { path: '*', element: h(Page) })))); });
}

test('a link to a place on the page keeps Back, numbers its entry, and Back returns through it', async () => {
  await mount('/wiki');
  assert.equal(idx(), 0, 'the router did not number the first entry');
  await act(async () => { nav('/wiki/travelers/stitch-up-girl'); });
  assert.equal(idx(), 1);
  assert.equal(back(), true, 'Back is missing on the second entry');
  const article = key();
  assert.equal(typeof article, 'string', 'the router did not name the article\'s entry');
  await click('mark');
  await settle();
  assert.equal(window.location.hash, '#note-a', 'the browser did not jump');
  assert.equal(idx(), 2, 'the jump\'s entry carries no number');
  // The jump is a place of its own: sharing the article's key, the scroll memory filed both as one, and
  // Back onto the jump landed where the reader was before it (December 5, 2026 review).
  assert.equal(key(), undefined, 'the jump\'s entry took the article\'s key');
  assert.equal(back(), true, 'Back went away after a link to a place on the page');
  await click('up');
  await settle();
  assert.equal(idx(), 3, 'a second jump was not numbered from the first');
  // The router's next entry counts on from there, not from nothing.
  await act(async () => { nav('/wiki'); });
  assert.equal(idx(), 4, 'the router numbered its next entry from nothing');
  await go(-1);
  assert.equal(window.location.hash, '#mark');
  assert.equal(idx(), 3);
  await go(-1);
  await go(-1);
  assert.equal(window.location.hash, '');
  assert.equal(idx(), 1, 'Back did not land on the article\'s own entry');
  assert.equal(back(), true);
  await go(-1);
  assert.equal(idx(), 0);
  assert.equal(back(), false, 'Back still shows on the first entry');
  assert.equal(browser.failures.length, 0, browser.failures.join('\n'));
});

test('on the first entry, a link to a place on the page is the first way back, and it appears without another navigation', async () => {
  await mount('/wiki/travelers/stitch-up-girl');
  assert.equal(back(), false);
  await click('mark');
  await settle();
  assert.equal(idx(), 1);
  assert.equal(back(), true, 'Back did not appear for the jump');
  const button = document.querySelector<HTMLButtonElement>('button[aria-label="Back"]')!;
  await act(async () => { button.click(); await new Promise((r) => setTimeout(r, 30)); });
  assert.equal(window.location.hash, '', 'Back did not return from the jump');
  assert.equal(window.location.pathname, '/wiki/travelers/stitch-up-girl');
  assert.equal(back(), false);
});

test('an entry the browser numbered already is left as it is', async () => {
  await mount('/wiki');
  await act(async () => { nav('/wiki/travelers/stitch-up-girl'); });
  const before = window.history.state as Record<string, unknown>;
  // A hash change that arrives with state (the router's own navigate to a hash) is not stepped.
  await act(async () => { nav({ hash: '#note-a' }); });
  await settle();
  assert.equal(idx(), 2, 'the router\'s own hash entry');
  assert.notDeepEqual(window.history.state, { ...before, idx: 3 }, 'the router\'s entry was stepped again');
});
