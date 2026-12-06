import { Box, Slider, Typography } from '@mui/material';
import { SupportSection } from '../../../components/SupportPage';
import { tokens } from '../../../theme';
import { type } from '../../../styles/type';
import { useGameSettings } from '../../../contexts/GameSettingsContext';
import { useSoundContext } from '../../../contexts/SoundContext';
import { SettingToggle } from '../SettingToggle';

export function AudioSection() {
  const { masterVolume, setMasterVolume } = useGameSettings();
  const { soundEnabled, setSoundEnabled, playUIClick } = useSoundContext();

  return (
    <SupportSection title="Sound">
      <SettingToggle label="Sound effects" description="Dice, impacts, and little clicks." checked={soundEnabled} onChange={setSoundEnabled} />
      <Box sx={{ mt: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
          <Typography component="span" id="settings-volume-label" sx={{ ...type.body1, fontWeight: 500, color: tokens.colors.text.primary }}>Volume</Typography>
          <Typography component="span" sx={{ ...type.body1, fontFamily: tokens.fonts.mono, fontVariantNumeric: 'tabular-nums' }}>{Math.round(masterVolume * 100)}%</Typography>
        </Box>
        <Slider aria-labelledby="settings-volume-label" value={Math.round(masterVolume * 100)} min={0} max={100}
          disabled={!soundEnabled} onChange={(_, value) => setMasterVolume((value as number) / 100)}
          onChangeCommitted={playUIClick} getAriaValueText={value => `${value}%`}
          sx={{ maxWidth: 320, display: 'block', mx: 1, width: 'calc(100% - 16px)' }} />
      </Box>
    </SupportSection>
  );
}
