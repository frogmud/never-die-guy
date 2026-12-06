import { Switch as MuiSwitch, FormControlLabel, SwitchProps as MuiSwitchProps, SxProps, Theme } from '@mui/material';
import { tokens } from '@neverdieguy/tokens';

export interface SwitchProps {
  checked?: boolean;
  disabled?: boolean;
  size?: 'default' | 'small';
  /** Optional label rendered to the right. */
  label?: string;
  onChange?: (checked: boolean) => void;
  /** Attributes for the underlying checkbox input (e.g. aria-describedby). */
  inputProps?: MuiSwitchProps['inputProps'];
  sx?: SxProps<Theme>;
}

/**
 * Switch - maps to the BONES "Switch" component (State=Off|On x Size=Default|Small).
 * NDG switches are red (the brand primary) when on, not green.
 */
export function Switch({ checked, disabled, size = 'default', label, onChange, inputProps, sx }: SwitchProps) {
  const control = (
    <MuiSwitch
      checked={checked}
      disableRipple
      disabled={disabled}
      size={size === 'small' ? 'small' : 'medium'}
      // slotProps, not inputProps: MUI 7's Switch always sends its own
      // slotProps.input (for role="switch"), which replaces inputProps whole.
      slotProps={{ input: inputProps }}
      onChange={(e) => onChange?.(e.target.checked)}
      sx={{
        '& .Mui-checked': { color: tokens.colors.primary },
        '& .Mui-checked + .MuiSwitch-track': {
          backgroundColor: tokens.colors.primary,
          opacity: tokens.opacity.track,
        },
        ...sx,
      }}
    />
  );

  if (!label) return control;
  return (
    <FormControlLabel
      control={control}
      label={label}
      disabled={disabled}
      sx={{ color: tokens.colors.text.primary }}
    />
  );
}
