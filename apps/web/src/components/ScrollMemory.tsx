import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { arrival, entryKey, landedAt, persistScrollMemory, recallScroll, rememberScroll, rememberUnscrolled, replaceScrollEntry, type Place } from '../utils/scroll-memory';

/** The router's index of the browser entry now showing (`idx` in its history state), if it keeps one. */
function historyIndex(): number | undefined {
  try {
    const state: unknown = window.history.state;
    const idx = state && typeof state === 'object' ? (state as { idx?: unknown }).idx : undefined;
    return typeof idx === 'number' ? idx : undefined;
  } catch { return undefined; }
}

/** How long an arrival waits for the page to grow tall enough to hold its place (a lazy route, pictures). */
const RESTORE_FRAMES = 90;

/**
 * Keeps the window's scroll per history entry (utils/scroll-memory.ts): a new
 * page lands at the top, Back and Forward land where the reader was. Mounted
 * once inside the router, outside the shell, so the reader's own window and
 * the pages around it share one memory. Renders nothing.
 */
export function ScrollMemory() {
  const location = useLocation();
  const type = useNavigationType();
  // Kept at commit, so a scroll event that follows it (the page shrank and
  // the browser clamped it) is filed under the page that is now showing, and
  // a render the router's transition throws away (a route chunk suspending)
  // never files the old page's scrolls under the entry still loading (N5,
  // November 13, 2026 review).
  const place = useRef(location);
  useLayoutEffect(() => { place.current = location; }, [location]);
  const restoring = useRef(false);
  const lastPath = useRef<string | null>(null);
  // Where the entry now showing landed, filed for it on the way out if it
  // never scrolled (rememberUnscrolled), with the router's index of the
  // browser entry it arrived on.
  const landed = useRef<{ place: Place; y: number; index: number | undefined } | null>(null);

  useEffect(() => {
    const previous = history.scrollRestoration;
    try { history.scrollRestoration = 'manual'; } catch {}
    const record = () => { if (!restoring.current) rememberScroll(place.current, window.scrollY); };
    const hide = () => { if (document.visibilityState === 'hidden') persistScrollMemory(); };
    window.addEventListener('scroll', record, { passive: true });
    window.addEventListener('pagehide', persistScrollMemory);
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.removeEventListener('scroll', record);
      window.removeEventListener('pagehide', persistScrollMemory);
      document.removeEventListener('visibilitychange', hide);
      try { history.scrollRestoration = previous; } catch {}
    };
  }, []);

  useEffect(() => {
    const pathChanged = lastPath.current !== null && lastPath.current !== location.pathname;
    lastPath.current = location.pathname;
    const left = landed.current;
    const index = historyIndex();
    if (left && entryKey(left.place) !== entryKey(location)) {
      // A replaced entry is gone from history with its key: its place moves
      // to the new key or is dropped, never filed (the reader's page turns
      // used to fill the memory and evict the article's place, November 17,
      // 2026). Only when the entry replaced was the one left, though: the
      // citation sheet pushes an entry of its own outside the router, and a
      // link out of it replaces that entry, so the article's is still behind
      // us and keeps its place. The router's index tells the two apart.
      if (type === 'REPLACE' && left.index !== undefined && left.index === index) replaceScrollEntry(left.place, location, !pathChanged);
      else rememberUnscrolled(left.place, left.y);
    }
    const act = arrival(type, recallScroll(location), pathChanged);
    landed.current = { place: location, y: landedAt(act, window.scrollY), index };
    if (act === 'top') { window.scrollTo({ top: 0, behavior: 'instant' }); return; }
    if (!act) return;
    // The page may not be tall enough yet. Wait for it, a second and a half
    // at most, and hold the memory still meanwhile: the clamped position the
    // browser reports on the way is not where the reader was.
    const y = act.restore;
    let frame = 0;
    let tries = 0;
    restoring.current = true;
    const step = () => {
      const room = document.documentElement.scrollHeight - window.innerHeight;
      if (room >= y - 1 || tries++ >= RESTORE_FRAMES) {
        window.scrollTo({ top: y, behavior: 'instant' });
        restoring.current = false;
        return;
      }
      frame = requestAnimationFrame(step);
    };
    step();
    return () => { cancelAnimationFrame(frame); restoring.current = false; };
    // The entry, not the object: a re-render with the same entry changes nothing.
  }, [location.key, location.pathname, location.search, location.hash, type]);

  return null;
}
