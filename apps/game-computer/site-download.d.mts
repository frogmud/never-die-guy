import type { Plugin } from 'vite';

export interface ComicRecord {
  version: string;
  file: string;
  withComic: { file: string; size: number; sha256: string };
}

/** The newest record that lists a zip with the comic. */
export function comicRecord(records?: unknown[]): ComicRecord | undefined;
/** The zip with the comic, built from the committed parts and held to its record. */
export function comicDownload(record?: ComicRecord): { file: string; bytes: Buffer } | null;
/** Writes the zip with the comic into the site's build, and serves it in dev. */
export function comicDownloadPlugin(): Plugin;
