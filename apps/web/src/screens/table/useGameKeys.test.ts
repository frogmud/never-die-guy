/**
 * The game's keys and the controls beside the game: Enter or Space on a focused
 * link, button or field is that control's own and never the machine's primary
 * action (G1, October 17, 2026). Mounted under jsdom with the real hook.
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h, act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DESKTOP, installBrowser } from '../../test/dom.ts';

const browser = installBrowser();
(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
const { useGameKeys } = await import('./useGameKeys.ts');

let fired = 0;
function Machine() {
  useGameKeys({ onPrimary: () => { fired += 1; } }, true);
  return h('div', null,
    h('a', { id: 'link', href: '/read' }, 'Read the comic'),
    h('button', { id: 'button', type: 'button' }, 'Roll'),
    h('input', { id: 'field' }),
    h('details', null, h('summary', { id: 'summary' }, 'Rules')),
    h('span', { id: 'inside', role: 'button', tabIndex: 0 }, h('b', { id: 'nested' }, 'Nested')),
  );
}

let root: Root | null = null;
after(async () => { await act(async () => { root?.unmount(); }); browser.close(); });

function press(target: Element, key: string): boolean {
  // Focus the control, or nothing: jsdom's body.focus() is a no-op.
  if (target === document.body) (document.activeElement as HTMLElement | null)?.blur();
  else (target as HTMLElement).focus();
  const event = new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event.defaultPrevented;
}

test('Enter and Space on a focused control leave it alone; on the page they fire the primary action', async () => {
  browser.reset('/play', DESKTOP);
  root = createRoot(document.body.appendChild(document.createElement('div')));
  const r = root;
  await act(async () => { r.render(h(Machine)); });
  for (const id of ['link', 'button', 'field', 'summary', 'nested']) {
    const el = document.getElementById(id)!;
    for (const key of ['Enter', ' ']) {
      assert.equal(press(el, key), false, `${key} on #${id} was prevented`);
    }
  }
  assert.equal(fired, 0, 'a focused control fired the primary action');
  assert.equal(press(document.body, 'Enter'), true);
  assert.equal(press(document.body, ' '), true);
  assert.equal(fired, 2);
});
