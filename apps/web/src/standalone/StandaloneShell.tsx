/**
 * The standalone game's chrome: a bar with the wordmark and the name of what
 * is under it ("Dice game", or "Comic" on the shelf and in the reader, the
 * website's own word for it), the game filling the window, and one line at
 * the foot with the version, the publisher and the website. Quiet, in the
 * site's tokens, on the dark ground; none of the website's navigation: the
 * mark goes back to the game, and the start screen holds the way into the
 * comic (October 17, 2026; the comic, November 21, 2026).
 *
 * In the iPhone app (apps/game-ios) the page runs edge to edge, under the
 * status bar and the home indicator. The bar and the foot take those insets
 * themselves, so the game and the reader between them have none left to
 * clear, which the `--inset-top` and `--inset-bottom` they read say
 * (PhoneChrome.tsx, comic-reader.css). In a browser the insets are zero and
 * nothing moves (November 21, 2026).
 *
 * The wordmark is a CSS background with a name rather than an img, as the
 * home page draws it: Chrome lays a selectable text overlay over img
 * elements and misreads the drawn lettering. The file inlines as a data URI.
 *
 * NEVER DIE GUY
 */

import { Box, Link, Typography } from '@mui/material';
import { Link as RouterLink, Outlet, useLocation } from 'react-router-dom';
import { tokens } from '../theme';
import { type } from '../styles/type';
import { PUBLISHER, copyrightLine } from '../data/publisher';
import wordmark from '../assets/never-die-guy-horizontal-tm-white.svg';

const BAR_HEIGHT = 56;

export function StandaloneShell() {
  const comic = useLocation().pathname === '/read';
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: 0,
        bgcolor: tokens.colors.background.default,
        color: tokens.colors.text.primary,
      }}
    >
      <Box
        component="header"
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          flexShrink: 0,
          // The bar keeps its height under the status bar: the inset is added above it.
          boxSizing: 'content-box',
          height: BAR_HEIGHT,
          pt: 'env(safe-area-inset-top)',
          px: { xs: 2, sm: 3 },
          borderBottom: `1px solid ${tokens.colors.border}`,
        }}
      >
        {/* The mark is the way back to the game from the settings page and the comic; the link takes its name from the mark. */}
        <Box
          component={RouterLink}
          to="/"
          sx={{ display: 'block', flexShrink: 0, borderRadius: 1 }}
        >
          <Box
            role="img"
            aria-label="Never Die Guy"
            sx={{
              display: 'block',
              width: { xs: 132, sm: 160 },
              height: BAR_HEIGHT / 2,
              backgroundImage: `url("${wordmark}")`,
              backgroundSize: 'contain',
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'left center',
            }}
          />
        </Box>
        <Typography component="span" sx={{ ...type.label, color: tokens.colors.text.secondary, pt: '2px' }}>
          {comic ? 'Comic' : 'Dice game'}
        </Typography>
      </Box>

      {/* The game sets its own height to 100%, so the column gives it a definite one. */}
      <Box component="main" sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', position: 'relative', '--inset-top': '0px', '--inset-bottom': '0px' }}>
        <Outlet />
      </Box>

      <Box
        component="footer"
        sx={{
          flexShrink: 0,
          px: { xs: 2, sm: 3 },
          pt: 1,
          pb: 'max(8px, env(safe-area-inset-bottom))',
          borderTop: `1px solid ${tokens.colors.border}`,
        }}
      >
        <Typography component="p" sx={{ ...type.label, m: 0, color: tokens.colors.text.disabled }}>
          v{__APP_VERSION__} · {copyrightLine()} ·{' '}
          <Link href={PUBLISHER.site} target="_blank" rel="noopener noreferrer" sx={{ color: tokens.colors.text.secondary }}>
            neverdieguy.com
          </Link>
        </Typography>
      </Box>
    </Box>
  );
}
