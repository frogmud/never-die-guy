/**
 * The start screen: what the machine shows when nobody is playing, and what
 * the nav's Play lands on. The marquee, then New game and Settings, and
 * nothing else as a button (cloud task 25, September 30, 2026: one way in,
 * never a menu of peers). Anything else the machine keeps reachable, the rules
 * or pass and play, is a quiet link under the buttons.
 *
 * Nothing is saved past the tab and a match ends when its screen goes, so
 * there is never a Continue. Settings opens a dialog over this screen
 * (SettingsDialog.tsx, the screen renders it), the quick settings the
 * sidebar's Options tab shows during a match; since October 10, 2026 it never
 * switches that tab, which on a desktop changed nothing where the eye was.
 *
 * The hierarchy (the creator, November 19, 2026): the marquee sits close over
 * New game, which is the one filled button and the only brand red on the
 * screen, so the marquee's second line wears the bulbs' yellow here. Settings
 * is an outline. What the screen has to say is quiet helper text beside the
 * thing it is about, never a box of its own: how long the bills last, beside
 * the wallet. Each line is one run of
 * text that the browser balances (`text-wrap: balance`), so no width leaves
 * a last word alone on a line and none is broken by hand. How to play opens
 * the panel's Rules tab (the screen's `onRules`), where the rules are during
 * a hand too.
 *
 * NEVER DIE GUY
 */

import { useEffect, useRef } from 'react';
import { Box, Typography } from '@mui/material';
import { tokens } from '../../theme';
import { ActionButton, BUTTON_COLORS } from './TableMachine';
import { type } from './type';
import { MarqueeSign } from './MarqueeSign';
import { BillIcon } from './BillIcon';
import { SCORE_COLOR } from './palette';

// A quiet link, 40px tall on a phone so a thumb finds it (the phone's 56/48/40 targets).
export const linkSx = {
  ...type.body2,
  color: tokens.colors.text.secondary,
  background: 'none',
  border: 'none',
  padding: 0,
  display: 'inline-flex',
  alignItems: 'center',
  minHeight: { xs: 40, sm: 'auto' },
  cursor: 'pointer',
  textDecoration: 'underline',
  textUnderlineOffset: 3,
  '&:hover': { color: tokens.colors.text.primary },
  '&:focus-visible': { outline: `2px solid ${tokens.colors.text.primary}`, outlineOffset: 2 },
} as const;

export const panelSx = {
  width: '100%',
  maxWidth: 420,
  display: 'flex',
  flexDirection: 'column',
  gap: 1.5,
} as const;

/** The column the sign heads: the buttons' width, so the bulbs' outer edge and the buttons' edges are one line. */
export const signSx = {
  width: '100%',
  maxWidth: 420,
  display: 'flex',
  flexDirection: 'column',
} as const;

export interface StartLink {
  label: string;
  onClick: () => void;
}

/** A line of helper text: quiet, and wrapped so its lines are near the same length. */
const helperSx = {
  ...type.caption,
  m: 0,
  color: tokens.colors.text.secondary,
  textWrap: 'balance',
} as const;

interface StartScreenProps {
  /** The second line on the marquee: which machine this is. */
  sub: string;
  /** Opens the rules, where the machine keeps them: the panel's Rules tab. */
  onRules: () => void;
  onNewGame: () => void;
  onSettings: () => void;
  /** Quiet links after How to play. */
  links?: StartLink[];
  /** The session purse. Shown once there is anything in it. */
  wallet?: number;
  /** Beside the wallet: how long it lasts. */
  walletNote?: string;
  highScore?: number;
}

export function StartScreen({ sub, onRules, onNewGame, onSettings, links = [], wallet = 0, walletNote, highScore = 0 }: StartScreenProps) {
  const panel = useRef<HTMLDivElement>(null);

  // New game takes the focus, so Enter or Space starts one with no mouse.
  useEffect(() => {
    panel.current?.querySelector('button')?.focus();
  }, []);

  const purse = wallet > 0;
  return (
    // Centred in the stage while it fits; on a phone too short for it the stage scrolls it from the top.
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3.5, width: '100%', my: 'auto', py: 1 }}>
      <Box sx={signSx}><MarqueeSign title="Never Die Guy" sub={sub} subColor={SCORE_COLOR} caption="From HERO CORP" fill /></Box>
      <Box ref={panel} sx={panelSx}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          <ActionButton label="New game" color={BUTTON_COLORS.press} onClick={onNewGame} />
        </Box>
        <ActionButton label="Settings" color="transparent" quiet onClick={onSettings} />
        <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', columnGap: 2, rowGap: 0.5, px: 0.5 }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2.5, rowGap: 0.5 }}>
            <Box component="button" type="button" sx={linkSx} onClick={onRules}>How to play</Box>
            {links.map((link) => (
              <Box key={link.label} component="button" type="button" sx={linkSx} onClick={link.onClick}>{link.label}</Box>
            ))}
          </Box>
        </Box>
        {(purse || highScore > 0) && (
          <Box data-start-purse sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1.5, rowGap: 0.5, px: 0.5, pt: 1.5, borderTop: `1px solid ${tokens.colors.border}` }}>
            {purse && (
              <Typography component="div" sx={{ ...type.caption, color: tokens.colors.text.secondary, display: 'inline-flex', alignItems: 'center', gap: 0.75, whiteSpace: 'nowrap' }}>
                <BillIcon size={20} />
                Wallet <Box component="span" sx={{ ...type.mono, color: tokens.colors.text.primary }}>{wallet}</Box>
              </Typography>
            )}
            {highScore > 0 && <Typography component="div" sx={{ ...type.caption, color: tokens.colors.text.secondary, whiteSpace: 'nowrap' }}>Session best <Box component="span" sx={{ ...type.mono, color: tokens.colors.text.primary }}>{highScore}</Box></Typography>}
            {purse && walletNote && <Typography component="p" sx={{ ...helperSx, flex: '1 1 12rem', minWidth: 0 }}>{walletNote}</Typography>}
          </Box>
        )}
      </Box>
    </Box>
  );
}
