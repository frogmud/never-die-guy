/**
 * The phone's chrome around a machine: the table wears it, and the next
 * machine gets it free.
 *
 * PhoneMenu is the full-screen menu: it is open whenever the match is paused,
 * so a pause from anywhere (Escape, the sidebar) always shows why the dice
 * stopped, and outside a match it is a plain menu. HistoryLine is the bar
 * under the board on every phone stage: the last line of the feed, the
 * score, and at its right the one button, pause during a match and menu
 * otherwise. The button used to float over the stage as a FAB, where it sat
 * on the Roll button, the draft's Back and the attract's rules (creator's
 * screenshots, September 27, 2026); in the bar it covers nothing.
 *
 * NEVER DIE GUY
 */

import type { MouseEvent, ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import MenuSharpIcon from '@mui/icons-material/MenuSharp';
import PauseSharpIcon from '@mui/icons-material/PauseSharp';
import { tokens } from '../../theme';
import { type } from './type';
import { PauseMenu } from './PauseMenu';

interface PhoneMenuProps {
  paused: boolean;
  /** Opened as a plain menu, outside a match. */
  menuOpen: boolean;
  /** Close, and resume if paused. */
  onClose: () => void;
  onQuit: () => void;
  /** The sidebar, embedded. */
  children: ReactNode;
  /** What leaving ends, where it is not a match (the brawler's run). */
  line?: string;
}

export function PhoneMenu({ paused, menuOpen, onClose, onQuit, children, line }: PhoneMenuProps) {
  return (
    <PauseMenu open={menuOpen || paused} paused={paused} onClose={onClose} onQuit={onQuit} line={line}>
      {children}
    </PauseMenu>
  );
}

/** The bar's height, for anything that has to clear it. */
export const HISTORY_LINE_HEIGHT = 56;

interface HistoryLineProps {
  /** What the tap does, the same word the button's icon says. */
  label: 'Pause' | 'Menu';
  /** The last feed line, or the empty-state text when there is none yet. */
  text: string;
  empty: boolean;
  /** The score, right-aligned. */
  detail: ReactNode;
  /** Handed the press, so a host can put the focus on the bar itself (a tap in Safari leaves it where it was). */
  onClick: (event: MouseEvent<HTMLElement>) => void;
}

export function HistoryLine({ label, text, empty, detail, onClick }: HistoryLineProps) {
  const pause = label === 'Pause';
  return (
    <Box
      component="button"
      type="button"
      onClick={onClick}
      aria-label={label}
      sx={{
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        minHeight: HISTORY_LINE_HEIGHT,
        pl: 2,
        pr: 1,
        py: 0.75,
        // The home indicator's inset, unless something under the bar has already taken it (`--inset-bottom`).
        pb: 'max(6px, var(--inset-bottom, env(safe-area-inset-bottom)))',
        bgcolor: tokens.colors.background.paper,
        borderTop: `1px solid ${tokens.colors.border}`,
        borderLeft: 'none',
        borderRight: 'none',
        borderBottom: 'none',
        color: tokens.colors.text.primary,
        cursor: 'pointer',
        textAlign: 'left',
        // The ring, inset: the bar runs edge to edge, where an outside ring would be cut off.
        '&:focus-visible': { outline: `2px solid ${tokens.colors.text.primary}`, outlineOffset: -2 },
      }}
    >
      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 0.25 }}>
        <Typography sx={{ ...type.mono, color: empty ? tokens.colors.text.disabled : tokens.colors.text.primary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {text}
        </Typography>
        <Typography sx={{ ...type.caption, color: tokens.colors.text.secondary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {detail}
        </Typography>
      </Box>
      {/* The one button, drawn in the bar: yellow pause during a match, and a quiet menu otherwise. The menu was
          the brand red until November 19, 2026; on a start screen that red is New game's alone. */}
      <Box
        aria-hidden
        sx={{
          flexShrink: 0,
          width: 44,
          height: 44,
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: pause ? tokens.colors.warning : tokens.colors.background.elevated,
          color: pause ? tokens.colors.background.default : tokens.colors.text.primary,
          border: pause ? 'none' : `1px solid ${tokens.colors.border}`,
          boxShadow: '0 2px 0 rgba(0,0,0,0.35)',
        }}
      >
        {pause ? <PauseSharpIcon /> : <MenuSharpIcon />}
      </Box>
    </Box>
  );
}
