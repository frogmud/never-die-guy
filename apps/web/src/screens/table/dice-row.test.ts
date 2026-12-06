/**
 * The dice row as a button (DiceRow.tsx, `interactive`): the dice table lets
 * a tap on the dice roll them. The machine's own keys leave Space and Enter
 * to whatever control has the focus (useGameKeys, since November 18, 2026),
 * and the row answered Enter alone, so Space on the focused dice did nothing
 * on either machine (November 21, 2026 review, A1). The real component in
 * jsdom: both keys press it, nothing else does, and a row that is a picture
 * takes no key at all.
 *
 * NEVER DIE GUY
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h, act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DESKTOP, installBrowser } from '../../test/dom.ts';
import { registerLoaders } from '../../test/components.ts';

registerLoaders();
const browser = installBrowser();
(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
const { DiceRow } = await import('./DiceRow.tsx');

let root: Root | null = null;
after(async () => { await act(async () => { root?.unmount(); }); browser.close(); });

async function mount(interactive: boolean, onTap: () => void) {
  browser.reset('/play/table', DESKTOP);
  await act(async () => { root?.unmount(); });
  root = createRoot(document.body.appendChild(document.createElement('div')));
  const r = root;
  await act(async () => { r.render(h(DiceRow, { dice: [4, 5, 6], rollKey: 1, animate: false, interactive, onTap })); });
  return document.querySelector('[aria-label="Dice 4, 5, 6"]') as HTMLElement;
}

const key = (el: HTMLElement, k: string) => act(async () => {
  el.dispatchEvent(new window.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
});

test('Space and Enter both press the dice when they are a button, and the page does not scroll for the Space', async () => {
  let taps = 0;
  const row = await mount(true, () => { taps += 1; });
  assert.equal(row.getAttribute('role'), 'button');
  assert.equal(row.tabIndex, 0);
  row.focus();
  await key(row, 'Enter');
  assert.equal(taps, 1);
  await key(row, ' ');
  assert.equal(taps, 2, 'Space presses the button as Enter does');
  let defaulted = true;
  await act(async () => {
    const event = new window.KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
    defaulted = row.dispatchEvent(event);
  });
  assert.equal(defaulted, false, 'the Space is taken, so the page does not scroll under it');
  for (const other of ['r', 'b', 'Escape', 'ArrowRight', 'Tab']) await key(row, other);
  assert.equal(taps, 3, 'no other key presses it');
  await act(async () => { row.click(); });
  assert.equal(taps, 4);
  assert.equal(browser.failures.length, 0, browser.failures.join('\n'));
});

test('a dice row that is a picture has no key and no tab stop', async () => {
  let taps = 0;
  const row = await mount(false, () => { taps += 1; });
  assert.equal(row.getAttribute('role'), 'img');
  assert.equal(row.hasAttribute('tabindex'), false);
  await key(row, 'Enter');
  await key(row, ' ');
  await act(async () => { row.click(); });
  assert.equal(taps, 0);
});
