import { Box, Typography, Switch } from '@mui/material';
import ChevronIcon from '@mui/icons-material/ArrowForwardIosSharp';
import { tokens } from '@neverdieguy/tokens';

/** What ends the row, as in BONES "Setting Row" `Control`: a toggle, a way in, or a read-out. */
export type SettingRowControl = 'switch' | 'chevron' | 'value';

export interface SettingRowProps {
  title: string;
  description: string;
  /** Default `switch`. `chevron` opens something; `value` shows the current setting and opens it. */
  control?: SettingRowControl;
  /** The switch's state. Switch rows only. */
  checked?: boolean;
  /** Toggles the switch. Switch rows only. */
  onChange?: () => void;
  /** The read-out at the end of a `value` row, e.g. "High". */
  value?: string;
  /** Opens the setting. Chevron and value rows. */
  onClick?: () => void;
  isLast?: boolean;
  disabled?: boolean;
}

export function SettingRow({
  title,
  description,
  control = 'switch',
  checked = false,
  onChange,
  value,
  onClick,
  isLast = false,
  disabled = false,
}: SettingRowProps) {
  const activate = control === 'switch' ? onChange : onClick;
  return (
    <Box
      onClick={disabled ? undefined : activate}
      sx={{
        p: 2,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 2,
        borderBottom: isLast ? 'none' : `1px solid ${tokens.colors.border}`,
        cursor: disabled || !activate ? 'default' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        '&:hover': {
          backgroundColor: disabled || !activate ? 'transparent' : tokens.colors.background.elevated,
        },
      }}
    >
      <Box>
        <Typography variant="body1">{title}</Typography>
        <Typography variant="caption" sx={{ color: tokens.colors.text.disabled }}>
          {description}
        </Typography>
      </Box>
      {control === 'switch' && (
        <Switch
          checked={checked}
          onClick={(e) => e.stopPropagation()}
          onChange={onChange}
          disabled={disabled}
        />
      )}
      {control === 'chevron' && (
        <ChevronIcon aria-hidden sx={{ fontSize: 16, color: tokens.colors.text.secondary, flexShrink: 0 }} />
      )}
      {control === 'value' && (
        <Typography variant="body1" sx={{ color: tokens.colors.text.secondary, flexShrink: 0 }}>
          {value}
        </Typography>
      )}
    </Box>
  );
}
