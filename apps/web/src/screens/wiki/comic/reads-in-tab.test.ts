/**
 * Where a comic link from an article opens (citations.ts, readsInTab): in
 * the reader's own window on a desk, in the same tab on a phone, and in the
 * same tab wherever the site is installed, at any width. Installed on a
 * screen wider than a phone, a comic link used to open a second window: a
 * browser's, with chrome, over the app (November 23, 2026 review).
 *
 * NEVER DIE GUY
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { DESKTOP, PHONE, installBrowser } from '../../../test/dom.ts';
import { INSTALLED_CLASS } from '../../../utils/installed.ts';

const browser = installBrowser();
const { HANDHELD_QUERY, readsInTab } = await import('./citations.ts');

after(() => browser.close());

test('in a tab, a comic link reads in the tab on a phone and in its own window on a desk', () => {
  browser.reset('/wiki/travelers/stitch-up-girl', DESKTOP);
  assert.equal(readsInTab(), false);
  browser.reset('/wiki/travelers/stitch-up-girl', PHONE);
  assert.equal(readsInTab(), true);
  assert.equal(window.matchMedia(HANDHELD_QUERY).matches, true, 'the phone viewport is not handheld');
});

test('installed, a comic link reads in the window at every width', () => {
  document.documentElement.classList.add(INSTALLED_CLASS);
  try {
    browser.reset('/wiki/travelers/stitch-up-girl', DESKTOP);
    assert.equal(readsInTab(), true, 'installed on a desk, a comic link opened a second window');
    browser.reset('/wiki/travelers/stitch-up-girl', PHONE);
    assert.equal(readsInTab(), true);
  } finally {
    document.documentElement.classList.remove(INSTALLED_CLASS);
  }
  browser.reset('/wiki/travelers/stitch-up-girl', DESKTOP);
  assert.equal(readsInTab(), false, 'a tab reads as installed after the class is gone');
});
