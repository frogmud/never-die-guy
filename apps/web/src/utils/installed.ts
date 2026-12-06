/**
 * Whether the site is installed: opened from the home screen or the dock, with
 * no browser bar around it. One answer for the whole app.
 *
 * It is read once, before paint, by the script in index.html, the way the text
 * size is: the script puts `installed` on the root, and everything else asks
 * the root. So the first frame already wears the installed layout, CSS can
 * read the same word, and a tab that becomes a window halfway through a visit
 * keeps the layout it opened with until the next open.
 *
 * `detectInstalled` is the rule the script applies, kept here so installed.test.ts
 * can hold the two together: the display mode an installed site reports, or
 * Safari's own word for a page opened from the home screen.
 *
 * In a browser tab nothing here is true and nothing changes. The download and
 * the iPhone game (src/standalone/, offline.html) carry no such script, so
 * they never wear this layout.
 *
 * NEVER DIE GUY
 */

/** The class on the root while the site is installed. */
export const INSTALLED_CLASS = 'installed';

interface InstallWindow {
  matchMedia?: (query: string) => { matches: boolean };
  navigator?: { standalone?: unknown };
}

/** The rule: the window's own display mode, or Safari's `navigator.standalone`. */
export function detectInstalled(win: InstallWindow): boolean {
  try {
    if (win.matchMedia?.('(display-mode: standalone)').matches) return true;
  } catch { /* no media queries: not installed */ }
  return win.navigator?.standalone === true;
}

/** Whether this page opened installed. */
export function isInstalled(): boolean {
  return typeof document !== 'undefined' && document.documentElement.classList.contains(INSTALLED_CLASS);
}

/**
 * Whether the history has somewhere to go back to. The router numbers its
 * entries (`idx`), and the sheets that push an entry of their own carry the
 * number on (citations.ts), so anything above the first entry has a way back.
 * An installed window has no browser button, so its chrome asks this.
 */
export function canGoBack(state: unknown): boolean {
  const idx = state && typeof state === 'object' ? (state as { idx?: unknown }).idx : undefined;
  return typeof idx === 'number' && idx > 0;
}

/**
 * The state of an entry pushed outside the router, one step on from the entry
 * showing: the same state with the router's number carried on, so Back still
 * knows where it stands (canGoBack) and the router's next entry counts from
 * the right place. A state the router did not write steps to nothing.
 */
export function stepEntry(state: unknown): Record<string, unknown> {
  const base = state && typeof state === 'object' ? state as Record<string, unknown> : {};
  return { ...base, ...(typeof base.idx === 'number' ? { idx: base.idx + 1 } : {}) };
}

/**
 * The word the Search tab hands the Diepedia: open on the search. It rides in
 * the history entry, so the address stays the index's own.
 */
export const SEARCH_ENTRY = { search: true } as const;
export const isSearchEntry = (state: unknown) => Boolean(state && typeof state === 'object' && (state as { search?: unknown }).search === true);

/** The class on the root while the installed layout's bars are away. */
export const CHROME_AWAY_CLASS = 'chrome-away';
/** How long a bar takes to leave or return, and a dragged page to come to rest. */
export const GLIDE_MS = 200;

/**
 * Whether the bars are away after a scroll, as the well known readers do it:
 * reading down the page puts them away, any move back up returns them, and
 * they are always there near the top. A few pixels either way change nothing,
 * so a resting thumb does not flicker them.
 */
export function chromeAway(away: boolean, y: number, lastY: number): boolean {
  if (y < 72) return false;
  const moved = y - lastY;
  if (moved > 6) return true;
  if (moved < -6) return false;
  return away;
}
