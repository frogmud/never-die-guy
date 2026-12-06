/**
 * The whole site while the artwork is being finished.
 *
 * Standalone on purpose: no router and no Shell, because the Shell's
 * navigation points at the pages this screen exists to hide. Nothing links
 * out; the game and the company site are closed for the same reason.
 *
 * Removing the lock is removing VITE_VACATION from the Vercel project. This
 * file can stay where it is.
 */

import { Box, Typography } from '@mui/material';
import { tokens } from '@neverdieguy/tokens';
import { BaseCard } from '@neverdieguy/ui';
import { Body, Eyebrow } from './docs/type';

export function Closed() {
  return (
    <Box component="main" sx={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', px: 3, py: 8, bgcolor: tokens.colors.background.default, color: tokens.colors.text.primary }}>
      <BaseCard sx={{ maxWidth: 420, width: '100%', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5 }}>
        <Box component="img" src="/logos/ndg-skull-dome.svg" alt="" aria-hidden sx={{ width: 56, height: 62, opacity: 0.9, mb: 1 }} />
        <Eyebrow>Design system</Eyebrow>
        <Typography component="h1" sx={{ fontFamily: tokens.fonts.gaming, fontSize: '3rem', lineHeight: 1 }}>BONES</Typography>
        <Typography sx={{ fontFamily: tokens.fonts.gaming, fontSize: '1.25rem', lineHeight: 1.1, color: tokens.colors.primary }}>Out for art</Typography>
        <Body sx={{ mt: 1 }}>The reference opens with the game and the comic. Until the pages are done, nothing here is public.</Body>
      </BaseCard>
    </Box>
  );
}
