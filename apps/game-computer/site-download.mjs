/**
 * The website's side of the zip with the comic.
 *
 * The zip of the game alone is committed under apps/web/public/downloads/ and
 * the site serves it like any public file. The zip with the comic is about
 * 125 MB, which a git host does not take in one file, so it is never
 * committed: the site's build writes it into its output beside the other, and
 * the dev server answers its address the same way. Both build it from the
 * committed zip and the committed pages (withComic in offline-build.mjs), and
 * both refuse a file that is not the size and hash releases.json records, so
 * the download page never prints a checksum the file does not have
 * (November 21, 2026).
 *
 * NEVER DIE GUY
 */

import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { downloads, recordPath, withComic } from './offline-build.mjs';

/** The newest record that lists a zip with the comic, or undefined. */
export function comicRecord(records = JSON.parse(fs.readFileSync(recordPath, 'utf8'))) {
  return records.find((r) => r.withComic);
}

/**
 * The zip with the comic for a record, built from the committed parts and
 * held to the record. Throws with the command that mends it.
 */
export function comicDownload(record = comicRecord()) {
  if (!record) return null;
  const mend = 'run `node apps/game-computer/offline-build.mjs --pages` and commit releases.json';
  const game = path.join(downloads, record.file);
  if (!fs.existsSync(game)) throw new Error(`${record.file} is recorded and not under apps/web/public/downloads`);
  const bytes = withComic(fs.readFileSync(game));
  if (!bytes) throw new Error(`releases.json lists ${record.withComic.file} and no page is hosted: ${mend}`);
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  if (bytes.length !== record.withComic.size || sha256 !== record.withComic.sha256) {
    throw new Error(`${record.withComic.file}: the pages or the game changed since it was recorded (${bytes.length} bytes, sha256 ${sha256}): ${mend}`);
  }
  return { file: record.withComic.file, bytes };
}

/**
 * The Vite plugin apps/web/vite.config.ts takes. A build that copies public/
 * (the site's own, never a test's or the offline page's) gets the zip under
 * downloads/ in its output; the dev server builds it on the first request for
 * its address and keeps it until the record changes.
 */
export function comicDownloadPlugin() {
  let publicBuild = false;
  let kept;
  return {
    name: 'ndg-comic-download',
    configResolved(config) {
      publicBuild = config.command === 'build' && !config.build.ssr && config.build.copyPublicDir !== false && config.build.write !== false;
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const record = comicRecord();
        if (!record || (req.url ?? '').split('?')[0] !== `/downloads/${record.withComic.file}`) return next();
        try {
          // Kept for the record it was built for: a re-cut while the server runs changes the record, and the zip follows it.
          if (kept?.sha256 !== record.withComic.sha256) kept = { ...comicDownload(record), sha256: record.withComic.sha256 };
        } catch (error) {
          return next(error);
        }
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Length', kept.bytes.length);
        res.end(kept.bytes);
      });
    },
    writeBundle(options) {
      if (!publicBuild) return;
      const zip = comicDownload();
      if (!zip) return;
      const dir = path.join(options.dir, 'downloads');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, zip.file), zip.bytes);
    },
  };
}
