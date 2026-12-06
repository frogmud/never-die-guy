import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import {
  Box,
  Collapse,
  Container,
  Drawer,
  Divider,
  Typography,
  useMediaQuery,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/MenuSharp';
import CloseIcon from '@mui/icons-material/CloseSharp';
import ExpandMoreIcon from '@mui/icons-material/ExpandMoreSharp';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import { IconButton } from '@neverdieguy/ui';
import { tokens } from '@neverdieguy/tokens';
import { HeroCorpMark } from './HeroCorpMark';
import { HERO_CORP_BASE, HERO_CORP_HOME, company } from './content';
import { siteMap, type SiteSection } from './siteMap';
import {
  HERO_CORP_MODE_STORAGE_KEY,
  HeroCorpThemeProvider,
  initialMode,
  palettes,
  useHeroCorpTheme,
  type HeroCorpMode,
  type HeroCorpPalette,
} from './palette';

/**
 * The corporate shell.
 *
 * This site now runs as its own app on its own hostname, so there is no other
 * shell to inherit and no cross-linking to avoid by hand. The separation is
 * structural rather than a matter of discipline. The shell was already written
 * standalone for that reason, and it stays that way.
 *
 * The navigation is modelled on a large public company's site: top-level
 * sections that open a panel of thin pages, and a footer carrying the whole
 * site map again in columns. It also owns the light/dark state for this
 * surface; the company is black and white in both modes, see `palette.ts`.
 *
 * Nothing in here may link off the corporate surface.
 */

const HEADER_HEIGHT = 64;

const href = (path: string) => `${HERO_CORP_BASE}/${path}`;

/** Shared treatment for every navigation link. */
function navLinkSx(palette: HeroCorpPalette) {
  return {
    color: palette.textSecondary,
    textDecoration: 'none',
    fontFamily: tokens.fonts.primary,
    fontSize: '0.9375rem',
    fontWeight: 500,
    padding: '8px 4px',
    borderRadius: `${tokens.radius.sm}px`,
    '&:hover': { color: palette.textPrimary },
    '&:focus-visible': {
      outline: `2px solid ${palette.focus}`,
      outlineOffset: '2px',
      color: palette.textPrimary,
    },
  };
}

function iconButtonSx(palette: HeroCorpPalette) {
  return {
    color: palette.textSecondary,
    '&:hover': { backgroundColor: palette.surfaceRaised, color: palette.textPrimary },
    '&:focus-visible': { outline: `2px solid ${palette.focus}`, outlineOffset: '2px' },
  };
}

function ThemeToggle() {
  const { mode, palette, toggle } = useHeroCorpTheme();
  const goingTo = mode === 'dark' ? 'light' : 'dark';

  return (
    <IconButton
      aria-label={`Switch to ${goingTo} theme`}
      onClick={toggle}
      sx={iconButtonSx(palette)}
    >
      {mode === 'dark' ? (
        <LightModeOutlinedIcon fontSize="small" />
      ) : (
        <DarkModeOutlinedIcon fontSize="small" />
      )}
    </IconButton>
  );
}

/**
 * One top-level nav entry. Sections with a single page link straight to it;
 * sections with several open a panel, the way these sites always do.
 */
function SectionNav({
  section,
  isOpen,
  onOpen,
  onClose,
}: {
  section: SiteSection;
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
}) {
  const { palette } = useHeroCorpTheme();
  const links = navLinkSx(palette);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = `nav-panel-${section.id}`;

  if (section.pages.length === 1) {
    return (
      <Box component={RouterLink} to={href(section.pages[0].path)} sx={links}>
        {section.label}
      </Box>
    );
  }

  return (
    /*
      Click to open, not hover. The panel is absolutely positioned, so it never
      extended this wrapper's hover area: moving the pointer down toward the
      first link crossed dead space, fired the wrapper's mouseleave, and closed
      the panel before the pointer arrived. Click has no such path problem, and
      it is the only version a keyboard or touch visitor can use.
    */
    <Box
      sx={{ position: 'relative' }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && isOpen) {
          onClose();
          triggerRef.current?.focus();
        }
      }}
    >
      <Box
        component="button"
        type="button"
        ref={triggerRef}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={(event: React.MouseEvent) => {
          // The document listener that closes an open panel would otherwise
          // see this same click and immediately reverse the toggle.
          event.stopPropagation();
          if (isOpen) onClose();
          else onOpen();
        }}
        sx={{
          ...links,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 0.25,
          // Vertical padding rather than a margin on the panel: it gives the
          // same visual separation without leaving a gap between the two.
          py: 1,
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          font: 'inherit',
          fontFamily: tokens.fonts.primary,
          fontSize: '0.9375rem',
          fontWeight: 500,
          color: isOpen ? palette.textPrimary : palette.textSecondary,
        }}
      >
        {section.label}
        <ExpandMoreIcon
          fontSize="small"
          sx={{ transform: isOpen ? 'rotate(180deg)' : 'none' }}
        />
      </Box>

      {isOpen && (
        <Box
          id={panelId}
          role="menu"
          sx={{
            position: 'absolute',
            top: '100%',
            left: 0,
            minWidth: 280,
            p: 2,
            zIndex: 1200,
            backgroundColor: palette.surfaceRaised,
            border: `1px solid ${palette.border}`,
            borderRadius: `${tokens.radius.md}px`,
          }}
        >
          <Typography
            sx={{
              fontFamily: tokens.fonts.primary,
              fontSize: '0.8125rem',
              color: palette.textMuted,
              mb: 1.5,
            }}
          >
            {section.summary}
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
            {section.pages.map((page) => (
              <Box
                key={page.path}
                component={RouterLink}
                to={href(page.path)}
                onClick={onClose}
                sx={{ ...links, padding: '6px 4px' }}
              >
                {page.title}
              </Box>
            ))}
          </Box>
        </Box>
      )}
    </Box>
  );
}

function MobileSection({ section, onNavigate }: { section: SiteSection; onNavigate: () => void }) {
  const { palette } = useHeroCorpTheme();
  const [open, setOpen] = useState(false);
  const links = navLinkSx(palette);

  if (section.pages.length === 1) {
    return (
      <Box
        component={RouterLink}
        to={href(section.pages[0].path)}
        onClick={onNavigate}
        sx={{ ...links, fontSize: '1.0625rem', padding: '12px 8px' }}
      >
        {section.label}
      </Box>
    );
  }

  return (
    <Box>
      <Box
        component="button"
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        sx={{
          ...links,
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          fontFamily: tokens.fonts.primary,
          fontSize: '1.0625rem',
          fontWeight: 500,
          padding: '12px 8px',
        }}
      >
        {section.label}
        <ExpandMoreIcon
          fontSize="small"
          sx={{ transform: open ? 'rotate(180deg)' : 'none' }}
        />
      </Box>
      <Collapse in={open}>
        <Box sx={{ display: 'flex', flexDirection: 'column', pl: 2, pb: 1 }}>
          {section.pages.map((page) => (
            <Box
              key={page.path}
              component={RouterLink}
              to={href(page.path)}
              onClick={onNavigate}
              sx={{ ...links, padding: '10px 8px' }}
            >
              {page.title}
            </Box>
          ))}
        </Box>
      </Collapse>
    </Box>
  );
}

export function HeroCorpShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openSection, setOpenSection] = useState<string | null>(null);
  const [mode, setMode] = useState<HeroCorpMode>(initialMode);
  const location = useLocation();
  // The corporate site keeps its own breakpoint. It does not consume the app's
  // shell context, which only exists inside the NDG shell.
  const isCompact = useMediaQuery('(max-width:1099px)');

  const palette = palettes[mode];

  const toggle = useCallback(() => {
    setMode((current) => {
      const next: HeroCorpMode = current === 'dark' ? 'light' : 'dark';
      try {
        window.localStorage.setItem(HERO_CORP_MODE_STORAGE_KEY, next);
      } catch {
        // Storage can be unavailable. The choice still applies for this visit.
      }
      return next;
    });
  }, []);

  const theme = useMemo(() => ({ mode, palette, toggle }), [mode, palette, toggle]);

  // index.html paints the root element dark for the game. In light mode that
  // shows through on overscroll, so this route claims the root background and
  // hands it back on the way out.
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.style.backgroundColor;
    root.style.backgroundColor = palette.pageBg;
    return () => {
      root.style.backgroundColor = previous;
    };
  }, [palette.pageBg]);

  // A click anywhere else closes an open menu panel.
  useEffect(() => {
    if (!openSection) return;
    const close = () => setOpenSection(null);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [openSection]);

  // Now that the panel opens on click, it stays open until something closes
  // it. Following one of its own links would otherwise leave it standing over
  // the page it just navigated to.
  useEffect(() => {
    setOpenSection(null);
  }, [location.pathname]);

  const closeMenu = () => setMenuOpen(false);
  const links = navLinkSx(palette);

  return (
    <HeroCorpThemeProvider value={theme}>
      <Box
        sx={{
          width: '100%',
          minHeight: '100dvh',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: palette.pageBg,
          color: palette.textPrimary,
          fontFamily: tokens.fonts.primary,
          scrollBehavior: 'smooth',
          '@media (prefers-reduced-motion: reduce)': { scrollBehavior: 'auto' },
        }}
      >
        <Box
          component="a"
          href="#hero-corp-main"
          sx={{
            position: 'absolute',
            left: 8,
            top: -64,
            zIndex: 1400,
            padding: '10px 16px',
            borderRadius: `${tokens.radius.md}px`,
            backgroundColor: palette.surfaceRaised,
            color: palette.textPrimary,
            border: `1px solid ${palette.focus}`,
            textDecoration: 'none',
            fontSize: '0.9375rem',
            '&:focus-visible': { top: 8 },
          }}
        >
          Skip to content
        </Box>

        <Box
          component="header"
          sx={{
            position: 'sticky',
            top: 0,
            zIndex: 1100,
            height: HEADER_HEIGHT,
            flexShrink: 0,
            backgroundColor: palette.pageBg,
            borderBottom: `1px solid ${palette.border}`,
          }}
        >
          <Container maxWidth="lg" sx={{ height: '100%' }}>
            <Box
              sx={{
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 2,
              }}
            >
              <Box
                component={RouterLink}
                to={HERO_CORP_HOME}
                aria-label={`${company.name} home`}
                sx={{
                  textDecoration: 'none',
                  borderRadius: `${tokens.radius.sm}px`,
                  '&:focus-visible': { outline: `2px solid ${palette.focus}`, outlineOffset: '4px' },
                }}
              >
                <HeroCorpMark size={26} />
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: isCompact ? 0.5 : 2.5 }}>
                {!isCompact && (
                  <Box
                    component="nav"
                    aria-label="Company"
                    sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}
                    onClick={(event) => event.stopPropagation()}
                  >
                    {siteMap.map((section) => (
                      <SectionNav
                        key={section.id}
                        section={section}
                        isOpen={openSection === section.id}
                        onOpen={() => setOpenSection(section.id)}
                        onClose={() => setOpenSection(null)}
                      />
                    ))}
                  </Box>
                )}

                {/* Kept in the header bar rather than inside the mobile menu, so
                    the theme can be changed without opening anything. */}
                <ThemeToggle />

                {isCompact && (
                  <IconButton
                    aria-label="Open menu"
                    onClick={() => setMenuOpen(true)}
                    sx={iconButtonSx(palette)}
                  >
                    <MenuIcon />
                  </IconButton>
                )}
              </Box>
            </Box>
          </Container>
        </Box>

        {/* MUI Drawer traps focus and closes on Escape, so keyboard users are
            not stranded inside the mobile menu. */}
        <Drawer
          anchor="right"
          open={menuOpen}
          onClose={closeMenu}
          slotProps={{
            paper: {
              sx: {
                width: 300,
                maxWidth: '88vw',
                backgroundColor: palette.surface,
                backgroundImage: 'none',
                borderLeft: `1px solid ${palette.border}`,
              },
            },
          }}
        >
          <Box
            sx={{
              height: HEADER_HEIGHT,
              px: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: `1px solid ${palette.border}`,
              flexShrink: 0,
            }}
          >
            <HeroCorpMark size={22} />
            <IconButton aria-label="Close menu" onClick={closeMenu} sx={iconButtonSx(palette)}>
              <CloseIcon />
            </IconButton>
          </Box>
          <Box
            component="nav"
            aria-label="Company"
            sx={{ display: 'flex', flexDirection: 'column', p: 2, overflowY: 'auto' }}
          >
            {siteMap.map((section) => (
              <MobileSection key={section.id} section={section} onNavigate={closeMenu} />
            ))}
          </Box>
        </Drawer>

        <Box component="main" id="hero-corp-main" sx={{ flex: 1 }}>
          {children}
        </Box>

        <Box
          component="footer"
          sx={{
            flexShrink: 0,
            borderTop: `1px solid ${palette.border}`,
            backgroundColor: palette.surface,
            py: { xs: 5, md: 7 },
          }}
        >
          <Container maxWidth="lg">
            {/* The whole site map again, in columns. Every one of these sites
                does this. */}
            <Box
              component="nav"
              aria-label="Site map"
              sx={{
                display: 'grid',
                gap: 4,
                gridTemplateColumns: {
                  xs: 'repeat(2, 1fr)',
                  md: `repeat(${siteMap.length}, 1fr)`,
                },
                mb: 5,
              }}
            >
              {siteMap.map((section) => (
                <Box key={section.id}>
                  <Typography
                    sx={{
                      fontFamily: tokens.fonts.primary,
                      fontSize: '0.8125rem',
                      lineHeight: 18 / 13,
                      fontWeight: 600,
                      color: palette.textPrimary,
                      mb: 1.5,
                    }}
                  >
                    {section.label}
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
                    {section.pages.map((page) => (
                      <Box
                        key={page.path}
                        component={RouterLink}
                        to={href(page.path)}
                        sx={{ ...links, fontSize: '0.875rem', padding: '2px 0' }}
                      >
                        {page.title}
                      </Box>
                    ))}
                  </Box>
                </Box>
              ))}
            </Box>

            <Divider sx={{ mb: 3, borderColor: palette.border }} />

            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 2,
              }}
            >
              <HeroCorpMark size={24} />
              <Typography
                variant="body2"
                sx={{ color: palette.textMuted, fontFamily: tokens.fonts.primary }}
              >
                {company.ownership}
              </Typography>
            </Box>
          </Container>
        </Box>
      </Box>
    </HeroCorpThemeProvider>
  );
}
