/**
 * Colour contrast, computed from the tokens.
 *
 * WCAG 2's relative-luminance ratio for every pair the site draws text or a
 * control boundary with: 4.5 to 1 for words under 18px (24px, or 18.66px
 * bold, is "large"), 3 to 1 for large words and for the parts of a control
 * a person must see (1.4.3 and 1.4.11). Alpha colours are composited on the
 * surface first. Pure: the tokens come from their source, the two game
 * colours from the files that hold them, so this runs before anything is
 * built, as CI runs `test:web`.
 *
 * The pairs that fail today are `todo` and name their finding in
 * docs/handoff/2026-10-10-second-review.md; the rest guard what passes.
 *
 * NEVER DIE GUY
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { colors } from '../../../packages/tokens/src/index.ts';

type Rgb = [number, number, number];

/** `#rgb`, `#rrggbb` or `rgba(r, g, b, a)` to channels and alpha. */
function parse(color: string): { rgb: Rgb; alpha: number } {
  const hex = color.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const h = hex[1].length === 3 ? hex[1].split('').map((c) => c + c).join('') : hex[1];
    return { rgb: [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb, alpha: 1 };
  }
  const rgba = color.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/);
  if (rgba) return { rgb: [Number(rgba[1]), Number(rgba[2]), Number(rgba[3])], alpha: rgba[4] === undefined ? 1 : Number(rgba[4]) };
  throw new Error(`cannot parse ${color}`);
}

/** `fore` laid over `back`, as the browser composites it. */
function over(fore: string, back: string): Rgb {
  const f = parse(fore);
  const b = parse(back);
  assert.equal(b.alpha, 1, `${back} is not an opaque surface`);
  return f.rgb.map((c, i) => Math.round(c * f.alpha + b.rgb[i] * (1 - f.alpha))) as Rgb;
}

function luminance([r, g, b]: Rgb): number {
  const lin = (c: number) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** The WCAG contrast ratio of `fore` on the opaque `back`, to two decimals. */
export function contrast(fore: string, back: string): number {
  const a = luminance(over(fore, back));
  const b = luminance(parse(back).rgb);
  const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  return Math.round(ratio * 100) / 100;
}

/** A colour literal from a source file, by its key or its name: `felt: '#133824'`, `RESUME_COLOR = '#3366FF'`. */
function literal(file: string, key: string): string {
  const source = readFileSync(join(import.meta.dirname, file), 'utf8');
  const m = source.match(new RegExp(`\\b${key}\\s*[:=]\\s*'(#[0-9a-fA-F]{6}|rgba?\\([^)]*\\))'`));
  assert.ok(m, `${file} no longer holds ${key}`);
  return m[1];
}

const { background: bg, text } = colors;
const SMALL = 4.5;
const LARGE = 3;
const BOUNDARY = 3;

test('contrast: the words on every surface', () => {
  for (const [name, surface] of Object.entries(bg)) {
    assert.ok(contrast(text.primary, surface) >= SMALL, `text.primary on ${name}: ${contrast(text.primary, surface)}`);
    assert.ok(contrast(text.secondary, surface) >= SMALL, `text.secondary on ${name}: ${contrast(text.secondary, surface)}`);
    assert.ok(contrast(text.disabled, surface) >= SMALL, `text.disabled on ${name}: ${contrast(text.disabled, surface)}`);
    // The accents as words at any size: gold, cyan, green.
    for (const [accent, value] of [['warning', colors.warning], ['secondary', colors.secondary], ['success', colors.success]] as const) {
      assert.ok(contrast(value, surface) >= SMALL, `${accent} on ${name}: ${contrast(value, surface)}`);
    }
  }
});

test('contrast: the brand red as display words (18px and up), and white words on it', () => {
  // The rule in CLAUDE.md: the brand red colours words at 18px and up, and under that the words stay white beside RedMark.
  for (const [name, surface] of Object.entries(bg)) assert.ok(contrast(colors.primary, surface) >= LARGE, `brand red on ${name}: ${contrast(colors.primary, surface)}`);
  assert.ok(contrast(text.primary, colors.primary) >= SMALL, `white on brand red: ${contrast(text.primary, colors.primary)}`);
});

test('contrast: links and the info accent', () => {
  assert.ok(contrast(colors.info, bg.default) >= SMALL, `info on default: ${contrast(colors.info, bg.default)}`);
  assert.ok(contrast(colors.info, bg.paper) >= SMALL, `info on paper: ${contrast(colors.info, bg.paper)}`);
});

test('contrast: the rarity ramp on paper', () => {
  for (const [tier, value] of Object.entries(colors.rarity)) assert.ok(contrast(value, bg.paper) >= SMALL, `${tier} on paper: ${contrast(value, bg.paper)}`);
});

test('contrast: the game\'s own colours', () => {
  // Both are with the machines' other colours since November 21, 2026 (`palette.ts`).
  const felt = literal('screens/table/palette.ts', 'felt');
  const go = literal('screens/table/palette.ts', 'RESUME_COLOR');
  assert.ok(contrast(text.primary, felt) >= SMALL, `white on the felt: ${contrast(text.primary, felt)}`);
  assert.ok(contrast(text.secondary, felt) >= SMALL, `text.secondary on the felt: ${contrast(text.secondary, felt)}`);
  assert.ok(contrast(colors.warning, felt) >= SMALL && contrast(colors.secondary, felt) >= SMALL, 'gold or cyan on the felt');
  // The Roll button's blue carries white display words.
  assert.ok(contrast(text.primary, go) >= LARGE, `white on the Roll button: ${contrast(text.primary, go)}`);
  assert.ok(contrast(text.primary, colors.warning) >= LARGE || contrast('#000000', colors.warning) >= SMALL, 'words on the gold button');
});

test('contrast: the printed ads, ink on each stock and the stock\'s colour on ink', () => {
  // components/HeroCorpAdCard.tsx: the fight bill is the ink (background.default) on the yellow, its bar the
  // yellow on the ink, the poster the ink on white with its small print in grey.
  const card = readFileSync(join(import.meta.dirname, 'components/HeroCorpAdCard.tsx'), 'utf8');
  assert.match(card, /const INK = tokens\.colors\.background\.default;/);
  assert.match(card, /const BILL_STOCK = tokens\.colors\.warning;/);
  const paper = card.match(/const POSTER_STOCK = '(#[0-9a-f]{6})';/)?.[1];
  const grey = card.match(/const POSTER_GREY = '(#[0-9a-f]{6})';/)?.[1];
  assert.ok(paper && grey, 'the card no longer holds the poster\'s paper or its small print\'s grey');
  assert.ok(contrast(bg.default, colors.warning) >= SMALL, `ink on the bill: ${contrast(bg.default, colors.warning)}`);
  assert.ok(contrast(colors.warning, bg.default) >= SMALL, `the bill's yellow on ink: ${contrast(colors.warning, bg.default)}`);
  assert.ok(contrast(bg.default, paper) >= SMALL, `ink on the poster: ${contrast(bg.default, paper)}`);
  assert.ok(contrast(grey, paper) >= SMALL, `the poster's small print: ${contrast(grey, paper)}`);
  // The executive level's sheet is the poster printed the other way round: white on the ink, its small print the secondary grey.
  assert.match(card, /const ink = black \? tokens\.colors\.text\.primary : INK;/);
  assert.match(card, /color: black \? tokens\.colors\.text\.secondary : POSTER_GREY \}\}>\{ad\.smallPrint\}/);
  assert.ok(contrast(text.primary, bg.default) >= SMALL, `white on the black poster: ${contrast(text.primary, bg.default)}`);
  assert.ok(contrast(text.secondary, bg.default) >= SMALL, `the black poster's small print: ${contrast(text.secondary, bg.default)}`);
});

test('contrast: the brand red as small words, where the ui package still sets it', { todo: 'C2 in the second review: DataBadge and Chip in their primary outlined variants, and the ui Menu\'s selected item, set the brand red on words under 18px' }, () => {
  assert.ok(contrast(colors.primary, bg.paper) >= SMALL, `brand red on paper: ${contrast(colors.primary, bg.paper)}`);
  assert.ok(contrast(colors.primary, bg.elevated) >= SMALL, `brand red on elevated: ${contrast(colors.primary, bg.elevated)}`);
});

test('contrast: white words on the error red (the ui Destructive button)', { todo: 'C2 in the second review: Destructive is white at 15px on colors.error, 3.4 to 1' }, () => {
  assert.ok(contrast(text.primary, colors.error) >= SMALL, `white on error: ${contrast(text.primary, colors.error)}`);
});

test('contrast: the info accent on an elevated surface', { todo: 'C2 in the second review: a Link on background.elevated is 4.2 to 1' }, () => {
  assert.ok(contrast(colors.info, bg.elevated) >= SMALL, `info on elevated: ${contrast(colors.info, bg.elevated)}`);
});

test('contrast: the field border as a control boundary', { todo: 'C3 in the second review: tokens.colors.border (white at 12 percent) is the only edge of a text field, 1.4 to 1' }, () => {
  for (const [name, surface] of Object.entries(bg)) assert.ok(contrast(colors.border, surface) >= BOUNDARY, `border on ${name}: ${contrast(colors.border, surface)}`);
});

test('contrast: the ratios this file computes agree with the published examples', () => {
  // Black on white is 21, white on white is 1, and the WCAG example pair.
  assert.equal(contrast('#000000', '#ffffff'), 21);
  assert.equal(contrast('#ffffff', '#ffffff'), 1);
  assert.equal(contrast('#777777', '#ffffff'), 4.48);
  assert.equal(contrast('rgba(255, 255, 255, 0.5)', '#000000'), contrast('#808080', '#000000'));
});
