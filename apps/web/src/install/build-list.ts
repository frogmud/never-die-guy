/**
 * The build's own file list, as the service worker carries it.
 *
 * `plugin.ts` hands this module what the build wrote and puts the answer into
 * the worker. `shell` is what is kept on install: the page, the chunks the
 * first screen runs, their stylesheets, what `index.html` preloads (the
 * faces and the logos), and the shelf's chunks, since installed the site
 * opens on the shelf (App.tsx sends `/` to `/read`) and an installed copy
 * opened with no connection before the shelf was ever seen showed the error
 * page (November 23, 2026 review). `files` is every hashed file of the
 * build, which is how a new deploy's worker knows the last deploy's bundles
 * from its own.
 * Nothing of the comic or the wiki's pictures is on either list: those are
 * kept when they are seen. No build has anything of the retired battle in
 * it, so neither list can name it (`bundle.test.ts` holds that).
 *
 * Pure, so it loads under node.
 *
 * NEVER DIE GUY
 */

export interface BuildList {
  /** Changes whenever the page or any file of the build does. Names the shell's cache. */
  id: string;
  /** Addresses kept on install, `/` first. */
  shell: string[];
  /** Every hashed file of the build, as an address. */
  files: string[];
}

export interface BuiltChunk {
  fileName: string;
  isEntry: boolean;
  imports: string[];
  css: string[];
  /** The module a lazy chunk was split out for, as the bundler names it (an absolute path). */
  facadeModuleId?: string | null;
}

/** The screen installed `/` opens on (App.tsx), whose chunks are kept on install with the entry's. */
export const INSTALLED_HOME = 'src/screens/wiki/comic/ComicShelf.tsx';

export interface Built {
  /** The built `index.html`. */
  html: string;
  chunks: BuiltChunk[];
  /** Every file the bundler wrote, chunks and assets. */
  fileNames: string[];
  /** The worker's own file, which is on neither list. */
  worker: string;
}

const HASHED = /^assets\/[^/]*-[A-Za-z0-9_-]{8}\.[a-z0-9]+$/;
const CLIP = /\.(mp4|webm)$/;

/** The addresses `index.html` preloads: the faces and the logos the first screen draws. */
export function preloadsOf(html: string): string[] {
  return [...html.matchAll(/<link rel="preload" href="([^"]+)"/g)].map((m) => m[1]);
}

/** A chunk and every chunk it imports statically, in import order, each once. */
function closureOf(built: Built, roots: BuiltChunk[]): BuiltChunk[] {
  const byName = new Map(built.chunks.map((c) => [c.fileName, c]));
  const seen = new Map<string, BuiltChunk>();
  const walk = (chunk: BuiltChunk) => {
    if (seen.has(chunk.fileName)) return;
    seen.set(chunk.fileName, chunk);
    for (const name of chunk.imports) { const dep = byName.get(name); if (dep) walk(dep); }
  };
  for (const root of roots) walk(root);
  return [...seen.values()];
}

/** The page's entry chunk and every chunk it imports statically: what must be in before React runs. */
export function entryClosure(built: Built): BuiltChunk[] {
  const script = /<script type="module"[^>]*src="\/([^"]+)"/.exec(built.html)?.[1];
  const entry = script ? built.chunks.find((c) => c.fileName === script) : undefined;
  if (!entry) throw new Error('the built index.html loads no chunk of the build');
  return closureOf(built, [entry]);
}

/**
 * The entry's closure and the shelf's: what an installed copy runs to open.
 * A build with no chunk for the shelf is refused, since a worker that keeps
 * the entry alone would install and still fail an installed open.
 */
export function shellClosure(built: Built): BuiltChunk[] {
  const home = built.chunks.find((c) => c.facadeModuleId?.endsWith(`/${INSTALLED_HOME}`));
  if (!home) throw new Error(`the build has no chunk for ${INSTALLED_HOME}, which an installed copy opens on`);
  return closureOf(built, [...entryClosure(built), home]);
}

export function buildList(built: Built, hash: (text: string) => string): BuildList {
  const closure = shellClosure(built);
  const shell = [...new Set([
    '/',
    ...closure.map((c) => `/${c.fileName}`),
    ...closure.flatMap((c) => c.css).map((name) => `/${name}`),
    ...preloadsOf(built.html),
  ])];
  const files = built.fileNames
    .filter((name) => name !== built.worker && HASHED.test(name) && !CLIP.test(name))
    .map((name) => `/${name}`)
    .sort();
  return { id: hash(JSON.stringify([built.html, files])), shell, files };
}

/** `/assets/ComicReader-a1b2c3d4.js` is `/assets/ComicReader.js`: a chunk's name without its hash. */
export const stemOf = (path: string): string => path.replace(/-[A-Za-z0-9_-]{8}(\.[a-z0-9]+)$/, '$1');

/** Whether an address is one of the bundler's hashed files, as against a face or a page. */
export const isBundle = (path: string): boolean => HASHED.test(path.slice(1));

/**
 * The files of this build to fetch on install because the last build's copy
 * was kept: a route that opened with no connection yesterday still does after
 * a deploy changes its chunk's hash.
 */
export function carriedOver(keptPaths: string[], list: BuildList): string[] {
  const held = new Set(keptPaths);
  const stems = new Set(keptPaths.filter(isBundle).map(stemOf));
  return list.files.filter((file) => !held.has(file) && stems.has(stemOf(file)));
}

/** The kept bundles that are not this build's: the last deploy's, dropped when this worker takes over. */
export function leftBehind(keptPaths: string[], list: BuildList): string[] {
  const mine = new Set([...list.files, ...list.shell]);
  return keptPaths.filter((path) => isBundle(path) && !mine.has(path));
}

/** Reads the list back out of a built worker, as the plugin wrote it. For the tests. */
export function listIn(workerCode: string): BuildList {
  const written = /JSON\.parse\(("(?:[^"\\]|\\.)*")\)/.exec(workerCode);
  if (!written) throw new Error('the worker carries no build list');
  return JSON.parse(JSON.parse(written[1]) as string) as BuildList;
}
