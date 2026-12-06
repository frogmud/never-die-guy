import { useId } from 'react';
import { Box, Typography } from '@mui/material';
import { Switch } from '@neverdieguy/ui';
import { type } from '../../styles/type';

export function SettingToggle({ label, description, checked, onChange }: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  // Link the description to the input so screen readers announce it with the
  // switch, not just the label.
  const descriptionId = useId();
  return (
    <Box sx={{ py: 1, '& .MuiFormControlLabel-root': { m: 0, width: '100%', flexDirection: 'row-reverse', justifyContent: 'space-between', gap: 2 }, '& .MuiFormControlLabel-label': { ...type.body1, fontWeight: 500 } }}>
      <Switch label={label} checked={checked} onChange={onChange} inputProps={{ 'aria-describedby': descriptionId }} />
      <Typography component="span" id={descriptionId} sx={{ ...type.body1, display: 'block', pr: 7 }}>
        {description}
      </Typography>
    </Box>
  );
}
