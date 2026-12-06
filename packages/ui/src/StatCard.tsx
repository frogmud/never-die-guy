import { ReactNode } from 'react';
import { Box, Typography, SxProps, Theme } from '@mui/material';
import { tokens } from '@neverdieguy/tokens';
import { BaseCard } from './BaseCard';

export interface StatCardProps {
  /** The line under the value, in sentence case. Omit it for a bare number, the Figma set's Number variant. */
  label?: string;
  value: string | number;
  icon?: ReactNode;
  sx?: SxProps<Theme>;
}

export function StatCard({ label, value, icon, sx }: StatCardProps) {
  return (
    <BaseCard padding={2} sx={sx}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        {icon && (
          <Box
            sx={{
              color: tokens.colors.primary,
              display: 'flex',
              alignItems: 'center',
            }}
          >
            {icon}
          </Box>
        )}
        {/* The value is the point: the featured stat role, mono 32/36 (28/32
            on phones). Its label sits 4 under it as a label, secondary rather
            than disabled, because it is active information. */}
        <Box>
          <Typography component="p" sx={{ fontFamily: tokens.fonts.mono, fontWeight: 500, fontSize: { xs: '1.75rem', sm: '2rem' }, lineHeight: { xs: 32 / 28, sm: 36 / 32 }, m: 0 }}>
            {value}
          </Typography>
          {label && (
            <Typography component="p" sx={{ fontSize: '0.8125rem', lineHeight: 18 / 13, fontWeight: 400, color: tokens.colors.text.secondary, mt: 0.5, mb: 0 }}>
              {label}
            </Typography>
          )}
        </Box>
      </Box>
    </BaseCard>
  );
}
