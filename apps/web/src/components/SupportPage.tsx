import type { ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import { tokens } from '../theme';
import { type } from '../styles/type';

/** The same quiet reading surface for About, Help, Settings, and policies. */
export function SupportPage({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <Box component="article" sx={{
      // The shell owns the gutter and the top; the column only centres itself.
      // 640 (BETA-04, September 30, 2026; 760 before): about 77 characters a
      // line of Body 1 prose instead of 88. Phones are narrower than both.
      maxWidth: 640, mx: 'auto',
      color: tokens.colors.text.secondary,
      // Reading column: Body 1 prose, 16 between paragraphs; the intro sits
      // above it on the introduction role with 24 to the first paragraph.
      '& p': { ...type.body1, mb: 2 },
      '& p.support-intro': { ...type.intro, mb: { xs: 2.5, sm: 3 } },
      // The date a policy changed: a label under the intro, not a paragraph.
      '& p.support-meta': { ...type.label, color: tokens.colors.text.secondary, mt: { xs: -1, sm: -1.5 }, mb: { xs: 2.5, sm: 3 } },
      '& a': { color: tokens.colors.text.primary, textUnderlineOffset: '3px' },
      // A list reads at the paragraphs' size, so a bullet is never a step
      // down from the prose beside it (November 21, 2026).
      '& ul, & ol': { ...type.body1, pl: 3, mt: 0, mb: 2 },
      '& li': { mb: 1 },
    }}>
      <Typography variant="h1" sx={{ ...type.articleTitle, color: tokens.colors.text.primary, mb: { xs: 1.5, sm: 2 } }}>{title}</Typography>
      {intro && <Typography component="p" className="support-intro">{intro}</Typography>}
      {children}
    </Box>
  );
}

/** The line under the intro that says when a policy last changed. */
export function SupportMeta({ children }: { children: ReactNode }) {
  return <Typography component="p" className="support-meta">{children}</Typography>;
}

export function SupportSection({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <Box component="section" id={id} sx={{ mt: { xs: 4, sm: 5 }, scrollMarginTop: 72 }}>
      <Typography variant="h2" sx={{ color: tokens.colors.text.primary, mb: 1.5 }}>
        {title}
      </Typography>
      {children}
    </Box>
  );
}
