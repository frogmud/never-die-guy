/**
 * The installed check: the rule, the pre-paint script that applies it, and
 * the history's way back.
 *
 * NEVER DIE GUY
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { INSTALLED_CLASS, SEARCH_ENTRY, canGoBack, chromeAway, detectInstalled, isSearchEntry, stepEntry } from './installed.ts';

const page = (name: string) => readFileSync(new URL(`../../${name}`, import.meta.url), 'utf8');

/** A window as the rule sees it. */
const win = (displayMode: string | null, standalone?: unknown) => ({
  matchMedia: (query: string) => ({ matches: displayMode !== null && query === `(display-mode: ${displayMode})` }),
  navigator: standalone === undefined ? {} : { standalone },
});

const WINDOWS: [string, ReturnType<typeof win> | Record<string, never>, boolean][] = [
  ['a browser tab', win('browser'), false],
  ['an installed window', win('standalone'), true],
  ['a tab in full screen', win('fullscreen'), false],
  ['Safari, opened from the home screen', win('browser', true), true],
  ['Safari, in a tab', win('browser', false), false],
  ['a navigator that says something else', win('browser', 'yes'), false],
  ['a window with no media queries', {}, false],
];

test('installed is the standalone display mode, or Safari\'s own word', () => {
  for (const [name, w, expected] of WINDOWS) assert.equal(detectInstalled(w), expected, name);
  assert.equal(detectInstalled({ matchMedia: () => { throw new Error('no'); }, navigator: { standalone: true } }), true, 'a throwing matchMedia still reads Safari\'s word');
});

test('the pre-paint script in index.html puts the class on the root exactly when the rule says installed', () => {
  const script = [...page('index.html').matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((body) => body.includes('ndg_settings'));
  assert.ok(script, 'index.html has no pre-paint script');
  for (const [name, w, expected] of WINDOWS) {
    const classes: string[] = [];
    const document = { documentElement: { classList: { add: (c: string) => { classes.push(c); } } } };
    const window = { matchMedia: (q: string) => ('matchMedia' in w ? w.matchMedia(q) : (() => { throw new Error('no'); })()), navigator: 'navigator' in w ? w.navigator : {} };
    new Function('document', 'localStorage', 'window', script)(document, { getItem: () => null }, window);
    assert.equal(classes.includes(INSTALLED_CLASS), expected, name);
  }
});

test('the download and the iPhone game never wear the installed layout', () => {
  assert.doesNotMatch(page('offline.html'), /display-mode|classList\.add\('installed'\)|navigator\.standalone/);
});

test('Back shows only above the history\'s first entry', () => {
  for (const state of [null, undefined, 'x', {}, { idx: 0 }, { idx: '2' }, { idx: -1 }]) assert.equal(canGoBack(state), false, JSON.stringify(state));
  for (const state of [{ idx: 1 }, { idx: 7, citeSheet: true }]) assert.equal(canGoBack(state), true, JSON.stringify(state));
});

test('an entry pushed outside the router carries the number one step on, and Back follows it', () => {
  const article = { usr: { fromArticle: true }, key: 'abc123', idx: 0 };
  const jumped = stepEntry(article);
  assert.deepEqual(jumped, { usr: { fromArticle: true }, key: 'abc123', idx: 1 });
  assert.equal(canGoBack(article), false);
  assert.equal(canGoBack(jumped), true, 'Back hid after a link to a place on the page (November 23, 2026 review)');
  assert.equal(stepEntry(jumped).idx, 2);
  assert.deepEqual(article, { usr: { fromArticle: true }, key: 'abc123', idx: 0 }, 'the entry showing is left alone');
  for (const state of [null, undefined, 'x', { idx: '2' }]) assert.equal(canGoBack(stepEntry(state)), false, `${JSON.stringify(state)} stepped to a Back`);
});

test('the Search tab\'s word is read from the entry and from nothing else', () => {
  assert.equal(isSearchEntry(SEARCH_ENTRY), true);
  for (const state of [null, undefined, {}, { search: 'true' }, { fromArticle: true }]) assert.equal(isSearchEntry(state), false, JSON.stringify(state));
});

test('the bars leave on the way down the page, return on the way up, and are always there near the top', () => {
  assert.equal(chromeAway(false, 300, 200), true, 'reading down');
  assert.equal(chromeAway(true, 280, 300), false, 'any move back up');
  assert.equal(chromeAway(true, 40, 60), false, 'near the top');
  assert.equal(chromeAway(false, 50, 0), false, 'the first screen');
  assert.equal(chromeAway(true, 303, 300), true, 'a resting thumb keeps them away');
  assert.equal(chromeAway(false, 297, 300), false, 'and keeps them there');
});
