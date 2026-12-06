/**
 * The mat the table plays on (creator, November 19, 2026): dark and
 * nearly colourless, with still rings running out from the dice, as in his
 * old dice videos. No felt. The battle's mat had it first; the dice table
 * took it the same day.
 *
 * NEVER DIE GUY
 */

import { Box } from '@mui/material';
import { tokens } from '../../theme';

/** The mat's own surface: its ground, its edge and the shade inside it. Layout is the machine's. */
export const matSx = {
  position: 'relative',
  borderRadius: 3,
  overflow: 'hidden',
  bgcolor: tokens.colors.background.default,
  border: `1px solid ${tokens.colors.border}`,
  boxShadow: 'inset 0 0 40px rgba(0,0,0,0.6)',
} as const;

/** The rings, still, centred where the dice are (`at`, a CSS position). A phone's are closer together. */
export function MatRings({ at, small = false }: { at: string; small?: boolean }) {
  return <Box aria-hidden sx={{ position: 'absolute !important', inset: 0, pointerEvents: 'none' }} style={{ background: `repeating-radial-gradient(circle at ${at}, rgba(255,255,255,0.055) 0 1px, transparent 1px ${small ? 22 : 30}px)` }} />;
}
