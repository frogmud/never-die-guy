/**
 * Recent searches (creator, November 21, 2026): the last few words handed to
 * the wiki's search, newest first, in this browser's local storage under
 * their own versioned key. Kept so the Search popover can offer them again
 * when it opens empty. A search is recorded when it is sent (Enter, View all
 * results, the phone's field) or when one of its results is opened; typing
 * alone records nothing, and nothing records which articles were read.
 *
 * Read leniently: a broken or foreign value reads as no recents, and blocked
 * storage leaves the popover with its suggestions only.
 *
 * NEVER DIE GUY
 */

export const RECENT_SEARCHES_KEY = 'ndg-search-recent-v1';
export const RECENT_SEARCHES_MAX = 5;

/** The stored list: strings of two characters or more, each once, newest first. */
export function parseRecents(raw: string | null): string[] {
  try {
    const value: unknown = JSON.parse(raw || '[]');
    if (!Array.isArray(value)) return [];
    return dedupe(value.filter((each): each is string => typeof each === 'string').map((each) => each.trim()).filter((each) => each.length >= 2));
  } catch {
    return [];
  }
}

/** Put a search at the front; the same words in another case replace the older ones. */
export function withRecent(recents: readonly string[], query: string): string[] {
  const words = query.trim();
  if (words.length < 2) return [...recents];
  return dedupe([words, ...recents]);
}

function dedupe(list: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const each of list) {
    const key = each.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(each);
    if (out.length === RECENT_SEARCHES_MAX) break;
  }
  return out;
}

export function readRecents(): string[] {
  try { return parseRecents(localStorage.getItem(RECENT_SEARCHES_KEY)); } catch { return []; }
}

/** Record a search and hand back the new list. Blocked storage keeps the list for this page only. */
export function recordRecent(query: string): string[] {
  const next = withRecent(readRecents(), query);
  try { localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next)); } catch { /* the list lives as long as the page */ }
  return next;
}

export function clearRecents(): void {
  try { localStorage.removeItem(RECENT_SEARCHES_KEY); } catch { /* nothing stored to clear */ }
}
