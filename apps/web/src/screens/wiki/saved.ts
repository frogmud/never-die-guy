/**
 * Saved articles (November 14, 2026): the wiki's counterpart to the reader's
 * bookmarks, kept the way those are. A list of article routes in this
 * browser's local storage under its own versioned key, oldest first, read
 * leniently and checked against the articles this build has, so a route that
 * left the wiki drops out and nothing else is touched. The reader's own keys
 * (`reader-state.ts`) are not read for writing here and never rewritten.
 *
 * Saving is something the reader does on purpose. Nothing here records what
 * was merely opened: there is no history.
 *
 * NEVER DIE GUY
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { WIKI_MOVED } from './moved';

export const SAVED_ARTICLES_KEY = 'ndg-wiki-saved-v1';
/** The index's Saved tab: `/wiki/saved`. No category carries this slug. */
export { SAVED_SLUG, SAVED_PATH } from '../../data/saved-path';

/**
 * The stored list: known routes only, each once, in the order they were
 * saved. An article saved under a route that has since moved (`WIKI_MOVED`)
 * is read as the live one, so a rename does not drop it from the list
 * (November 21, 2026 review, W3).
 */
export function parseSaved(raw: string | null, known: ReadonlySet<string>): string[] {
  try {
    const value: unknown = JSON.parse(raw || '[]');
    if (!Array.isArray(value)) return [];
    return [...new Set(value.filter((route): route is string => typeof route === 'string').map(route => WIKI_MOVED[route] ?? route).filter(route => known.has(route)))];
  } catch { return []; }
}

/** Save an article, or take it back out. A new save goes last. */
export const toggleSaved = (saved: string[], route: string): string[] =>
  saved.includes(route) ? saved.filter(each => each !== route) : [...saved, route];

/** The stored list, or null when storage cannot be read at all. */
const read = (known: ReadonlySet<string>): string[] | null => {
  try { return parseSaved(localStorage.getItem(SAVED_ARTICLES_KEY), known); } catch { return null; }
};

/**
 * The saved list and its switch, shared by an article's Save button and the
 * index's Saved tab, and kept in step with other tabs.
 *
 * With storage blocked or full a save lasts as long as the page, as the
 * game's switches do. Once a read or a write has failed the list in memory is
 * the truth: reading storage again would hand back the list from before the
 * failed write, so Saved could not be switched off and a second save would
 * drop the first.
 */
export function useSavedArticles(known: ReadonlySet<string>): { saved: string[]; toggle: (route: string) => void } {
  const [saved, setSaved] = useState(() => read(known) ?? []);
  const held = useRef(saved);
  const blocked = useRef(false);
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (blocked.current || (event.key !== SAVED_ARTICLES_KEY && event.key !== null)) return;
      const next = read(known);
      if (next) { held.current = next; setSaved(next); }
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [known]);
  const toggle = useCallback((route: string) => {
    // Read again before writing: another tab may have saved something since.
    const stored = blocked.current ? null : read(known);
    if (!stored) blocked.current = true;
    const next = toggleSaved(stored ?? held.current, route);
    try { localStorage.setItem(SAVED_ARTICLES_KEY, JSON.stringify(next)); } catch { blocked.current = true; }
    held.current = next;
    setSaved(next);
  }, [known]);
  return { saved, toggle };
}
