/**
 * The controller beside the keyboard: a button fires once per press, A is the
 * focused control's before it is the machine's, the d-pad walks the focus,
 * and a machine that is not taking keys still lets a pad reach its menus.
 * Mounted under jsdom with the real hook and a pad the test holds.
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h, act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DESKTOP, installBrowser } from '../../test/dom.ts';

const browser = installBrowser();
(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
const { useGamepad, newPresses, PAD } = await import('./useGamepad.ts');
const { useGameKeys } = await import('./useGameKeys.ts');

/** A standard pad the test presses by hand. */
const buttons = Array.from({ length: 17 }, () => ({ pressed: false }));
const pad = { index: 0, connected: true, buttons };
let plugged = false;
Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => (plugged ? [pad] : []) });

/** The hook reads once a frame; the test turns the frames by hand. */
let frames: Array<() => void> = [];
window.requestAnimationFrame = ((fn: () => void) => { frames.push(fn); return frames.length; }) as typeof window.requestAnimationFrame;
window.cancelAnimationFrame = (() => { frames = []; }) as typeof window.cancelAnimationFrame;
const frame = async () => { const due = frames; frames = []; await act(async () => { for (const fn of due) fn(); }); };

/** Press and release one button, a frame each. */
async function tap(button: number) {
  buttons[button].pressed = true;
  await frame();
  buttons[button].pressed = false;
  await frame();
}

const fired: string[] = [];
let clicked = 0;
let enabled = true;
let draft = false;
function Machine() {
  useGamepad({
    onPrimary: () => fired.push('primary'),
    onBank: () => fired.push('bank'),
    onEscape: () => fired.push('escape'),
    ...(draft ? { onLeft: () => fired.push('left'), onRight: () => fired.push('right') } : {}),
  }, enabled);
  return h('div', null,
    h('button', { id: 'one', type: 'button', onClick: () => { clicked += 1; } }, 'New game'),
    h('button', { id: 'two', type: 'button' }, 'Rules'),
    h('button', { id: 'off', type: 'button', disabled: true }, 'Not yet'),
    h('a', { id: 'three', href: '#/settings' }, 'Settings'),
  );
}

/** A machine as both screens mount one: the keyboard's hook beside the pad's, over the same handlers. */
const handlers = { onPrimary: () => fired.push('primary'), onEscape: () => fired.push('escape') };
function MachineWithKeys() {
  useGameKeys(handlers, enabled);
  useGamepad(handlers, enabled);
  return h('div', null, h('button', { id: 'one', type: 'button' }, 'New game'));
}

let root: Root | null = null;
const render = async (machine: () => ReturnType<typeof h> = Machine) => { const r = root!; await act(async () => { r.render(h(machine)); }); };
after(async () => { await act(async () => { root?.unmount(); }); browser.close(); });

test('a button counts once per press, however long it is held', () => {
  const held: boolean[] = [];
  const up = [{ pressed: false }, { pressed: false }];
  const down = [{ pressed: true }, { pressed: false }];
  assert.deepEqual(newPresses(held, up), []);
  assert.deepEqual(newPresses(held, down), [0]);
  assert.deepEqual(newPresses(held, down), [], 'a held button fired again');
  assert.deepEqual(newPresses(held, up), []);
  assert.deepEqual(newPresses(held, down), [0]);
});

test('nothing is read until a pad connects', async () => {
  browser.reset('/play', DESKTOP);
  root = createRoot(document.body.appendChild(document.createElement('div')));
  await render();
  assert.equal(frames.length, 0, 'the machine asked for a frame with no pad connected');
  plugged = true;
  await act(async () => { window.dispatchEvent(new window.Event('gamepadconnected')); });
  assert.equal(frames.length, 1);
  await frame();
});

test('the face buttons are the machine\'s moves, once each', async () => {
  (document.activeElement as HTMLElement | null)?.blur();
  await tap(PAD.a);
  await tap(PAD.x);
  await tap(PAD.y);
  await tap(PAD.b);
  await tap(PAD.start);
  // Y has no job since the battle, the one machine that traded, left.
  assert.deepEqual(fired, ['primary', 'bank', 'escape', 'escape']);
  buttons[PAD.a].pressed = true;
  await frame();
  await frame();
  await frame();
  buttons[PAD.a].pressed = false;
  await frame();
  assert.equal(fired.length, 5, 'a held A fired more than once');
});

test('the d-pad walks the focus past a disabled control, and A presses what is focused', async () => {
  fired.length = 0;
  (document.activeElement as HTMLElement | null)?.blur();
  await tap(PAD.down);
  assert.equal(document.activeElement?.id, 'one');
  await tap(PAD.a);
  assert.equal(clicked, 1);
  assert.deepEqual(fired, [], 'A on a focused control also fired the primary action');
  await tap(PAD.right);
  assert.equal(document.activeElement?.id, 'two');
  await tap(PAD.down);
  assert.equal(document.activeElement?.id, 'three', 'the focus stopped on a disabled control');
  await tap(PAD.down);
  assert.equal(document.activeElement?.id, 'one', 'the focus did not wrap');
  await tap(PAD.up);
  assert.equal(document.activeElement?.id, 'three');
});

test('left and right are the lead\'s where the machine takes them', async () => {
  fired.length = 0;
  draft = true;
  await render();
  await tap(PAD.left);
  await tap(PAD.right);
  assert.deepEqual(fired, ['left', 'right']);
  assert.equal(document.activeElement?.id, 'three', 'the lead\'s buttons also moved the focus');
  draft = false;
});

test('a machine that is not taking keys still gives a pad its menus', async () => {
  fired.length = 0;
  clicked = 0;
  enabled = false;
  await render();
  (document.activeElement as HTMLElement | null)?.blur();
  await tap(PAD.a);
  await tap(PAD.x);
  await tap(PAD.start);
  assert.deepEqual(fired, [], 'a move fired behind an open menu');
  await tap(PAD.down);
  await tap(PAD.a);
  assert.equal(clicked, 1);
  enabled = true;
});

test('an open dialog keeps the focus inside it', async () => {
  const dialog = document.body.appendChild(document.createElement('div'));
  dialog.setAttribute('role', 'dialog');
  dialog.innerHTML = '<button id="resume" type="button">Resume</button><button id="quit" type="button">Quit</button>';
  (document.activeElement as HTMLElement | null)?.blur();
  await tap(PAD.down);
  assert.equal(document.activeElement?.id, 'resume');
  await tap(PAD.down);
  await tap(PAD.down);
  assert.equal(document.activeElement?.id, 'resume', 'the focus left the dialog');
  dialog.remove();
});

test('a closed drawer left in the page does not take the focus from the game', async () => {
  // The phone's navigation: kept mounted, hidden, with its dialog role.
  const drawer = document.body.appendChild(document.createElement('div'));
  drawer.setAttribute('aria-hidden', 'true');
  drawer.innerHTML = '<div role="dialog"><a id="nav" href="#/read">Read</a></div>';
  (document.activeElement as HTMLElement | null)?.blur();
  await tap(PAD.down);
  assert.equal(document.activeElement?.id, 'one', 'a hidden drawer was taken for the open dialog');
  drawer.remove();
});

test('B and Start are Escape for an open dialog when the machine has no Escape of its own', async () => {
  fired.length = 0;
  enabled = false;
  await render();
  const dialog = document.body.appendChild(document.createElement('div'));
  dialog.setAttribute('role', 'dialog');
  dialog.innerHTML = '<button id="close" type="button">Close</button>';
  const keys: string[] = [];
  dialog.addEventListener('keydown', (event) => { keys.push((event as KeyboardEvent).key); });
  // Each key comes back up: the brawler holds Start from Escape's keydown until its keyup, so a key that
  // never came up left the next fight's Start held (December 5, 2026 review).
  const ups: string[] = [];
  dialog.addEventListener('keyup', (event) => { ups.push((event as KeyboardEvent).key); });
  document.getElementById('close')!.focus();
  await tap(PAD.b);
  await tap(PAD.start);
  assert.deepEqual(keys, ['Escape', 'Escape']);
  assert.deepEqual(ups, ['Escape', 'Escape'], 'a pad\'s Escape went down and never came up');
  assert.deepEqual(fired, []);
  enabled = true;
  await render();
  await tap(PAD.b);
  assert.deepEqual(fired, ['escape'], 'the machine\'s own Escape did not fire');
  // The key goes first either way: what nothing took is the machine's.
  assert.equal(keys.length, 3, 'the machine\'s Escape skipped the key');
  dialog.remove();
});

test('B is the key first: whatever takes Escape on the way keeps it from the machine', async () => {
  fired.length = 0;
  enabled = true;
  await render();
  // A shelf with a row open, as the battle's shop had: Escape closes the row and says so, and B
  // used to leave the shop over the open row (November 23, 2026 review).
  const shelf = document.body.appendChild(document.createElement('div'));
  shelf.innerHTML = '<button id="row" type="button" aria-expanded="true">Thread</button>';
  let taken = 0;
  shelf.addEventListener('keydown', (event) => {
    if ((event as KeyboardEvent).key !== 'Escape') return;
    taken += 1;
    event.preventDefault();
    event.stopPropagation();
  });
  document.getElementById('row')!.focus();
  await tap(PAD.b);
  assert.equal(taken, 1, 'the shelf never saw the key');
  assert.deepEqual(fired, [], 'B left the shop with a row open');
  // A card over the mat, as a piece's was: a capturing listener on the document, so Start used to pause
  // the game and leave the card showing.
  const card = (event: KeyboardEvent) => { if (event.key === 'Escape') { taken += 1; event.preventDefault(); event.stopPropagation(); } };
  document.addEventListener('keydown', card, true);
  (document.activeElement as HTMLElement | null)?.blur();
  await tap(PAD.start);
  assert.equal(taken, 2, 'the card never saw the key');
  assert.deepEqual(fired, [], 'Start paused the game with a card open');
  document.removeEventListener('keydown', card, true);
  shelf.remove();
  await tap(PAD.b);
  assert.deepEqual(fired, ['escape'], 'with nothing in the way, the machine\'s Escape did not fire');
});

test('beside the keyboard\'s hook, as both machines mount it, B is one Escape and not two', async () => {
  fired.length = 0;
  enabled = true;
  await render(MachineWithKeys);
  (document.activeElement as HTMLElement | null)?.blur();
  await tap(PAD.b);
  await tap(PAD.start);
  assert.deepEqual(fired, ['escape', 'escape'], 'the keyboard\'s hook and the pad\'s fallback both fired, or neither did');
  // The keyboard itself, for the same handlers, still once.
  await act(async () => { document.body.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); });
  assert.deepEqual(fired, ['escape', 'escape', 'escape']);
  await render();
});

test('a button held as the machine mounts is held, not pressed: the A that chose a machine does not start it', async () => {
  // A machine chosen with A mounts in the same press, and that A used to count again as the new
  // machine's Start (November 23, 2026 review, found between the table and the battle).
  await act(async () => { root?.unmount(); });
  fired.length = 0;
  enabled = true;
  buttons[PAD.a].pressed = true;
  root = createRoot(document.body.appendChild(document.createElement('div')));
  await render();
  (document.activeElement as HTMLElement | null)?.blur();
  assert.equal(frames.length, 1, 'the machine did not start reading the pad already in use');
  await frame();
  await frame();
  assert.deepEqual(fired, [], 'the held A counted as a press on the new machine');
  buttons[PAD.a].pressed = false;
  await frame();
  await tap(PAD.a);
  assert.deepEqual(fired, ['primary'], 'let go and pressed again, A did not count');
});

test('unmounting stops the reading', async () => {
  await act(async () => { root?.unmount(); });
  root = null;
  assert.equal(frames.length, 0, 'a frame was still queued after the machine left');
});
