import { useCallback, useLayoutEffect, useRef, useState } from 'react';

/**
 * The page on the stage is held until the next one can be painted.
 *
 * In Read mode a turn used to take the outgoing picture off the stage in the
 * same render that put the incoming one on it. A page the browser already has
 * still needs its bytes read and its pixels decoded (2560 wide), and until
 * then the stage painted empty: one blank frame or more on every turn on a
 * slower processor (measured in Chromium at a quarter speed, December 6,
 * 2026: 13 turns of 13). So the stage keeps two pictures for that moment. The
 * outgoing one stays where it is, the incoming one is mounted out of sight
 * and asked to decode (`ReaderArtwork`'s `waiting`), and the two change
 * places in one render when it has. Nothing fades and nothing moves.
 *
 * One picture is decoded ahead, the one being turned to, and it is the
 * element that is then shown, so its pixels are the ones painted. The turn
 * window is still loaded and not decoded (reader-preload.ts).
 *
 * A half-page turn is the same picture, and a browser with no `decode()` has
 * nothing to wait for: neither is held. The wait has a limit, `HOLD_LIMIT_MS`
 * in reader-preload.ts.
 */

/** Whether this browser can say when a picture is ready to paint. */
export const canHold = () => typeof HTMLImageElement !== 'undefined' && typeof HTMLImageElement.prototype.decode === 'function';

export interface Held<T> {
  /** What the stage shows now. */
  shown: T;
  /** What is decoding behind it, when a turn is under way. */
  incoming: T | null;
  /** The incoming picture's wait is over: `painted` when it decoded, not when it failed or the limit passed. */
  settle: (painted: boolean) => void;
}

/**
 * `target` is what the reader has turned to; `src` its picture. While `on`
 * (Read mode, in this window) a target with another picture waits behind the
 * one shown until `settle` is called for it. The caller memoises `target`: a
 * new object is a new target.
 *
 * A turn made while a page is still decoding does not start over: that page
 * finishes and shows, and the page turned to since decodes behind it. So a
 * run of fast turns still moves, a page at a time as each can be painted,
 * and ends on the page the address names. A page that failed, or ran out its
 * limit, gives way to the latest at once.
 */
export function useHeldPage<T extends { src?: string }>(target: T, on: boolean): Held<T> {
  const [held, setHeld] = useState(target);
  const [decoding, setDecoding] = useState<T | null>(null);
  const waits = on && target.src !== undefined && held.src !== undefined && target.src !== held.src && canHold();
  // The page decoding, unless the target is that same picture (its other half, on an upright phone): then the target itself.
  const incoming = waits ? (decoding && decoding.src !== target.src ? decoding : target) : null;
  const state = useRef({ target, incoming });
  useLayoutEffect(() => { state.current = { target, incoming }; });
  const settle = useCallback((painted: boolean) => {
    const { target: latest, incoming: decoded } = state.current;
    setHeld(painted && decoded ? decoded : latest);
    setDecoding(null);
  }, []);
  // State set while rendering, which React renders again at once: with nothing to wait for, the target is
  // what shows and what the next turn is held against (the side of a half-page turn, the mode's change);
  // with a wait, the page decoding is kept through any turn made meanwhile.
  if (!waits) {
    if (held !== target) setHeld(target);
    if (decoding) setDecoding(null);
  } else if (!decoding) {
    setDecoding(target);
  }
  return { shown: waits ? held : target, incoming, settle };
}
