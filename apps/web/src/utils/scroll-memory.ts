/**
 * Where the reader was on each page of this tab's history.
 *
 * The window is what scrolls, and every route used to land at the top, Back
 * and Forward included: open an article from halfway down the index, press
 * Back, and the index was at its top (P12, second review); tap a citation
 * mark, press Back, and the article was at its top instead of the sentence
 * (November 12, 2026). The browser's own restoration cannot be relied on
 * here, since a route's chunk and its pictures arrive after the history
 * entry does, so the app keeps the positions itself: one number per history
 * entry, held in memory and written to session storage when the page hides,
 * so a reload comes back to its place too.
 *
 * NEVER DIE GUY
 */

const STORAGE_KEY = 'ndg-scroll-memory';
/** The entries kept. A tab's history is rarely this long; the oldest go first. */
const LIMIT = 60;

export type Place = { key: string; pathname: string; search: string; hash: string };

/**
 * One history entry. The router gives every entry it makes a key of its own,
 * and that key is the whole name: the address can change under an entry (an
 * open picture writes `?art=` into it without making a new one) and the place
 * has to hold. Only a first entry has no key of its own (`default`), so there
 * the path and the hash ride along, never the search: the index's `?q=` and
 * the lightbox's `?art=` are written into the entry outside the router, so
 * the router's location kept the search it mounted with while Back and a
 * reload read the one in the address, and the first page of a tab lost its
 * place (November 21, 2026 review, W1).
 */
export const entryKey = (place: Place) => place.key === 'default' ? `default:${place.pathname}${place.hash}` : place.key;

/**
 * What an arrival does to the scroll: back to a remembered place, to the top,
 * or nothing. Back or Forward to another page with nothing remembered lands
 * at the top, as every page did before: left alone, the window would keep the
 * scroll of the page it came from.
 */
export function arrival(type: 'POP' | 'PUSH' | 'REPLACE', saved: number | undefined, pathChanged: boolean): { restore: number } | 'top' | null {
  if (type === 'POP' && saved !== undefined) return { restore: saved };
  return pathChanged ? 'top' : null;
}

/** Where an arrival leaves the window: the top, the remembered place, or wherever it already was. */
export const landedAt = (act: ReturnType<typeof arrival>, y: number) => act === 'top' ? 0 : act ? act.restore : y;

/** The stored map, read leniently: anything that is not a list of [key, number] pairs is no memory. */
export function parseMemory(raw: string | null): Map<string, number> {
  try {
    const value: unknown = JSON.parse(raw || '[]');
    if (!Array.isArray(value)) return new Map();
    return new Map(value.filter((pair): pair is [string, number] =>
      Array.isArray(pair) && typeof pair[0] === 'string' && typeof pair[1] === 'number' && Number.isFinite(pair[1])).slice(-LIMIT));
  } catch { return new Map(); }
}

/**
 * The memory as this page load should see it. A first entry is named by its
 * address (`default:/wiki`), and the session outlives a visit: leave the site
 * in this tab and come back by a typed address or an outside link, and the
 * address would restore the old scroll (N1, November 13, 2026 review). Only a
 * reload or a move through history comes back to a place, so on any other
 * load the address-named entries are forgotten. Entries named by the
 * router's own keys are unique to their history entry and stay.
 */
export function forLoad(map: Map<string, number>, navigation: string | undefined): Map<string, number> {
  if (navigation === 'reload' || navigation === 'back_forward') return map;
  for (const key of [...map.keys()]) if (key.startsWith('default:')) map.delete(key);
  return map;
}

function navigationType(): string | undefined {
  try { return (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type; } catch { return undefined; }
}

let memory: Map<string, number> | null = null;
function load(): Map<string, number> {
  if (!memory) {
    try { memory = parseMemory(sessionStorage.getItem(STORAGE_KEY)); } catch { memory = new Map(); }
    memory = forLoad(memory, navigationType());
  }
  return memory;
}

export function rememberScroll(place: Place, y: number): void {
  const map = load();
  const key = entryKey(place);
  // Re-inserted, so the map's order is the order of last use.
  map.delete(key);
  map.set(key, Math.max(0, Math.round(y)));
  if (map.size > LIMIT) map.delete(map.keys().next().value!);
}

/**
 * A REPLACE takes an entry over: the browser's entry is the same, the
 * router's key is new, and the old key will never be asked for again. The
 * reader's page turns are each one of these (November 17, 2026), and filing
 * an entry per turn under a dead key pushed the article's and the index's
 * places out of the memory after sixty turns, so Back from a long read landed
 * at the top. On the same page the place moves to the new key; another page
 * (a link out of the citation sheet) starts over, as `arrival` lands it.
 */
export function replaceScrollEntry(from: Place, to: Place, samePage: boolean): void {
  const map = load();
  const old = map.get(entryKey(from));
  map.delete(entryKey(from));
  if (samePage && old !== undefined) rememberScroll(to, old);
}

export function recallScroll(place: Place): number | undefined {
  return load().get(entryKey(place));
}

/** True when a place has a remembered position, so a page leaves the arrival to the memory. */
export const hasScrollMemory = (place: Place) => recallScroll(place) !== undefined;

/**
 * File where an entry landed, if it never scrolled. Only a scroll is
 * remembered, so a page read without one (a citation in an article's first
 * screen, the index left at its top) had no place, and Back to it kept the
 * scroll of the page it came from. Called as the entry is left.
 */
export function rememberUnscrolled(place: Place, y: number): void {
  if (!hasScrollMemory(place)) rememberScroll(place, y);
}

export function persistScrollMemory(): void {
  try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...load()])); } catch { /* storage blocked: the memory lasts as long as the page */ }
}

/** For tests: forget everything, storage included. */
export function resetScrollMemory(): void {
  memory = new Map();
  try { sessionStorage.removeItem(STORAGE_KEY); } catch {}
}
