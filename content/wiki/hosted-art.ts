/**
 * Hosted reader artwork: the derivatives committed under
 * `apps/web/public/comic/v1/` and listed in `hosted-art.json`, which
 * `scripts/wiki/prepare-hosted-art.mjs` writes from the private selection
 * ledger. This is what a production build serves. The local review library
 * and a browser CMS project both take precedence over it.
 */
// The import attribute lets Node load this module directly in tests.
import manifest from './hosted-art.json' with { type: 'json' };

/**
 * What the app reads from a slot, and all the web app's import carries:
 * `scripts/wiki/hosted-art-bundle.mjs` slims it to these fields and cuts each
 * hash to the eight characters `versioned` uses. The file on disk is the full
 * ledger, which also records each thumbnail's and sliver's size and the hash
 * of the delivery image the page was cut from, for the scripts and the tests.
 */
export interface HostedArt {
  image: string;
  thumbnail: string;
  width: number;
  height: number;
  sha256: string;
  thumbnailSha256: string;
  /** The filmstrip's sliver, 128px, derived from the thumbnail by hosted-slivers.mjs. */
  sliver?: string;
  sliverSha256?: string;
}

export interface HostedArtManifest {
  version: 1;
  prepared: string;
  base: string;
  /** The workshop edition (scripts/wiki/workshop-art.mjs): a partial second set that previews and staging show. */
  edition?: 'workshop';
  slots: Record<string, HostedArt>;
}

export const hostedArt: HostedArtManifest = manifest as HostedArtManifest;

/**
 * A served URL carries the file's own hash as a version, so the files can be
 * cached for a year (vercel.json marks the folder immutable) and a re-cut
 * page still reaches every reader: new bytes, new hash, new URL.
 */
export const versioned = (served: string, sha256: string) => `${served}?v=${sha256.slice(0, 8)}`;

/** A slot's page or thumbnail in any manifest of this shape. */
export function artFor(manifest: HostedArtManifest, slot: string, thumbnail = false): string | undefined {
  const entry = manifest.slots[slot];
  if (!entry) return undefined;
  return thumbnail ? versioned(entry.thumbnail, entry.thumbnailSha256) : versioned(entry.image, entry.sha256);
}

/** The filmstrip's sliver; the thumbnail when a manifest predates slivers. */
export function sliverFor(manifest: HostedArtManifest, slot: string): string | undefined {
  const entry = manifest.slots[slot];
  if (!entry) return undefined;
  return entry.sliver && entry.sliverSha256 ? versioned(entry.sliver, entry.sliverSha256) : versioned(entry.thumbnail, entry.thumbnailSha256);
}

export const hostedArtFor = (slot: string, thumbnail = false) => artFor(hostedArt, slot, thumbnail);

export const hostedSliverFor = (slot: string) => sliverFor(hostedArt, slot);

export const hasHostedArt = (slot: string) => slot in hostedArt.slots;
