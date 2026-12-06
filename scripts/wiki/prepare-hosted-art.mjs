// Prepare the hosted reader artwork: the derivatives a production build serves.
// Usage: node scripts/wiki/prepare-hosted-art.mjs ['/path/to/In-app artwork']
//
// Reads the private decision ledger (`selection.json`) and catalog
// (`inventory.json`) beside the external artwork, takes every `reader:*` and
// `matter:*` assignment, and re-encodes the assigned delivery image as a web
// WebP under `apps/web/public/comic/v1/`, with a small thumbnail beside it.
// `content/wiki/hosted-art.json` records the served path, size and hash of
// each derivative and nothing else: no source paths, native names, provenance
// or review notes reach the public repository. Filenames are the slot id.
//
// Incremental: a slot whose assigned delivery hash and derivative hash both
// match the manifest is skipped. Derivatives for slots no longer assigned are
// removed so the folder and the manifest cannot drift. Requires ImageMagick.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { privateArtworkPaths } from './in-app-paths.mjs';
import { writeSlivers } from './hosted-slivers.mjs';
import { HOSTED_SLOT, encodePage, isCurrent, pruneWebp, sha256, writeManifest } from './hosted-encode.mjs';

const repo = fileURLToPath(new URL('../../', import.meta.url));
const { root, inventoryPath, decisionsPath } = privateArtworkPaths(process.argv[2]);
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));

export const HOSTED_BASE = '/comic/v1';

const inventory = read(inventoryPath);
const selection = read(decisionsPath);
const assets = new Map(inventory.assets.map(asset => [asset.id, asset]));
const outDir = path.join(repo, 'apps/web/public', HOSTED_BASE.slice(1));
const thumbDir = path.join(outDir, 'thumbs');
const manifestPath = path.join(repo, 'content/wiki/hosted-art.json');
for (const dir of [outDir, thumbDir]) fs.mkdirSync(dir, { recursive: true });
const previous = fs.existsSync(manifestPath) ? read(manifestPath) : { slots: {} };

const slots = {};
const wanted = new Set();
let converted = 0;
let skipped = 0;
const entries = Object.entries(selection.assignments)
  .filter(([slot]) => HOSTED_SLOT.test(slot))
  .sort(([a], [b]) => a.localeCompare(b));

for (const [slot, assetId] of entries) {
  const asset = assets.get(assetId);
  if (!asset) throw new Error(`${slot} is assigned to an asset the catalog does not have: ${assetId}`);
  const source = path.join(root, asset.imageFile);
  if (!fs.existsSync(source)) throw new Error(`${slot}: delivery image is missing: ${asset.imageFile}`);
  const sourceSha = asset.sha256 || sha256(source);

  const name = `${slot.replace(':', '-')}.webp`;
  const image = path.join(outDir, name);
  const thumbnail = path.join(thumbDir, name);
  wanted.add(name);

  const before = previous.slots?.[slot];
  if (isCurrent(before, sourceSha, image, thumbnail)) {
    slots[slot] = before;
    skipped++;
    continue;
  }

  slots[slot] = {
    image: `${HOSTED_BASE}/${name}`,
    thumbnail: `${HOSTED_BASE}/thumbs/${name}`,
    ...encodePage(source, image, thumbnail),
    // Hash of the assigned delivery image, so a re-run can tell whether the
    // selection changed underneath. It identifies bytes, not a file.
    source: sourceSha,
  };
  converted++;
}

// Anything in the folder that no assignment produced is stale.
const removed = pruneWebp([outDir, thumbDir], wanted);

writeManifest(manifestPath, {
  version: 1,
  prepared: new Date().toISOString().slice(0, 10),
  base: HOSTED_BASE,
  slots,
});
// The filmstrip's slivers, derived from the thumbnails just written.
const slivers = writeSlivers(repo, manifestPath);

const bytes = Object.values(slots).reduce((sum, slot) => sum + fs.statSync(path.join(repo, 'apps/web/public', slot.image.slice(1))).size, 0);
const thumbBytes = Object.values(slots).reduce((sum, slot) => sum + fs.statSync(path.join(repo, 'apps/web/public', slot.thumbnail.slice(1))).size, 0);
console.log(JSON.stringify({
  slots: Object.keys(slots).length,
  converted,
  skipped,
  removed,
  imagesMB: +(bytes / 1048576).toFixed(1),
  sliversKB: slivers.sliversKB,
  thumbnailsMB: +(thumbBytes / 1048576).toFixed(1),
  manifest: path.relative(repo, manifestPath),
}, null, 2));
