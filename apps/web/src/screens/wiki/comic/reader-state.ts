import type { Spread } from '../../../../../../content/wiki/types';

export type ReadingMode = 'read' | 'scroll';
/**
 * Whole spreads, or one page of a spread at a time. Not a preference of its
 * own: Scroll mode is always single pages, Read mode is spreads except on an
 * upright phone, where a spread would be too small to read.
 */
export type PageLayout = 'spread' | 'page';
export type Side = 'left' | 'right';
/** One stop in the reading sequence. `side` is set only for a split spread. */
export interface Stop { id: string; side?: Side }

/** Where the reader keeps its place, its bookmarks and the line it shows on arrival. Shared with the shelf and the wiki's issue guides. */
export const POSITION_KEY = 'ndg-reading-position';
export const BOOKMARKS_KEY = 'ndg-reader-bookmarks-v1';
/**
 * Which page of the saved spread the reader was on (November 12, 2026). An
 * upright phone and Scroll mode show one page at a time, but the place is
 * kept by spread, so putting the phone down on a right-hand page reopened
 * the book one page back. The side sits beside the place under a key of its
 * own, `{ id, side }`, and counts only while its id is the saved spread, so
 * everything that reads `POSITION_KEY` still reads a plain spread id.
 */
export const SIDE_KEY = 'ndg-reading-side';
/** The page each bookmark was made on, `{ [spread id]: side }`; the bookmarks themselves stay a list of ids. */
export const BOOKMARK_SIDES_KEY = 'ndg-reader-bookmark-sides-v1';
/**
 * A one-shot line for the reader to show when it next opens, written by the
 * page that sent the reader somewhere. Local storage, not session: a link
 * into the named reader window lands in another tab.
 */
export const ARRIVAL_NOTICE_KEY = 'ndg-reader-arrival-notice';
/** How long an arrival notice waits to be shown before it is stale. */
export const ARRIVAL_NOTICE_MS = 60_000;

/**
 * Leaving a place in the book for another. An issue guide's button always
 * opens the reader at that issue's first page, so the place the reader was
 * keeping joins the bookmarks first and the reader says so on arrival (creator,
 * September 27, 2026: "if the user was on chapter 6 and opens chapter 2
 * through the wiki, add a bookmark to where they were and give them a little
 * toast"). Nothing to keep when there is no place, when it is the page the
 * link lands on, or when it is front or back matter.
 */
export function keepPlace(spreads: Pick<Spread, 'id' | 'page' | 'pages'>[], saved: string | null, target: string, bookmarks: string[]): { bookmarks: string[]; notice: string } | null {
  if (!saved || saved === target) return null;
  const place = spreads.find(s => s.id === saved);
  if (!place) return null;
  return {
    bookmarks: bookmarks.includes(saved) ? bookmarks : [...bookmarks, saved],
    notice: `Your place, ${place.pages === 2 ? 'pages' : 'page'} ${pageLabel(place)}, is bookmarked.`,
  };
}

/** The arrival notice, if one was written recently; parsing only, the caller clears it. */
export function parseArrivalNotice(raw: string | null, now: number): string | null {
  try {
    const value = JSON.parse(raw || 'null');
    if (!value || typeof value.text !== 'string' || typeof value.at !== 'number') return null;
    return now - value.at <= ARRIVAL_NOTICE_MS ? value.text : null;
  } catch { return null; }
}

/**
 * The reader's own window and the tab it left (creator, September 30, 2026).
 * A reader that opens the book in a separate window stops turning pages and
 * says so, and Return here closes the window and carries on at the place the
 * window reached: picture in picture, for a comic.
 *
 * The two speak over one same-origin channel. The tab asks `return` (close,
 * and tell me where you are) or, after a reload, `where` (is the book still
 * in a window?). The reader window says `here` when it opens and when asked,
 * and `closing` with its place and bookmarks whenever it goes, asked or
 * closed by the reader. A tab holding the panel answers `here` with
 * `waiting`, and says `released` if it stops waiting without the book (it
 * left the reader, or closed). The window's own Return to website sends the
 * book `back` to a waiting tab and closes (creator, September 30, 2026). A
 * window this tab opened is also watched through its handle, which is the
 * only sure sign it closed: a `closing` from a window that is still open is
 * a page loading into it (a wiki citation turns the named window).
 */
export const READER_CHANNEL = 'ndg-reader-window';
/**
 * The spread a tab handed the book off at. Session storage: it belongs to the
 * tab, and a reload of the same page asks whether the window is still there.
 */
export const HANDOFF_KEY = 'ndg-reader-handoff';
/** How long the tab waits for the window to answer before it trusts the stored place. */
export const WINDOW_ANSWER_MS = 400;
/** How often the tab looks at its window's handle. */
export const WINDOW_POLL_MS = 250;

export type ReaderWindowMessage =
  | { type: 'where' }
  | { type: 'return' }
  | { type: 'waiting' }
  | { type: 'released' }
  | { type: 'here'; place: string }
  | { type: 'closing'; place: string; bookmarks: string[] }
  | { type: 'back'; place: string; bookmarks: string[] };

/** A message off the channel, or null for anything this reader does not speak. */
export function parseReaderWindowMessage(data: unknown): ReaderWindowMessage | null {
  if (!data || typeof data !== 'object') return null;
  const value = data as Record<string, unknown>;
  if (value.type === 'where' || value.type === 'return' || value.type === 'waiting' || value.type === 'released') return { type: value.type };
  if (typeof value.place !== 'string' || !value.place) return null;
  if (value.type === 'here') return { type: 'here', place: value.place };
  if ((value.type === 'closing' || value.type === 'back') && Array.isArray(value.bookmarks)) {
    return { type: value.type, place: value.place, bookmarks: value.bookmarks.filter((id): id is string => typeof id === 'string') };
  }
  return null;
}

/**
 * What the reader window does with a message: say its place to `where`, say
 * its place and close to `return`, and keep track of whether a tab is waiting
 * for the book, which is what its Return to website does with.
 */
export function windowAnswer(message: ReaderWindowMessage, place: string, bookmarks: string[]): { reply?: ReaderWindowMessage; close?: boolean; waitedOn?: boolean } | null {
  if (message.type === 'where') return { reply: { type: 'here', place } };
  if (message.type === 'return') return { reply: { type: 'closing', place, bookmarks }, close: true };
  if (message.type === 'waiting') return { waitedOn: true };
  if (message.type === 'released') return { waitedOn: false };
  return null;
}

/**
 * What the tab does with a message while the book is away. `here` keeps the
 * panel (it answers the question after a reload) and the tab says it is
 * waiting. `back` is the window's Return to website: the book comes back. A
 * `closing` brings it back unless the tab holds the window's handle and the
 * handle says it is still open (a page loading into it); asked to return,
 * any `closing` will do.
 */
export function tabHears(message: ReaderWindowMessage, tab: { handle: 'none' | 'open' | 'closed'; returning: boolean }): 'stay' | 'resume' | null {
  if (message.type === 'here') return 'stay';
  if (message.type === 'back') return 'resume';
  if (message.type !== 'closing') return null;
  return tab.returning || tab.handle !== 'open' ? 'resume' : null;
}

/** A reload shows the panel again only on the page that handed off; a new destination reads here. */
export function resumesHandOff(handedOffAt: string | null, requested: string | null): boolean {
  return !!handedOffAt && handedOffAt === requested;
}

/** Where the tab carries on: the window's last word, else the stored place, else where it stopped. */
export function returnPlace(spreads: Pick<Spread, 'id'>[], told: string | undefined, stored: string | null, here: string): string {
  return [told, stored].find((id): id is string => !!id && spreads.some(s => s.id === id)) ?? here;
}

/** The bookmarks on return: nothing either reader kept is lost, even with storage blocked. */
export function mergeBookmarks(here: string[], there: string[], spreads: Pick<Spread, 'id'>[]): string[] {
  return parseBookmarks(JSON.stringify([...here, ...there]), spreads);
}

const isSide = (value: unknown): value is Side => value === 'left' || value === 'right';

/**
 * A bookmark opened from outside the reader (the wiki's Saved tab, November
 * 14, 2026) says which page it was made on in its history entry, so an
 * upright phone opens on that page and not on the left by rule. The reader's
 * own keys are not written to say it.
 *
 * The word is for the arrival only. It names its spread, so it never sides a
 * different one, and the reader drops it from the entry at the first turn
 * (`withoutArrival`): the entry outlives a reload, and a reload after turning
 * to the other page must come back to the page last read, not the bookmark's.
 */
export const bookmarkArrival = (id: string, side: Side | undefined) => (side ? { bookmark: { id, side } } : undefined);
export function arrivalSide(state: unknown, id: string): Side | undefined {
  const word = state && typeof state === 'object' ? (state as { bookmark?: unknown }).bookmark : undefined;
  if (!word || typeof word !== 'object') return undefined;
  const { id: named, side } = word as { id?: unknown; side?: unknown };
  return named === id && isSide(side) ? side : undefined;
}
/** The entry's state for a turn: everything it carried but the bookmark's word. */
export function withoutArrival(state: unknown): unknown {
  if (!state || typeof state !== 'object' || !('bookmark' in state)) return state;
  const { bookmark: _spent, ...rest } = state as Record<string, unknown>;
  return Object.keys(rest).length ? rest : null;
}

/** The remembered side, if it was kept for this spread. */
export function parseSide(raw: string | null, id: string): Side | undefined {
  try {
    const value = JSON.parse(raw || 'null');
    return value && value.id === id && isSide(value.side) ? value.side : undefined;
  } catch { return undefined; }
}
export const formatSide = (id: string, side: Side) => JSON.stringify({ id, side });

/** The sides bookmarks were made on, read leniently. */
export function parseBookmarkSides(raw: string | null): Record<string, Side> {
  try {
    const value: unknown = JSON.parse(raw || '{}');
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, Side] => isSide(entry[1])));
  } catch { return {}; }
}

/**
 * Where a remembered side lands in the sequence being read: the side itself
 * where the spread is split into pages, the left page when none was kept,
 * and nothing where the spread shows whole.
 */
export function sideIn(sequence: Stop[], id: string, remembered: Side | undefined): Side | undefined {
  return sequence.some(stop => stop.id === id && stop.side) ? remembered ?? 'left' : undefined;
}

/**
 * Pages the book no longer has, and the page that took each one's place.
 * The November 11, 2026 book retired three spreads (081 and 089 were cut,
 * 108's divider became the left page of 096) and left the four back pages
 * after the end of the volume without a drawing, so a place, a bookmark or a
 * shared link that named one of them opened on page one. Each now opens on
 * the page that followed it in the old reading order, or, for the back
 * pages, the end of the volume. An id the book has wins over this map, so a
 * back page that is drawn again is itself. 107, the last spread, was nixed
 * on November 13, 2026 and opens on the spread before it.
 *
 * His final pages of December 6, 2026 read a chapter at a time: the volume's
 * own front (its cover, the two leaves, the title spread 001) opens chapter 1's
 * cover now, and each spread the drop left out opens on the spread that came
 * before it in the old reading order.
 */
export const RETIRED_PAGES: Readonly<Record<string, string>> = {
  'v1-cover': 'v1-c1-cover',
  'v1-fm01': 'v1-c1-cover',
  'v1-fm02': 'v1-c1-cover',
  'v1-001': 'v1-c1-cover',
  'v1-083': 'v1-137',
  'v1-101': 'v1-100',
  'v1-123': 'v1-054',
  'v1-125': 'v1-057',
  'v1-131': 'v1-072',
  'v1-136': 'v1-079',
  'v1-081': 'v1-082',
  'v1-089': 'v1-090',
  'v1-107': 'v1-106',
  'v1-108': 'v1-096',
  'v1-bm02': 'v1-bm00',
  'v1-bm03': 'v1-bm00',
  'v1-bm04': 'v1-bm00',
  'v1-bm05': 'v1-bm00',
};

/** The id as the book has it now: itself, the page that replaced it, or undefined. */
export function currentPageId(pages: Pick<Spread, "id">[], id: string | null | undefined): string | undefined {
  if (!id) return undefined;
  if (pages.some(page => page.id === id)) return id;
  const replacement = RETIRED_PAGES[id];
  return replacement && pages.some(page => page.id === replacement) ? replacement : undefined;
}

export function resolveSpread(spreads: Pick<Spread, "id">[], requested: string | null, saved: string | null): string {
  return currentPageId(spreads, requested) || currentPageId(spreads, saved) || spreads[0]?.id || '';
}

export function parseBookmarks(raw: string | null, spreads: Pick<Spread, "id">[]): string[] {
  try {
    const value: unknown = JSON.parse(raw || '[]');
    if (!Array.isArray(value)) return [];
    return [...new Set(value.map(id => typeof id === 'string' ? currentPageId(spreads, id) : undefined).filter((id): id is string => !!id))];
  } catch { return []; }
}

/**
 * Reading preferences. Mode only.
 *
 * There is no background choice: the artwork is the light thing on the page
 * and everything around it stays dark, so a light or paper surround only made
 * the reader glare. A `theme` in older saved preferences is ignored, and so is
 * the `layout` the reader saved while single pages were a second switch: the
 * layout now follows the mode (see PageLayout).
 */
export function parsePreferences(raw: string | null): { mode: ReadingMode } {
  try {
    const value = JSON.parse(raw || '{}');
    return { mode: value?.mode === 'scroll' ? 'scroll' : 'read' };
  } catch { return { mode: 'read' }; }
}

/**
 * The page label every reader touchpoint prints, and the wiki cites: "79–80"
 * for a two-page spread, or the one page showing when a side is given.
 */
export function pageLabel(spread: Pick<Spread, 'page' | 'pages'>, side?: Side): string {
  if (spread.pages === 2 && !side) return `${spread.page}–${spread.page + 1}`;
  return `${spread.page + (side === 'right' ? 1 : 0)}`;
}

/** The layout a mode reads in. Only Read mode on an upright screen is a judgment call. */
export function layoutFor(mode: ReadingMode, upright: boolean): PageLayout {
  return mode === 'scroll' || upright ? 'page' : 'spread';
}

/**
 * A landscape composition is two facing pages; a portrait page (the cover,
 * the author page, the copyright page) is one. The book is drawn as whole
 * spreads and there is one set of images. Page layout shows each half of a
 * spread on its own, split at the exact centre, the same rule the CMS uses
 * for its reversible split. Art that crosses the gutter is cut where the
 * gutter would be, as it is in print.
 */
export function splitsIntoPages(page: { width: number; height: number }): boolean {
  return page.width > page.height * 1.2;
}

/** The stops the reader turns through, in order. */
export function readingSequence(pages: { id: string; width: number; height: number }[], layout: PageLayout): Stop[] {
  return pages.flatMap((page): Stop[] =>
    layout === 'page' && splitsIntoPages(page)
      ? [{ id: page.id, side: 'left' }, { id: page.id, side: 'right' }]
      : [{ id: page.id }]
  );
}

/** The stop `delta` turns away from `current`, or undefined at either end. */
export function stepFrom(sequence: Stop[], current: Stop, delta: number): Stop | undefined {
  const index = sequence.findIndex(stop => stop.id === current.id && (stop.side ?? 'left') === (current.side ?? 'left'));
  if (index === -1) return undefined;
  return sequence[index + delta];
}

/** Where a jump to a spread lands: the near side when arriving from behind, else the left. */
export function landingSide(sequence: Stop[], id: string, from?: Stop): Side | undefined {
  const stops = sequence.filter(stop => stop.id === id);
  if (!stops.length || !stops[0].side) return undefined;
  if (!from) return 'left';
  const target = sequence.findIndex(stop => stop.id === id);
  const origin = sequence.findIndex(stop => stop.id === from.id && (stop.side ?? 'left') === (from.side ?? 'left'));
  return origin > target ? 'right' : 'left';
}

// Follow the top of the reading area. A phone can show several whole spreads;
// choosing its center would advance the saved place merely by switching modes.
export function visibleRow<Row extends { top: number; bottom: number }>(rows: Row[], viewportHeight: number): Row | undefined {
  const center = Math.min(80, viewportHeight / 4);
  return rows.filter(row => row.bottom > 0 && row.top < viewportHeight)
    .sort((a, b) => {
      const distance = (row: Row) => Math.max(row.top - center, center - row.bottom, 0);
      return distance(a) - distance(b);
    })[0];
}
export function visibleSpread(rows: { id: string; top: number; bottom: number }[], viewportHeight: number): string | undefined {
  return visibleRow(rows, viewportHeight)?.id;
}

/**
 * What a tap on the stage does, on touch or a pen. The top opens the toolbar.
 * In Read mode the art hides the filmstrip or brings it back; the blank margin
 * does nothing, so a tap aimed at an arrow that lands beside the page moves
 * nothing. A tap that closes the open toolbar does only that. A mouse has
 * Space and the toolbar's hover, and its click is how it focuses the stage,
 * so it gets neither. Scroll mode keeps its taps for scrolling: a touch that
 * stops a fling would otherwise toggle the filmstrip.
 */
export function stageTap(tap: { pointerType: string; mode: ReadingMode; inToolbarZone: boolean; onArt: boolean; toolbarOpen: boolean }): 'toolbar' | 'filmstrip' | null {
  if (tap.pointerType === 'mouse') return null;
  if (tap.inToolbarZone) return 'toolbar';
  if (tap.toolbarOpen) return null;
  return tap.mode === 'read' && tap.onArt ? 'filmstrip' : null;
}

export function fitSpread(width: number, height: number, availableWidth: number, availableHeight: number) {
  const scale = Math.min(availableWidth / width, availableHeight / height);
  return { width: Math.max(1, width * scale), height: Math.max(1, height * scale) };
}
