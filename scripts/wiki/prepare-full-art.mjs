// The wiki's full-resolution tier: every picture the article shows at 1200 px
// gets a sibling at the resolution it was drawn, capped at 2560 px on the long
// edge and never enlarged, for the lightbox and for dense screens.
// Usage: node scripts/wiki/prepare-full-art.mjs [--only a,b] [--max 2560]
//
// Additive, by design. prepare-subject-art.mjs writes subject-art.json whole
// and the committed file carries hand edits the ledger does not (September
// 20), so this script never rebuilds an `image` or a `thumbnail`: it reads
// the provenance records (source, hash, crop), re-cuts the recorded crop at
// its native size as `<id>-full.webp` beside the existing files, and patches
// `full`, `fullWidth` and `fullHeight` onto every runtime entry that shows
// that picture (subject-art.json, equipment.json, character-art.json), leaving
// every other field as it is. A source that is not on disk is reported and
// its picture keeps 1200; a source whose hash no longer matches its record
// stops the run. Sources resolve the way prepare-subject-art.mjs resolves
// them, against the private workspace beside this repository.
//
// Portraits are cut at their master size, or at the size of the frame their
// record crops from it (no portrait is ever down-ressed, CLAUDE.md), and
// equipment at its master size, both 4:3 or taller already.
// Headshots and the phone's wide crops are native at their served size and
// get no full tier. Requires cwebp and ImageMagick (magick).
import { readFile, writeFile, stat, access } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const onlyIdx = args.indexOf('--only');
const only = onlyIdx >= 0 ? new Set(args[onlyIdx + 1].split(',')) : null;
const maxIdx = args.indexOf('--max');
const MAX = maxIdx >= 0 ? Number(args[maxIdx + 1]) : 2560;
/** Pictures shown at this size or under are native already. */
const SHOWN = 1200;

const repo = fileURLToPath(new URL('../../', import.meta.url));
const workspaceRoot = fileURLToPath(new URL('../../../', import.meta.url));
const publicDir = resolve(repo, 'apps/web/public');
const roots = {
  '': resolve(workspaceRoot, 'comic'),
  'app-artwork': resolve(workspaceRoot, 'art/NDG App Artwork'),
  'fine-line-covers': resolve(workspaceRoot, 'art/deliveries/NDG_Wiki_Covers_Fine_Line_v001'),
  workspace: workspaceRoot,
};
const sourceOf = (asset) => {
  const root = roots[asset.root ?? ''];
  if (!root) throw new Error(`${asset.id}: unknown root ${asset.root}`);
  return resolve(root, asset.source);
};
const exists = (file) => access(file).then(() => true, () => false);
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const pngSize = (bytes) => {
  if (bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw new Error('Expected PNG');
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
};
const identify = (file) => execFileSync('magick', ['identify', '-format', '%w %h', file], { encoding: 'utf8' }).split(' ').map(Number);
const readJson = async (file) => JSON.parse(await readFile(file, 'utf8'));
const writeJson = (file, value) => writeFile(file, JSON.stringify(value, null, 2) + '\n');
const wanted = (id) => !only || only.has(id);
const report = { written: [], native: [], missing: [], kept: 0 };

/** Cut `crop` (source pixels) from `input` at native size, capped at MAX, into `output`. */
function cut(input, output, crop, quality) {
  const long = Math.max(crop[2], crop[3]);
  const scale = Math.min(1, MAX / long);
  const w = Math.round(crop[2] * scale), h = Math.round(crop[3] * scale);
  execFileSync('cwebp', ['-quiet', '-q', String(quality), '-m', '6', '-crop', ...crop.map(String), ...(scale < 1 ? ['-resize', String(w), String(h)] : []), input, '-o', output]);
  return [w, h];
}

// Subjects: leads, covers and gallery details.
const subjectArtPath = resolve(repo, 'content/wiki/subject-art.json');
const subjectProvenancePath = resolve(repo, 'content/wiki/subject-art-provenance.json');
const subjectArt = await readJson(subjectArtPath);
const subjectProvenance = await readJson(subjectProvenancePath);
const subjectsOut = resolve(publicDir, 'assets/wiki/subjects');
for (const asset of subjectProvenance.assets) {
  if (!wanted(asset.id)) { if (asset.full) report.kept++; continue; }
  const input = sourceOf(asset);
  if (!(await exists(input))) { report.missing.push(`${asset.id} (${asset.root ?? 'comic'}: ${asset.source})`); continue; }
  const bytes = await readFile(input);
  const hash = sha256(bytes);
  if (asset.sha256 && asset.sha256 !== hash) throw new Error(`${asset.id}: the source no longer matches its record (${asset.source})`);
  if (!asset.sha256) asset.sha256 = hash;
  const [width, height] = pngSize(bytes);
  if (!asset.sourceWidth) { asset.sourceWidth = width; asset.sourceHeight = height; }
  const crop = asset.crop ?? [0, 0, width, height];
  if (Math.max(crop[2], crop[3]) <= SHOWN) { report.native.push(asset.id); continue; }
  const file = `${asset.id}-full.webp`;
  const output = resolve(subjectsOut, file);
  const [w, h] = cut(input, output, crop, 85);
  const served = `/assets/wiki/subjects/${file}`;
  Object.assign(asset, { full: file, fullWidth: w, fullHeight: h, fullBytes: (await stat(output)).size });
  let patched = 0;
  for (const entries of [subjectArt.articles, subjectArt.galleries]) {
    for (const entry of Object.values(entries)) {
      if (entry.image !== `/assets/wiki/subjects/${asset.image}`) continue;
      Object.assign(entry, { full: served, fullWidth: w, fullHeight: h });
      patched++;
    }
  }
  report.written.push(`${asset.id} ${w}x${h} (${patched} entries)`);
}
await writeJson(subjectArtPath, subjectArt);
await writeJson(subjectProvenancePath, subjectProvenance);

// Characters: the portrait at its master size; the headshot and the wide crop are native already.
const appProvenancePath = resolve(repo, 'content/wiki/app-artwork-provenance.json');
const appProvenance = await readJson(appProvenancePath);
const characterArtPath = resolve(repo, 'content/wiki/character-art.json');
const characterArt = (await exists(characterArtPath)) ? await readJson(characterArtPath) : {};
const charactersOut = resolve(publicDir, 'assets/wiki/characters');
for (const character of appProvenance.characters) {
  if (!wanted(character.id)) { if (character.portrait.full) report.kept++; continue; }
  const input = resolve(roots['app-artwork'], character.portrait.source);
  if (!(await exists(input))) { report.missing.push(`${character.id} portrait (app-artwork: ${character.portrait.source})`); continue; }
  const bytes = await readFile(input);
  if (sha256(bytes) !== character.portrait.sourceSha256) throw new Error(`${character.id}: the portrait master no longer matches its record`);
  const [width, height] = pngSize(bytes);
  const file = `${character.id}-portrait-full.webp`;
  const output = resolve(charactersOut, file);
  // A portrait whose record carries a crop is that frame of its master, cut at its own size.
  const [w, h] = cut(input, output, character.portrait.crop ?? [0, 0, width, height], 90);
  Object.assign(character.portrait, { full: file, fullWidth: w, fullHeight: h, fullBytes: (await stat(output)).size });
  const [wideWidth, wideHeight] = identify(resolve(charactersOut, `${character.id}-wide.webp`));
  characterArt[character.id] = {
    // The turnaround sheet's fields are written by prepare-app-artwork.mjs --turnarounds and kept here.
    ...characterArt[character.id],
    portraitWidth: character.portrait.width,
    portraitHeight: character.portrait.height,
    portraitFull: `/assets/wiki/characters/${file}`,
    portraitFullWidth: w,
    portraitFullHeight: h,
    headshotWidth: character.thumbnail.width,
    headshotHeight: character.thumbnail.height,
    wideWidth,
    wideHeight,
  };
  report.written.push(`${character.id} portrait ${w}x${h}`);
}
await writeJson(characterArtPath, characterArt);

// Equipment: each detail at its master size, patched into the slot it fills.
const equipmentPath = resolve(repo, 'content/wiki/equipment.json');
const equipment = await readJson(equipmentPath);
const equipmentOut = resolve(publicDir, 'assets/wiki/equipment');
const slots = new Map(equipment.articles.flatMap((entry) => entry.assets.map((asset) => [asset.id, asset])));
for (const item of appProvenance.equipment) {
  if (!wanted(item.id)) { if (item.full) report.kept++; continue; }
  const slot = slots.get(item.id);
  if (!slot?.image) continue;
  // A refreshed detail records its source against the workspace; the September ones against the collection.
  const input = resolve(item.refreshed ? roots.workspace : roots['app-artwork'], item.source);
  if (!(await exists(input))) { report.missing.push(`${item.id} (${item.source})`); continue; }
  const bytes = await readFile(input);
  if (sha256(bytes) !== item.sourceSha256) throw new Error(`${item.id}: the equipment master no longer matches its record`);
  const [width, height] = pngSize(bytes);
  if (Math.max(width, height) <= SHOWN) { report.native.push(item.id); continue; }
  const file = `${item.id}-full.webp`;
  const output = resolve(equipmentOut, file);
  const [w, h] = cut(input, output, [0, 0, width, height], 90);
  Object.assign(item, { full: file, fullWidth: w, fullHeight: h, fullBytes: (await stat(output)).size });
  Object.assign(slot, { full: `/assets/wiki/equipment/${file}`, fullWidth: w, fullHeight: h });
  report.written.push(`${item.id} ${w}x${h}`);
}
await writeJson(equipmentPath, equipment);
await writeJson(appProvenancePath, appProvenance);

const bytes = [...subjectProvenance.assets, ...appProvenance.equipment, ...appProvenance.characters.map((c) => c.portrait)].reduce((n, r) => n + (r.fullBytes ?? 0), 0);
console.log(`Full tier: ${report.written.length} written, ${report.native.length} native at their served size, ${report.kept} kept, ${report.missing.length} sources missing; ${(bytes / 1048576).toFixed(1)} MB in all.`);
for (const line of report.written) console.log(`  written  ${line}`);
for (const id of report.native) console.log(`  native   ${id}`);
for (const line of report.missing) console.log(`  missing  ${line}`);
