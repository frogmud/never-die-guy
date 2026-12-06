/**
 * Text size: three presets. The root's font size scales and everything set in
 * rem follows: prose, headings, line height, list indents, the interface.
 * Artwork and comic lettering are pictures and stay as drawn.
 *
 * The ramp is Default 100, Large 120 and Extra large 140, as percentages of
 * the browser's own size, so the type roles in tokens.type and
 * styles/type-tokens.css draw at Default as they are written. There were four
 * presets from November 14, 2026, with a Compact at nine tenths; on November
 * 21 the creator tried the whole ramp a notch down on a preview (Compact's
 * size as Default) and then dropped Compact: "compact is no good, drop it."
 *
 * `ndg_settings` keeps the choice as `textScale`, the percentage itself, so a
 * ramp that moves needs no table of old names: a stored size reads as the
 * preset nearest to it. Earlier builds kept a name (`textSize`: compact 90,
 * default 100, large 120, extra-large 140) or the first Large text switch
 * (`largeText: true`, 120). Those read as the size they drew, and a Compact
 * reads as Default, the nearest there is; a stored `default` asks for
 * nothing. The pre-paint scripts in index.html and offline.html apply the
 * same rule, and text-size.test.ts runs them to hold the three together.
 *
 * NEVER DIE GUY
 */

export const TEXT_SIZES = ['default', 'large', 'extra-large'] as const;
export type TextSize = (typeof TEXT_SIZES)[number];

export const TEXT_SIZE_LABELS: Record<TextSize, string> = {
  default: 'Default',
  large: 'Large',
  'extra-large': 'Extra large',
};

/** The root's font size, as a percentage of the browser's own. */
export const TEXT_SCALE: Record<TextSize, number> = { default: 100, large: 120, 'extra-large': 140 };

/** The class each size puts on the root. Default puts none: its size is the root's own rule (Root.tsx). */
export const TEXT_SIZE_CLASS: Record<TextSize, string | null> = {
  default: null,
  large: 'text-large',
  'extra-large': 'text-extra-large',
};

/** What a name in an earlier build's record drew. Default is left out: any save wrote it, so it asks for nothing. */
const EARLIER_SCALE: Record<string, number> = { compact: 90, large: 120, 'extra-large': 140 };

/** The preset nearest a percentage; of two as near, the larger. */
function sizeAt(scale: number): TextSize {
  let best: TextSize = 'default';
  for (const size of TEXT_SIZES) {
    const gap = Math.abs(TEXT_SCALE[size] - scale);
    const held = Math.abs(TEXT_SCALE[best] - scale);
    if (gap < held || (gap === held && TEXT_SCALE[size] > TEXT_SCALE[best])) best = size;
  }
  return best;
}

const record = (stored: unknown) => (stored && typeof stored === 'object' ? (stored as { textScale?: unknown; textSize?: unknown; largeText?: unknown }) : null);

const hasScale = (stored: unknown) => {
  const scale = record(stored)?.textScale;
  return typeof scale === 'number' && scale > 0;
};

/** The percentage a record asks for, in today's field or an earlier build's, or null when it asks for none. */
function storedScale(stored: unknown): number | null {
  const r = record(stored);
  if (!r) return null;
  if (hasScale(r)) return r.textScale as number;
  if (r.textSize === 'default') return null;
  if (typeof r.textSize === 'string' && Object.prototype.hasOwnProperty.call(EARLIER_SCALE, r.textSize)) return EARLIER_SCALE[r.textSize];
  return r.largeText === true ? 120 : null;
}

/** The stored size: the preset nearest what was stored, else Default. */
export function storedTextSize(stored: unknown): TextSize {
  const scale = storedScale(stored);
  return scale === null ? 'default' : sizeAt(scale);
}

/**
 * The size after another tab wrote the settings. A tab on an older build
 * writes them back without `textScale`, which it has never heard of, and with
 * its own Default unless a size was picked over there. So a record without
 * the field that asks for no size leaves this tab's size standing (Extra
 * large is not lost to an older tab's save of something else), and one that
 * names a size was a choice made over there and wins.
 */
export function syncedTextSize(stored: unknown, current: TextSize): TextSize {
  if (!record(stored)) return 'default';
  if (hasScale(stored)) return storedTextSize(stored);
  const theirs = storedScale(stored);
  return theirs === null ? current : sizeAt(theirs);
}

/** What `ndg_settings` keeps: the percentage. */
export const textSizeFields = (textSize: TextSize) => ({ textScale: TEXT_SCALE[textSize] });

/** Put a size's class on an element and take the others off. */
export function applyTextSize(classList: Pick<DOMTokenList, 'toggle'>, size: TextSize): void {
  for (const each of TEXT_SIZES) {
    const name = TEXT_SIZE_CLASS[each];
    if (name) classList.toggle(name, each === size);
  }
}
