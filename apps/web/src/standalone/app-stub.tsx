/**
 * What `Root.tsx` imports as the website's App, in the standalone build. The
 * build reads Root's exported global styles and nothing else, but Root's
 * import of App would pull the whole site (every route, and the wiki with
 * its virtual module) into the one file, so vite.offline.config.ts resolves
 * that one import here (October 17, 2026).
 *
 * NEVER DIE GUY
 */

export default function App(): null {
  return null;
}
