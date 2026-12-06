/**
 * The shop, for now: the purse's count and one line. The machine is not
 * stocked yet, so nothing is sold and nothing is spent; the view is here so
 * the way in and the way back are the ones the stocked shop will have (the
 * creator's Play route requirements, step 3: "Keep the shop as a temporary
 * view"). Done goes back to the lead who was standing ready, and so does the
 * browser's Back (detour.ts).
 *
 * It stands in the stage, in the screen's place, and scrolls inside the
 * cabinet when it is taller than the stage.
 *
 * NEVER DIE GUY
 */

import { Box, Typography } from '@mui/material';
import { tokens } from '../../theme';
import { ActionButton } from '../table/ActionButton';
import { BillIcon } from '../table/BillIcon';
import { NEXT_COLOR, NEXT_INK } from '../table/palette';
import { type } from '../table/type';

/** The shop's one line while the machine is empty. The creator's to change. */
export const SHOP_LINE = 'The machine is not stocked yet.';

interface ShopViewProps {
  /** The purse's bills. */
  wallet: number;
  onDone: () => void;
}

export function ShopView({ wallet, onDone }: ShopViewProps) {
  return (
    <Box role="region" aria-labelledby="play-shop-title" sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, width: '100%', maxWidth: 420, mx: 'auto', my: 'auto', px: 2, py: 2, textAlign: 'center' }}>
      <Typography id="play-shop-title" component="h2" sx={{ ...type.display1, m: 0 }}>Shop</Typography>
      <Typography component="div" sx={{ ...type.body1, color: tokens.colors.text.secondary, display: 'inline-flex', alignItems: 'center', gap: 1 }}>
        <BillIcon size={24} />
        Wallet <Box component="span" sx={{ ...type.monoLarge, color: tokens.colors.text.primary }}>{wallet}</Box>
      </Typography>
      <Typography component="p" sx={{ ...type.body1, color: tokens.colors.text.primary, m: 0 }}>{SHOP_LINE}</Typography>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: '100%' }}>
        <ActionButton label="Done" color={NEXT_COLOR} textColor={NEXT_INK} onClick={onDone} focusOnMount />
      </Box>
    </Box>
  );
}
