/**
 * The dice table's front: the start screen (New game against the house,
 * Settings) with pass and play as a quiet link, and the names form it opens.
 * This is the table's front, at /play/table and behind Roll dice at /play;
 * `back` is the plain way from it to the brawler's ready screen.
 *
 * NEVER DIE GUY
 */

import { useId, useState } from 'react';
import { Box, FormControl, InputLabel, OutlinedInput } from '@mui/material';
import { DEFAULT_PLAYER_NAME, type TableMode } from '@ndg/ai-engine/ceelo-table';
import { tokens } from '../../theme';
import { ActionButton, BUTTON_COLORS } from './TableMachine';
import { StartScreen, panelSx, signSx, type StartLink } from './StartScreen';
import { MarqueeSign } from './MarqueeSign';
import { SCORE_COLOR } from './palette';

/**
 * A name field for pass and play: what MUI's TextField renders for an
 * outlined, small, full-width field, built from its parts. TextField imports
 * Select for its `select` prop, and with it Menu, MenuList and two more input
 * variants, 8 kB of the table's first download for two fields that never
 * open a menu.
 */
function NameField({ label, value, onChange, autoFocus = false }: { label: string; value: string; onChange: (value: string) => void; autoFocus?: boolean }) {
  const id = useId();
  return (
    <FormControl variant="outlined" size="small" fullWidth>
      <InputLabel htmlFor={id} id={`${id}-label`}>{label}</InputLabel>
      <OutlinedInput id={id} label={label} value={value} onChange={(e) => onChange(e.target.value)} autoFocus={autoFocus} autoComplete="off" fullWidth />
    </FormControl>
  );
}

interface AttractScreenProps {
  highScore: number;
  /** The session purse, shown once there is anything in it. */
  wallet?: number;
  onStart: (mode: TableMode, names: [string, string?]) => void;
  onSettings: () => void;
  /** How to play: the panel's Rules tab. */
  onRules: () => void;
  /** Quiet links after the table's own: whatever else the build around the machine has to open. */
  links?: StartLink[];
}

export function AttractScreen({ highScore, wallet = 0, onStart, onSettings, onRules, links: more = [] }: AttractScreenProps) {
  const [view, setView] = useState<'menu' | 'names'>('menu');
  const [names, setNames] = useState<[string, string]>(['', '']);

  const startPass = () => onStart('pass', [names[0].trim() || 'Player 1', names[1].trim() || 'Player 2']);

  if (view === 'menu') {
    const links: StartLink[] = [{ label: 'Pass and play', onClick: () => setView('names') }];
    links.push(...more);
    return (
      <StartScreen
        sub="Dice game"
        onRules={onRules}
        walletNote="Bills last until you close this tab."
        onNewGame={() => onStart('solo', [DEFAULT_PLAYER_NAME])}
        onSettings={onSettings}
        links={links}
        wallet={wallet}
        highScore={highScore}
      />
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3.5, width: '100%', my: 'auto', py: 1 }}>
      <Box sx={signSx}><MarqueeSign title="Never Die Guy" sub="Dice game" subColor={SCORE_COLOR} caption="From HERO CORP" fill /></Box>
      <Box component="form" sx={panelSx} onSubmit={(event) => { event.preventDefault(); startPass(); }}>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <NameField label="Player 1" value={names[0]} onChange={(name) => setNames([name.slice(0, 12), names[1]])} autoFocus />
          <NameField label="Player 2" value={names[1]} onChange={(name) => setNames([names[0], name.slice(0, 12)])} />
        </Box>
        {/* The form's submit, so Enter in a name field starts the match as the click does; the form's onSubmit is the one path. */}
        <ActionButton label="Start" color={BUTTON_COLORS.press} type="submit" />
        <ActionButton label="Back" color={tokens.colors.background.elevated} onClick={() => setView('menu')} />
      </Box>
    </Box>
  );
}
