import library from 'virtual:ndg-in-app';
import { inAppAssetFor } from '../../../../../../content/wiki/in-app';
import { imageFor, type ArtworkProject } from '../../../../../../content/wiki/assets';
import { hostedArtFor } from '../../../../../../content/wiki/hosted-art';

/**
 * The book's own pages: a spread and a page of the front or back matter.
 *
 * A module of its own, apart from the wiki's pictures (`in-app-art.ts`,
 * which reads the wiki's art ledgers), so the reader can travel without the
 * wiki: the standalone game carries the shelf and the reader and nothing of
 * the Diepedia (src/standalone, cloud task 43, November 21, 2026).
 */
export function readerArtFor(project: ArtworkProject, spreadId: string, thumbnail = false) {
  return slotArt(project, `reader:${spreadId}`, thumbnail);
}

/**
 * Front and back matter. Same routing as a spread, a different slot: the
 * review ledger decides which drawn page fills it, and a browser project can
 * override that page without being able to invent one, because the page shape
 * comes from the ledger asset.
 */
export function matterArtFor(project: ArtworkProject, slot: string, thumbnail = false) {
  return slotArt(project, slot, thumbnail);
}

/**
 * Review library first, then a browser project, then the hosted derivatives a
 * production build ships. The first two are empty on a hosted origin, so the
 * committed manifest is what readers see.
 */
function slotArt(project: ArtworkProject, slot: string, thumbnail: boolean) {
  const selected = inAppAssetFor(library, slot);
  return (thumbnail ? selected?.thumbnail : selected?.image) || imageFor(project, slot) || hostedArtFor(slot, thumbnail);
}
