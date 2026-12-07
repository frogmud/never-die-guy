import { wikiContentPlugin } from '../../scripts/wiki/content.mjs';
import { hostedArtBundlePlugin } from '../../scripts/wiki/hosted-art-bundle.mjs';
import { inAppArtworkPlugin } from '../../scripts/wiki/in-app.mjs';
import { workshopArtPlugin } from '../../scripts/wiki/workshop-art.mjs';
import { comicDownloadPlugin } from '../game-computer/site-download.mjs';
import { installPlugin } from './src/install/plugin.ts';
import { brawlerPlugin } from './src/screens/play/brawler-plugin.ts';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { readFileSync } from 'fs';
import { execFileSync } from 'child_process';

/**
 * The reader's workshop edition (scripts/wiki/workshop-art.mjs) is preview
 * only: newer pages on local builds and Vercel branch previews
 * (VERCEL_ENV=preview), never production. VITE_WORKSHOP_ART=1 or =0 overrides
 * either way.
 */
const workshopArtOn = process.env.VITE_WORKSHOP_ART !== undefined
  ? process.env.VITE_WORKSHOP_ART === '1'
  : process.env.VERCEL_ENV !== 'production';

/**
 * Making Never Die Guy is off production until the creator's next pass at it
 * (December 6, 2026): local builds, Vercel previews and staging keep the page
 * and About's link to it, and a production build carries neither, its route
 * replacing once to /about (App.tsx). VITE_MAKING=1 or =0 overrides either
 * way. When he says it is ready, delete this switch and its two readers.
 */
const makingOn = process.env.VITE_MAKING !== undefined
  ? process.env.VITE_MAKING === '1'
  : process.env.VERCEL_ENV !== 'production';

/** The footer's version line reads the package, so a release bumps one field. */
const version: string = JSON.parse(readFileSync(path.resolve(__dirname, 'package.json'), 'utf8')).version;

/**
 * While the site is closed, tell crawlers so in the static HTML. Injected at
 * build time rather than by the page, so a crawler that never runs scripts
 * still sees it and a launch check can curl for it.
 */
function closedNoindex(): Plugin {
  return {
    name: 'ndg-closed-noindex',
    transformIndexHtml(html) {
      if (process.env.VITE_VACATION !== '1') return html;
      return { html, tags: [{ tag: 'meta', attrs: { name: 'robots', content: 'noindex' }, injectTo: 'head' }] };
    },
  };
}

/**
 * The commit a build came from, so a deployed page names it: Vercel's commit,
 * else git's, else `local`. Read once, the first time a page asks, and kept:
 * the dev server transforms index.html on every request.
 */
let commit: string | undefined;
function buildCommit(): string {
  if (commit === undefined) commit = readCommit();
  return commit;
}

function readCommit(): string {
  if (process.env.VERCEL_GIT_COMMIT_SHA) return process.env.VERCEL_GIT_COMMIT_SHA;
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: __dirname, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || 'local';
  } catch {
    return 'local';
  }
}

/**
 * `<meta name="ndg-build">` in the built HTML only, never in index.html
 * itself. The trademark evidence script (scripts/release/evidence.mjs) records
 * it beside the footer's version, so a screenshot names the deployment it
 * shows (October 17, 2026).
 */
function buildMeta(): Plugin {
  return {
    name: 'ndg-build-meta',
    transformIndexHtml(html) {
      return { html, tags: [{ tag: 'meta', attrs: { name: 'ndg-build', content: buildCommit() }, injectTo: 'head' }] };
    },
  };
}

export default defineConfig({
  plugins: [wikiContentPlugin(), inAppArtworkPlugin(), hostedArtBundlePlugin(), workshopArtPlugin({ on: workshopArtOn }), react(), closedNoindex(), buildMeta(), comicDownloadPlugin(), brawlerPlugin(), installPlugin()],
  define: { __WORKSHOP_ART__: JSON.stringify(workshopArtOn), __MAKING__: JSON.stringify(makingOn), __APP_VERSION__: JSON.stringify(version) },
  server: { port: 4006 },
  resolve: {
    dedupe: [
      'react',
      'react-dom',
      '@emotion/react',
      '@emotion/styled',
    ],
    alias: {
      '@': path.resolve(__dirname, './src'),
      react: path.resolve(__dirname, './node_modules/react'),
      'react-dom': path.resolve(__dirname, './node_modules/react-dom'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Vendor splits (node_modules)
          if (id.includes('node_modules')) {
            // The package path after the last node_modules/. pnpm's store folder
            // names carry peer dependencies (@mui+material@7_@emotion+react@11...),
            // so matching the whole id put every MUI component in vendor.
            const pkg = id.slice(id.lastIndexOf('node_modules/') + 'node_modules/'.length);
            // Core React + Emotion + MUI's styling engine (kept together to avoid
            // initialization order issues). MUI's components are not forced in:
            // Rollup places each with the routes that use it, so the first
            // screen no longer downloads the wiki's tables, the settings'
            // sliders and every dialog up front.
            if (
              /^(react|react-dom|react-router|react-router-dom|scheduler|react-is|@emotion\/[^/]+|@mui\/(system|styled-engine|utils|private-theming))\//.test(pkg) ||
              /^@mui\/material\/(esm\/)?(styles|utils|className|generateUtilityClass|generateUtilityClasses|DefaultPropsProvider|zero-styled)\//.test(pkg)
            ) {
              return 'vendor';
            }
            // Icons are not forced into a chunk of their own: each travels
            // with the code that draws it, so the first screen downloads only
            // the shell's icons and not the reader's and the wiki's.
          }

          // Source code is NOT manually chunked. Routes are already lazy()-loaded
          // in App.tsx, so Rollup auto-splits them at the dynamic import() boundaries
          // and keeps mutually-dependent modules together. Forcing source directories
          // into named chunks (route-games / route-wiki / etc.) split a circular
          // import graph across chunks, which crashed the app at boot with
          // "Cannot access 'X' before initialization" (a cross-chunk TDZ).
          return undefined;
        },
      },
    },
  },
});
