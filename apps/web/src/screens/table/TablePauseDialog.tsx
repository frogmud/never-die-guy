/**
 * Pause. Resume or leave the game. No router, so the standalone build uses
 * it as it is.
 *
 * NEVER DIE GUY
 */

import { useId } from 'react';
import { Box, Dialog, DialogContent, Typography } from '@mui/material';
import { tokens } from '../../theme';
import { type } from './type';
import { ActionButton, BUTTON_COLORS } from './ActionButton';

interface TablePauseDialogProps {
  open: boolean;
  onResume: () => void;
  onQuit: () => void;
  /** What leaving ends, where it is not a match (the brawler's run). */
  line?: string;
}

export function TablePauseDialog({ open, onResume, onQuit, line = 'This ends the current match.' }: TablePauseDialogProps) {
  const titleId = useId();
  const lineId = useId();
  return (
    <Dialog
      open={open}
      onClose={onResume}
      aria-labelledby={titleId}
      aria-describedby={lineId}
      PaperProps={{
        sx: {
          bgcolor: tokens.colors.background.paper,
          border: `1px solid ${tokens.colors.border}`,
          borderRadius: 3,
          minWidth: 300,
        },
      }}
    >
      <DialogContent sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Typography id={titleId} component="h2" sx={{ ...type.display1, textAlign: 'center', m: 0 }}>Paused</Typography>
        <Typography id={lineId} sx={{ ...type.body2, color: tokens.colors.text.secondary, textAlign: 'center' }}>
          {line}
        </Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <ActionButton label="Resume" color={BUTTON_COLORS.go} onClick={onResume} focusOnMount />
          <ActionButton label="Leave game" color={tokens.colors.background.elevated} onClick={onQuit} />
        </Box>
      </DialogContent>
    </Dialog>
  );
}
