import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Box, Container } from '@mui/material';
import { tokens } from '../theme';
import { AppSidebar } from './layout/AppSidebar';
import { AppTopbar } from './layout/AppTopbar';
import { AppFooter } from './layout/AppFooter';
import { BottomNav, BOTTOM_NAV_HEIGHT } from './layout/BottomNav';
import { useIsMobile, useIsTablet } from './ds';
import { BACK_TO_TOP_CLEARANCE, BackToTop } from './BackToTop';
import { MAIN_ID, SkipLink } from './SkipLink';
import { DRAWER_WIDTH_EXPANDED, DRAWER_WIDTH_COLLAPSED, underRoute } from './layout/navItems';
import { isInstalled } from '../utils/installed';
import { useChromeAway } from './layout/useChromeAway';

/**
 * The colour behind the phone browser's own bar. Safari (iOS 26) takes the
 * tint around its floating bar from the ground of a fixed element at the
 * viewport's edge, not from `theme-color`. So a strip of the brand red is
 * pinned to the foot of the viewport under the page, which covers it: nothing
 * of it is drawn, and the browser's bar sits on red. 32px keeps it under the
 * tab bar where there is one, so a bounce at the page's foot does not show it.
 */
const EDGE_TINT = {
  position: 'fixed',
  left: 0,
  right: 0,
  bottom: 0,
  height: 32,
  zIndex: -1,
  pointerEvents: 'none',
  backgroundColor: tokens.colors.primary,
} as const;

// Context for child components to know sidebar state
export interface ShellContext {
  sidebarExpanded: boolean;
  sidebarWidth: number;
}

export function Shell() {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [backToTop, setBackToTop] = useState(false);
  const isMobile = useIsMobile();
  const isTablet = useIsTablet();
  const location = useLocation();
  // Installed, the site wears its reading layout: the tabs and the top bar
  // carry a phone with no drawer, and the footer goes (its legal pages are
  // reached from Settings).
  const installed = isInstalled();
  useChromeAway(installed && isMobile);

  // Sidebar collapses to icon-only at 1024px and below (when not mobile), or when manually collapsed
  const sidebarExpanded = !isTablet;
  const sidebarWidth = isMobile ? 0 : (sidebarExpanded ? DRAWER_WIDTH_EXPANDED : DRAWER_WIDTH_COLLAPSED);

  // Context for child routes
  const shellContext: ShellContext = { sidebarExpanded, sidebarWidth };

  // Play routes need full height without footer and full width without Container
  const isPlayRoute = underRoute(location.pathname, '/play');
  // Homepage hides footer (has fixed chat input at bottom)
  const isHomepage = location.pathname === '/';

  return (
    <Box sx={{ display: 'flex', width: '100%', position: 'relative' }}>
      {/* First in the page: the keyboard's way past the rail. */}
      <SkipLink />

      {isMobile && <Box aria-hidden sx={EDGE_TINT} />}

      {/* Sidebar - hidden on mobile */}
      {!(installed && isMobile) && <AppSidebar
        expanded={sidebarExpanded}
        mobileOpen={mobileDrawerOpen}
        onMobileClose={() => setMobileDrawerOpen(false)}
        isMobile={isMobile}
      />}

      {/* Main content area */}
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          minWidth: 0,
          minHeight: 0,
          // Play routes need viewport height constraint. dvh (dynamic viewport
          // height) so mobile browser chrome doesn't clip the immersive screens.
          height: isPlayRoute ? '100dvh' : 'auto',
          maxHeight: isPlayRoute ? '100dvh' : undefined,
        }}
      >
        {/* Top bar */}
        <AppTopbar
          isMobile={isMobile}
          onMenuClick={() => setMobileDrawerOpen(true)}
        />

        {/* Page content */}
        <Box
          component="main"
          // The skip link's target.
          id={MAIN_ID}
          sx={{
            flex: 1,
            // The shell owns the page gutter (32 desktop / 20 mobile) and the
            // main content's top and bottom (40 / 24); nested screens add no
            // gutter of their own. Mobile keeps bottom clearance so content
            // isn't hidden behind the fixed BottomNav overlaying the viewport.
            px: isPlayRoute ? 0 : { xs: 2.5, sm: 4 },
            pt: isPlayRoute ? 0 : { xs: 3, sm: 5 },
            // While the back-to-top button shows on a phone, the foot keeps
            // its room too, so the last line scrolls clear of it.
            pb: isPlayRoute
              ? 0
              : isMobile
                ? `calc(${BOTTOM_NAV_HEIGHT}px + env(safe-area-inset-bottom) + ${24 + (backToTop ? BACK_TO_TOP_CLEARANCE : 0)}px)`
                : 5,
            backgroundColor: tokens.colors.background.default,
            // Never scroll horizontally. Browse routes use `clip` rather than
            // `hidden` on purpose: `hidden` makes this element a scroll
            // container, and because the window is what actually scrolls here
            // (see BackToTop), that dead container breaks every `position:
            // sticky` inside it - the wiki infobox rail included. `clip` blocks
            // horizontal overflow without creating one, so `overflowY` can stay
            // `visible`. Play routes still clip both axes inside their own
            // 100dvh shell.
            overflowX: isPlayRoute ? 'hidden' : 'clip',
            overflowY: isPlayRoute ? 'hidden' : 'visible',
            position: 'relative',
            minHeight: 0,
          }}
        >
          {isPlayRoute ? (
            // Full-width, full-height for PlayHub canvas
            <Box sx={{ width: '100%', height: '100%', minHeight: 0 }}>
              <Outlet context={shellContext} />
            </Box>
          ) : (
            <Container maxWidth="xl" disableGutters>
              <Outlet context={shellContext} />
            </Container>
          )}
        </Box>

        {/* Footer - hidden on PlayHub, Homepage, and mobile (BottomNav replaces it) */}
        {!isPlayRoute && !isHomepage && !isMobile && !installed && <AppFooter />}
      </Box>

      {/* Mobile bottom tab bar - browse routes only (hidden on immersive /play) */}
      {isMobile && !isPlayRoute && <BottomNav />}

      {/* Back to top button */}
      <BackToTop onVisibleChange={setBackToTop} />
    </Box>
  );
}
