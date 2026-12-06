/**
 * Where the brawler's screen stands in the stage it is given, and how large.
 *
 * The screen is the game's own 256 by 224 picture. It is never stretched out
 * of shape and never drawn on part of a pixel: its scale is a whole number of
 * the display's own pixels to one of the game's, the largest that fits, and
 * its corner sits on one. Whatever room is left is the stage's: the screen is
 * centred in it.
 *
 * Where thumbs play, the pad and the four buttons need room of their own, and
 * the fit chooses where they stand: under the screen (a phone held upright),
 * or over the margins at its sides (a phone on its side), whichever leaves
 * the larger picture. Their sizes are the shell's and follow the stage's
 * width, never the picture's scale.
 *
 * Pure, so fit.test.ts can walk it through the creator's five sizes.
 *
 * NEVER DIE GUY
 */

/** The game's screen, in its own pixels (the game's W and H; held to them by play.test.ts). */
export const SCREEN = { width: 256, height: 224 } as const;

/** The deck at its full size: the pad, and the box the four buttons stand in (the bare page's own sizes). */
export const DECK = { pad: 156, keys: { width: 190, height: 172 }, hit: 88, jump: 72, small: 64, edge: 12, gap: 8 } as const;

/** The narrowest the deck is ever drawn, as a share of its full size: its smallest button is still a thumb wide. */
const DECK_FLOOR = 0.78;

export interface ScreenFit {
  /** CSS pixels to one of the game's. */
  scale: number;
  /** The screen's box in the stage, in CSS pixels. */
  left: number;
  top: number;
  width: number;
  height: number;
  /** Where the thumbs' controls stand: nowhere, under the screen, or over its side margins. */
  deck: 'none' | 'under' | 'sides';
  /** The deck's size against DECK: 1 where there is room, less on a narrow phone. */
  deckScale: number;
}

/** The largest scale under `raw` that is a whole number of device pixels, and never less than one of them. */
export function wholeScale(raw: number, dpr: number): number {
  const ratio = dpr > 0 ? dpr : 1;
  return Math.max(1, Math.floor(raw * ratio + 1e-6)) / ratio;
}

/** A length snapped down to the display's own pixels. */
const snap = (value: number, dpr: number) => Math.floor(value * dpr + 1e-6) / dpr;

/** The deck's share of its full size on a stage this wide: both halves and their edges side by side. */
export function deckScaleFor(stageWidth: number): number {
  const full = DECK.pad + DECK.keys.width + DECK.edge * 2 + DECK.gap;
  return Math.min(1, Math.max(DECK_FLOOR, stageWidth / full));
}

/**
 * The fit. `stage` is the box the frame gives, `dpr` the display's pixels to
 * a CSS pixel, `thumbs` whether the pad and the buttons need room. A stage
 * that has not been measured yet (jsdom, the first frame) gets the screen at
 * its own size.
 */
export function fitScreen(stage: { width: number; height: number }, dpr: number, thumbs: boolean): ScreenFit {
  const ratio = dpr > 0 ? dpr : 1;
  const { width, height } = stage;
  const at = (scale: number, room: { width: number; height: number; left: number; top: number }, deck: ScreenFit['deck'], deckScale: number): ScreenFit => {
    const w = SCREEN.width * scale;
    const h = SCREEN.height * scale;
    return { scale, width: w, height: h, left: snap(room.left + Math.max(0, (room.width - w) / 2), ratio), top: snap(room.top + Math.max(0, (room.height - h) / 2), ratio), deck, deckScale };
  };
  if (!(width > 0 && height > 0)) return { scale: 1, left: 0, top: 0, width: SCREEN.width, height: SCREEN.height, deck: thumbs ? 'under' : 'none', deckScale: 1 };
  const whole = (room: { width: number; height: number }) => wholeScale(Math.min(room.width / SCREEN.width, room.height / SCREEN.height), ratio);
  if (!thumbs) return at(whole(stage), { width, height, left: 0, top: 0 }, 'none', 1);

  // Under: the deck takes the stage's foot, the screen the room above it.
  const underScale = deckScaleFor(width);
  const deckHeight = Math.ceil(DECK.keys.height * underScale) + DECK.edge * 2;
  const above = { width, height: height - deckHeight, left: 0, top: 0 };
  // Sides: the deck's halves stand over the margins, the screen between them.
  const side = DECK.keys.width + DECK.edge * 2;
  const between = { width: width - side * 2, height, left: side, top: 0 };

  const under = above.height > 0 ? whole(above) : 0;
  const sides = between.width > 0 ? whole(between) : 0;
  // The larger picture wins. Level, an upright stage keeps the deck under the screen.
  if (sides > under || (sides === under && width > height)) return at(sides, between, 'sides', 1);
  return at(under || 1 / ratio, above, 'under', underScale);
}
