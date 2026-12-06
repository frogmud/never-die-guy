/**
 * Settings from the start screen: the quick settings in a small dialog over
 * the menu, on both machines and both viewports, and a line to the site's
 * settings page for the rest. The pattern browser games use for a title
 * screen's Settings: an overlay over what the player was looking at, closed
 * back to it, never a change somewhere else on the page. Until October 10,
 * 2026 the button switched the sidebar's tab to Options beside the stage on a
 * desktop (nothing moved where the eye was), and opened the phone's whole
 * menu on that tab. The sidebar's Options tab stays for a match in progress,
 * where a panel beside the board is the right place for it.
 *
 * Closing returns the focus to the Settings button, so the keyboard keeps its
 * place on the menu. `docs/handoff/2026-10-10-start-settings.md` is the record.
 *
 * NEVER DIE GUY
 */

import { useId } from 'react';
import { Box, Dialog, DialogContent, Link, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { tokens } from '../../theme';
import { type } from './type';
import { ActionButton } from './ActionButton';
import { SettingRows } from './SettingsTab';

interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsDialog({ open, onClose }: SettingsDialogProps) {
  const titleId = useId();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      aria-labelledby={titleId}
      PaperProps={{
        sx: {
          bgcolor: tokens.colors.background.paper,
          border: `1px solid ${tokens.colors.border}`,
          borderRadius: 3,
          width: '100%',
          maxWidth: 360,
        },
      }}
    >
      <DialogContent sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Typography id={titleId} component="h2" sx={{ ...type.display1, textAlign: 'center', m: 0 }}>Settings</Typography>
        <SettingRows />
        <Typography sx={{ ...type.body2, color: tokens.colors.text.secondary, textAlign: 'center', m: 0 }}>
          Volume, text size and motion are in the{' '}
          <Link component={RouterLink} to="/settings" sx={{ color: tokens.colors.text.primary }}>site settings</Link>.
        </Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column' }}>
          <ActionButton label="Close" color={tokens.colors.background.elevated} onClick={onClose} />
        </Box>
      </DialogContent>
    </Dialog>
  );
}
