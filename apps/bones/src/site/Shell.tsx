/**
 * The site's chrome, in the shape a design system reference is expected to
 * have: a thin top bar, a persistent sidebar with search on the left, the
 * page in the middle, and a footer that names where BONES runs. On narrow
 * screens the sidebar becomes a Drawer behind a menu button.
 */

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { NavLink, Link as RouterLink, useLocation } from 'react-router-dom';
import { Box, InputBase, Typography, useMediaQuery } from '@mui/material';
import MenuIcon from '@mui/icons-material/MenuSharp';
import SearchIcon from '@mui/icons-material/SearchSharp';
import ExpandMoreIcon from '@mui/icons-material/ExpandMoreSharp';
import { tokens } from '@neverdieguy/tokens';
import { Drawer, IconButton } from '@neverdieguy/ui';
import { RESOURCES, USED_BY, VERSION } from './content';
import { NAV, pageMetadata, type NavItem } from './nav';

const TOP_BAR = 56;
const SIDEBAR = 264;

const mono = { fontFamily: tokens.fonts.mono, fontSize: '0.75rem' } as const;

/** The sidebar groups a reader has folded, kept for the next visit. */
const COLLAPSED_KEY = 'bones.nav.collapsed';

function readCollapsed(): Set<string> {
  try {
    const stored = JSON.parse(localStorage.getItem(COLLAPSED_KEY) ?? '[]');
    return new Set(Array.isArray(stored) ? stored.filter((s): s is string => typeof s === 'string') : []);
  } catch {
    return new Set();
  }
}

function writeCollapsed(collapsed: Set<string>) {
  try {
    localStorage.setItem(COLLAPSED_KEY, JSON.stringify([...collapsed]));
  } catch {
    /* storage blocked: the fold lasts for this visit */
  }
}

/** Scroll to the top on a new page, or to the hash target once it renders. */
function useScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0 });
      return;
    }
    let tries = 0;
    const id = window.setInterval(() => {
      const el = document.getElementById(hash.slice(1));
      tries++;
      if (el || tries > 20) {
        window.clearInterval(id);
        el?.scrollIntoView({ block: 'start' });
      }
    }, 50);
    return () => window.clearInterval(id);
  }, [pathname, hash]);
}

/**
 * Each page names itself in the tab and in its canonical link. index.html
 * carries the home page's values, which every path would otherwise share.
 */
function useDocumentHead() {
  const { pathname } = useLocation();
  useEffect(() => {
    const { title, canonical, description, socialDescription } = pageMetadata(pathname);
    document.title = title;
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', canonical);
    document.querySelector('meta[name="description"]')?.setAttribute('content', description);
    document.querySelector('meta[property="og:url"]')?.setAttribute('content', canonical);
    document.querySelectorAll('meta[property="og:title"], meta[name="twitter:title"]').forEach((tag) => tag.setAttribute('content', title));
    document.querySelectorAll('meta[property="og:description"], meta[name="twitter:description"]').forEach((tag) => tag.setAttribute('content', socialDescription));
  }, [pathname]);
}

function NavEntry({ item, onNavigate }: { item: NavItem; onNavigate: () => void }) {
  const base = {
    display: 'block',
    px: 1.5,
    py: 0.625,
    ml: 1,
    borderRadius: `${tokens.radius.sm}px`,
    fontSize: '0.875rem',
    lineHeight: 1.4,
    textDecoration: 'none',
    color: item.muted ? tokens.colors.text.disabled : tokens.colors.text.secondary,
    '&:hover': { color: tokens.colors.text.primary, bgcolor: tokens.colors.background.elevated },
  } as const;
  if (item.muted) {
    return (
      <Box component={RouterLink} to={item.to} onClick={onNavigate} sx={base}>
        {item.label}
      </Box>
    );
  }
  return (
    <Box
      component={NavLink}
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      sx={{
        ...base,
        '&.active': { color: tokens.colors.text.primary, fontWeight: 600, bgcolor: tokens.colors.background.elevated },
      }}
    >
      {item.label}
    </Box>
  );
}

function Sidebar({ onNavigate }: { onNavigate: () => void }) {
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);

  // "/" focuses the search from anywhere that is not already a field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (e.key === '/' && !typing) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const toggle = (title: string) => setCollapsed((prev) => {
    const next = new Set(prev);
    if (next.has(title)) next.delete(title); else next.add(title);
    writeCollapsed(next);
    return next;
  });

  // A navigation reopens the group holding the new page, so a fold never
  // hides where the reader is; the reader can still fold that group after.
  useEffect(() => {
    const current = NAV.find((g) => g.items.some((i) => (i.end ? pathname === i.to : pathname === i.to || pathname.startsWith(`${i.to}/`))));
    if (!current) return;
    setCollapsed((prev) => {
      if (!prev.has(current.title)) return prev;
      const next = new Set(prev);
      next.delete(current.title);
      writeCollapsed(next);
      return next;
    });
  }, [pathname]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return NAV;
    return NAV.map((g) => ({
      ...g,
      items: g.items.filter((i) => `${i.label} ${i.keywords ?? ''}`.toLowerCase().includes(q)),
    })).filter((g) => g.items.length > 0);
  }, [query]);

  return (
    <Box component="nav" aria-label="Site" sx={{ display: 'flex', flexDirection: 'column', gap: 3, py: 2, pr: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 1, px: 1.5, height: 36, borderRadius: `${tokens.radius.md}px`, bgcolor: tokens.colors.background.paper, border: `1px solid ${tokens.colors.border}`, '&:focus-within': { borderColor: tokens.colors.text.secondary } }}>
        <SearchIcon aria-hidden sx={{ fontSize: 18, color: tokens.colors.text.disabled }} />
        <InputBase
          inputRef={input}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search"
          inputProps={{ 'aria-label': 'Search the site' }}
          sx={{ flex: 1, fontSize: '0.875rem' }}
        />
        {!query && (
          <Box component="kbd" sx={{ ...mono, px: 0.75, borderRadius: `${tokens.radius.sm}px`, border: `1px solid ${tokens.colors.border}`, color: tokens.colors.text.disabled }}>/</Box>
        )}
      </Box>
      {groups.length === 0 && (
        <Typography variant="body2" sx={{ ml: 2.5, color: tokens.colors.text.disabled }}>Nothing matches.</Typography>
      )}
      {groups.map((g) => {
        // A search shows every match, folded or not.
        const open = !!query.trim() || !collapsed.has(g.title);
        const listId = `nav-group-${g.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
        return (
          <Box key={g.title}>
            <Typography component="h2" sx={{ m: 0, mb: open ? 1 : 0 }}>
              <Box
                component="button"
                type="button"
                aria-expanded={open}
                aria-controls={listId}
                onClick={() => toggle(g.title)}
                sx={{
                  all: 'unset', boxSizing: 'border-box', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1,
                  width: '100%', pl: 2.5, pr: 1, minHeight: 28,
                  fontFamily: 'inherit', fontSize: '0.8125rem', fontWeight: 600, color: tokens.colors.text.disabled,
                  borderRadius: `${tokens.radius.sm}px`,
                  '&:focus-visible': { outline: `2px solid ${tokens.colors.text.primary}`, outlineOffset: 2 },
                }}
              >
                {g.title}
                <ExpandMoreIcon aria-hidden sx={{ fontSize: 18, color: 'inherit', transform: open ? 'none' : 'rotate(-90deg)' }} />
              </Box>
            </Typography>
            <Box id={listId} hidden={!open} sx={{ display: open ? 'flex' : 'none', flexDirection: 'column', gap: 0.25 }}>
              {g.items.map((i) => <NavEntry key={i.to} item={i} onNavigate={onNavigate} />)}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  useScrollManager();
  useDocumentHead();
  const { pathname, search } = useLocation();
  const compact = useMediaQuery('(max-width:899px)');
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  if (pathname.replace(/\/$/, '') === '/using-bones' && new URLSearchParams(search).get('embed') === '1') {
    return <main className="bones-guide-embed">{children}</main>;
  }

  return (
    <Box sx={{ minHeight: '100%', display: 'flex', flexDirection: 'column', bgcolor: tokens.colors.background.default, color: tokens.colors.text.primary }}>
      <Box component="header" sx={{ position: 'sticky', top: 0, zIndex: 20, height: TOP_BAR, display: 'flex', alignItems: 'center', gap: 1.5, px: { xs: 1.5, md: 3 }, borderBottom: `1px solid ${tokens.colors.border}`, bgcolor: tokens.colors.background.default }}>
        {compact && (
          <IconButton aria-label="Open navigation" onClick={() => setOpen(true)}>
            <MenuIcon />
          </IconButton>
        )}
        <Box component={RouterLink} to="/" sx={{ display: 'flex', alignItems: 'center', gap: 1.25, textDecoration: 'none', color: 'inherit' }}>
          <Box component="img" src="/logos/ndg-skull-dome.svg" alt="" aria-hidden sx={{ width: 20, height: 22 }} />
          <Typography component="span" sx={{ fontFamily: tokens.fonts.gaming, fontSize: 22, lineHeight: 1 }}>BONES</Typography>
        </Box>
        <Typography component="span" sx={{ ...mono, color: tokens.colors.text.disabled, display: { xs: 'none', sm: 'inline' } }}>v{VERSION}</Typography>
        <Box sx={{ flex: 1 }} />
        <Typography component="span" variant="body2" sx={{ color: tokens.colors.text.secondary, display: { xs: 'none', md: 'inline' } }}>The Never Die Guy design system</Typography>
      </Box>

      <Box sx={{ display: 'flex', flex: 1, alignItems: 'stretch' }}>
        {compact ? (
          <Drawer open={open} onClose={close} anchor="left" width={SIDEBAR + 16} title="BONES">
            <Sidebar onNavigate={close} />
          </Drawer>
        ) : (
          <Box component="aside" sx={{ width: SIDEBAR, flexShrink: 0, position: 'sticky', top: TOP_BAR, height: `calc(100vh - ${TOP_BAR}px)`, overflowY: 'auto', scrollbarGutter: 'stable', borderRight: `1px solid ${tokens.colors.border}`, pl: 1 }}>
            <Sidebar onNavigate={() => undefined} />
          </Box>
        )}
        <Box component="main" sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ maxWidth: 1120, mx: 'auto', px: { xs: 2, sm: 3, md: 5 }, py: { xs: 4, md: 6 } }}>
            {children}
          </Box>
        </Box>
      </Box>

      <Box component="footer" sx={{ borderTop: `1px solid ${tokens.colors.border}`, py: 3, px: { xs: 2, md: 5 } }}>
        <Typography variant="caption" sx={{ color: tokens.colors.text.disabled }}>
          BONES runs {USED_BY.map((u) => u.name).join(', ')}. Code wins on values, Figma on structure.
          {' '}Vercel counts page views, with no cookies; the{' '}
          <Box component="a" href="https://neverdieguy.com/privacy" sx={{ color: 'inherit' }}>privacy page</Box> explains.
        </Typography>
        <Box component="ul" aria-label="Get BONES" sx={{ listStyle: 'none', m: 0, mt: 1.5, p: 0, display: 'flex', flexWrap: 'wrap', columnGap: 2.5, rowGap: 0.5 }}>
          {RESOURCES.filter((r) => r.href).map((r) => (
            <Typography component="li" variant="caption" key={r.label} sx={{ color: tokens.colors.text.disabled }}>
              <Box component="a" href={r.href ?? undefined} target={r.href?.startsWith('/') ? undefined : '_blank'} rel="noopener noreferrer" sx={{ color: tokens.colors.text.secondary }}>{r.label}</Box> on {r.detail}
            </Typography>
          ))}
        </Box>
      </Box>
    </Box>
  );
}
