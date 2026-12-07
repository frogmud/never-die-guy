import { lazy, Suspense, type ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { WIKI_MOVED, movedAddress } from './screens/wiki/moved';
import { Box, CircularProgress, LinearProgress, Typography } from '@mui/material';
import { SiteAnalytics } from './components/SiteAnalytics';
import { Shell } from './components/Shell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { tokens } from './theme';
import { Vacation } from './screens/Vacation';

/**
 * Closes the public site while the artwork is being finished.
 *
 * Set VITE_VACATION=1 on the Vercel project to lock, remove it to open. It is
 * read at build time, so changing it needs a redeploy but not a code change.
 * Unset locally, so `pnpm dev` is never locked; to see what the public sees,
 * set it in the shell (`VITE_VACATION=1 pnpm dev:web`), not in a `.env` file:
 * vite.config.ts reads it from the environment for the noindex meta, and Vite
 * does not load `.env` before the config runs, so a file would lock the app
 * without the meta (S6, October 17, 2026).
 */
const VACATION = import.meta.env.VITE_VACATION === '1';

// Loading fallback for lazy routes
function RouteLoader() {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: 400,
        height: '60vh',
        gap: 2,
      }}
    >
      <CircularProgress size={48} sx={{ color: tokens.colors.primary }} />
      <Typography
        variant="body2"
        sx={{
          color: tokens.colors.text.secondary,
        }}
      >
        Loading
      </Typography>
    </Box>
  );
}

function ReaderLoader({ standalone = false }: { standalone?: boolean }) {
  return (
    <Box role="status" sx={{ position: standalone ? 'fixed' : 'relative', inset: 0, height: standalone ? '100dvh' : 'calc(100dvh - 152px)', minHeight: 320, width: '100%', bgcolor: '#1c1c1e', color: '#f5f5f5', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
      <Typography sx={{ fontSize: 15, lineHeight: 20 / 15, fontWeight: 500 }}>Never Die Guy</Typography>
      <Typography sx={{ fontSize: 12, color: '#aaaab0' }}>Opening Volume 1</Typography>
      <LinearProgress color="inherit" sx={{ width: 160, height: 2, mt: 1, opacity: .5 }} />
    </Box>
  );
}

// ============ EAGER LOADED (Critical Path) ============
import { Home } from './screens/home/Home';
import { NotFound } from './screens/NotFound';
import { NotFoundStandalone } from './screens/NotFoundStandalone';
import { ScrollMemory } from './components/ScrollMemory';
import { InPageEntries } from './components/InPageEntries';
import { proseFont } from './utils/prose-font';
import { isInstalled } from './utils/installed';

// ============ LAZY LOADED ============

// Wiki
const ComicReader = lazy(() => import('./screens/wiki/comic/ComicReader').then(m => ({ default: m.ComicReader })));
const ComicShelf = lazy(() => import('./screens/wiki/comic/ComicShelf').then(m => ({ default: m.ComicShelf })));
// The wiki's routes start the article face beside their own code (utils/prose-font.ts):
// the index only warms it, the article waits for it, briefly, so its text is set once.
const WikiIndex = lazy(() => { void proseFont(); return import('./screens/wiki/WikiIndex').then(m => ({ default: m.WikiIndex })); });
const WikiEntity = lazy(() => Promise.all([import('./screens/wiki/WikiEntity'), proseFont()]).then(([m]) => ({ default: m.WikiEntity })));

/**
 * `/read` is the shelf; `/read?spread=<id>` is the reader.
 *
 * Opening the comic should show you the book, not drop you back wherever you
 * stopped. A spread in the URL means somewhere meant to land on a page - the
 * wiki's spread citations, a shared link, or the shelf's own Continue - so
 * that goes straight to reading.
 */
function ReadRoute() {
  const [params] = useSearchParams();
  const location = useLocation();
  // Installed, the reader runs to the glass edge: a spread opens in the
  // reader's own route, outside the shell, on a desk as on a phone. The entry
  // keeps its word (an article's link says where it came from).
  if (params.get('spread') && isInstalled()) {
    return <Navigate to={{ pathname: '/read/window', search: location.search, hash: location.hash }} state={location.state} replace />;
  }
  return params.get('spread') ? (
    <Suspense fallback={<ReaderLoader />}><ComicReader /></Suspense>
  ) : (
    <Suspense fallback={<ReaderLoader />}><ComicShelf /></Suspense>
  );
}

// Help (minimal)
const HelpCenter = lazy(() => import('./screens/help/HelpCenter').then(m => ({ default: m.HelpCenter })));

// Settings
const Download = lazy(() => import('./screens/download/Download').then(m => ({ default: m.Download })));
const SettingsIndex = lazy(() => import('./screens/settings/SettingsIndex').then(m => ({ default: m.SettingsIndex })));

// Play: the brawler in the cabinet, on every build, with the dice table a
// detour from its ready screen (cloud task 80, December 5, 2026; the creator's
// Play route requirements, step 3). The game's own file is asked for beside
// the screen's code, so the two arrive together and neither is in the first
// download. The nine-room run was deleted on September 19, 2026 (git history
// has it), and the battle left Play on December 5, 2026.
const PlayScreen = lazy(() => import('./screens/play/PlayScreen').then(m => { m.loadBrawler().catch(() => undefined); return { default: m.PlayScreen }; }));
const PlayTable = lazy(() => import('./screens/play/PlayTable').then(m => ({ default: m.PlayTable })));


// Game (archived: LocationSelector, FastTravel moved to codex/deprecated/)

// Search

// Notifications (minimal)

// Errors

// Legal
const Terms = lazy(() => import('./screens/legal/Terms').then(m => ({ default: m.Terms })));
const Privacy = lazy(() => import('./screens/legal/Privacy').then(m => ({ default: m.Privacy })));
const AboutUs = lazy(() => import('./screens/legal/AboutUs').then(m => ({ default: m.AboutUs })));
const Credits = lazy(() => import('./screens/legal/Credits').then(m => ({ default: m.Credits })));
// Off production until the creator's next pass (December 6, 2026; `__MAKING__`
// in vite.config.ts): a production build carries no file of the page, and its
// route below replaces once to /about.
const MakingNeverDieGuy = __MAKING__
  ? lazy(() => import('./screens/archive/MakingNeverDieGuy').then(m => ({ default: m.MakingNeverDieGuy })))
  : null;

/**
 * A wiki route that moved: the live route, with the section and the shared
 * picture the old link carried. `<Navigate to={to}>` alone dropped the hash
 * and the search, so a link to a heading of the renamed chapter landed at its
 * top (November 21, 2026 review, W2). The target is the route table's, never
 * looked up by the address: the router matches the old route with a trailing
 * slash or in another case, and those must forward too.
 */
function Moved({ to }: { to: string }) {
  return <Navigate to={movedAddress(to, useLocation())} replace />;
}

/**
 * The error boundary, reset by the route: a page that crashed lets go of its
 * fallback when Back, Forward or a link changes the pathname, so the next
 * page renders instead of "Something went wrong" until a reload (S1 in the
 * logic review, October 17, 2026). useLocation needs the router, so this sits
 * inside BrowserRouter and the boundary itself stays router-free.
 */
function RouteBoundary({ children }: { children: ReactNode }) {
  const location = useLocation();
  return <ErrorBoundary resetKey={location.pathname}>{children}</ErrorBoundary>;
}

function App() {
  // Every path answers with the same screen while the site is closed. Matching
  // on "*" rather than listing routes means a path added later cannot quietly
  // stay reachable, and no deep link advertises a route that is not open yet.
  if (VACATION) {
    return (
      <BrowserRouter>
        <RouteBoundary>
          <Box sx={{ display: 'flex', minHeight: '100dvh' }}>
            <Routes>
              <Route path="*" element={<Vacation />} />
            </Routes>
          </Box>
          <SiteAnalytics />
        </RouteBoundary>
      </BrowserRouter>
    );
  }

  // Installed, the site opens on the shelf: reading, and no door page.
  const home = isInstalled() ? <Navigate to="/read" replace /> : <Home />;

  // BrowserRouter must live here, not in main.tsx, so Routes/Route render inside it.
  // The context providers in main.tsx render OUTSIDE this Router by design, so none of
  // them may call a router hook (useNavigate/useLocation/useParams) or the app white-screens
  // (a green build will not catch it). Add new router-dependent logic inside App, not in a provider.
  return (
    <BrowserRouter>
      <RouteBoundary>
        <ScrollMemory />
        <InPageEntries />
        <Box sx={{ display: 'flex', minHeight: '100dvh' }}>
          <Routes>
        <Route path="/404" element={<NotFoundStandalone />} />


        {/* An optional separate window keeps the main website available. */}
        <Route path="/read/window" element={<Suspense fallback={<ReaderLoader standalone />}><ComicReader standalone /></Suspense>} />

        {/* Routes with shell */}
        <Route element={<Shell />}>
          {/* Home */}
          <Route path="/" element={home} />
          <Route path="/home" element={home} />

          {/* Play opens the game: the brawler's ready screen, at /play. The
              dice table is a detour at /play/table, and the battle's old
              addresses each land on /play with one replace. */}
          <Route path="/play" element={<Suspense fallback={<RouteLoader />}><PlayScreen /></Suspense>} />
          <Route path="/play/table" element={<Suspense fallback={<RouteLoader />}><PlayTable /></Suspense>} />
          <Route path="/play/battle" element={<Navigate to="/play" replace />} />
          <Route path="/battle" element={<Navigate to="/play" replace />} />

          {/* Wiki and embedded reader */}
          <Route path="/read" element={<ReadRoute />} />
          <Route path="/download" element={<Suspense fallback={<RouteLoader />}><Download /></Suspense>} />
          <Route path="/wiki" element={<Suspense fallback={<RouteLoader />}><WikiIndex /></Suspense>} />
          {Object.entries(WIKI_MOVED).map(([from, to]) => <Route key={from} path={from} element={<Moved to={to} />} />)}
          <Route path="/wiki/:category" element={<Suspense fallback={<RouteLoader />}><WikiIndex /></Suspense>} />
          <Route path="/wiki/:category/:id" element={<Suspense fallback={<RouteLoader />}><WikiEntity /></Suspense>} />




          {/* Settings */}
          <Route path="/settings" element={<Suspense fallback={<RouteLoader />}><SettingsIndex /></Suspense>} />

          {/* Help */}
          <Route path="/help" element={<Suspense fallback={<RouteLoader />}><HelpCenter /></Suspense>} />
          {/* Help is one page since September 26, 2026; the old articles land on its sections. */}
          <Route path="/help/faq" element={<Navigate to="/help#faq" replace />} />
          <Route path="/help/contact" element={<Navigate to="/help#contact" replace />} />
          <Route path="/help/guide/*" element={<Navigate to="/help#game" replace />} />

          {/* Legal */}
          <Route path="/terms" element={<Suspense fallback={<RouteLoader />}><Terms /></Suspense>} />
          <Route path="/privacy" element={<Suspense fallback={<RouteLoader />}><Privacy /></Suspense>} />
          <Route path="/about" element={<Suspense fallback={<RouteLoader />}><AboutUs /></Suspense>} />
          <Route path="/credits" element={<Suspense fallback={<RouteLoader />}><Credits /></Suspense>} />
          <Route path="/making-never-die-guy" element={MakingNeverDieGuy ? <Suspense fallback={<RouteLoader />}><MakingNeverDieGuy /></Suspense> : <Navigate to="/about" replace />} />


          {/* Errors */}

          {/* 404 */}
          <Route path="*" element={<NotFound />} />
        </Route>
          </Routes>
        </Box>
        <SiteAnalytics />
      </RouteBoundary>
    </BrowserRouter>
  );
}

export default App;
