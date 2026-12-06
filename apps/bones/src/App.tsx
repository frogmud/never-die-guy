/**
 * BONES, the design system's own site at neverdie.design.
 *
 * A separate app from apps/web on purpose: the main app carries only a footer
 * link, so the gallery's DOM never rides along with the game. The pages are
 * code-split; each renders the real @neverdieguy/ui components and
 * @neverdieguy/tokens values, so the site cannot drift from what ships.
 */

import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { Analytics } from '@vercel/analytics/react';
import { Closed } from './site/Closed';
import { Shell } from './site/Shell';
import { PATTERNS } from './site/nav';
import { COMPONENT_DOCS } from './site/pages/components/docs';
import { theme } from './site/theme';

/**
 * Set VITE_VACATION=1 on the Vercel project to close the site. Read at build
 * time, so a change needs a redeploy. Like the game's lock, this hides
 * routes, not files: the page chunks are still built and served at their own
 * URLs, and only the closed card is ever mounted.
 */
const CLOSED = import.meta.env.VITE_VACATION === '1';

const Home = lazy(() => import('./site/pages/Home').then((m) => ({ default: m.Home })));
const Use = lazy(() => import('./site/pages/Use').then((m) => ({ default: m.Use })));
const UsingBones = lazy(() => import('./site/pages/UsingBones').then((m) => ({ default: m.UsingBones })));
const Colour = lazy(() => import('./site/pages/foundations/Colour').then((m) => ({ default: m.Colour })));
const Type = lazy(() => import('./site/pages/foundations/Type').then((m) => ({ default: m.Type })));
const Space = lazy(() => import('./site/pages/foundations/Space').then((m) => ({ default: m.Space })));
const Motion = lazy(() => import('./site/pages/foundations/Motion').then((m) => ({ default: m.Motion })));
const Overview = lazy(() => import('./site/pages/components/Overview').then((m) => ({ default: m.Overview })));
const PatternPage = lazy(() => import('./site/docs/PatternPage').then((m) => ({ default: m.PatternPage })));
const Icons = lazy(() => import('./site/pages/assets/Icons').then((m) => ({ default: m.Icons })));
const Logo = lazy(() => import('./site/pages/assets/Logo').then((m) => ({ default: m.Logo })));

export function App() {
  // Every path answers with the same card while the site is closed; the
  // rewrite in vercel.json sends every path here, so no route stays reachable.
  if (CLOSED) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Closed />
        <Analytics />
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <Shell>
          <Suspense fallback={null}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/using-bones" element={<UsingBones />} />
              <Route path="/use" element={<Use />} />
              <Route path="/foundations" element={<Navigate to="/foundations/colour" replace />} />
              <Route path="/foundations/colour" element={<Colour />} />
              <Route path="/foundations/type" element={<Type />} />
              <Route path="/foundations/space" element={<Space />} />
              <Route path="/foundations/motion" element={<Motion />} />
              <Route path="/components" element={<Overview />} />
              {Object.entries(COMPONENT_DOCS).map(([slug, Doc]) => (
                <Route key={slug} path={`/components/${slug}`} element={<Doc />} />
              ))}
              {/* The pieces drawn in the app: one page shape, keyed by the registry. */}
              {PATTERNS.map((p) => (
                <Route key={p.slug} path={`/components/${p.slug}`} element={<PatternPage slug={p.slug} />} />
              ))}
              <Route path="/assets" element={<Navigate to="/assets/icons" replace />} />
              <Route path="/assets/icons" element={<Icons />} />
              <Route path="/assets/logo" element={<Logo />} />
              {/* The first version's routes. */}
              <Route path="/tokens" element={<Navigate to="/foundations/colour" replace />} />
              <Route path="/sources" element={<Navigate to="/" replace />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </Shell>
      </BrowserRouter>
      <Analytics />
    </ThemeProvider>
  );
}
