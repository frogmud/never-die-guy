import { TextField as MuiTextField, SxProps, Theme } from '@mui/material';
import { tokens } from '@neverdieguy/tokens';

export interface TextFieldProps {
  value?: string;
  label?: string;
  placeholder?: string;
  helperText?: string;
  error?: boolean;
  disabled?: boolean;
  type?: string;
  /** Small by default. Medium has the Textarea's padding, for a field in a form with one. */
  size?: 'small' | 'medium';
  onChange?: (value: string) => void;
  sx?: SxProps<Theme>;
}

/**
 * TextField - single-line text input. Maps to the BONES "Text Field" component
 * (State=Default|Focus|Error). MUI handles focus styling; `error` drives the error state.
 */
export function TextField({
  value,
  label,
  placeholder,
  helperText,
  error,
  disabled,
  type,
  size = 'small',
  onChange,
  sx,
}: TextFieldProps) {
  return (
    <MuiTextField
      fullWidth
      size={size}
      value={value}
      label={label}
      placeholder={placeholder}
      helperText={helperText}
      error={error}
      disabled={disabled}
      type={type}
      onChange={(e) => onChange?.(e.target.value)}
      sx={{
        '& .MuiOutlinedInput-root': {
          backgroundColor: tokens.colors.background.paper,
          '& fieldset': { borderColor: tokens.colors.border },
          '&.Mui-focused fieldset': { borderColor: tokens.colors.info },
        },
        // The label on the border follows the border: the focus blue, not the
        // theme's primary, which left a red label over a blue outline. An error
        // keeps its red.
        '& .MuiInputLabel-root.Mui-focused:not(.Mui-error)': { color: tokens.colors.info },
        ...sx,
      }}
    />
  );
}
