/**
 * A detour at /play: something open over the lead who stands ready, or over a
 * fight. The shop, the phone's menu and the pause are detours of the
 * brawler's own screen; the dice table is one too, with an address of its own
 * (/play/table).
 *
 * Each one that opens in place has a history entry of its own, as the wiki's
 * sheets have (citations.ts), so the browser's Back closes the detour and
 * leaves Play where it was (the creator's Play route requirements, December
 * 4, 2026: "Browser Back closes the current detour"). The entry is /play's
 * own, one step on, with a mark; closing a detour by its own button closes it
 * and steps back off that entry (PlayScreen.tsx).
 *
 * Nothing here is kept: the entry's state lasts as long as the tab's history.
 *
 * NEVER DIE GUY
 */
import { stepEntry } from '../../utils/installed';

export type Detour = 'shop' | 'menu' | 'pause';

/** The state of a detour's entry: the entry showing, one step on, marked. */
export function detourEntry(state: unknown): Record<string, unknown> {
  return { ...stepEntry(state), playDetour: true };
}
export const isDetourEntry = (state: unknown) => !!state && typeof state === 'object' && (state as { playDetour?: unknown }).playDetour === true;

/** Take an entry for a detour that is opening, unless the entry showing is one already. */
export function pushDetour(): void {
  if (isDetourEntry(window.history.state)) return;
  try { window.history.pushState(detourEntry(window.history.state), ''); } catch { /* no entry: the detour's own button still closes it */ }
}

/**
 * What ready comes back to: the action a detour was opened from, so the
 * focus returns to it as the detour closes. The shop closes in place and
 * leaves its note here. The dice table is another route, so the screen that
 * opened it is gone by the time it closes: Roll dice marks Play's own history
 * entry before it leaves (OPENED_TABLE), and whatever returns to that entry,
 * Done or the browser's Back, finds the mark, which PlayScreen turns into the
 * same note and wipes from the entry. A page that opens /play/table straight
 * marks nothing, and ready opens with its focus on Head out, as on any
 * arrival. Ready reads the note as its controls mount and lets it go.
 */
let opener: 'dice' | 'shop' | null = null;
export const noteOpener = (which: 'dice' | 'shop') => { opener = which; };
export const peekOpener = () => opener;
export const clearOpener = () => { opener = null; };

/** The router's state on Play's entry while the table is open over it. */
export const OPENED_TABLE = { openedTable: true } as const;
export const openedTable = (state: unknown) => !!state && typeof state === 'object' && (state as { openedTable?: unknown }).openedTable === true;

/** The router's state on the table's entry when Roll dice opened it: Done then steps back to the entry it came from. */
export const FROM_PLAY = { fromPlay: true } as const;
export const cameFromPlay = (state: unknown) => !!state && typeof state === 'object' && (state as { fromPlay?: unknown }).fromPlay === true;
