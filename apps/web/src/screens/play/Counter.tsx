/**
 * A figure in a box with its label over it, as the table's panel counts
 * (TableSidebar.tsx's Counter): the receipt's four figures.
 *
 * NEVER DIE GUY
 */

import { Box, Typography } from '@mui/material';
import { tokens } from '../../theme';
import { type } from '../table/type';

export function Counter({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ flex: 1, p: 1.5, borderRadius: 2, border: `1px solid ${tokens.colors.border}`, textAlign: 'center', minWidth: 0 }}>
      <Typography sx={{ ...type.caption, color: tokens.colors.text.secondary, mb: 0.5 }}>{label}</Typography>
      <Typography sx={{ ...type.monoLarge, color: tokens.colors.text.primary }}>{value}</Typography>
    </Box>
  );
}
