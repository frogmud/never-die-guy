// The import attribute is what lets Node load this module directly in tests;
// Vite is happy either way.
import selected from '../../../../../../content/wiki/subject-art.json' with { type: 'json' };
import { imageFor, type ArtworkProject } from '../../../../../../content/wiki/assets.ts';
import { characterArt } from './character-art.ts';

/**
 * A subject picture as subject-art.json records it: the 1200 px file the
 * article shows, its thumbnail, and, since October 2026, the full tier at the
 * resolution it was drawn (prepare-full-art.mjs) where the drawing is larger
 * than the shown file.
 */
export type SubjectImage = {
  image: string;
  thumbnail: string;
  caption: string;
  width: number;
  height: number;
  full?: string;
  fullWidth?: number;
  fullHeight?: number;
};
const subjects: Record<string, SubjectImage> = selected.articles;
const galleries: Record<string, SubjectImage> = selected.galleries;

/** Working comic pages may remain in the reader after their art fails wiki review. */
export function isWikiPanelAllowed(spread: string) {
  // 082: Clausen's reversed head. 102: the main drawing changes her identity/costume.
  // Revisit these exclusions when replacement source artwork is reviewed.
  return spread !== 'v1-082' && spread !== 'v1-102';
}

export function articleArt(category: string, id: string) {
  const character = characterArt(category, id);
  if (character) return { ...character, portraitCaption: undefined };
  const subject = subjects[`${category}:${id}`];
  return subject ? {
    portrait: subject.image,
    thumbnail: subject.thumbnail,
    portraitCaption: subject.caption,
    portraitWidth: subject.width,
    portraitHeight: subject.height,
    portraitFull: subject.full,
    portraitFullWidth: subject.fullWidth,
    portraitFullHeight: subject.fullHeight,
  } : undefined;
}

/** Browsing thumbnails and infobox portraits are independent CMS destinations. */
export function artworkFor(project: ArtworkProject, category: string, id: string, use: 'thumbnail' | 'portrait') {
  return imageFor(project, `${use}:${category}:${id}`) || articleArt(category, id)?.[use];
}

export function galleryArt(category: string, id: string, spread: string): SubjectImage | undefined {
  if (!isWikiPanelAllowed(spread)) return undefined;
  return galleries[`${category}:${id}:${spread}`];
}
