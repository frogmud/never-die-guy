/**
 * The brand red beside words too small to be red. The brand red never sets
 * words under 18px (#244): it is under 4.5 to 1 on the panels there, and it
 * never goes soft. The words stay white and this small square carries the
 * colour: the feeds' bad lines, the receipt's spending, a price out of reach.
 *
 * NEVER DIE GUY
 */

import { Box } from '@mui/material';
import { tokens } from '../../theme';

export function RedMark() {
  return <Box component="span" aria-hidden sx={{ display: 'inline-block', width: 6, height: 6, borderRadius: '1px', bgcolor: tokens.colors.primary, mr: 1, verticalAlign: 'middle', position: 'relative', top: -1 }} />;
}
