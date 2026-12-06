/**
 * Builds the app for node, so a test can mount it under jsdom.
 *
 * An SSR build of Root.tsx through the app's own vite.config.ts: the wiki
 * plugins read the committed snapshot exactly as a hosting build on that
 * channel does, import.meta.env is replaced the same way, and
 * CSS and SVG imports resolve as they do for the browser. Three things
 * differ, all so the output runs under node and a mount never waits on
 * anything but React:
 *
 * - The workspace packages resolve to their source. CI runs the web tests
 *   before anything is built, so their dist/ does not exist yet.
 * - React stays external. vite.config.ts aliases it to a file path to dedupe
 *   it in the browser bundle; here that alias would inline React's CommonJS
 *   into ES modules. Node loads it instead, one copy for the app and the test.
 * - The output is one module. The routes stay lazy() and still suspend once,
 *   but their import resolves without reading a file, so a page is never
 *   held back by the disk while the test decides whether it has settled.
 *
 * The output goes to apps/web/node_modules/.cache/route-render/<name>, where
 * node finds the app's dependencies for the external imports. The build reads
 * the wiki channel from the environment, as a hosting build does, so each
 * channel builds under its own name.
 *
 * NEVER DIE GUY
 */
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build, type Alias, type Plugin } from 'vite';
import { srcDir } from './route-table.ts';
import { workspaceSourceMap } from './components.ts';

const webRoot = join(srcDir, '..');

/** `@ndg/ai-engine/ceelo-table` to `packages/ai-engine/src/games/ceelo/table.ts`, for every workspace package the app at `root` depends on (`workspaceSourceMap` in components.ts). */
export function workspaceSources(root: string): Alias[] {
  return Object.entries(workspaceSourceMap(root)).map(([id, source]) => ({ find: new RegExp(`^${id.replace(/[/.]/g, '\\$&')}$`), replacement: source }));
}

/** Drops vite.config.ts's file-path aliases for react and react-dom, and its chunk rules (see above). */
const forNode: Plugin = {
  name: 'route-render-for-node',
  config(config) {
    const alias = config.resolve?.alias;
    if (Array.isArray(alias)) config.resolve!.alias = alias.filter((a: Alias) => a.find !== 'react' && a.find !== 'react-dom');
    const output = config.build?.rollupOptions?.output;
    if (output && !Array.isArray(output)) delete output.manualChunks;
  },
};

export interface BuildOptions {
  /** The app's folder, with its vite.config.ts and package.json; apps/web unless another app is under test. */
  root?: string;
  /** The module that exports the tree to mount, relative to the root. */
  entry?: string;
}

/** Builds the entry (Root.tsx) into its own folder under `name` and returns the URL of the built module. */
export async function buildApp(name: string, { root = webRoot, entry = 'src/Root.tsx' }: BuildOptions = {}): Promise<string> {
  const outDir = join(root, 'node_modules/.cache/route-render', name);
  await build({
    configFile: join(root, 'vite.config.ts'),
    root,
    logLevel: 'error',
    build: {
      ssr: entry,
      outDir,
      emptyOutDir: true,
      // Unminified, so a failure's stack and component stack read as the source's names.
      minify: false,
      copyPublicDir: false,
      reportCompressedSize: false,
      rollupOptions: { output: { inlineDynamicImports: true } },
    },
    resolve: { alias: workspaceSources(root) },
    plugins: [forNode],
  });
  return pathToFileURL(join(outDir, entry.split('/').pop()!.replace(/\.tsx?$/, '.js'))).href;
}
