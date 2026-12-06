/**
 * The cabinet's colours (creator, November 19, 2026, first for the battle:
 * fewer). White and grey for everything that is only there, yellow for what
 * scores (the odd die, the points held, Bank), the brand red for what costs
 * (a bust, Press), green for the button that moves on. The bills are the
 * only other green. The dice table has worn them since the same day, when he
 * asked for the two machines to read as one game, and wears them alone since
 * the battle was retired (docs/handoff/2026-12-05-battle-retired.md).
 *
 * NEVER DIE GUY
 */

import type { DieRole } from '@ndg/ai-engine/ceelo-table';
import { tokens } from '../../theme';

export const NEXT_COLOR = tokens.colors.success;
export const NEXT_INK = tokens.colors.background.default;
export const SCORE_COLOR = tokens.colors.warning;
export const COST_COLOR = tokens.colors.primary;
/** A die or a figure that is only there. */
export const QUIET_COLOR = tokens.colors.text.secondary;

/** Blue is the pause's Resume alone (November 19, 2026). */
export const RESUME_COLOR = '#3366FF';

/** A die's colour and how much of it fills the shape. */
export interface DieLook {
  color: string;
  fill: number;
}

/** The point, a 4-5-6: what scores is yellow, on both machines. */
const SCORES_LOOK: DieLook = { color: SCORE_COLOR, fill: 0.22 };
/** The pair beside the point, no pair, and the ghosts of a tumble: there, not scoring. */
export const QUIET_LOOK: DieLook = { color: QUIET_COLOR, fill: 0.1 };

/** Each die by what it is doing in the roll (the engine's `dieRoles`). */
export const DIE_LOOK: Record<DieRole, DieLook> = {
  point: SCORES_LOOK,
  pair: QUIET_LOOK,
  // Trips are all lit, in white: no die of the three is the odd one.
  trips: { color: tokens.colors.text.primary, fill: 0.22 },
  instant_win: SCORES_LOOK,
  instant_loss: { color: COST_COLOR, fill: 0.22 },
  no_point: QUIET_LOOK,
};

/** The bills' green, the only other green, and the table under them. */
export const MONEY = {
  paper: '#2f8f46',
  paperDark: '#1f6b33',
  ink: '#0c2f17',
  highlight: '#7bd389',
  /** The table itself. */
  felt: '#133824',
  feltEdge: '#0c2418',
} as const;

/** Paper by denomination, top then bottom: ones plain, the bigger bills a touch richer. */
export const PAPER: Record<number, [string, string]> = {
  1: [MONEY.paper, MONEY.paperDark],
  2: ['#35994c', '#226f36'],
  5: ['#3aa356', '#1e7a3a'],
  10: ['#46b061', '#1f8a42'],
};
