import { useId } from 'react';
import { Box, Typography } from '@mui/material';
import { useSettings } from '../../../contexts/SettingsContext';
import { SupportSection } from '../../../components/SupportPage';
import { tokens } from '../../../theme';
import { type } from '../../../styles/type';
import { srOnly } from '../../../utils/sr-only';
import { TEXT_SIZES, TEXT_SIZE_LABELS } from '../../../utils/text-size';
import { SettingToggle } from '../SettingToggle';

/**
 * One of four, all in sight: native radios under their labels, so the arrows
 * walk them and a screen reader hears a group. No menu to open, and none of
 * MUI's Select in the page's download (it would have doubled it). The chosen
 * size is the white pill; the ring follows the keyboard onto the label.
 */
const SIZE_OPTION_SX = {
  ...type.control,
  position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
  minHeight: 44, px: 2, cursor: 'pointer', borderRadius: 999,
  border: `1px solid ${tokens.colors.border}`, color: tokens.colors.text.primary,
  '&:hover': { borderColor: tokens.colors.text.secondary },
  '&:has(input:checked)': { bgcolor: tokens.colors.text.primary, borderColor: tokens.colors.text.primary, color: tokens.colors.background.default },
  '&:has(input:focus-visible)': { outline: 'var(--focus-ring)', outlineOffset: 'var(--focus-ring-offset)' },
  '& input:focus-visible': { outline: 'none' },
};

export function AccessibilitySection() {
  const { reducedMotion, setReducedMotion, textSize, setTextSize } = useSettings();
  const labelId = useId();
  const descriptionId = useId();
  return (
    <SupportSection title="Display">
      <SettingToggle label="Reduced motion" description="Less animation around the site." checked={reducedMotion} onChange={setReducedMotion} />
      {/* Three sizes where there was one switch (utils/text-size.ts). */}
      <Box sx={{ py: 1 }}>
        <Typography component="span" id={labelId} sx={{ ...type.body1, fontWeight: 500, color: 'text.primary', display: 'block' }}>Text size</Typography>
        <Typography component="span" id={descriptionId} sx={{ ...type.body1, display: 'block', pr: 7 }}>
          Make text easier to read across the site. Comic lettering and artwork stay as drawn.
        </Typography>
        <Box role="radiogroup" aria-labelledby={labelId} aria-describedby={descriptionId} sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1.5 }}>
          {TEXT_SIZES.map(size => (
            <Box component="label" key={size} sx={SIZE_OPTION_SX}>
              <Box component="input" type="radio" name="text-size" value={size} checked={textSize === size} onChange={() => setTextSize(size)} sx={srOnly} />
              {TEXT_SIZE_LABELS[size]}
            </Box>
          ))}
        </Box>
      </Box>
    </SupportSection>
  );
}
