// The reader's hosted-art manifest as the browser receives it.
//
// `content/wiki/hosted-art.json` is a ledger: prepare-hosted-art.mjs reads the
// full hashes to skip unchanged art, hosted-art.test.ts checks every file
// against them, and it records each thumbnail's and sliver's size and the hash
// of the delivery image each page was cut from. The app reads a slot's paths,
// the page's size and the first eight characters of each hash, which
// `versioned` puts on the URL as `?v=`. This plugin slims the web app's import
// to that and leaves the file on disk as the scripts write it, so every served
// URL is unchanged and the wiki chunk stops carrying the ledger.
//
// A build that does not serve the pages from the site's root gives the plugin
// a `base`, and every address in the manifest it imports is under that instead
// of the ledger's own (`/comic/v1`). The standalone game sets `./comic`: its
// pages are a folder beside the one file, or inside an app's bundle, and an
// address from the root would point at the disk's.

import path from 'node:path';
import { fileURLToPath } from 'node:url';

const manifestPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../content/wiki/hosted-art.json');

/** What `HostedArt` in content/wiki/hosted-art.ts declares. Add a field to both or to neither. */
const KEPT = new Set(['image', 'thumbnail', 'sliver', 'width', 'height']);
/** Cut to the version `versioned` reads. */
const VERSIONS = new Set(['sha256', 'thumbnailSha256', 'sliverSha256']);
const VERSION_LENGTH = 8;

/** The addresses of a slot. */
const SERVED = new Set(['image', 'thumbnail', 'sliver']);

/** `served` under `base` in place of the ledger's own. An address outside the ledger's base is a mistake in the ledger. */
function rebased(served, from, base) {
  if (!served.startsWith(`${from}/`)) throw new Error(`hosted art is not under ${from}: ${served}`);
  return base + served.slice(from.length);
}

export function slimHostedArt(manifest, { base } = {}) {
  const to = base?.replace(/\/+$/, '');
  const slots = Object.fromEntries(Object.entries(manifest.slots).map(([slot, entry]) => [
    slot,
    Object.fromEntries(Object.entries(entry).flatMap(([key, value]) =>
      VERSIONS.has(key) ? [[key, value.slice(0, VERSION_LENGTH)]]
        : KEPT.has(key) ? [[key, to !== undefined && SERVED.has(key) ? rebased(value, manifest.base, to) : value]] : [])),
  ]));
  return { ...manifest, ...(to !== undefined ? { base: to } : {}), slots };
}

export function hostedArtBundlePlugin({ base } = {}) {
  return {
    name: 'ndg-hosted-art',
    // Ahead of vite:json, which turns the slimmed text into the module.
    enforce: 'pre',
    transform(code, id) {
      if (id.split('?')[0] !== manifestPath) return;
      return { code: JSON.stringify(slimHostedArt(JSON.parse(code), { base })), map: null };
    },
  };
}
