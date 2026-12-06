import { Box, Typography } from '@mui/material';
import SoundIcon from '@mui/icons-material/VolumeUpSharp';
import ThemeIcon from '@mui/icons-material/Brightness6Sharp';
import { tokens } from '../../theme';
import { useSoundContext } from '../../contexts/SoundContext';
import { useGameSettings } from '../../contexts/GameSettingsContext';
import { optionSwitch } from './late-pieces';

/** A small MUI Switch's box, held until the switches arrive, so the rows keep their size. */
const SWITCH_SPACE = { width: 40, height: 24, flexShrink: 0 } as const;

/** The sidebar's Options tab: the quick settings under a heading. */
export function SettingsTab() {
  return (
    <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 2, height: '100%' }}>
      <Typography sx={{ fontWeight: 600, fontSize: '1rem', mb: 1 }}>
        Quick settings
      </Typography>
      <SettingRows />
    </Box>
  );
}

/**
 * The quick settings, Sound effects and Animations, as rows: the Options tab
 * during a match and the start screen's dialog (SettingsDialog.tsx) show the
 * same two.
 */
export function SettingRows() {
  // Sound from global context (persisted)
  const { soundEnabled, setSoundEnabled, playUIClick } = useSoundContext();

  // Game settings from global context (persisted)
  const { animationsEnabled, setAnimationsEnabled } = useGameSettings();

  // The switches load after the machine's first screen (late-pieces.ts); the
  // tab is a press away, so they are in by the time it opens.
  const Switch = optionSwitch.use()?.default;

  return (
    <>
      {/* Sound Toggle */}
      <SettingRow
        icon={<SoundIcon sx={{ fontSize: 20 }} />}
        label="Sound effects"
        control={Switch ? (
          <Switch
            checked={soundEnabled}
            slotProps={{ input: { 'aria-label': 'Sound effects' } }}
            onChange={(e) => { playUIClick(); setSoundEnabled(e.target.checked); }}
            size="small"
          />
        ) : <Box sx={SWITCH_SPACE} />}
      />

      {/* Animations Toggle */}
      <SettingRow
        icon={<ThemeIcon sx={{ fontSize: 20 }} />}
        label="Animations"
        control={Switch ? (
          <Switch
            checked={animationsEnabled}
            slotProps={{ input: { 'aria-label': 'Animations' } }}
            onChange={(e) => { playUIClick(); setAnimationsEnabled(e.target.checked); }}
            size="small"
          />
        ) : <Box sx={SWITCH_SPACE} />}
      />
    </>
  );
}

// Setting Row Component
interface SettingRowProps {
  icon: React.ReactNode;
  label: string;
  control: React.ReactNode;
}

/** One setting's row: the two above, and whatever a game in the cabinet adds beside them (the brawler's speed, buttons and gore). */
export function SettingRow({ icon, label, control }: SettingRowProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        p: 2,
        borderRadius: 2,
        bgcolor: tokens.colors.background.elevated,
        border: `1px solid ${tokens.colors.border}`,
      }}
    >
      <Box sx={{ color: tokens.colors.text.secondary }}>{icon}</Box>
      <Typography sx={{ fontSize: '0.875rem', flex: 1 }}>{label}</Typography>
      {control}
    </Box>
  );
}
