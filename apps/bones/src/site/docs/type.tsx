/**
 * The site's type treatment, matched to the company site's primitives so the
 * two read as one system: a small sentence-case eyebrow, a plain section
 * heading, a card title, body in the secondary colour, and a quieter note.
 * Nothing here is set in caps; the site's rule is sentence case throughout.
 */

import type { ReactNode } from 'react';
import { Typography } from '@mui/material';
import { tokens } from '@neverdieguy/tokens';

export function Eyebrow({ children, id }: { children: string; id?: string }) {
  return (
    <Typography component="p" id={id} sx={{ fontSize: '0.875rem', fontWeight: 500, color: tokens.colors.text.disabled, mb: 1.5 }}>
      {children}
    </Typography>
  );
}

export function SectionHeading({ children, id }: { children: string; id?: string }) {
  return (
    <Typography variant="h2" component="h2" id={id} sx={{ fontWeight: 600, fontSize: { xs: '1.625rem', md: '2rem' }, lineHeight: 1.25, letterSpacing: 0, mb: 3 }}>
      {children}
    </Typography>
  );
}

export function CardTitle({ children }: { children: ReactNode }) {
  return (
    <Typography component="h3" sx={{ fontWeight: 600, fontSize: '1.1875rem', lineHeight: 1.35 }}>
      {children}
    </Typography>
  );
}

export function Body({ children, size = 'small', sx }: { children: ReactNode; size?: 'small' | 'large'; sx?: object }) {
  return (
    <Typography sx={{ fontSize: size === 'large' ? { xs: '1.0625rem', sm: '1.1875rem' } : { xs: '0.9375rem', sm: '1rem' }, lineHeight: size === 'large' ? 1.7 : 1.65, color: tokens.colors.text.secondary, ...sx }}>
      {children}
    </Typography>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return (
    <Typography sx={{ fontSize: '0.875rem', lineHeight: 1.6, color: tokens.colors.text.disabled }}>
      {children}
    </Typography>
  );
}

export const mono = { fontFamily: tokens.fonts.mono, fontSize: '0.8125rem', color: tokens.colors.text.secondary } as const;
