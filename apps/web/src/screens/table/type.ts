/**
 * The play experience's type, as sx presets, mapped to the BONES ramp so the
 * table reads like the rest of the site.
 *
 * Rules, from the creator on September 19, 2026: the pixel font is a display
 * face and does not work small, so it appears at Display 2 (20px) and up
 * only. No all-caps sans, no all-caps mono. Labels are sentence case
 * Caption or Body 2 in the UI face; live numbers are the mono face. Families
 * come from tokens.fonts (the company's own faces, the NDG suite, since
 * November 21, 2026); the pixel presets ask for 700, NDG Pixel's one cut.
 *
 * NEVER DIE GUY
 */

import { tokens } from '../../theme';

const pixel = tokens.fonts.gaming;
const mono = tokens.fonts.mono;

export const type = {
  /** Display 1, 36px pixel. Screen titles and the one big number. (BONES ramp, September 24, 2026.) */
  display1: { fontFamily: pixel, fontSize: '2.25rem', lineHeight: 1, fontWeight: 700 },
  /** Display 2, 28px pixel. Card titles, button labels, seat totals. */
  display2: { fontFamily: pixel, fontSize: '1.75rem', lineHeight: 1, fontWeight: 700 },
  /** Display 0, 48px pixel with 2% tracking: the circle on the machine. */
  hero: { fontFamily: pixel, fontSize: '3rem', lineHeight: 1, fontWeight: 700, letterSpacing: '0.02em' },
  /** Heading 6, 14px semibold. Section titles inside cards. */
  heading6: { fontSize: '0.875rem', lineHeight: 1.3, fontWeight: 600 },
  /** Body 1, 16px. */
  body1: { fontSize: '1rem', lineHeight: 1.5, fontWeight: 350 },
  /** Body 2, 14px. Most text on the table. */
  body2: { fontSize: '0.875rem', lineHeight: 1.45, fontWeight: 350 },
  /** Caption, 12px. Labels, hints, small print. Sentence case. */
  caption: { fontSize: '0.75rem', lineHeight: 1.4, fontWeight: 350 },
  /** Mono, 13px. Dice notation, ids, small live numbers. */
  mono: { fontFamily: mono, fontSize: '0.8125rem', lineHeight: 1.4, fontWeight: 400 },
  /** Mono at 20px for a live score in a panel. */
  monoLarge: { fontFamily: mono, fontSize: '1.25rem', lineHeight: 1.2, fontWeight: 500 },
} as const;
