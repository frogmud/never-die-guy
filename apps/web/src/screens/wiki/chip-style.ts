/**
 * The Diepedia's chip, in a module of its own so the sidebar's search can wear
 * it without loading the index's filter sheet.
 *
 * NEVER DIE GUY
 */

import { tokens } from '../../theme';
import { type } from '../../styles/type';

/**
 * The index's chips, the sort and the phone's active filters: a small solid
 * pill on the elevated surface with no outline, so it cannot be mistaken for
 * the find field, which is outlined and transparent (creator, September 26,
 * 2026: the sort is a smaller actionable chip, not another bar).
 */
export const wikiChipSx = {
  height: 28,
  borderRadius: 999,
  border: 'none',
  bgcolor: tokens.colors.background.elevated,
  color: tokens.colors.text.primary,
  ...type.label,
  '& .MuiChip-label': { px: 1.25 },
  // Focus is the ring (Root's global styles), not a fill. The chip rests on
  // elevated, so hover steps to paper, as the ui Button's subtle variant does.
  '&.Mui-focusVisible': { bgcolor: tokens.colors.background.elevated },
  '&:hover': { bgcolor: tokens.colors.background.paper },
  '& .MuiChip-deleteIcon': { color: tokens.colors.text.secondary, fontSize: 18, mr: 0.5, '&:hover': { color: tokens.colors.text.primary } },
} as const;
