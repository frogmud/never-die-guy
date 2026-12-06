// The reader's workshop edition: a second, partial set of spreads that
// previews, staging and local builds show and production never carries.
//
// The v1 set in apps/web/public/comic/v1 is the book the site serves; Vite
// copies public/ into every build, so a second set could not live there
// without reaching production. The workshop files live in
// apps/web/comic-workshop/ instead, listed in content/wiki/hosted-art-workshop.json
// (written by prepare-workshop-art.mjs), and this plugin does three things
// only when the edition is on (`__WORKSHOP_ART__`, vite.config.ts): it loads
// the slimmed manifest as `virtual:ndg-workshop-art`, emits the listed files
// into a client build at /comic/workshop/..., and serves them in dev. Off, the
// module is `null` and nothing is emitted or served, so a production build
// holds neither the pages nor their paths.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { slimHostedArt } from './hosted-art-bundle.mjs';

const repo = fileURLToPath(new URL('../../', import.meta.url));
export const WORKSHOP_BASE = '/comic/workshop';
export const workshopManifestPath = path.join(repo, 'content/wiki/hosted-art-workshop.json');
export const workshopFilesRoot = path.join(repo, 'apps/web/comic-workshop');
const moduleId = 'virtual:ndg-workshop-art';
const resolvedId = '\0' + moduleId;

export const readWorkshopManifest = () =>
  fs.existsSync(workshopManifestPath) ? JSON.parse(fs.readFileSync(workshopManifestPath, 'utf8')) : null;

/** Every served path the manifest lists: pages, thumbnails and slivers. */
export const workshopFiles = manifest =>
  Object.values(manifest?.slots ?? {}).flatMap(entry => [entry.image, entry.thumbnail, entry.sliver].filter(Boolean));

/** The file behind a served path, or undefined when it is not a .webp inside the workshop folder. */
export function workshopFile(served) {
  if (!served.startsWith(`${WORKSHOP_BASE}/`)) return undefined;
  const relative = served.slice(WORKSHOP_BASE.length + 1).split('?')[0];
  const file = path.resolve(workshopFilesRoot, relative);
  const within = path.relative(workshopFilesRoot, file);
  if (!within || within.startsWith('..') || path.isAbsolute(within) || !file.endsWith('.webp')) return undefined;
  return file;
}

export function workshopArtPlugin({ on }) {
  let ssr = false;
  return {
    name: 'ndg-workshop-art',
    configResolved(config) { ssr = !!config.build?.ssr; },
    resolveId(id) { if (id === moduleId) return resolvedId; },
    load(id) {
      if (id !== resolvedId) return;
      if (!on) return 'export default null;';
      if (fs.existsSync(workshopManifestPath)) this.addWatchFile(workshopManifestPath);
      const manifest = readWorkshopManifest();
      return `export default ${manifest ? JSON.stringify(slimHostedArt(manifest)) : 'null'};`;
    },
    // The listed files ride into the client build as plain assets at their served paths.
    buildStart() {
      if (!on || ssr) return;
      const manifest = readWorkshopManifest();
      if (!manifest) return;
      for (const served of workshopFiles(manifest)) {
        const file = workshopFile(served);
        if (!file || !fs.existsSync(file)) throw new Error(`workshop art is listed but missing on disk: ${served}`);
        this.emitFile({ type: 'asset', fileName: served.slice(1), source: fs.readFileSync(file) });
      }
    },
    configureServer(server) {
      if (!on) return;
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith(`${WORKSHOP_BASE}/`)) return next();
        if (!['GET', 'HEAD'].includes(req.method ?? '')) {
          res.statusCode = 405;
          res.setHeader('Allow', 'GET, HEAD');
          return res.end();
        }
        const file = workshopFile(req.url);
        if (!file || !fs.existsSync(file)) {
          res.statusCode = 404;
          res.setHeader('Cache-Control', 'no-store');
          return res.end('No such workshop page.');
        }
        // The URLs carry the file's hash, as the v1 set's do, so a year is safe.
        res.setHeader('Content-Type', 'image/webp');
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        res.setHeader('Content-Length', fs.statSync(file).size);
        if (req.method === 'HEAD') return res.end();
        const stream = fs.createReadStream(file);
        stream.on('error', () => res.destroy());
        res.once('close', () => stream.destroy());
        stream.pipe(res);
      });
    },
  };
}
