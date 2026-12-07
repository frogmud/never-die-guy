/**
 * Do and don't, side by side on two cards. Each pair is one decision a
 * reader is likely to face, written as the rule and its common mistake.
 */

import { Box, Typography } from '@mui/material';
import DoIcon from '@mui/icons-material/CheckCircleSharp';
import DontIcon from '@mui/icons-material/CancelSharp';
import { tokens } from '@neverdieguy/tokens';
import { BaseCard } from '@neverdieguy/ui';
import { Body } from './type';

export interface GuidancePair {
  do: string;
  dont: string;
}

function Column({ kind, items }: { kind: 'do' | 'dont'; items: string[] }) {
  const color = kind === 'do' ? tokens.colors.success : tokens.colors.error;
  const Icon = kind === 'do' ? DoIcon : DontIcon;
  return (
    <BaseCard sx={{ height: '100%' }}>
      <Typography component="h3" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, fontSize: { xs: '0.9375rem', sm: '1rem' }, fontWeight: 600, color }}>
        <Icon aria-hidden sx={{ fontSize: 18 }} />
        {kind === 'do' ? 'Do' : "Don't"}
      </Typography>
      <Box component="ul" sx={{ m: 0, pl: 2.5, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
        {items.map((t) => (
          <Box component="li" key={t}><Body>{t}</Body></Box>
        ))}
      </Box>
    </BaseCard>
  );
}

export function Guidance({ pairs }: { pairs: GuidancePair[] }) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 3, mb: 3 }}>
      <Column kind="do" items={pairs.map((p) => p.do)} />
      <Column kind="dont" items={pairs.map((p) => p.dont)} />
    </Box>
  );
}
