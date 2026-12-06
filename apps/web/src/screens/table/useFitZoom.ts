/**
 * The cabinet sized to the stage it has, the way a chess board sizes itself
 * to the window (creator, September 27, 2026: the desktop stage capped at
 * 840 and scrolled, so the buttons dropped under the fold on a short window).
 *
 * Measures the stage's height and the cabinet's natural height and returns a
 * CSS zoom that fits one inside the other: never above 1 (a tall window gets
 * the cabinet at its own size, centred by the stage), never below the floor
 * (past that the stage scrolls, which a phone never reaches because its tiers
 * fit by construction). `zoom` reflows the layout at the scale, so text stays
 * crisp and hit targets follow. Off on a phone, where the tiers do the work.
 *
 * The content's height is not quite proportional to the zoom: borders snap to
 * whole pixels, and on a stage narrower than the cabinet at that zoom the
 * felt and the mat keep the stage's width, which the zoom does not scale. So
 * each new zoom changes the height it came from, the observer measures again,
 * and the zoom settles over a few frames, from above when the cabinet mounts
 * or the window shrinks. A small change is skipped only on the way up.
 * Skipped on the way down, it left the cabinet up to about 4px taller than a
 * stage that does not scroll while fitted, cutting the bottom of the buttons'
 * card, and a hair above the floor it kept the stage from scrolling at all
 * (the window sweep, September 30, 2026).
 *
 * NEVER DIE GUY
 */

import { useEffect, useRef, useState } from 'react';

export const FIT_ZOOM_FLOOR = 0.62;

/** A zoom change smaller than this is not worth a render, on the way up. */
const FIT_ZOOM_STEP = 0.005;

/**
 * The zoom that fits `need` (the content's own height) into `have` (the
 * stage's), from the zoom in use. Any shrink is taken, however small, since
 * a zoom a hair too big crops the cabinet; a small rise is not.
 */
export function nextFitZoom(current: number, have: number, need: number): number {
  const next = Math.min(1, Math.max(FIT_ZOOM_FLOOR, have / need));
  return next < current || next - current >= FIT_ZOOM_STEP ? next : current;
}

export function useFitZoom(enabled: boolean): { stageRef: React.RefObject<HTMLDivElement | null>; contentRef: React.RefObject<HTMLDivElement | null>; zoom: number } {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    if (!enabled || typeof ResizeObserver === 'undefined') { setZoom(1); return; }
    const stage = stageRef.current;
    const content = contentRef.current;
    if (!stage || !content) return;
    const measure = () => {
      // offsetHeight is the element's own layout height, unscaled by its zoom.
      const need = content.offsetHeight;
      const have = stage.clientHeight;
      if (!need || !have) return;
      setZoom((z) => nextFitZoom(z, have, need));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    ro.observe(content);
    return () => ro.disconnect();
  }, [enabled]);

  return { stageRef, contentRef, zoom: enabled ? zoom : 1 };
}
