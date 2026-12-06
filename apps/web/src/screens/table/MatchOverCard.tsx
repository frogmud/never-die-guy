/**
 * Match result. Lighter than the run's GameOverModal on purpose: no staged
 * reveal, nothing written anywhere. NEW MATCH is focused on arrival.
 *
 * NEVER DIE GUY
 */

import { Box, Typography } from '@mui/material';
import { ActionButton, BUTTON_COLORS } from './ActionButton';
import { DEFAULT_PLAYER_NAME, type Seat, type SeatIndex } from '@ndg/ai-engine/ceelo-table';
import { tokens } from '../../theme';
import { type } from './type';

const cardSx = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 3,
  width: '100%',
  maxWidth: 420,
  mx: 'auto',
  textAlign: 'center',
} as const;

const resultSx = { ...type.hero } as const;

const scoresSx = {
  display: 'flex',
  gap: 4,
  justifyContent: 'center',
} as const;

const seatNameSx = { ...type.caption, color: tokens.colors.text.secondary } as const;
const seatScoreSx = { ...type.display1 } as const;
const bestSx = { ...type.body2, color: tokens.colors.warning } as const;
const buttonsSx = { display: 'flex', flexDirection: 'column', gap: 2, width: '100%' } as const;

interface MatchOverCardProps {
  seats: [Seat, Seat];
  winner: SeatIndex;
  highScore: number;
  /** The session purse after the count, and what this count paid into it. */
  wallet?: number;
  deposit?: number;
  /** Small print under the result. */
  note?: string;
  onNewMatch: () => void;
  onAttract: () => void;
  /** The two buttons' words where the table is a detour in another game's cabinet: Play again and Done (TableScreen's `onDone`). */
  labels?: { again: string; leave: string };
}

export function MatchOverCard({ seats, winner, highScore, wallet = 0, deposit = 0, note, onNewMatch, onAttract, labels }: MatchOverCardProps) {
  const winning = seats[winner];
  const humanLost = winning.isHouse;
  const headline = humanLost ? 'House wins' : winning.name === DEFAULT_PLAYER_NAME ? 'You win' : `${winning.name} wins`;

  return (
    <Box sx={cardSx} role="status">
      <Typography
        component="h1"
        sx={resultSx}
        style={{ color: humanLost ? tokens.colors.primary : tokens.colors.success }}
      >
        {headline}
      </Typography>
      <Box sx={scoresSx}>
        {seats.map((seat, index) => (
          <Box key={index}>
            <Typography component="div" sx={seatNameSx}>{seat.name}</Typography>
            <Typography component="div" sx={seatScoreSx}>{seat.score}</Typography>
          </Box>
        ))}
      </Box>
      {highScore > 0 && <Typography component="div" sx={bestSx}>Session best {highScore}</Typography>}
      {wallet > 0 && (
        <Typography component="div" sx={{ ...type.body2, color: tokens.colors.text.secondary }}>
          Wallet {wallet}{deposit > 0 ? `, ${deposit} from this match` : ''}
        </Typography>
      )}
      {note && <Typography component="div" sx={{ ...type.caption, color: tokens.colors.text.disabled }}>{note}</Typography>}
      <Box sx={buttonsSx}>
        <ActionButton label={labels?.again ?? 'New match'} color={BUTTON_COLORS.press} onClick={onNewMatch} focusOnMount />
        <ActionButton label={labels?.leave ?? 'Game menu'} color={tokens.colors.background.elevated} onClick={onAttract} />
      </Box>
    </Box>
  );
}
