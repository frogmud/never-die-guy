/**
 * The receipt of a run, shown as the table's count is (MatchOverCard.tsx): a
 * head, the figures, and the way on. The figures are the game's own, handed
 * through its seam as the run ends: the bills picked up, the knockouts, the
 * time and the continues. A run that reaches the Stairs door reads Skyway
 * clear, the creator's word for it (his Play route requirements, December 4,
 * 2026); one that is lost reads as the game's own screen does.
 *
 * Under the figures stand the settlement's two lines (settle.ts, cloud task
 * 86), as the table's count has them: the tab's best clear for this lead, by
 * fewest continues, then most bills, then the fastest time, and the purse with
 * what this run paid into it. Both last for the tab. A fall pays what it
 * picked up and is never a best.
 *
 * Play again is the one action and has the focus on arrival: it goes back to
 * ready with the same lead.
 *
 * NEVER DIE GUY
 */

import { Box, Typography } from '@mui/material';
import type { BrawlerReceipt } from 'virtual:ndg-brawler';
import { tokens } from '../../theme';
import { ActionButton, BUTTON_COLORS } from '../table/ActionButton';
import { type } from '../table/type';
import { Counter } from './Counter';
import { bestLine, walletLine, type Settled } from './settle';

/** A stage too short for the card as the table's count stands (a phone on its side): the figures go in one row, so the head and Play again both show without a scroll. */
const SHORT = '@media (max-height: 540px)';
/** The smallest upright phones: the settlement's lines go under Play again, so at the largest text size the head, the figures and the button still show on arrival and the lines are a scroll away. */
const SMALL = '@media (max-height: 600px) and (orientation: portrait)';

/** The head of a receipt: his word for a clear, the game's own for a run that is lost. */
export const receiptHead = (receipt: Pick<BrawlerReceipt, 'cleared'>) => (receipt.cleared ? 'Skyway clear' : 'Game over');

interface ReceiptCardProps {
  receipt: BrawlerReceipt;
  /** The run's settlement: what it paid into the purse, and the tab's best for its lead. */
  settled: Settled | null;
  /** The purse's bills, the run's among them. */
  wallet: number;
  onAgain: () => void;
}

export function ReceiptCard({ receipt, settled, wallet, onAgain }: ReceiptCardProps) {
  const bills = '$' + receipt.bills;
  return (
    <Box role="status" sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, width: '100%', maxWidth: 420, mx: 'auto', my: 'auto', px: 2, py: 2, textAlign: 'center', [SHORT]: { gap: 1.5, maxWidth: 640, py: 1 } }}>
      <Typography
        component="h2"
        sx={{ ...type.hero, fontSize: { xs: '2.25rem', sm: '3rem' }, m: 0, [SHORT]: { fontSize: '1.75rem' } }}
        style={{ color: receipt.cleared ? tokens.colors.success : tokens.colors.primary }}
      >
        {receiptHead(receipt)}
      </Typography>
      <Typography component="div" sx={{ ...type.body2, color: tokens.colors.text.secondary }}>{receipt.name}</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1, width: '100%', [SHORT]: { gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' } }}>
        <Counter label="Bills" value={bills} />
        <Counter label="Knockouts" value={String(receipt.knockouts)} />
        <Counter label="Time" value={receipt.time} />
        <Counter label="Continues" value={String(receipt.continues)} />
      </Box>
      {(settled?.best || wallet > 0) && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, [SMALL]: { order: 1 } }}>
          {settled?.best && <Typography component="div" sx={{ ...type.body2, color: tokens.colors.warning }}>{bestLine(settled.best)}</Typography>}
          {wallet > 0 && <Typography component="div" sx={{ ...type.body2, color: tokens.colors.text.secondary }}>{walletLine(wallet, settled?.paid ?? 0)}</Typography>}
        </Box>
      )}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: '100%' }}>
        <ActionButton label="Play again" color={BUTTON_COLORS.press} onClick={onAgain} focusOnMount />
      </Box>
    </Box>
  );
}
