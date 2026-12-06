import library from 'virtual:ndg-in-app';
import { inAppAssetFor } from '../../../../../../content/wiki/in-app';
import type { ArtworkProject } from '../../../../../../content/wiki/assets';
import { articleArt as existingArticleArt, artworkFor as existingArtworkFor, galleryArt as existingGalleryArt, isWikiPanelAllowed, type SubjectImage } from './wiki-art';
export { isWikiPanelAllowed } from './wiki-art';
// The book's own pages live apart, so the reader can travel without the wiki's pictures (reader-art.ts).
export { matterArtFor, readerArtFor } from './reader-art';

function wikiAssetFor(slot: string) {
  const selected = inAppAssetFor(library, slot);
  return selected?.spreadId && !isWikiPanelAllowed(selected.spreadId) ? undefined : selected;
}

export const hasInAppAssignment = (slot: string) => !!(
  /^(portrait|thumbnail|gallery):/.test(slot) ? wikiAssetFor(slot) : inAppAssetFor(library, slot)
);

export function articleArt(category: string, id: string) {
  const existing = existingArticleArt(category, id);
  const selected = wikiAssetFor(`portrait:${category}:${id}`);
  return selected ? { ...existing, portrait: selected.image, thumbnail: selected.thumbnail, portraitCaption: selected.caption } : existing;
}

export function coverFor(project: ArtworkProject, issue: number | undefined, id: string) {
  return inAppAssetFor(library, `cover:issue-${issue}`)?.image || artworkFor(project, 'issues', id, 'portrait');
}

/** The file-backed decision ledger is the review source of truth. */
export function artworkFor(project: ArtworkProject, category: string, id: string, use: 'thumbnail' | 'portrait') {
  const selected = wikiAssetFor(`${use}:${category}:${id}`);
  return (use === 'thumbnail' ? selected?.thumbnail : selected?.image) || existingArtworkFor(project, category, id, use);
}

export function galleryArt(category: string, id: string, spread: string): SubjectImage | undefined {
  if (!isWikiPanelAllowed(spread)) return undefined;
  const existing = existingGalleryArt(category, id, spread);
  const selected = wikiAssetFor(`gallery:${category}:${id}:${spread}`);
  return selected ? { image: selected.image, thumbnail: selected.thumbnail, width: selected.width, height: selected.height, caption: selected.caption || '' } : existing;
}
