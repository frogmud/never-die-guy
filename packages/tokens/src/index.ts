/**
 * @neverdieguy/tokens
 *
 * Canonical design tokens for the Never Die Guy design system (BONES).
 *
 * This package is the canonical source for values: the apps' themes read it,
 * neverdie.design renders it, and the BONES Figma variables follow it and
 * carry these paths as their code syntax (docs/ds/reconciliation.md). It
 * began as a curated copy of `design-system/tokens/*.json`, the original brand
 * export, deleted on September 30, 2026 (git has it): the fonts moved to a licensed kit on
 * September 24, 2026 and to the company's own NDG faces on November 21, 2026, and the rarity and radius ramps to BONES on September 30.
 *
 * Deliberately excluded (these stay app-local in apps/web): game-specific maps
 * such as dice, combo and npc colours, the gold, anomaly and stable accents,
 * and the table's money and felt colours. Those are gameplay concerns, not
 * design-system primitives.
 */

/**
 * Brand red stays primary. `info` is the interactive accent that emerged in
 * BONES for surfaces where a saturated red button would be too loud (links,
 * focus, info states). It is its own token, not a primary rebrand, and was
 * settled as blue #3b82f6 on September 14, 2026 (docs/ds/reconciliation.md).
 */
export const colors = {
  primary: '#E90441', // pinky red - brand accent
  info: '#3b82f6', // interactive / info accent: links, focus, info states
  secondary: '#00e5ff', // cyan
  success: '#30d158',
  error: '#ff453a',
  warning: '#ffd60a',
  background: {
    default: '#0a0a0a',
    paper: '#1a1a1a',
    elevated: '#242424',
  },
  text: {
    primary: '#ffffff',
    secondary: 'rgba(255, 255, 255, 0.7)',
    disabled: 'rgba(255, 255, 255, 0.5)',
  },
  border: 'rgba(255, 255, 255, 0.12)',
  // Item rarity ramp (6-tier). The BONES ramp, settled as the source on
  // September 19, 2026 and adopted here on September 30.
  rarity: {
    common: '#9aa3ad',
    uncommon: '#22c55e',
    rare: '#06b6d4',
    epic: '#c850e0',
    legendary: '#f3d24a',
    unique: '#ec4899',
  },
};

/** Spacing scale, in px. */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

/**
 * Border-radius scale, in px: the BONES 3px ramp (creator, September 30, 2026,
 * restoring an earlier decision over the 4/8/12 set the code had drifted to).
 * Controls and fields take `md`, cards `lg`, dialogs, tables and stat cards
 * `xl`, pills and round buttons `full`. The web theme's MUI shape unit is `md`,
 * so an `sx` radius of 1, 1.5, 2 lands on 6, 9, 12: every multiple stays on
 * the ramp.
 */
export const radius = {
  sm: 3,
  md: 6,
  lg: 9,
  xl: 12,
  /** A full pill; matches BONES `radius/full`. */
  full: 9999,
};

/**
 * Spacing contract steps, in px, keyed by value so `space[16]` in code and
 * `--space-16` in CSS name the same thing. The rule: a gap has one owner, the
 * block that follows; the larger gap sits above a heading, the smaller one
 * attaches it to the text beneath. (September 24, 2026.)
 */
export const space = { 4: 4, 8: 8, 12: 12, 16: 16, 20: 20, 24: 24, 32: 32, 40: 40, 48: 48, 64: 64 } as const;

export type TypeFace = 'primary' | 'mono' | 'gaming';
export interface TypeRole {
  face: TypeFace;
  /** Pixel size, desktop then mobile (600px and under). */
  size: readonly [number, number];
  /** Line height in px, desktop then mobile. */
  leading: readonly [number, number];
  weight: 350 | 400 | 500 | 600 | 700;
  tracking?: string;
}

/**
 * The role ramp (September 24, 2026): every text on the site is one of these.
 * Reading is Book 350, supporting text Regular 400, interface emphasis Medium
 * 500, primary emphasis Semibold 600 (the face's bold), data is the mono face,
 * game display is the pixel face at its one cut, 700. The web theme maps MUI variants
 * onto the interface roles; `apps/web/src/styles/type-tokens.css` carries the
 * same values as `--type-*` custom properties; the BONES Figma file carries
 * them as the `Role / …` text styles. Body 1 is article prose only: the
 * interface default is Body 2.
 */
export const type = {
  /** Main page title: Diepedia, support pages, the shelf. */
  pageTitle: { face: 'primary', size: [48, 36], leading: [52, 40], weight: 600, tracking: '-0.02em' },
  /** Wiki article title, in the pixel face (creator, November 21, 2026): 56 on a desk and 42 on a
   *  phone, a sixth over the page title's sizes, 100% line height and no tracking. */
  articleTitle: { face: 'gaming', size: [56, 42], leading: [56, 42], weight: 700 },
  /** Article section heading (h2): 40 above, 12 below. */
  sectionTitle: { face: 'primary', size: [28, 24], leading: [34, 30], weight: 500, tracking: '-0.01em' },
  /** Subheading, card title, infobox name: 24 above, 8 below. */
  subheading: { face: 'primary', size: [20, 20], leading: [26, 26], weight: 500 },
  /** Article introduction; 24 to the first body paragraph. */
  intro: { face: 'primary', size: [22, 18], leading: [33, 28], weight: 350 },
  /** Article prose, 60 to 70 characters a line, 16 between paragraphs. */
  body1: { face: 'primary', size: [20, 17], leading: [32, 27], weight: 350 },
  /** Supporting prose: cards, infobox values, captions of equipment, the footer; 12 between paragraphs. */
  body2: { face: 'primary', size: [16, 15], leading: [24, 22], weight: 400 },
  /** Navigation, tabs, buttons, controls. */
  control: { face: 'primary', size: [15, 15], leading: [20, 20], weight: 500 },
  /** Labels, metadata, captions. Sentence case, normal tracking. */
  label: { face: 'primary', size: [13, 13], leading: [18, 18], weight: 400 },
  /** Featured numerical value; its label sits 4 below. */
  stat: { face: 'mono', size: [32, 28], leading: [36, 32], weight: 500 },
  /** Wiki pull quote, sentence case; attribution in `label` 12 below. */
  quote: { face: 'primary', size: [28, 24], leading: [35, 31], weight: 350 },
  /** Display 0: the number on the felt. 2% tracking. */
  display0: { face: 'gaming', size: [48, 48], leading: [48, 48], weight: 700, tracking: '0.02em' },
  /** Display 1: screen and menu titles on the game. */
  display1: { face: 'gaming', size: [36, 36], leading: [36, 36], weight: 700 },
  /** Display 2: mid labels, stat values, card titles on the game. */
  display2: { face: 'gaming', size: [28, 28], leading: [28, 28], weight: 700 },
  /** Display 3: the pixel floor; menu-button subtitles on the game. */
  display3: { face: 'gaming', size: [20, 20], leading: [20, 20], weight: 700 },
} as const satisfies Record<string, TypeRole>;

/**
 * Font families. Stable aliases, not file or foundry names: the apps declare
 * each alias in `src/styles/ndg-faces.css` from the company's own faces
 * (docs/typography/ndg-suite-plan.md), and a consumer without them falls
 * through to the system stack. Semantic weights for the UI face are
 * 350 / 400 / 500 / 600; there is no 700 cut, and a 700 request resolves to 600.
 * The pixel face ships one cut, 700, so pixel requests are 700.
 */
export const fonts = {
  /** NDG Sans. Every word: navigation, prose, headings, forms. */
  primary: '"NDG Sans", Arial, Helvetica, sans-serif',
  /** NDG Mono. Records, specs, citations, live numbers. */
  mono: '"NDG Mono", ui-monospace, "SFMono-Regular", Consolas, monospace',
  /** NDG Pixel Bold. Display chrome at 20px and up. m6x11plus stays declared as the recoverable fallback. */
  gaming: '"NDG Pixel", "m6x11plus", monospace',
  /** NDG Comic, Bold and Extrabold with their italics. Captions and titles in a live HTML comic view; nothing lighter than Bold is lettered. */
  comic: '"NDG Comic", "Nunito", ui-rounded, system-ui, sans-serif',
  /** NDG Comic Compact, Bold and Bold Italic. Dialogue balloons. */
  comicCompact: '"NDG Comic Compact", "NDG Comic", "Nunito", ui-rounded, system-ui, sans-serif',
  /** An alias with no face behind it since November 21, 2026: it falls to its serif stack. Pull quotes and editorial moments only. */
  editorial: '"NDG Editorial", Georgia, "Times New Roman", serif',
};

/** Motion tokens (durations in ms, easing as CSS timing functions). */
export const motion = {
  duration: {
    fast: 150,
    normal: 250,
    slow: 400,
  },
  easing: {
    smooth: 'cubic-bezier(0.4, 0, 0.2, 1)',
    organic: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    bouncy: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
  },
};

/**
 * Opacity tokens, as fractions. A selected row or tab is the brand red at
 * `selected` behind its words, and at `selectedHover` under the pointer; a
 * switch that is on has the red at `track` under its knob. In
 * Figma they are the `opacity` variables, in percent, bound to a layer's
 * opacity: a fill that takes its colour from a variable loses its own opacity
 * in an instance, so the tint is a layer of its own there.
 */
export const opacity = {
  selected: 0.125,
  selectedHover: 0.19,
  track: 0.5,
} as const;

/** Aggregate of all tokens, for `import { tokens } from '@neverdieguy/tokens'`. */
export const tokens = {
  colors,
  spacing,
  space,
  type,
  radius,
  fonts,
  motion,
  opacity,
};

export type Tokens = typeof tokens;
