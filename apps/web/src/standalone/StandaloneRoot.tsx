/**
 * The standalone game: the shared source of the computer download (one HTML
 * file opened from disk) and the iPhone app (the same tree as an ordinary
 * folder; `NDG_TARGET` in vite.offline.config.ts). The dice table as
 * production serves it, and the comic's shelf and reader, under the
 * website's providers and global styles. A hash router, because a file://
 * URL has no path to route on: the table at '/', a settings page at
 * '/settings' (the start screen's Settings dialog links there), the shelf at
 * '/read' and the reader at '/read?spread=<id>' as on the website, and
 * everything else back to the table (October 17, 2026; the reader, cloud
 * task 43, November 21, 2026).
 *
 * The pages are not in the file. They are a folder beside it (`comic/`), and
 * the start screen offers the comic only when that folder answers
 * (comic-beside.ts); the game alone plays as before.
 *
 * No battle, no wiki, no analytics: the build stops at a module of the
 * battle or the wiki, stubs the analytics package, resolves Root's App to nothing and the
 * reader's host to this folder's (reader-host.ts), and offline.test.ts reads
 * the output for what must not be in it.
 *
 * NEVER DIE GUY
 */

import { StrictMode, Suspense, lazy, useMemo, type ReactNode } from 'react';
import { CssBaseline, ThemeProvider, Box, Link } from '@mui/material';
import { HashRouter, Link as RouterLink, Navigate, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { theme, tokens } from '../theme';
import { globalStyles } from '../Root';
import { type } from '../styles/type';
import { SettingsProvider } from '../contexts/SettingsContext';
import { SoundProvider } from '../contexts/SoundContext';
import { GameSettingsProvider } from '../contexts/GameSettingsContext';
import { TableScreen } from '../screens/table/TableScreen';
import { SupportPage } from '../components/SupportPage';
import { AudioSection } from '../screens/settings/sections/Audio';
import { AccessibilitySection } from '../screens/settings/sections/Accessibility';
import { PAGE_TITLES, usePageTitle } from '../data/page-titles';
import { StandaloneShell } from './StandaloneShell';
import { useComicBeside } from './comic-beside';

// The comic, as App.tsx loads it: apart from the table, which is the first
// thing on screen. In the one file the import is already in hand; in the
// app's folder it is a chunk of its own.
const ComicShelf = lazy(() => import('../screens/wiki/comic/ComicShelf').then((m) => ({ default: m.ComicShelf })));
const ComicReader = lazy(() => import('../screens/wiki/comic/ComicReader').then((m) => ({ default: m.ComicReader })));

/** The words of the way into the comic, Help's own for the same link on the website. */
export const COMIC_LINK = 'Read Volume 1';

const backSx = { ...type.body2, color: tokens.colors.text.primary } as const;

/**
 * The table, with the way into the comic among the start screen's quiet
 * links once the pages have answered from beside the file.
 */
function StandaloneTable() {
  const beside = useComicBeside();
  const navigate = useNavigate();
  const links = useMemo(() => (beside ? [{ label: COMIC_LINK, onClick: () => navigate('/read') }] : undefined), [beside, navigate]);
  return <TableScreen startLinks={links} />;
}

/**
 * `/read` is the shelf and `/read?spread=<id>` the reader, as on the website
 * (App.tsx's ReadRoute). The shelf sits in a column that scrolls, under a
 * line back to the game; the reader fills what the bar and the foot leave,
 * where the website's is sized against its own header.
 */
function StandaloneRead() {
  const [params] = useSearchParams();
  if (params.get('spread')) {
    return (
      <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', '& .book-reader': { flex: 1, height: 'auto', minHeight: 0, borderRadius: 0 } }}>
        <Suspense fallback={null}><ComicReader /></Suspense>
      </Box>
    );
  }
  return (
    <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', px: { xs: 2.5, sm: 4 }, py: { xs: 3, sm: 5 } }}>
      <Box sx={{ maxWidth: 1200, mx: 'auto', mb: { xs: 2, sm: 3 } }}>
        <Link component={RouterLink} to="/" sx={backSx}>Back to the game</Link>
      </Box>
      <Suspense fallback={null}><ComicShelf /></Suspense>
    </Box>
  );
}

/**
 * The settings page in a reading column that scrolls, with a line back to the
 * game: the website's Sound and Display sections, and none of its other lines.
 * The site's page (SettingsIndex) also carries the analytics switch, which has
 * nothing to send from a file, and links to the privacy and help pages, which
 * are not in it.
 */
function StandaloneSettings() {
  usePageTitle(PAGE_TITLES.settings);
  return (
    <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', px: { xs: 2.5, sm: 4 }, py: { xs: 3, sm: 5 } }}>
      <Box sx={{ maxWidth: 640, mx: 'auto', mb: { xs: 2, sm: 3 } }}>
        <Link component={RouterLink} to="/" sx={backSx}>
          Back to the game
        </Link>
      </Box>
      <SupportPage title="Settings" intro="A few things you can change. Your choices stay in this browser.">
        <AudioSection />
        <AccessibilitySection />
      </SupportPage>
    </Box>
  );
}

/**
 * The site's error boundary, as App.tsx wears it: reset when the hash route
 * changes, and with Go Home on the hash route, which a file:// page reaches
 * without a load (the site's '/' would open the disk's root).
 */
function HashBoundary({ children }: { children: ReactNode }) {
  const location = useLocation();
  return <ErrorBoundary resetKey={location.pathname} home="#/">{children}</ErrorBoundary>;
}

export function StandaloneRoot() {
  return (
    <StrictMode>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {globalStyles}
        <SettingsProvider>
          <GameSettingsProvider>
            <SoundProvider>
              <HashRouter>
                <HashBoundary>
                  <Routes>
                    <Route element={<StandaloneShell />}>
                      <Route path="/" element={<StandaloneTable />} />
                      <Route path="/settings" element={<StandaloneSettings />} />
                      <Route path="/read" element={<StandaloneRead />} />
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Route>
                  </Routes>
                </HashBoundary>
              </HashRouter>
            </SoundProvider>
          </GameSettingsProvider>
        </SettingsProvider>
      </ThemeProvider>
    </StrictMode>
  );
}
