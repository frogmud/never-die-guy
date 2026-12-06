/**
 * Home - the landing route (`/`).
 *
 * Three doors and a quiet line. Reading the comic is the primary action; the
 * game and the download sit beside it; the wiki is one link under them, since
 * it spoils the book. Everything else lives in the chrome.
 *
 * NEVER DIE GUY
 */

import { Box, Link, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { MenuButton, type MenuButtonColor } from '@neverdieguy/ui';
import { tokens } from '../../theme';
import { type } from '../../styles/type';
import { useSoundContext } from '../../contexts/SoundContext';
import { releases } from '../../data/releases';
import { LateTooltip } from '../../components/LateTooltip';
import { usePageTitle } from '../../data/page-titles';

interface Door {
  title: string;
  subtitle: string;
  color: MenuButtonColor;
  path: string;
  /** Present = the door is locked, and this is what hovering it says. */
  hint?: string;
}

const DOORS: Door[] = [
  {
    title: 'Read the comic',
    subtitle: 'Volume 1. Free to read.',
    color: 'red',
    path: '/read',
  },
  {
    title: 'Play the game',
    subtitle: 'A dice game from HERO CORP.',
    color: 'neutral',
    path: '/play',
  },
  // The download door opens when there is something to download. The
  // release list is the one source, so cutting the first build is what
  // makes the door appear; nothing here changes.
  ...(releases.length ? [{
    title: 'Download game',
    subtitle: 'Take it offline',
    color: 'neutral' as const,
    path: '/download',
  }] : []),
];

export function Home() {
  usePageTitle();
  const { playUIClick } = useSoundContext();

  return (
    <Box
      sx={{
        // Shell's main is auto-height, so a percentage min-height resolves to
        // nothing and the doors sit jammed under the top bar. Measure against the
        // viewport instead: topbar (56) plus the main's vertical padding.
        minHeight: { xs: 'auto', sm: 'calc(100dvh - 120px)' },
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: { xs: 4, sm: 6 },
        px: 3,
        py: { xs: 6, sm: 8 },
        bgcolor: tokens.colors.background.default,
      }}
    >
      {/*
        The drawn wordmark, not type. This is the comic's identity, so the real
        lettering carries it; the pixel font is the game's chrome. Kept as an h1
        with an accessible name so the page still has one real heading. It is a
        CSS background rather than an img because Chrome injects a selectable
        OCR overlay into img elements, and it misreads the drawn lettering.
      */}
      <Box component="h1" sx={{ m: 0, textAlign: 'center', width: '100%' }}>
        <Box
          role="img"
          aria-label="Never Die Guy"
          sx={{
            display: 'block',
            mx: 'auto',
            width: '100%',
            maxWidth: { xs: 300, sm: 380 },
            aspectRatio: '1233.28 / 722',
            backgroundImage: 'url(/logos/never-die-guy-stacked-tm-white.svg)',
            backgroundSize: 'contain',
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'center',
          }}
        />
      </Box>

      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
          width: '100%',
          maxWidth: 420,
        }}
      >
        {DOORS.map((door) => {
          // Each door is a link to its page (open in a new tab, announced as
          // a link); a locked door has nowhere to go, so it stays a button.
          const face = { title: door.title, subtitle: door.subtitle, color: door.color, variant: 'menu', sx: { width: '100%' } } as const;
          const button = door.hint
            ? <MenuButton key={door.path} {...face} disabled />
            : <MenuButton key={door.path} {...face} component={RouterLink} to={door.path} onClick={() => playUIClick()} />;
          if (!door.hint) return button;
          // A disabled button emits no pointer events, so the tooltip listens
          // on a wrapper instead.
          return (
            <LateTooltip key={door.path} title={door.hint}>
              <Box component="span" sx={{ display: 'block', width: '100%' }}>{button}</Box>
            </LateTooltip>
          );
        })}
      </Box>

      <Typography component="p" sx={{ ...type.body2, m: 0, textAlign: 'center', color: tokens.colors.text.secondary, maxWidth: 420 }}>
        <Link component={RouterLink} to="/wiki" sx={{ color: tokens.colors.text.primary, fontWeight: 500 }}>Browse the Diepedia</Link>
      </Typography>

      {/* Where the "available at" platform list will go. */}
    </Box>
  );
}
