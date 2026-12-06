// The reader's filmstrip draws every page of the book across one strip 30px
// tall, so a page there is a sliver a few pixels wide. It used to load the
// 480px thumbnails for that, 114 files and about 5 MB before the first page
// turned. A sliver is the thumbnail at 128px, two or three kilobytes, derived
// from the committed thumbnail so it never needs the private ledger; the
// thumbnail stays for the scrub preview, which shows a page at 200px.
//
// Runs on its own (`node scripts/wiki/hosted-slivers.mjs`) or from
// prepare-hosted-art.mjs after the thumbnails are written. Idempotent: a
// sliver whose recorded hash still matches is kept, a stale file is removed.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const SLIVER_MAX = 128;
const sha256 = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const identify = file => execFileSync('magick', ['identify', '-format', '%w %h', file], { encoding: 'utf8' }).split(' ').map(Number);

/**
 * `filesRoot` is the folder that serves `manifest.base`; by default the v1
 * set's under public/, for the workshop edition its folder outside it.
 */
export function writeSlivers(repo, manifestPath = path.join(repo, 'content/wiki/hosted-art.json'), { filesRoot } = {}) {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const root = filesRoot ?? path.join(repo, 'apps/web/public', manifest.base.slice(1));
  const onDisk = served => path.join(root, served.slice(manifest.base.length + 1));
  const sliverDir = path.join(root, 'slivers');
  fs.mkdirSync(sliverDir, { recursive: true });
  const wanted = new Set();
  let converted = 0;
  let kept = 0;
  for (const [slot, entry] of Object.entries(manifest.slots)) {
    const name = path.basename(entry.thumbnail);
    wanted.add(name);
    const thumbnail = onDisk(entry.thumbnail);
    const sliver = path.join(sliverDir, name);
    const served = `${manifest.base}/slivers/${name}`;
    if (entry.sliver === served && entry.sliverSha256 && fs.existsSync(sliver) && sha256(sliver) === entry.sliverSha256) { kept++; continue; }
    execFileSync('magick', [thumbnail, '-resize', `${SLIVER_MAX}x${SLIVER_MAX}>`, '-strip', '-quality', '70', '-define', 'webp:method=6', sliver]);
    const [sliverWidth, sliverHeight] = identify(sliver);
    manifest.slots[slot] = { ...entry, sliver: served, sliverWidth, sliverHeight, sliverSha256: sha256(sliver) };
    converted++;
  }
  let removed = 0;
  for (const file of fs.readdirSync(sliverDir)) {
    if (file.endsWith('.webp') && !wanted.has(file)) { fs.unlinkSync(path.join(sliverDir, file)); removed++; }
  }
  fs.writeFileSync(`${manifestPath}.tmp`, JSON.stringify(manifest, null, 2) + '\n');
  fs.renameSync(`${manifestPath}.tmp`, manifestPath);
  const bytes = Object.values(manifest.slots).reduce((sum, slot) => sum + fs.statSync(onDisk(slot.sliver)).size, 0);
  return { slivers: wanted.size, converted, kept, removed, sliversKB: Math.round(bytes / 1024) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const repo = fileURLToPath(new URL('../../', import.meta.url));
  console.log(JSON.stringify(writeSlivers(repo)));
}
