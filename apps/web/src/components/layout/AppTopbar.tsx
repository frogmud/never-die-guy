import { useState, useEffect } from 'react';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import { Box, AppBar, Toolbar, IconButton } from '@mui/material';
import MenuIcon from '@mui/icons-material/MenuSharp';
import { tokens } from '../../theme';
import { HEADER_HEIGHT, TOPBAR_ACTION_ID } from './navItems';
import { useSoundContext } from '../../contexts/SoundContext';
import SettingsSharpIcon from '@mui/icons-material/SettingsSharp';
import { isInstalled } from '../../utils/installed';
import { BackButton } from './BackButton';

interface AppTopbarProps {
  isMobile?: boolean;
  onMenuClick?: () => void;
}

/**
 * AppTopbar - Minimal top bar for mobile only
 *
 * Chrome (Search, Settings, Help) has been moved to AppSidebar.
 * Desktop: No top bar needed (sidebar has everything)
 * Mobile: Hamburger menu + centered logo
 *
 * Installed (utils/installed.ts), the bar is the app's own: Back at the left
 * wherever the history has somewhere to go, since there is no browser button,
 * and Settings at the right, where the drawer's other rows are reached from.
 * The tabs under the page carry the rest, so there is no drawer. The bar keeps
 * clear of the status bar when the page runs under it.
 */
export function AppTopbar({ isMobile = false, onMenuClick }: AppTopbarProps) {
  const location = useLocation();
  const { playUIClick } = useSoundContext();
  const [brandLoading, setBrandLoading] = useState(false);
  const installed = isInstalled();
  useEffect(() => { setBrandLoading(false); }, [location.pathname]);

  // Only render on mobile
  if (!isMobile) {
    return null;
  }

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        backgroundColor: tokens.colors.background.default,
        borderBottom: `1px solid ${tokens.colors.border}`,
        zIndex: 1100,
        pointerEvents: 'auto',
        // Installed, the bar leaves while the page is read down and returns
        // on the way back up (useChromeAway).
        ...(installed && {
          pt: 'env(safe-area-inset-top)',
          transition: 'transform 200ms ease',
          'html.chrome-away &': { transform: 'translateY(-100%)' },
        }),
      }}
    >
      <Toolbar
        sx={{ gap: 2, minHeight: `${HEADER_HEIGHT}px !important`, height: HEADER_HEIGHT, px: 2 }}
      >
        {/* Hamburger menu */}
        {installed ? (
          // Back, and a place as wide as Settings beside it, so the name stays centred.
          <Box sx={{ display: 'flex', flexShrink: 0, width: 88 }}><BackButton /></Box>
        ) : (
          <IconButton aria-label="Open navigation" onClick={onMenuClick} sx={{ color: tokens.colors.text.primary }}>
            <MenuIcon />
          </IconButton>
        )}

        {/* Center logo and brand */}
        <Box
          component={RouterLink}
          to="/"
          aria-label="Never Die Guy home"
          onClick={() => { playUIClick(); setBrandLoading(location.pathname !== '/'); }}
          sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, cursor: 'pointer' }}
        >
          <Box
            component="img"
            src="/logos/never-die-guy-horizontal-white.svg"
            alt="Never Die Guy"
            sx={{
              width: 184,
              maxWidth: '100%',
              height: 32,
              objectFit: 'contain',
              ...(brandLoading && {
                animation: 'ndg-pulse 1.5s ease-in-out infinite',
                '@keyframes ndg-pulse': {
                  '0%, 100%': { opacity: 0.4 },
                  '50%': { opacity: 1 },
                },
              }),
            }}
          />
        </Box>

        {/* Balances the menu button, and holds the page's own control when it has one (an article's Contents). */}
        <Box id={TOPBAR_ACTION_ID} sx={{ width: 40, height: 40, flexShrink: 0, ...(installed && { ml: -1 }) }} />
        {installed && (
          <IconButton component={RouterLink} to="/settings" aria-label="Settings" aria-current={location.pathname === '/settings' ? 'page' : undefined} onClick={() => playUIClick()} sx={{ width: 40, height: 40, flexShrink: 0, ml: -1, color: tokens.colors.text.primary }}>
            <SettingsSharpIcon />
          </IconButton>
        )}
      </Toolbar>
    </AppBar>
  );
}
