/**
 * What stands around the shelf and the reader in the standalone game: no
 * wiki, one window, and no address to hand on, since the file opens from a
 * disk or inside an app. The build (vite.offline.config.ts) resolves
 * `screens/wiki/comic/reader-host.ts` here, and with that the wiki's art
 * ledgers stay out of the file (cloud task 43, November 21, 2026).
 *
 * The covers are the wiki's pictures: each issue guide's lead, under
 * /assets/wiki/ and listed in content/wiki/subject-art.json with every other
 * article's. Neither is in this build, so an issue shows the shelf's own
 * stand-in, its number and its name, until the creator says where the covers
 * come from here.
 *
 * NEVER DIE GUY
 */

import type * as Site from '../screens/wiki/comic/reader-host';

export type { ReaderHost } from '../screens/wiki/comic/reader-host';

export const READER_HOST: Site.ReaderHost = { wiki: false, ownWindow: false, address: false };

export const coverFor: (...args: Parameters<typeof Site.coverFor>) => string | undefined = () => undefined;

// Every name the website's module exports is exported here: a missing one fails the type check, not the build.
({ READER_HOST, coverFor }) satisfies Record<keyof typeof Site, unknown>;
