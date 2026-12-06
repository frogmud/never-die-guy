/**
 * The score, leading the mat on both machines (creator, November 19, 2026:
 * "what my score vs the opponent's is, super clear"): the two counts side by
 * side at one height, in the biggest figures on the surface. The side ahead
 * is white and the side behind grey, so the lead reads before the figures
 * do; the words under the first name say it too. When a hand or a round
 * settles, the side that took the bills says how many.
 *
 * NEVER DIE GUY
 */

import { Box, Typography } from '@mui/material';
import { tokens } from '../../theme';
import { SCORE_COLOR } from './palette';
import { type } from './type';

/** One side of the board: who, and under the name how the count stands or what was just paid. */
function ScoreSide({ name, note, lit, align }: { name: string; note: string; lit: boolean; align: 'left' | 'right' }) {
  return (
    <Box sx={{ flex: 1, minWidth: 0, textAlign: align }}>
      <Typography component="span" sx={{ ...type.body2, fontWeight: 500, display: 'block', color: tokens.colors.text.primary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{name}</Typography>
      <Typography component="span" sx={{ ...type.caption, display: 'block', height: '1.4em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} style={{ color: lit ? SCORE_COLOR : tokens.colors.text.secondary, fontWeight: lit ? 600 : undefined }}>{note}</Typography>
    </Box>
  );
}

export interface ScoreBoardProps {
  /** The first side as the board names it (`You · Never Die Guy`, `You`, a player's name) and how a screen reader hears it. */
  you: string;
  youSpoken?: string;
  them: string;
  /** The first side's count, then the other's. */
  bank: number;
  house: number;
  /** Who the settle just paid, and how much; null when nothing moved. */
  took: { who: 'you' | 'them'; bills: number } | null;
  /** The board's height and its figures' size, by the machine's tier. */
  sizes: { score: number; figure: number };
}

export function ScoreBoard({ you, youSpoken = you, them, bank, house, took, sizes }: ScoreBoardProps) {
  const gap = bank - house;
  const standing = gap === 0 ? 'Even' : gap > 0 ? `Up ${gap}` : `Down ${-gap}`;
  const figure = { ...type.display1, fontSize: sizes.figure, lineHeight: 1, fontVariantNumeric: 'tabular-nums', minWidth: '1.2ch', textAlign: 'center' } as const;
  const ahead = tokens.colors.text.primary;
  const behind = tokens.colors.text.secondary;
  return (
    <Box
      role="group"
      data-score=""
      aria-label={`Score. ${youSpoken}: ${bank}. ${them}: ${house}. ${standing}.`}
      sx={{ gridColumn: '1 / -1', height: sizes.score, display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0, position: 'relative' }}
    >
      <ScoreSide name={you} note={took?.who === 'you' ? `+${took.bills}` : standing} lit={took?.who === 'you'} align="right" />
      <Typography component="span" data-score-you="" sx={figure} style={{ color: gap >= 0 ? ahead : behind }}>{bank}</Typography>
      <Typography component="span" aria-hidden sx={{ ...type.body2, color: tokens.colors.text.disabled }}>to</Typography>
      <Typography component="span" data-score-them="" sx={figure} style={{ color: gap <= 0 ? ahead : behind }}>{house}</Typography>
      <ScoreSide name={them} note={took?.who === 'them' ? `+${took.bills}` : ''} lit={false} align="left" />
    </Box>
  );
}
