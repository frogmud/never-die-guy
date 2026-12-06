/**
 * Mounting one of the app's components in jsdom without a build.
 *
 * The route tests build the whole app with Vite (build-app.ts) and import
 * the bundle, which takes about sixteen seconds a file. A component test
 * can import its `.tsx` straight from the source instead, but node needs
 * three things Vite does for it: the JSX turned with React's automatic
 * runtime (tsx, the loader `test:web` runs under, finds no tsconfig at the
 * repository's root and turns JSX the classic way, which looks for a
 * `React` global), Vite's `import.meta.env` flags set as a production
 * build sets them, an imported SVG answered as its address, and the
 * workspace packages (the two design-system packages and the engine's
 * subpaths) read from their source, since CI runs `test:web` before
 * anything is built and their `dist/` is not there yet (build-app.ts reads
 * the same map for the route tests, `workspaceSources`). `registerLoaders`
 * adds a module hook for all three, ahead of tsx's, and a test calls it
 * before its first `import()` of a component.
 *
 * NEVER DIE GUY
 */
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { createRequire, register } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

type Exports = Record<string, string | { import?: string }>;

/**
 * Every compiled entry of every workspace package the app depends on, by
 * the specifier a component imports (`@ndg/ai-engine/ceelo-table`) to its
 * source file. CI runs `test:web` before anything is built, so `dist/` is
 * not there; the route tests read the same map as Vite aliases
 * (build-app.ts). Data exports (the chatbase) are files already and stay.
 */
export function workspaceSourceMap(root: string): Record<string, string> {
  const app = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { dependencies: Record<string, string> };
  const map: Record<string, string> = {};
  for (const [name, spec] of Object.entries(app.dependencies)) {
    if (!spec.startsWith('workspace:')) continue;
    const dir = realpathSync(join(root, 'node_modules', name));
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as { exports: Exports };
    for (const [subpath, target] of Object.entries(pkg.exports)) {
      const built = typeof target === 'string' ? target : target.import;
      if (!built?.startsWith('./dist/') || !built.endsWith('.js')) continue;
      const stem = join(dir, 'src', built.slice('./dist/'.length, -'.js'.length));
      const source = ['.ts', '.tsx'].map((ext) => stem + ext).find((file) => existsSync(file));
      if (!source) throw new Error(`${name}${subpath.slice(1)}: no source beside ${built}`);
      map[name + subpath.slice(1)] = source;
    }
  }
  return map;
}

export function registerLoaders() {
  // Vite's own esbuild, found through Vite since the app does not depend on it directly.
  const viteRequire = createRequire(createRequire(import.meta.url).resolve('vite'));
  const esbuild = pathToFileURL(viteRequire.resolve('esbuild')).href;
  // The workspace packages a component imports (the two design-system
  // packages, the engine's subpaths), each by its source file.
  const sources = Object.fromEntries(Object.entries(workspaceSourceMap(new URL('../..', import.meta.url).pathname)).map(([id, file]) => [id, pathToFileURL(file).href]));
  register('data:text/javascript,' + encodeURIComponent(`
    import { readFile } from 'node:fs/promises';
    import { fileURLToPath } from 'node:url';
    import { transform } from ${JSON.stringify(esbuild)};
    const sources = ${JSON.stringify(sources)};
    export async function resolve(specifier, context, next) {
      if (sources[specifier]) return { url: sources[specifier], shortCircuit: true };
      if (specifier.endsWith('.svg')) return { url: new URL(specifier, context.parentURL).href, format: 'module', shortCircuit: true };
      return next(specifier, context);
    }
    export async function load(url, context, next) {
      if (url.endsWith('.svg')) return { format: 'module', source: 'export default ' + JSON.stringify(url), shortCircuit: true };
      if (url.endsWith('.tsx') && url.startsWith('file:')) {
        const file = fileURLToPath(url);
        // Vite's build-time flags, as a production build sets them (a component reading import.meta.env.DEV under node found no env at all).
        const define = { 'import.meta.env.DEV': 'false', 'import.meta.env.PROD': 'true', 'import.meta.env.MODE': '"production"' };
        const { code } = await transform(await readFile(file, 'utf8'), { loader: 'tsx', jsx: 'automatic', format: 'esm', target: 'node22', sourcefile: file, sourcemap: 'inline', define });
        return { format: 'module', source: code, shortCircuit: true };
      }
      return next(url, context);
    }
  `));
}
