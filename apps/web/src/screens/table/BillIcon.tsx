/**
 * A bill at icon size, the game's money beside a number: the shop's prices
 * and the purse. Same paper as the pile on the felt, so a price reads as the
 * bills it costs and not as coins (creator, September 26, 2026).
 *
 * NEVER DIE GUY
 */

import { Box } from '@mui/material';
import { MONEY, PAPER } from './MoneyPile';
import skullDome from '../../assets/ndg-skull-dome.svg';

export function BillIcon({ denomination = 1, size = 28 }: { denomination?: number; size?: number }) {
  const height = Math.round((size * 42) / 96);
  const [top, bottom] = PAPER[denomination] ?? PAPER[1];
  return (
    <Box
      component="span"
      aria-hidden
      sx={{
        position: 'relative',
        display: 'inline-block',
        flexShrink: 0,
        verticalAlign: 'middle',
        width: size,
        height,
        borderRadius: `${Math.max(2, Math.round(size / 24))}px`,
        background: `linear-gradient(180deg, ${top} 0%, ${bottom} 100%)`,
        border: `1px solid ${MONEY.ink}`,
        boxShadow: '0 1px 0 rgba(0,0,0,0.4)',
      }}
    >
      <Box component="span" sx={{ position: 'absolute', inset: 2, borderRadius: '2px', border: `1px solid ${MONEY.highlight}66` }} />
      <Box
        component="img"
        src={skullDome}
        alt=""
        sx={{ position: 'absolute', left: '50%', top: '50%', width: height * 0.5, height: height * 0.58, transform: 'translate(-50%, -50%)', opacity: 0.75 }}
      />
    </Box>
  );
}

/** The paper a price is printed on: the largest bill that fits it. */
export const billFor = (amount: number): number => (amount >= 10 ? 10 : amount >= 5 ? 5 : amount >= 2 ? 2 : 1);
