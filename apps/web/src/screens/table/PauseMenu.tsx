/**
 * The phone's pause menu. On a small screen the sidebar has no room beside
 * the machine, and the old drawer behind a hamburger was easy to miss and did
 * nothing to the game. This is one full-screen dialog: opening it pauses the
 * match (the screen owns that), the sidebar's tabs fill it (Game, Rules,
 * Options), and Resume or Leave game sit at the bottom with what leaving
 * ends. Outside a match the same dialog is a plain menu with a close.
 *
 * NEVER DIE GUY
 */

import type { ReactNode } from 'react';
import { Box, Dialog, IconButton, Typography } from '@mui/material';
import CloseSharpIcon from '@mui/icons-material/CloseSharp';
import { tokens } from '../../theme';
import { type } from './type';
import { ActionButton, BUTTON_COLORS } from './ActionButton';

interface PauseMenuProps {
  open: boolean;
  /** True while a match is paused behind the menu: the title reads Paused and Resume and Leave show. */
  paused: boolean;
  /** Close, and resume if paused. */
  onClose: () => void;
  onQuit: () => void;
  /** The sidebar, embedded. */
  children: ReactNode;
  /** What leaving ends, where it is not a match (the brawler's run). */
  line?: string;
}

export function PauseMenu({ open, paused, onClose, onQuit, children, line = 'Leaving ends the current match.' }: PauseMenuProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullScreen
      aria-labelledby="pause-menu-title"
      PaperProps={{ sx: { bgcolor: tokens.colors.background.paper, display: 'flex', flexDirection: 'column' } }}
    >
      {/* The menu covers the whole screen, so in the iPhone app its bar clears the status bar itself. */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pl: 2, pr: 1, boxSizing: 'content-box', height: 56, pt: 'env(safe-area-inset-top)', flexShrink: 0, borderBottom: `1px solid ${tokens.colors.border}` }}>
        <Typography id="pause-menu-title" component="h2" sx={{ ...type.display2, m: 0, color: paused ? tokens.colors.warning : tokens.colors.text.primary }}>
          {paused ? 'Paused' : 'Menu'}
        </Typography>
        <IconButton onClick={onClose} aria-label={paused ? 'Resume' : 'Close menu'} sx={{ color: tokens.colors.text.primary }}>
          <CloseSharpIcon />
        </IconButton>
      </Box>
      <Box sx={{ flex: 1, minHeight: 0, display: 'flex' }}>{children}</Box>
      {paused && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, p: 2, pb: 'max(16px, env(safe-area-inset-bottom))', flexShrink: 0, borderTop: `1px solid ${tokens.colors.border}` }}>
          <ActionButton label="Resume" color={BUTTON_COLORS.go} onClick={onClose} focusOnMount />
          <ActionButton label="Leave game" color={tokens.colors.background.elevated} onClick={onQuit} />
          {/* Under the button it describes; above Resume it read as a warning about resuming. */}
          <Typography sx={{ ...type.caption, color: tokens.colors.text.secondary, textAlign: 'center', m: 0 }}>{line}</Typography>
        </Box>
      )}
    </Dialog>
  );
}
