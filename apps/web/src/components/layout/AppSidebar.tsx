import { SAVED_PATH } from '../../data/saved-path';
import { useState, useEffect, useRef } from 'react';
import { Link as RouterLink, useNavigate, useLocation } from 'react-router-dom';
import {
  Box,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  Collapse,
} from '@mui/material';
import ExpandIcon from '@mui/icons-material/ExpandMoreSharp';
import CollapseIcon from '@mui/icons-material/ExpandLessSharp';
import SearchIcon from '@mui/icons-material/SearchSharp';
import OpenInNewSharp from '@mui/icons-material/OpenInNewSharp';
import ArrowBackSharpIcon from '@mui/icons-material/ArrowBackSharp';
import { tokens, sxPatterns } from '../../theme';
import { navItems as siteNavItems, readingNavItems, type NavItem, DRAWER_WIDTH_COLLAPSED, DRAWER_WIDTH_EXPANDED, HEADER_HEIGHT, underRoute } from './navItems';
import { BONES_URL, HERO_CORP_URL } from '../../data/site-links';
import { StudioMark } from './StudioMark';
import { PUBLISHER, copyrightLine } from '../../data/publisher';
import { useSoundContext } from '../../contexts/SoundContext';
import type { WikiSearchResult } from '../../screens/wiki/search-index';
import { LateTooltip } from '../LateTooltip';
import { late } from '../../utils/late';
import { clearRecents, readRecents, recordRecent } from './recent-searches';
import { isInstalled } from '../../utils/installed';
import { useCanGoBack } from './BackButton';

const sidebarSearch = late(() => import('./SidebarSearch'));

/**
 * The destination rows and Search share one pill: it starts at the drawer's
 * edge and rounds only on the right, the way a mail client marks the open
 * folder (creator, September 26, 2026, and the same day for Search).
 */
const navPillSx = (expanded: boolean) => ({
  ml: 0,
  mr: 0.5,
  borderRadius: '0 999px 999px 0',
  justifyContent: expanded ? 'flex-start' : 'center',
  pl: expanded ? 2 : 1.5,
  pr: expanded ? 1.5 : 1,
  py: 0.75,
  ...sxPatterns.selectedItem,
});

// The bottom chrome rows. Text only, no icons - see the render site below.
const chromeItems: { label: string; path: string }[] = [
  { label: 'About', path: '/about' },
  { label: 'Settings', path: '/settings' },
  { label: 'Help', path: '/help' },
];

// The phone's drawer leads its chrome rows with Saved (creator, November 14,
// 2026): the wiki's saved articles and the comic's bookmarks, one tap from
// anywhere. The desktop rail keeps its three; Saved is a tab of the wiki there.
const phoneChromeItems = [{ label: 'Saved', path: SAVED_PATH }, ...chromeItems];

// The phone has no footer, so its drawer carries the footer's links too
// (creator, September 27, 2026: no way to Help, About, Privacy or Search on
// a phone). Terms and Privacy in the app, the two sites outside it.
const phoneFooterLinks: { label: string; path?: string; href?: string; studio?: boolean }[] = [
  { label: 'Terms', path: '/terms' },
  { label: 'Privacy', path: '/privacy' },
  { label: 'HERO CORP', href: HERO_CORP_URL },
  { label: 'BONES', href: BONES_URL },
  { label: `Site by ${PUBLISHER.tradeName}`, href: PUBLISHER.url, studio: true },
];
/** The phone drawer is a temporary sheet, so it can be wider than the rail. */
const PHONE_DRAWER_WIDTH = 280;

interface AppSidebarProps {
  expanded: boolean;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
  isMobile?: boolean;
}

export function AppSidebar({ expanded, mobileOpen = false, onMobileClose, isMobile = false }: AppSidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { playUIClick } = useSoundContext();
  const [expandedMenus, setExpandedMenus] = useState<string[]>([]);
  // Brand pulse resets on navigation.
  const [brandLoading, setBrandLoading] = useState(false);
  useEffect(() => { setBrandLoading(false); }, [location.pathname]);

  // Search state. The popover and the phone's field load after the first
  // paint (SidebarSearch); a hover, focus or press of Search loads them at once.
  const search = sidebarSearch.use();
  const loadSearch = () => { sidebarSearch.load().catch(() => undefined); };
  // The phone's drawer keeps its field mounted; opening it before the idle
  // moment loads the field at once.
  useEffect(() => { if (mobileOpen) sidebarSearch.load().catch(() => undefined); }, [mobileOpen]);
  const [searchAnchor, setSearchAnchor] = useState<null | HTMLElement>(null);
  const [searchValue, setSearchValue] = useState('');
  const [searchResults, setSearchResults] = useState<WikiSearchResult[]>([]);
  // The index carries the whole wiki, so it is fetched on first use and kept.
  const searchIndex = useRef<typeof import('../../screens/wiki/search-index') | null>(null);
  // Keystrokes can resolve out of order once a load is in flight; only the
  // newest query is allowed to set results.
  const latestQuery = useRef('');

  // What the popover offers before a word is typed: the recent searches and
  // the main characters (November 21, 2026).
  const [recents, setRecents] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<WikiSearchResult[]>([]);
  const [canSurprise, setCanSurprise] = useState(false);
  const loadIndex = async () =>
    searchIndex.current ?? (searchIndex.current = await import('../../screens/wiki/search-index'));

  const closeSearch = () => {
    setSearchAnchor(null);
    setSearchValue('');
    setSearchResults([]);
  };

  const openSearch = (anchor: HTMLElement) => {
    loadSearch();
    setSearchAnchor(anchor);
    setRecents(readRecents());
    loadIndex()
      .then((index) => { setSuggestions(index.suggestedArticles()); setCanSurprise(Boolean(index.randomArticleRoute())); })
      .catch(() => undefined);
  };

  const handleSearchChange = async (value: string) => {
    setSearchValue(value);
    latestQuery.current = value;
    if (value.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    const index = await loadIndex();
    if (latestQuery.current !== value) return;
    setSearchResults(index.searchWiki(value));
  };

  // Enter, or "View all results", hands the query to the wiki's own browser.
  const handleSearchSubmit = () => {
    if (searchValue.trim()) {
      recordRecent(searchValue);
      navigate(`/wiki?q=${encodeURIComponent(searchValue.trim())}`);
      closeSearch();
    }
  };

  const surprise = () => {
    const route = searchIndex.current?.randomArticleRoute();
    if (!route) return;
    navigate(route);
    closeSearch();
  };


  const toggleMenu = (label: string) => {
    setExpandedMenus((prev) =>
      prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label]
    );
  };

  // Installed, the rail is for reading: no game, Saved a row of its own, and
  // a Back at its head, since the window has no browser button.
  const installed = isInstalled();
  const back = useCanGoBack();
  const navItems = installed ? readingNavItems : siteNavItems;

  const isItemActive = (item: NavItem): boolean => {
    if (item.path) {
      // Saved lives under the wiki's address and is its own row when installed.
      if (installed && item.path === '/wiki' && underRoute(location.pathname, SAVED_PATH)) return false;
      if (item.path === '/') {
        return location.pathname === '/';
      }
      return underRoute(location.pathname, item.path);
    }
    if (item.children) {
      return item.children.some((child) => child.path && underRoute(location.pathname, child.path));
    }
    return false;
  };

  const drawerWidth = expanded ? DRAWER_WIDTH_EXPANDED : DRAWER_WIDTH_COLLAPSED;

  // On mobile, don't render permanent drawer
  if (isMobile) {
    return (
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onMobileClose}
        ModalProps={{ keepMounted: true }}
        PaperProps={{ 'aria-label': 'Navigation' }}
        sx={{
          '& .MuiDrawer-paper': {
            width: PHONE_DRAWER_WIDTH,
            maxWidth: '85vw',
            boxSizing: 'border-box',
            backgroundColor: tokens.colors.background.paper,
            borderRight: `1px solid ${tokens.colors.border}`,
            display: 'flex',
            flexDirection: 'column',
          },
        }}
      >
        {/* Logo */}
        <Box
          component={RouterLink}
          to="/"
          aria-label="Never Die Guy home"
          sx={{
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: 88,
            flexShrink: 0,
            borderBottom: `1px solid ${tokens.colors.border}`,
          }}
          onClick={() => { playUIClick(); setBrandLoading(location.pathname !== '/'); onMobileClose?.(); }}
        >
          {/* A CSS background, not an img: Chrome injects a selectable OCR
              overlay into img elements and misreads the drawn lettering. */}
          <Box
            role="img"
            aria-label="Never Die Guy"
            sx={{
              width: 112,
              height: 66,
              backgroundImage: 'url(/logos/never-die-guy-stacked-white.svg)',
              backgroundSize: 'contain',
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'center',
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

        {/* Search: one field that hands the words to the wiki's browser, the
            same as Enter in the desktop popover. 16px so iOS does not zoom. */}
        <Box
          component="form"
          role="search"
          onSubmit={(event) => { event.preventDefault(); handleSearchSubmit(); onMobileClose?.(); }}
          sx={{ display: 'flex', alignItems: 'center', gap: 1, mx: 2, mt: 2, px: 1.5, minHeight: 44, borderRadius: 999, bgcolor: tokens.colors.background.elevated, border: `1px solid ${tokens.colors.border}` }}
        >
          <SearchIcon sx={{ color: tokens.colors.text.secondary, fontSize: 20 }} />
          {/* The field arrives with the search module; the pill holds its place. */}
          {search ? <search.SearchField value={searchValue} onChange={setSearchValue} /> : <Box sx={{ flex: 1 }} />}
        </Box>

        {/* Nav items. Links, one list item each: a destination opens in a
            new tab like any link, and the list says how many there are. */}
        <Box component="nav" aria-label="Site" sx={{ overflow: 'auto', py: 2, flex: 1 }}>
          <List dense disablePadding>
            {navItems.map((item) => {
              const isActive = isItemActive(item);
              return (
                <li key={item.label}>
                <ListItemButton
                  {...(item.path ? { component: RouterLink, to: item.path } : {})}
                  onClick={() => {
                    if (item.path) {
                      playUIClick();
                      onMobileClose?.();
                    }
                  }}
                  selected={isActive}
                  aria-current={isActive ? 'page' : undefined}
                  sx={{ mx: 1, borderRadius: 1, mb: 1, minHeight: 48, ...sxPatterns.selectedItem }}
                >
                  <ListItemIcon sx={{ minWidth: 36, mr: 0.5, color: isActive ? tokens.colors.primary : tokens.colors.text.secondary }}>
                    {item.iconSrc ? (
                      <Box component="img" src={item.iconSrc} alt={item.label} sx={{ width: 28, height: 28 }} />
                    ) : (
                      item.icon
                    )}
                  </ListItemIcon>
                  <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: '1rem', fontWeight: isActive ? 700 : 600 }} />
                </ListItemButton>
                </li>
              );
            })}
          </List>

          {/* Chrome: Saved, then About, Settings, Help, a size down and text only, as on the desktop rail. */}
          <List dense disablePadding sx={{ mt: 2, pt: 2, borderTop: `1px solid ${tokens.colors.border}` }}>
            {phoneChromeItems.map((item) => {
              const isActive = underRoute(location.pathname, item.path);
              return (
                <li key={item.label}>
                <ListItemButton
                  component={RouterLink}
                  to={item.path}
                  onClick={() => { playUIClick(); onMobileClose?.(); }}
                  aria-current={isActive ? 'page' : undefined}
                  sx={{ mx: 1, px: 2, minHeight: 44, borderRadius: 1, '&:hover': { bgcolor: 'transparent' } }}
                >
                  <ListItemText
                    primary={item.label}
                    sx={{ my: 0 }}
                    primaryTypographyProps={{ fontSize: '0.9rem', fontWeight: isActive ? 700 : 500, color: isActive ? tokens.colors.text.primary : tokens.colors.text.secondary }}
                  />
                </ListItemButton>
                </li>
              );
            })}
          </List>
        </Box>

        {/* The footer's links, at the footer's weight. */}
        <Box sx={{ px: 3, py: 2, borderTop: `1px solid ${tokens.colors.border}`, display: 'flex', flexWrap: 'wrap', gap: '8px 16px', pb: 'max(16px, env(safe-area-inset-bottom))' }}>
          {phoneFooterLinks.map((item) => (
            <Box
              key={item.label}
              component={item.path ? RouterLink : 'a'}
              {...(item.path ? { to: item.path } : { href: item.href, target: '_blank', rel: 'noopener noreferrer' })}
              onClick={() => onMobileClose?.()}
              aria-label={item.studio ? `${item.label} (opens in a new tab)` : undefined}
              sx={{ fontSize: '0.75rem', color: tokens.colors.text.disabled, textDecoration: 'none', textUnderlineOffset: '3px', py: 0.5, '&:hover': { color: tokens.colors.text.primary, textDecoration: 'underline' } }}
            >
              {item.studio ? <>Site by <StudioMark size={14} /></> : item.label}
              {item.href && <OpenInNewSharp sx={{ fontSize: 12, ml: 0.5, verticalAlign: '-1px' }} aria-hidden />}
            </Box>
          ))}
          <Typography component="span" sx={{ fontSize: '0.75rem', color: tokens.colors.text.disabled, ml: 'auto', py: 0.5 }}>v{__APP_VERSION__}</Typography>
          {/* The publisher's copyright line, on a row of its own (October 17, 2026). */}
          <Typography component="span" sx={{ fontSize: '0.75rem', color: tokens.colors.text.disabled, flexBasis: '100%', py: 0.5 }}>{copyrightLine()}</Typography>
        </Box>
      </Drawer>
    );
  }

  return (
    <Drawer
      variant="permanent"
      PaperProps={{ component: 'nav', 'aria-label': 'Site' }}
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        // Ensure sidebar is above 3D canvas and always receives pointer events
        zIndex: 1200,
        position: 'relative',
        '& .MuiDrawer-paper': {
          width: drawerWidth,
          boxSizing: 'border-box',
          backgroundColor: tokens.colors.background.paper,
          borderRight: `1px solid ${tokens.colors.border}`,
          display: 'flex',
          flexDirection: 'column',
          overflowX: 'hidden',
          pt: 0,
          // Force pointer events to ensure nav is always clickable
          pointerEvents: 'auto',
        },
      }}
    >
      {/* Logo */}
      <Box
        component={RouterLink}
        to="/"
        aria-label="Never Die Guy home"
        sx={{
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: expanded ? 88 : HEADER_HEIGHT,
          flexShrink: 0,
          borderBottom: `1px solid ${tokens.colors.border}`,
        }}
        onClick={() => { playUIClick(); setBrandLoading(location.pathname !== '/'); }}
      >
        {/* A CSS background, not an img: Chrome injects a selectable OCR
            overlay into img elements and misreads the drawn lettering. */}
        <Box
          role="img"
          aria-label="Never Die Guy"
          sx={{
            width: expanded ? 112 : 44,
            height: expanded ? 66 : 32,
            backgroundImage: 'url(/logos/never-die-guy-stacked-white.svg)',
            backgroundSize: 'contain',
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'center',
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

      {/* Nav items */}
      <Box
        sx={{
          overflow: 'auto',
          pt: 2,
          pb: 1,
          flex: 1,
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          '&::-webkit-scrollbar': { display: 'none' },
        }}
      >
        {installed && back && (
          <LateTooltip title={!expanded ? 'Back' : ''} placement="right" arrow enterDelay={300} enterNextDelay={300}>
            <ListItemButton onClick={() => { playUIClick(); navigate(-1); }} aria-label="Back" sx={{ ...navPillSx(expanded), mb: 1 }}>
              <ListItemIcon sx={{ minWidth: expanded ? 32 : 0, color: tokens.colors.text.secondary }}>
                <ArrowBackSharpIcon />
              </ListItemIcon>
              {expanded && <ListItemText primary="Back" primaryTypographyProps={{ fontSize: '0.9rem', fontWeight: 600 }} />}
            </ListItemButton>
          </LateTooltip>
        )}
        <List dense disablePadding>
          {navItems.map((item) => {
            const isActive = isItemActive(item);
            const hasChildren = item.children && item.children.length > 0;
            const isMenuExpanded = expandedMenus.includes(item.label);

            return (
              <Box component="li" key={item.label}>
                <LateTooltip title={!expanded ? item.label : ''} placement="right" arrow enterDelay={300} enterNextDelay={300}>
                  <ListItemButton
                    {...(item.path && !hasChildren ? { component: RouterLink, to: item.path } : {})}
                    onClick={() => {
                      playUIClick();
                      if (hasChildren) toggleMenu(item.label);
                    }}
                    selected={isActive && !hasChildren}
                    aria-current={isActive && !hasChildren ? 'page' : undefined}
                    sx={{ ...navPillSx(expanded), mb: 1 }}
                  >
                    <ListItemIcon
                      sx={{
                        minWidth: expanded ? 32 : 'auto',
                        mr: expanded ? 0.75 : 0,
                        color: isActive ? tokens.colors.primary : tokens.colors.text.secondary,
                      }}
                    >
                      {item.iconSrc ? (
                        <Box component="img" src={item.iconSrc} alt={item.label} sx={{ width: 28, height: 28 }} />
                      ) : (
                        item.icon
                      )}
                    </ListItemIcon>
                    {expanded && (
                      <>
                        <ListItemText
                          primary={item.label}
                          primaryTypographyProps={{
                            fontSize: '0.85rem',
                            fontWeight: isActive ? 700 : 600,
                            whiteSpace: 'nowrap',
                          }}
                        />
                        {hasChildren && (isMenuExpanded ? <CollapseIcon sx={{ fontSize: '0.7rem' }} /> : <ExpandIcon sx={{ fontSize: '0.7rem' }} />)}
                      </>
                    )}
                  </ListItemButton>
                </LateTooltip>

                {/* Submenu */}
                {hasChildren && expanded && (
                  <Collapse in={isMenuExpanded} timeout="auto" unmountOnExit>
                    <List dense disablePadding sx={{ pl: 1, pb: 2 }}>
                      {item.children!.map((child) => {
                        if (child.isSection) {
                          return (
                            <Typography
                              key={child.label}
                              variant="caption"
                              sx={{
                                display: 'block',
                                px: 2,
                                pt: 1.5,
                                pb: 0.5,
                                color: tokens.colors.text.secondary,
                                fontSize: '0.8125rem',
                                lineHeight: 18 / 13,
                                fontWeight: 500,
                              }}
                            >
                              {child.label}
                            </Typography>
                          );
                        }

                        const isChildActive = !!(
                          child.path && underRoute(location.pathname, child.path)
                        );
                        return (
                          <ListItemButton
                            key={child.label}
                            onClick={() => { if (child.path) { playUIClick(); navigate(child.path); } }}
                            selected={isChildActive}
                            sx={{
                              mx: 1,
                              borderRadius: 1,
                              mb: 0.25,
                              py: 0.5,
                              ...sxPatterns.selectedItem,
                            }}
                          >
                            <ListItemIcon
                              sx={{
                                minWidth: 28,
                                color: isChildActive
                                  ? tokens.colors.primary
                                  : tokens.colors.text.secondary,
                                '& svg': { fontSize: '1rem' },
                              }}
                            >
                              {child.icon}
                            </ListItemIcon>
                            <ListItemText
                              primary={child.label}
                              primaryTypographyProps={{
                                fontSize: '0.75rem',
                                fontWeight: isChildActive ? 500 : 400,
                                whiteSpace: 'nowrap',
                              }}
                            />
                            {child.count !== undefined && (
                              <Typography
                                variant="caption"
                                sx={{
                                  color: tokens.colors.text.disabled,
                                  fontSize: '0.7rem',
                                  ml: 1,
                                }}
                              >
                                {child.count}
                              </Typography>
                            )}
                          </ListItemButton>
                        );
                      })}
                    </List>
                  </Collapse>
                )}
              </Box>
            );
          })}
        </List>
      </Box>

      {/* Bottom of the sidebar, two tiers of its own. Search keeps its icon and
          nav weight because it is an action; About/Settings/Help below it are
          text only and a size down, so they read as chrome rather than as
          destinations competing with Comic/Play/Wiki/Get. */}
      {/* A little more below Help than above Search, so the last row clears a
          rounded screen corner (creator, November 21, 2026). */}
      <Box sx={{ borderTop: `1px solid ${tokens.colors.border}`, pt: 1, pb: 2 }}>
        <LateTooltip title={!expanded ? 'Search' : ''} placement="right" arrow enterDelay={300}>
          <ListItemButton
            onClick={(e) => { playUIClick(); openSearch(e.currentTarget); }}
            onPointerEnter={loadSearch}
            onFocus={loadSearch}
            selected={Boolean(searchAnchor)}
            aria-haspopup="dialog"
            aria-expanded={Boolean(searchAnchor)}
            sx={{ ...navPillSx(expanded), minHeight: 44 /* WCAG touch target minimum */ }}
          >
            <ListItemIcon
              sx={{
                minWidth: expanded ? 32 : 'auto',
                mr: expanded ? 0.75 : 0,
                color: searchAnchor ? tokens.colors.primary : tokens.colors.text.secondary,
              }}
            >
              <SearchIcon />
            </ListItemIcon>
            {expanded && (
              <ListItemText
                primary="Search"
                primaryTypographyProps={{ fontSize: '0.85rem', fontWeight: 600, whiteSpace: 'nowrap' }}
              />
            )}
          </ListItemButton>
        </LateTooltip>

        <List dense disablePadding sx={{ mt: 1 }}>
          {chromeItems.map((item) => {
            const isActive = underRoute(location.pathname, item.path);
            return (
              <li key={item.label}>
              <ListItemButton
                component={RouterLink}
                to={item.path}
                onClick={() => { playUIClick(); onMobileClose?.(); }}
                aria-current={isActive ? 'page' : undefined}
                sx={{
                  // Chrome, not a destination: the word is white when it is
                  // the page and underlines under the pointer, with no fill
                  // and no colour change (creator, September 26, 2026: no
                  // red, soft or otherwise, at this size).
                  mx: 0.5,
                  borderRadius: 1,
                  justifyContent: expanded ? 'flex-start' : 'center',
                  px: expanded ? 2 : 0.5,
                  py: 0.5,
                  '&:hover': { bgcolor: 'transparent' },
                  '&:hover .MuiListItemText-primary': { textDecoration: 'underline', textUnderlineOffset: '3px' },
                }}
              >
                <ListItemText
                  primary={item.label}
                  sx={{ my: 0 }}
                  primaryTypographyProps={{
                    fontSize: expanded ? '0.75rem' : '0.7rem',
                    fontWeight: isActive ? 700 : 500,
                    whiteSpace: 'nowrap',
                    textAlign: expanded ? 'left' : 'center',
                    color: isActive ? tokens.colors.text.primary : tokens.colors.text.disabled,
                  }}
                />
              </ListItemButton>
              </li>
            );
          })}
        </List>

        {/* The popover arrives with the search module, after the first paint. */}
        {search && (
          <search.SearchPopover
            anchor={searchAnchor}
            value={searchValue}
            results={searchResults}
            onChange={handleSearchChange}
            onSubmit={handleSearchSubmit}
            onClose={closeSearch}
            recents={recents}
            onPickRecent={(query) => { void handleSearchChange(query); }}
            onClearRecents={() => { clearRecents(); setRecents([]); }}
            suggestions={suggestions}
            onSurprise={canSurprise ? surprise : undefined}
            onOpenResult={() => { setRecents(recordRecent(searchValue)); }}
          />
        )}

      </Box>

    </Drawer>
  );
}
