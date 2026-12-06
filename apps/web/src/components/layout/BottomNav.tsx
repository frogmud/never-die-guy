import { Link as RouterLink, useLocation } from 'react-router-dom';
import { Box, BottomNavigation, BottomNavigationAction } from '@mui/material';
import HomeSharpIcon from '@mui/icons-material/HomeSharp';
import MenuBookSharpIcon from '@mui/icons-material/MenuBookSharp';
import CasinoSharpIcon from '@mui/icons-material/CasinoSharp';
import AutoStoriesSharpIcon from '@mui/icons-material/AutoStoriesSharp';
import SaveSharpIcon from '@mui/icons-material/SaveSharp';
import SearchSharpIcon from '@mui/icons-material/SearchSharp';
import { tokens } from '../../theme';
import { useSoundContext } from '../../contexts/SoundContext';
import { underRoute } from './navItems';
import { SEARCH_ENTRY, isInstalled, isSearchEntry } from '../../utils/installed';
import { SAVED_PATH } from '../../data/saved-path';

/**
 * BottomNav - mobile primary navigation (Home / Play / Wiki / You).
 *
 * Matches the Figma mobile frames (Screens page `28:5`). Rendered by Shell on
 * mobile for browse routes only - it is hidden on immersive `/play*` routes.
 * The hamburger drawer (AppSidebar) remains for the long-tail destinations
 * (Graveyard, Settings, Help, Database, Notifications, ...).
 */

export const BOTTOM_NAV_HEIGHT = 64;

type TabValue = 'home' | 'comic' | 'play' | 'wiki' | 'saved' | 'search';

interface Tab {
  label: string;
  value: TabValue;
  path: string;
  /** What the link carries to the page it opens. */
  state?: unknown;
  iconSrc?: string;
  icon?: React.ReactNode;
}

const TABS: Tab[] = [
  { label: 'Home', value: 'home', path: '/', icon: <HomeSharpIcon /> },
  { label: 'Comic', value: 'comic', path: '/read', icon: <MenuBookSharpIcon /> },
  { label: 'Play', value: 'play', path: '/play', icon: <CasinoSharpIcon /> },
  { label: 'Wiki', value: 'wiki', path: '/wiki', icon: <AutoStoriesSharpIcon /> },
];

/**
 * The installed layout's tabs: reading, and no game. A proposal behind the
 * installed check (cloud task 50, November 22, 2026): on November 14 the
 * creator decided against a reading dock for the site in a browser, and these
 * four wait on his word for this surface alone. Home is the shelf there, and
 * /play and /download still open by address.
 */
const READING_TABS: Tab[] = [
  { label: 'Comic', value: 'comic', path: '/read', icon: <MenuBookSharpIcon /> },
  { label: 'Diepedia', value: 'wiki', path: '/wiki', icon: <AutoStoriesSharpIcon /> },
  { label: 'Saved', value: 'saved', path: SAVED_PATH, icon: <SaveSharpIcon /> },
  { label: 'Search', value: 'search', path: '/wiki', state: SEARCH_ENTRY, icon: <SearchSharpIcon /> },
];

/** The reading tabs' own map: Saved is under the Diepedia's address, and Search is the index opened on its search. */
function activeReadingTab(pathname: string, state: unknown): TabValue | false {
  if (underRoute(pathname, '/read')) return 'comic';
  if (underRoute(pathname, SAVED_PATH)) return 'saved';
  if (pathname === '/wiki' && isSearchEntry(state)) return 'search';
  if (underRoute(pathname, '/wiki')) return 'wiki';
  return false;
}

/** Map the current pathname to the active tab (false = no tab selected). */
function activeTab(pathname: string): TabValue | false {
  if (pathname === '/' || pathname === '/home') return 'home';
  if (underRoute(pathname, '/read')) return 'comic';
  if (underRoute(pathname, '/play')) return 'play';
  if (underRoute(pathname, '/wiki')) return 'wiki';
  return false;
}

export function BottomNav() {
  const location = useLocation();
  const { playUIClick } = useSoundContext();
  const installed = isInstalled();
  const tabs = installed ? READING_TABS : TABS;
  const current = installed ? activeReadingTab(location.pathname, location.state) : activeTab(location.pathname);

  return (
    <Box
      component="nav"
      aria-label="Primary"
      sx={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 1100,
        // Never seen: the tabs cover it whole. Safari tints its own bar from
        // the ground of the fixed element at the viewport's edge, so this is
        // the red behind the browser's bar (see EDGE_TINT in Shell).
        backgroundColor: tokens.colors.primary,
        // Installed, the tabs leave with the top bar (useChromeAway), and
        // give way to an article's own bar while one is being read.
        ...(installed && {
          transition: 'transform 200ms ease',
          'html.chrome-away &': { transform: 'translateY(100%)' },
          'html[data-dock] &': { display: 'none' },
        }),
      }}
    >
      <BottomNavigation
        value={current}
        showLabels
        sx={{
          // Border-box by the baseline, so the border and the padding are
          // added to the tabs' height here. The padding keeps the bar clear of
          // the home indicator on notched phones, in the bar's own colour.
          height: `calc(${BOTTOM_NAV_HEIGHT + 1}px + env(safe-area-inset-bottom))`,
          borderTop: `1px solid ${tokens.colors.border}`,
          paddingBottom: 'env(safe-area-inset-bottom)',
          backgroundColor: tokens.colors.background.paper,
          '& .MuiBottomNavigationAction-root': {
            color: tokens.colors.text.secondary,
            minWidth: 0,
            px: 1,
            // The tabs are links; a button's line-height was normal, and the
            // body's taller one would lift the icon and label by a pixel.
            lineHeight: 'normal',
            // Selected: the red icon over a white label. The brand red at
            // 11px is 3.8 to 1 on the bar, and it never goes soft.
            '&.Mui-selected': { color: tokens.colors.text.primary },
            '&.Mui-selected .MuiSvgIcon-root': { color: tokens.colors.primary },
            // The ring, inset: the bar runs edge to edge.
            '&:focus-visible': { outlineOffset: -2 },
          },
          '& .MuiBottomNavigationAction-label': {
            fontSize: '0.7rem',
            mt: 0.5,
            '&.Mui-selected': { fontSize: '0.7rem' },
          },
        }}
      >
        {tabs.map((tab) => {
          const selected = current === tab.value;
          return (
            <BottomNavigationAction
              key={tab.value}
              value={tab.value}
              label={tab.label}
              component={RouterLink}
              to={tab.path}
              state={tab.state}
              aria-current={selected ? 'page' : undefined}
              icon={
                tab.iconSrc ? (
                  <Box
                    component="img"
                    src={tab.iconSrc}
                    alt=""
                    sx={{
                      width: 26,
                      height: 26,
                      imageRendering: 'pixelated',
                      // SVG icons carry their own color, so signal active state via opacity.
                      opacity: selected ? 1 : 0.55,
                    }}
                  />
                ) : (
                  tab.icon
                )
              }
              onClick={() => playUIClick()}
            />
          );
        })}
      </BottomNavigation>
    </Box>
  );
}
