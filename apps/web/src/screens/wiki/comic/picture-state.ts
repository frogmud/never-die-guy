import { useCallback, useState } from 'react';

/**
 * Where a wiki picture stands, decided before it is first painted.
 *
 * The wiki's pictures (WikiImage, the card's portrait, the lightbox's stage)
 * each began as "loading" and asked the element in an effect, after the
 * paint. So a picture the browser already held was still painted once hidden
 * under its skeleton, and then faded in: a flash on every return to an
 * article, on every step of the lightbox round pictures already seen, and on
 * every return to the Diepedia's grid (measured in Chromium, December 6,
 * 2026).
 *
 * Here the element is asked as it is attached, in the commit and before the
 * paint. A picture that is complete then is `held`: it shows at once, with no
 * skeleton and no fade. One that is not is `loading`, under its skeleton, and
 * `ready` when it arrives, which is the one case the fade is for. A new key
 * is `loading` in the very render that brings it, never the last picture's
 * state for a frame.
 *
 * NEVER DIE GUY
 */

export type PictureState = 'loading' | 'held' | 'ready' | 'error';

/** The browser has the file and its size, however it got there. */
const complete = (img: HTMLImageElement) => img.complete && img.naturalWidth > 0;

export interface Picture {
  state: PictureState;
  /** On the screen: held from the first paint, or arrived. */
  shown: boolean;
  /** The img's ref. It asks the element before the paint. */
  attach: (img: HTMLImageElement | null) => void;
  onLoad: () => void;
  onError: () => void;
}

/** `key` names the picture: its files. A new key is a new picture. */
export function usePictureState(key: string): Picture {
  const [at, setAt] = useState<{ key: string; state: PictureState }>({ key, state: 'loading' });
  const state = at.key === key ? at.state : 'loading';
  // A ref and not an effect: the lightbox's stage mounts a render after its
  // dialog opens, and an effect keyed on the picture would have run by then.
  // A word already given for this picture (an error, an arrival) stands.
  const attach = useCallback((img: HTMLImageElement | null) => {
    if (!img) return;
    const held = complete(img);
    setAt((was) => (was.key === key && was.state !== 'loading') ? was : (was.key === key && !held) ? was : { key, state: held ? 'held' : 'loading' });
  }, [key]);
  const onLoad = useCallback(() => setAt((was) => (was.key === key && was.state === 'held') ? was : { key, state: 'ready' }), [key]);
  const onError = useCallback(() => setAt({ key, state: 'error' }), [key]);
  return { state, shown: state === 'held' || state === 'ready', attach, onLoad, onError };
}

/**
 * The two ways a shown picture stands, for a component's own fade: one that
 * arrived keeps the fade its stylesheet or its `sx` declares, and one held
 * from the first paint has none, so nothing of it can be seen arriving.
 */
export const HELD_STILL = { transition: 'none' } as const;
