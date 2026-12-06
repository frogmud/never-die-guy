export const repo: string;
export const OFFLINE_FILE: string;
export const COMIC_FOLDER: string;
export const outRoot: string;
export const downloads: string;
export const recordPath: string;
export function gameZipName(version: string): string;
export function comicZipName(version: string): string;

export interface ComicPage {
  /** The manifest's slot, `reader:v1-001`. */
  slot: string;
  /** The name in the package, `comic/reader-v1-001.webp`. */
  name: string;
  /** The file under apps/web/public. */
  file: string;
  sha256: string;
}

/** The pages that go beside the file, as hosted-art.json releases them. */
export function comicPages(manifest?: unknown): ComicPage[];
/** One page's bytes, refused unless they are the file the manifest recorded. */
export function readPage(page: ComicPage): Buffer;
/** The zip with the comic, from the zip of the game alone and the pages; null while no page is hosted. */
export function withComic(gameZip: Buffer, pages?: ComicPage[]): Buffer | null;
