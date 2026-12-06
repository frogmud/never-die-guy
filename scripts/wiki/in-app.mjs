import fs from 'node:fs';
import path from 'node:path';
import { isIP } from 'node:net';
import { privateArtworkPaths } from './in-app-paths.mjs';
export { defaultArtworkRoot } from './in-app-paths.mjs';

const moduleId = 'virtual:ndg-in-app';
const resolvedId = '\0' + moduleId;
export const emptyLibrary = () => ({ version: 1, name: 'In-app', review: false, assets: [], assignments: {}, expectedSpreads: [] });

function allowedArtworkHost(host, allowedHosts) {
  if (!host) return false;
  let hostname;
  try { hostname = new URL(`http://${host}`).hostname; }
  catch { return false; }
  const address = hostname.startsWith('[') ? hostname.slice(1, -1) : hostname;
  return isIP(address) !== 0 || hostname === 'localhost' || hostname.endsWith('.localhost') ||
    allowedHosts.some(allowed => hostname === allowed || (
      allowed.startsWith('.') && (hostname === allowed.slice(1) || hostname.endsWith(allowed))
    ));
}

function rejectArtworkRequest(res, status, message) {
  res.statusCode = status;
  res.removeHeader('Content-Length');
  // A rejection is transient (mid-rebuild, momentarily missing delivery); it
  // must never be cached under a content-addressed URL.
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.end(message);
}

/** Only exact catalog assets are exposed. No user supplied filesystem paths. */
export function resolveAssetRequest(url, inventory, root) {
  const match = /^\/__in-app-art\/([a-z0-9-]+)\/(image|thumbnail|full)$/.exec(url.split('?')[0]);
  if (!match) return undefined;
  const asset = inventory.assets.find(row => row.id === match[1]);
  const relative = asset?.[`${match[2]}File`];
  if (!relative || path.isAbsolute(relative)) return undefined;
  try {
    const realRoot = fs.realpathSync(root);
    const file = fs.realpathSync(path.resolve(realRoot, relative));
    const within = path.relative(realRoot, file);
    if (within.startsWith('..' + path.sep) || within === '..' || path.isAbsolute(within)) return undefined;
    if (!/\.(png|jpe?g|webp)$/i.test(file) || !fs.statSync(file).isFile()) return undefined;
    return file;
  } catch { return undefined; }
}

export function reviewLibrary(inventory, root) {
  // When a rendition has no hash of its own, key its URL off the file on disk
  // instead: these URLs are cached as immutable for a year, so a constant or
  // unrelated ?v= would pin a stale rendition past any re-encode.
  const fileVersion = relative => {
    if (!root || !relative || path.isAbsolute(relative)) return undefined;
    try {
      const stat = fs.statSync(path.resolve(root, relative));
      return `${Math.round(stat.mtimeMs)}-${stat.size}`;
    } catch { return undefined; }
  };
  return {
    version: 1, name: 'In-app', review: true,
    expectedSpreads: inventory.expectedSpreads,
    assignments: inventory.assignments,
    assets: inventory.assets.map(({ imageFile, thumbnailFile, fullFile, ...row }) => ({
      ...row,
      // Content-address the private review URLs so the browser can safely keep
      // preloaded pages. Rebuilding a changed delivery produces a new URL.
      image: `/__in-app-art/${row.id}/image?v=${row.sha256 || fileVersion(imageFile) || row.id}`,
      thumbnail: `/__in-app-art/${row.id}/thumbnail?v=${row.thumbnailSha256 ||
        (thumbnailFile === imageFile ? row.sha256 : fileVersion(thumbnailFile)) || row.sha256 || row.id}`,
      ...(fullFile ? { fullImage: `/__in-app-art/${row.id}/full?v=${row.fullSha256 || fileVersion(fullFile) || row.sha256 || row.id}` } : {}),
    })),
  };
}

export function inAppArtworkPlugin({ artworkRoot } = {}) {
  let review = false;
  const readInventory = inventoryPath => fs.existsSync(inventoryPath)
    ? JSON.parse(fs.readFileSync(inventoryPath, 'utf8')) : emptyLibrary();
  return {
    name: 'ndg-in-app-artwork',
    configResolved(config) { review = config.command === 'serve'; },
    resolveId(id) { if (id === moduleId) return resolvedId; },
    load(id) {
      if (id !== resolvedId) return;
      // Never include private provenance, source paths or draft artwork in production builds.
      if (!review) return `export default ${JSON.stringify(emptyLibrary())};`;
      const { root, inventoryPath } = privateArtworkPaths(artworkRoot);
      if (fs.existsSync(inventoryPath)) this.addWatchFile(inventoryPath);
      return `export default ${JSON.stringify(reviewLibrary(readInventory(inventoryPath), root))};`;
    },
    configureServer(server) {
      const { root, inventoryPath } = privateArtworkPaths(artworkRoot);
      const allowedHosts = Array.isArray(server.config.server.allowedHosts) ? server.config.server.allowedHosts : [];
      server.watcher.add(inventoryPath);
      const refresh = file => {
        if (file !== inventoryPath) return;
        const mod = server.moduleGraph.getModuleById(resolvedId);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.on('change', refresh);
      server.watcher.on('add', refresh);
      server.watcher.on('unlink', refresh);
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith('/__in-app-art/')) return next();
        // Plugin middleware runs before Vite's host guard. Protect private
        // artwork here, including same-origin requests after DNS rebinding.
        res.removeHeader('Access-Control-Allow-Origin');
        res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        if (!allowedArtworkHost(req.headers.host, allowedHosts) || req.headers['sec-fetch-site'] === 'cross-site') {
          return rejectArtworkRequest(res, 403, 'Forbidden');
        }
        const origin = `${req.socket?.encrypted ? 'https' : 'http'}://${req.headers.host}`;
        if (req.headers.origin && req.headers.origin !== origin) return rejectArtworkRequest(res, 403, 'Forbidden');
        if (!['GET', 'HEAD'].includes(req.method)) {
          res.setHeader('Allow', 'GET, HEAD');
          return rejectArtworkRequest(res, 405, 'Method not allowed');
        }
        try {
          const file = resolveAssetRequest(req.url, readInventory(inventoryPath), root);
          if (!file) return rejectArtworkRequest(res, 404, 'Artwork file unavailable. Rebuild the In-app inventory.');
          // These URLs carry their content hash and are only accepted from the
          // same origin, so a private browser cache is both safe and necessary
          // for flash-free page turns. Shared/intermediary caches remain
          // barred. Only a served file earns this: rejections stay uncached.
          res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
          const type = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' }[path.extname(file).toLowerCase()];
          res.setHeader('Content-Type', type);
          res.setHeader('Content-Length', fs.statSync(file).size);
          if (req.method === 'HEAD') { res.end(); return; }
          const stream = fs.createReadStream(file);
          stream.on('error', () => res.destroy());
          res.once('close', () => stream.destroy());
          stream.pipe(res);
        } catch {
          rejectArtworkRequest(res, 500, 'Artwork inventory unavailable. Rebuild the In-app inventory.');
        }
      });
    },
  };
}
