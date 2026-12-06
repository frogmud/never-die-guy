import { Box, Typography, Link } from '@mui/material';
import { tokens } from '../theme';
import { HERO_CORP_URL } from '../data/site-links';

/**
 * The whole public site while the artwork is being finished.
 *
 * Standalone on purpose: it renders outside Shell, because Shell's navigation
 * points at the routes this screen exists to hide. Nothing here links back into
 * the app. HERO CORP stays reachable, since the company is happy to keep
 * talking regardless of what its contractors are doing.
 *
 * Removing the lock is removing VITE_VACATION from the Vercel project. This
 * file can stay where it is.
 */
export function Vacation() {
  return (
    <Box
      component="main"
      sx={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        px: 3,
        py: 8,
        textAlign: 'center',
        bgcolor: tokens.colors.background.default,
      }}
    >
      <Box
        component="img"
        src="/logos/ndg-skull-dome.svg"
        alt=""
        sx={{ width: 96, height: 96, opacity: 0.9 }}
      />

      <Box>
        <Typography
          component="h1"
          sx={{
            fontFamily: tokens.fonts.gaming,
            fontWeight: 700,
            fontSize: 'clamp(2rem, 7vw, 3.25rem)',
            color: tokens.colors.text.primary,
            lineHeight: 1.1,
          }}
        >
          Never Die Guy
        </Typography>
        <Typography
          variant="subtitle1"
          sx={{
            color: tokens.colors.primary,
            mt: 1,
          }}
        >
          Out for art
        </Typography>
      </Box>

      <Typography
        sx={{
          color: tokens.colors.text.secondary,
          maxWidth: '42ch',
          fontSize: '1rem',
          lineHeight: 1.6,
        }}
      >
        The game and the comic are closed while the drawing gets finished. They
        open again when the pages are done.
      </Typography>

      <Typography sx={{ color: tokens.colors.text.disabled, fontSize: '0.9rem' }}>
        The company is still open:{' '}
        <Link
          href={HERO_CORP_URL}
          target="_blank"
          rel="noopener"
          aria-label="HERO CORP website (opens in a new tab)"
          sx={{ color: tokens.colors.text.secondary, textUnderlineOffset: '2px' }}
        >
          HERO CORP
        </Link>
      </Typography>
    </Box>
  );
}
