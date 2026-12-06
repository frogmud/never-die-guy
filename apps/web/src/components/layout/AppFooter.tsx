import { Box, Typography, Link as MuiLink } from '@mui/material';
import { Link } from 'react-router-dom';
import OpenInNewSharp from '@mui/icons-material/OpenInNewSharp';
import { tokens } from '../../theme';
import { BONES_URL, HERO_CORP_URL } from '../../data/site-links';
import { StudioMark } from './StudioMark';
import { PUBLISHER, copyrightLine } from '../../data/publisher';

// Help lives in the sidebar chrome, not here, so there is one place to find it.
const footerLinks = [
  { label: 'Terms', path: '/terms' },
  { label: 'Privacy', path: '/privacy' },
];

// One hover for all four links (creator, September 26, 2026): the text
// brightens and underlines at once, with no fade to wait through.
const linkSx = {
  display: 'inline-flex',
  alignItems: 'center',
  color: tokens.colors.text.disabled,
  fontSize: '0.75rem',
  textDecoration: 'none',
  textUnderlineOffset: '3px',
  '&:hover': { color: tokens.colors.text.primary, textDecoration: 'underline' },
} as const;

export function AppFooter() {
  return (
    <Box
      component="footer"
      sx={{
        borderTop: `1px solid ${tokens.colors.border}`,
        py: 2,
        px: 3,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 2,
        flexWrap: 'wrap',
        backgroundColor: tokens.colors.background.paper,
        flexShrink: 0,
      }}
    >
      {/* An ownership line rather than a brand lockup: the game is HERO CORP's
          property inside the fiction, so it reads as a legal footnote and sits
          at the same weight as the rest of the footer. */}
      <MuiLink
        href={HERO_CORP_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="HERO CORP company website (opens in a new tab)"
        sx={{ ...linkSx, gap: 0.75, color: tokens.colors.text.secondary, fontWeight: 400, letterSpacing: '0.04em' }}
      >
        <Box
          component="img"
          src="/logos/ndg-skull-dome.svg"
          alt=""
          aria-hidden="true"
          sx={{ width: 16, height: 16, opacity: 0.7, flexShrink: 0 }}
        />
        Property of HERO CORP
        <OpenInNewSharp aria-hidden="true" sx={{ fontSize: '0.8rem' }} />
      </MuiLink>

      {/* Links. BONES is the design system's own site, the one place the
          game, the comic reader, the wiki and HERO CORP USA all point to. */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <MuiLink
          href={BONES_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="BONES, the design system (opens in a new tab)"
          sx={{ ...linkSx, gap: 0.5 }}
        >
          BONES
          <OpenInNewSharp aria-hidden="true" sx={{ fontSize: '0.7rem' }} />
        </MuiLink>
        {footerLinks.map((link) => (
          <MuiLink
            key={link.path}
            component={Link}
            to={link.path}
            sx={linkSx}
          >
            {link.label}
          </MuiLink>
        ))}
      </Box>

      {/* The publisher's copyright line (data/publisher.ts, October 17, 2026),
          the studio that made the site (November 21, 2026) and the app's
          version, from package.json at build time. */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
        <Typography variant="caption" sx={{ color: tokens.colors.text.disabled, fontSize: '0.7rem' }}>
          {copyrightLine()}
        </Typography>
        <MuiLink
          href={PUBLISHER.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Site by ${PUBLISHER.tradeName} (opens in a new tab)`}
          sx={{ ...linkSx, gap: 0.5, fontSize: '0.7rem' }}
        >
          Site by
          <StudioMark />
          <OpenInNewSharp aria-hidden="true" sx={{ fontSize: '0.7rem' }} />
        </MuiLink>
        <Typography variant="caption" sx={{ color: tokens.colors.text.disabled, fontSize: '0.7rem' }}>
          v{__APP_VERSION__}
        </Typography>
      </Box>
    </Box>
  );
}
