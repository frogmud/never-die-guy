/**
 * What stands around the shelf and the reader, on the website: the Diepedia,
 * a second window of the reader, and an address worth handing to someone.
 *
 * The shelf and the reader read these here, never from the wiki's own
 * modules, so the standalone game can carry them without the wiki: its build
 * (vite.offline.config.ts) resolves this file to src/standalone/reader-host.ts,
 * where there is no wiki, one window and no address (cloud task 43,
 * November 21, 2026). A fact added here is added there, and that file's type
 * check fails until it is.
 *
 * NEVER DIE GUY
 */

export interface ReaderHost {
  /** The Diepedia is beside the book: an issue has its guide, and an empty shelf points at the wiki. */
  wiki: boolean;
  /** The reader opens in a window of its own (`/read/window`), and full screen on a phone. */
  ownWindow: boolean;
  /** A spread has an address someone else can open, so the shelf offers to copy it. */
  address: boolean;
}

export const READER_HOST: ReaderHost = { wiki: true, ownWindow: true, address: true };

/** An issue's cover: the picture chosen for its guide in the wiki's art ledger. */
export { coverFor } from './in-app-art';
