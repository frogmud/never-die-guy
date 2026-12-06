/**
 * Downloadable game releases, from `releases.json` beside this file, which
 * `apps/game-computer/offline-build.mjs` writes when it cuts a build. Data,
 * not markup: the download page reads the list, and the home page's Download
 * door appears once there is an entry. `file` is served from
 * `public/downloads/`, `size` is the zip's byte count and `sha256` its
 * checksum, both checked against the committed file by `offline.test.ts`, so
 * a stale record fails CI. The list is newest first by date, then version,
 * whatever order the file is in (S8 in the logic review; October 17, 2026).
 *
 * `withComic` is the second zip of the newest release: the same game with the
 * reader's pages in a folder beside it. It is too large to commit, so the
 * site's build writes it (`apps/game-computer/site-download.mjs`) and the
 * same test holds its record to what the committed parts give
 * (November 21, 2026).
 *
 * NEVER DIE GUY
 */

import data from './releases.json';

/** One zip the download page offers. */
export interface ReleaseFile {
  /** The zip's name under /downloads. */
  file: string;
  /** The zip's size in bytes. */
  size: number;
  /** The zip's SHA-256, as hex. */
  sha256: string;
}

/** A release: its record is the zip of the game alone. */
export interface Release extends ReleaseFile {
  /** apps/web/package.json's version when the build was cut. */
  version: string;
  /** The ISO day the build was cut. */
  date: string;
  /** The same game with the comic's pages beside it, where the release has one. */
  withComic?: ReleaseFile;
  notes: string[];
}

const VERSION = /^\d+\.\d+\.\d+$/;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const SHA256 = /^[0-9a-f]{64}$/;
const ZIP_NAME = /^[A-Za-z0-9._-]+\.zip$/;

function isFile(entry: unknown): entry is ReleaseFile {
  if (typeof entry !== 'object' || entry === null) return false;
  const r = entry as Record<string, unknown>;
  return typeof r.file === 'string' && ZIP_NAME.test(r.file)
    && typeof r.size === 'number' && Number.isInteger(r.size) && r.size > 0
    && typeof r.sha256 === 'string' && SHA256.test(r.sha256);
}

function isRelease(entry: unknown): entry is Release {
  if (!isFile(entry)) return false;
  const r = entry as unknown as Record<string, unknown>;
  return typeof r.version === 'string' && VERSION.test(r.version)
    && typeof r.date === 'string' && ISO_DAY.test(r.date) && !Number.isNaN(Date.parse(r.date))
    && (r.withComic === undefined || (isFile(r.withComic) && r.withComic.file !== r.file))
    && Array.isArray(r.notes) && r.notes.every((note) => typeof note === 'string');
}

const parts = (version: string) => version.split('.').map(Number);

function newestFirst(a: Release, b: Release): number {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  const [pa, pb] = [parts(a.version), parts(b.version)];
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pb[i] - pa[i];
  return 0;
}

/**
 * The list the page shows: every record checked, newest first. A bad record
 * throws; the test reads the committed file, so a visitor never sees that.
 */
export function parseReleases(entries: unknown): Release[] {
  if (!Array.isArray(entries)) throw new Error('releases.json is not a list');
  return entries
    .map((entry, i) => {
      if (!isRelease(entry)) throw new Error(`releases.json entry ${i} is not a release record`);
      return entry;
    })
    .sort(newestFirst);
}

/** Bytes as the page prints them: "812 KB", "1.2 MB". */
export function formatSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const releases: Release[] = parseReleases(data);
