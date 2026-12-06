/**
 * Wiki routes that moved. One line per rename, old route to live route; App
 * renders each as a replace redirect ahead of the generic article route, so a
 * link written before the rename still lands.
 *
 * NEVER DIE GUY
 */

/** The address a moved route lands on: the live route with the search and the hash the link carried (a section, a shared picture). */
export const movedAddress = (to: string, { search, hash }: { search: string; hash: string }): { pathname: string; search: string; hash: string } => ({ pathname: to, search, hash });

export const WIKI_MOVED: Record<string, string> = {
  // The event was the HERO CORP Massacre until September 25, 2026, and Hell Gate
  // until December 4, 2026, when it became Hell Hole and took in the doorway's
  // own place article (docs/handoff/2026-12-03-diepedia-print-canon-refresh.md).
  '/wiki/events/hero-corp-massacre': '/wiki/events/hell-gate',
  '/wiki/places/bad-door': '/wiki/events/hell-gate',
  // Chapter 4 was Put It on Their Tabs until November 19, 2026.
  '/wiki/issues/put-it-on-their-tabs': '/wiki/issues/throw-bones',
  // Reading paths were folded into the issue guides.
  '/wiki/reading-paths': '/wiki/issues',
};
