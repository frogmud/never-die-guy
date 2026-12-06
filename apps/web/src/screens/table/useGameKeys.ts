/**
 * Keyboard for the machine. Space and Enter do the obvious thing for the
 * phase; B banks, R presses, the arrows are the machine's where it takes
 * them (the table takes neither), Escape pauses. A focused button keeps Space and Enter so
 * nothing fires twice, and a held key fires once: auto-repeat would chain a
 * roll straight into a press.
 *
 * NEVER DIE GUY
 */

import { useEffect } from 'react';

export interface GameKeyHandlers {
  onPrimary?: () => void;
  onBank?: () => void;
  onPress?: () => void;
  onEscape?: () => void;
  onLeft?: () => void;
  onRight?: () => void;
}

function typingSomewhere(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
}

export function useGameKeys(handlers: GameKeyHandlers, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (typingSomewhere(event.target)) return;
      const fire = (fn?: () => void) => { if (fn) { event.preventDefault(); fn(); } };
      switch (event.key) {
        case ' ':
        case 'Enter':
          // A focused control keeps its own Enter and Space: a button's press,
          // a link's navigation (the shell's nav and the skip link sit beside
          // the game and a prevented Enter used to cancel the move; G1,
          // October 17, 2026), a field, a summary.
          if (document.activeElement?.closest('a, button, [role="button"], input, select, textarea, summary')) return;
          fire(handlers.onPrimary);
          return;
        case 'b':
        case 'B':
          fire(handlers.onBank);
          return;
        case 'r':
        case 'R':
          fire(handlers.onPress);
          return;
        case 'ArrowLeft':
          fire(handlers.onLeft);
          return;
        case 'ArrowRight':
          fire(handlers.onRight);
          return;
        case 'Escape':
          // Taken like the others, so a pad's B (useGamepad sends the key)
          // knows the machine heard it and does not fire it again.
          fire(handlers.onEscape);
          return;
        default:
          return;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handlers, enabled]);
}
