/**
 * A controller for the machine, beside the keyboard (useGameKeys) and over
 * the same handlers. On a standard pad: A does the obvious thing for the
 * phase, and presses when the phase has no obvious thing; X banks, B and
 * Start are Escape, and the d-pad's left and right are the machine's where
 * it takes them (the table takes neither). Y has no job: only the battle
 * traded, and it left the repository on December 5, 2026.
 *
 * A pad has no Tab key, so the d-pad also walks the focus through the
 * controls on screen, and A on a focused control presses that control, as
 * Enter does on a keyboard. That part runs whether or not the machine is
 * taking keys, which is what makes a pause menu or the start screen's
 * settings reachable from a pad.
 *
 * A button fires once per press, as a held key does: the pad is read once a
 * frame and only a button that was up on the frame before counts. Nothing is
 * read until a pad connects, and the browser reports none until one of its
 * buttons is pressed.
 *
 * The same mapping is the input of the console build (November 21, 2026;
 * docs/handoff/2026-11-21-three-builds.md).
 *
 * NEVER DIE GUY
 */

import { useEffect, useRef } from 'react';
import type { GameKeyHandlers } from './useGameKeys';

/** The standard mapping's button numbers (the W3C Gamepad spec's layout). */
export const PAD = { a: 0, b: 1, x: 2, y: 3, start: 9, up: 12, down: 13, left: 14, right: 15 } as const;

/** What Enter and Space leave alone on a keyboard, and what A presses on a pad. */
const CONTROL = 'a, button, [role="button"], input, select, textarea, summary';
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

/** The buttons that went down since the frame before. `held` is updated in place. */
export function newPresses(held: boolean[], buttons: readonly { pressed: boolean }[]): number[] {
  const down: number[] = [];
  for (let i = 0; i < buttons.length; i += 1) {
    const pressed = buttons[i].pressed;
    if (pressed && !held[i]) down.push(i);
    held[i] = pressed;
  }
  held.length = buttons.length;
  return down;
}

const HIDDEN = '[hidden], [inert], [aria-hidden="true"]';

/**
 * The controls a pad can reach: an open dialog's or menu's alone, else the
 * page's. A closed drawer stays in the page, hidden, with its dialog role
 * (the phone's navigation is one), so only a layer that is showing counts.
 */
function reachable(doc: Document): HTMLElement[] {
  const layers = [...doc.querySelectorAll<HTMLElement>('[role="dialog"], [role="menu"]')].filter((el) => !el.closest(HIDDEN));
  const scope: ParentNode = layers.length ? layers[layers.length - 1] : doc;
  return [...scope.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => !el.closest(HIDDEN));
}

/**
 * Escape, as a key: it goes to the focused control, as a keyboard's does, and
 * whatever stands between that control and the machine takes it first and
 * says so (the shop's open row, a piece's card, the start screen's settings,
 * the phone's menu close themselves). A machine that is taking keys hears it
 * through useGameKeys, the way it hears the keyboard's. Resolves true when
 * something took the key.
 *
 * The key is let go again at once, as a press is: a listener that keeps its
 * own held keys (the brawler holds Start from Escape's keydown until its
 * keyup) would otherwise hold it for good, and the pad's own Start could no
 * longer pause the next fight (December 5, 2026 review).
 */
function sendEscape(doc: Document): boolean {
  const view = doc.defaultView;
  if (!view) return false;
  const target = doc.activeElement ?? doc.body;
  const init = { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true };
  const event = new view.KeyboardEvent('keydown', init);
  target.dispatchEvent(event);
  // The keyup goes where the keydown went, even if that press moved the focus.
  target.dispatchEvent(new view.KeyboardEvent('keyup', init));
  return event.defaultPrevented;
}

/** Move the focus one control on or back, wrapping at either end. */
export function stepFocus(doc: Document, by: 1 | -1): void {
  const controls = reachable(doc);
  if (!controls.length) return;
  const at = controls.indexOf(doc.activeElement as HTMLElement);
  const next = at === -1 ? (by === 1 ? 0 : controls.length - 1) : (at + by + controls.length) % controls.length;
  controls[next].focus();
}

/** One button's press. Handlers are the machine's and are consulted only while it takes keys. */
export function pressButton(button: number, handlers: GameKeyHandlers, enabled: boolean, doc: Document): void {
  const game = enabled ? handlers : {};
  switch (button) {
    case PAD.a: {
      const focused = doc.activeElement?.closest<HTMLElement>(CONTROL);
      if (focused) focused.click();
      else (game.onPrimary ?? game.onPress)?.();
      return;
    }
    case PAD.x:
      game.onBank?.();
      return;
    case PAD.b:
    case PAD.start:
      // The key first, so B closes whatever is open and takes Escape before
      // it pauses, as the keyboard's Escape does (November 23, 2026 review).
      // The machine's own Escape is the fallback for a key nothing took.
      if (sendEscape(doc)) return;
      game.onEscape?.();
      return;
    case PAD.left:
      if (game.onLeft) game.onLeft();
      else stepFocus(doc, -1);
      return;
    case PAD.right:
      if (game.onRight) game.onRight();
      else stepFocus(doc, 1);
      return;
    case PAD.up:
      stepFocus(doc, -1);
      return;
    case PAD.down:
      stepFocus(doc, 1);
      return;
    default:
      return;
  }
}

export function useGamepad(handlers: GameKeyHandlers, enabled: boolean) {
  // The loop outlives a render, so it reads the latest handlers from a ref
  // and is not torn down and restarted each time they change.
  const latest = useRef({ handlers, enabled });
  latest.current = { handlers, enabled };

  useEffect(() => {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;
    const held = new Map<number, boolean[]>();
    // A button that is down as the machine mounts was pressed for the screen
    // before, so it is held already and counts only once it is let go and
    // pressed again (November 23, 2026 review: an A that chose a machine
    // used to start it too).
    for (const pad of navigator.getGamepads()) {
      if (pad?.connected) held.set(pad.index, pad.buttons.map((button) => button.pressed));
    }
    let frame = 0;

    const read = () => {
      frame = 0;
      let any = false;
      for (const pad of navigator.getGamepads()) {
        if (!pad || !pad.connected) continue;
        any = true;
        let state = held.get(pad.index);
        if (!state) held.set(pad.index, (state = []));
        for (const button of newPresses(state, pad.buttons)) {
          pressButton(button, latest.current.handlers, latest.current.enabled, document);
        }
      }
      // No pad, no loop: the next connection starts it again.
      if (any) frame = window.requestAnimationFrame(read);
    };
    const start = () => { if (!frame) frame = window.requestAnimationFrame(read); };
    const drop = (event: Event) => { held.delete((event as GamepadEvent).gamepad?.index); };

    window.addEventListener('gamepadconnected', start);
    window.addEventListener('gamepaddisconnected', drop);
    // A pad that was already in use when the machine mounted has no event to send.
    if ([...navigator.getGamepads()].some((pad) => pad?.connected)) start();
    return () => {
      window.removeEventListener('gamepadconnected', start);
      window.removeEventListener('gamepaddisconnected', drop);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);
}
