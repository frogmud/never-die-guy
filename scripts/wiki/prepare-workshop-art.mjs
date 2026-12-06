// Prepare a reader edition from a folder of PNGs named by slot.
// Usage: node scripts/wiki/prepare-workshop-art.mjs /path/to/pages [--edition workshop|v1] [--max 2048] [--strict]
//
// `--edition v1` cuts the book itself: the same encode into
// apps/web/public/comic/v1/ and content/wiki/hosted-art.json, which every
// build serves. Since November 11, 2026 that is how the book is cut, from the
// creator's checked pages (in-app.md, Public delivery); a slot the folder
// does not fill loses its page. The rest of this note is the workshop edition.
//
// Every `reader-v1-NNN.png` or `matter-v1-<page>.png` in the folder becomes a
// slot of content/wiki/hosted-art-workshop.json, cut the way the v1 set is cut
// (hosted-encode.mjs: a WebP no wider than 2048 px, a 480 px thumbnail, a
// 128 px sliver) into apps/web/comic-workshop/, outside public/, so only a
// build with the edition on carries them (workshop-art.mjs). A reader slot
// must be a spread of spreads.json and a matter slot one the reader binds
// (reader-matter.ts); a page whose orientation differs from the v1 page in
// that slot is reported, or refused with --strict, because the reader takes
// a slot's shape from v1. The manifest records hashes and sizes only.
//
// Incremental: a slot whose source hash and derivatives match is kept; a
// page gone from the folder loses its derivatives. The v1 set is never read
// for writing and never pruned.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HOSTED_SLOT, encodePage, isCurrent, pruneWebp, servedBytes, sha256, writeManifest } from './hosted-encode.mjs';
import { writeSlivers } from './hosted-slivers.mjs';
import { WORKSHOP_BASE, workshopFilesRoot, workshopManifestPath } from './workshop-art.mjs';

const repo = fileURLToPath(new URL('../../', import.meta.url));
const args = process.argv.slice(2);
const valued = ['--max', '--edition'];
const option = name => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const folder = args.find((a, i) => !a.startsWith('--') && !valued.includes(args[i - 1]));
if (!folder) throw new Error('Pass the folder of PNGs named by slot (reader-v1-014.png, matter-v1-cover.png).');
const max = option('--max') ? Number(option('--max')) : undefined;
const strict = args.includes('--strict');
const edition = option('--edition') ?? 'workshop';
if (!['workshop', 'v1'].includes(edition)) throw new Error(`Unknown edition: ${edition}`);
const book = edition === 'v1';
const V1_BASE = '/comic/v1';
const v1ManifestPath = path.join(repo, 'content/wiki/hosted-art.json');
const base = book ? V1_BASE : WORKSHOP_BASE;
const manifestPath = book ? v1ManifestPath : workshopManifestPath;
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));

const spreadIds = new Set(read(path.join(repo, 'content/wiki/spreads.json')).map(s => s.id));
const matterSource = fs.readFileSync(path.join(repo, 'apps/web/src/screens/wiki/comic/reader-matter.ts'), 'utf8');
const matterSlots = new Set([...matterSource.matchAll(/slot: '(matter:v1-[a-z0-9-]+)'/g)].map(m => m[1]));
const v1 = read(v1ManifestPath).slots;
const pngSize = file => {
  const bytes = fs.readFileSync(file);
  if (bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw new Error(`Expected PNG: ${file}`);
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
};

const outDir = book ? path.join(repo, 'apps/web/public', V1_BASE.slice(1)) : workshopFilesRoot;
const thumbDir = path.join(outDir, 'thumbs');
for (const dir of [outDir, thumbDir]) fs.mkdirSync(dir, { recursive: true });
const previous = fs.existsSync(manifestPath) ? read(manifestPath) : { slots: {} };

const slots = {};
const wanted = new Set();
const turned = [];
let converted = 0;
let skipped = 0;
for (const file of fs.readdirSync(folder).filter(f => f.endsWith('.png')).sort()) {
  const stem = file.slice(0, -4);
  const slot = stem.replace(/^(reader|matter)-/, '$1:');
  if (!HOSTED_SLOT.test(slot)) throw new Error(`${file} is not named by a reader or matter slot`);
  if (slot.startsWith('reader:') && !spreadIds.has(slot.slice(7))) throw new Error(`${file}: ${slot.slice(7)} is not a spread`);
  if (slot.startsWith('matter:') && !matterSlots.has(slot)) throw new Error(`${file}: the reader binds no ${slot} page`);
  const source = path.join(folder, file);
  const [w, h] = pngSize(source);
  // The book sets a slot's shape; only a workshop page is held to it.
  const before = book ? undefined : v1[slot];
  if (before && (w > h) !== (before.width > before.height)) {
    turned.push(slot);
    if (strict) throw new Error(`${file} is ${w}x${h} where the v1 page is ${before.width}x${before.height}`);
  }
  const sourceSha = sha256(source);
  const name = `${stem}.webp`;
  const image = path.join(outDir, name);
  const thumbnail = path.join(thumbDir, name);
  wanted.add(name);
  const kept = previous.slots?.[slot];
  if (isCurrent(kept, sourceSha, image, thumbnail)) {
    slots[slot] = kept;
    skipped++;
    continue;
  }
  slots[slot] = {
    image: `${base}/${name}`,
    thumbnail: `${base}/thumbs/${name}`,
    ...encodePage(source, image, thumbnail, max ? { imageMax: max } : {}),
    // The hash of the page the slot was cut from, so a re-run can tell whether it changed.
    source: sourceSha,
  };
  converted++;
}

const removed = pruneWebp([outDir, thumbDir], wanted);
writeManifest(manifestPath, {
  version: 1,
  ...(book ? {} : { edition: 'workshop' }),
  prepared: new Date().toISOString().slice(0, 10),
  base,
  slots,
});
const slivers = writeSlivers(repo, manifestPath, { filesRoot: outDir });
const served = Object.values(slots);
console.log(JSON.stringify({
  slots: served.length,
  converted,
  skipped,
  removed,
  turned,
  imagesMB: +(servedBytes(outDir, base, served.map(s => s.image)) / 1048576).toFixed(1),
  thumbnailsMB: +(servedBytes(outDir, base, served.map(s => s.thumbnail)) / 1048576).toFixed(1),
  sliversKB: slivers.sliversKB,
  edition,
  manifest: path.relative(repo, manifestPath),
}, null, 2));
