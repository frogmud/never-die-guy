// The encode steps the hosted reader sets share: the v1 set under
// apps/web/public/comic/v1 (prepare-hosted-art.mjs) and the workshop edition
// under apps/web/comic-workshop (prepare-workshop-art.mjs) cut their pages the
// same way, so a page compares like for like between the two. Requires
// ImageMagick (`magick`).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

export const HOSTED_SLOT = /^(reader|matter):v1-[a-z0-9-]+$/;
// 2560 since December 6, 2026, by the creator's word ("2560 wide everywhere"), with his final pages.
export const IMAGE_MAX = 2560;
export const THUMB_MAX = 480;

export const sha256 = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
export const identify = file => execFileSync('magick', ['identify', '-format', '%w %h', file], { encoding: 'utf8' }).split(' ').map(Number);

/**
 * The page and its thumbnail. `2560x2560>` only shrinks: a page already
 * smaller than that keeps its size. Returns the fields the manifest records.
 */
export function encodePage(source, image, thumbnail, { imageMax = IMAGE_MAX, thumbMax = THUMB_MAX } = {}) {
  execFileSync('magick', [source, '-resize', `${imageMax}x${imageMax}>`, '-colorspace', 'sRGB', '-strip', '-quality', '80', '-define', 'webp:method=6', image]);
  execFileSync('magick', [image, '-resize', `${thumbMax}x${thumbMax}>`, '-strip', '-quality', '75', thumbnail]);
  const [width, height] = identify(image);
  const [thumbnailWidth, thumbnailHeight] = identify(thumbnail);
  return { width, height, thumbnailWidth, thumbnailHeight, sha256: sha256(image), thumbnailSha256: sha256(thumbnail) };
}

/** A slot is current when the page it was cut from and both derivatives still match the manifest. */
export function isCurrent(before, sourceSha, image, thumbnail) {
  return !!before && before.source === sourceSha && fs.existsSync(image) && fs.existsSync(thumbnail)
    && sha256(image) === before.sha256 && sha256(thumbnail) === before.thumbnailSha256;
}

/** Anything in the folders that no slot produced is stale. Returns how many files went. */
export function pruneWebp(dirs, wanted) {
  let removed = 0;
  for (const dir of dirs) {
    for (const file of fs.readdirSync(dir)) {
      if (file.endsWith('.webp') && !wanted.has(file)) {
        fs.unlinkSync(path.join(dir, file));
        removed++;
      }
    }
  }
  return removed;
}

/** Written whole or not at all. */
export function writeManifest(manifestPath, manifest) {
  fs.writeFileSync(`${manifestPath}.tmp`, JSON.stringify(manifest, null, 2) + '\n');
  fs.renameSync(`${manifestPath}.tmp`, manifestPath);
}

/** The bytes on disk behind a list of served paths, under the folder that serves `base`. */
export const servedBytes = (filesRoot, base, served) =>
  served.reduce((sum, s) => sum + fs.statSync(path.join(filesRoot, s.slice(base.length + 1))).size, 0);
