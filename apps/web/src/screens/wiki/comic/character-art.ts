// The sizes and the full tier of the six travelers' pictures, written by
// scripts/wiki/prepare-full-art.mjs; the files themselves are named by convention below.
import recorded from '../../../../../../content/wiki/character-art.json' with { type: 'json' };

const characterIds = new Set([
  'never-die-guy',
  'keith-man',
  'mr-kevin',
  'stitch-up-girl',
  'the-general',
  'clausen',
]);

interface CharacterSizes {
  portraitWidth: number;
  portraitHeight: number;
  /** The portrait at its master size (1086x1448), for the lightbox and dense screens. */
  portraitFull: string;
  portraitFullWidth: number;
  portraitFullHeight: number;
  headshotWidth: number;
  headshotHeight: number;
  wideWidth: number;
  wideHeight: number;
  /** The four-view turnaround sheet (November 11, 2026), a picture of its own in the article's gallery. */
  turnaround: string;
  turnaroundWidth: number;
  turnaroundHeight: number;
  turnaroundFull: string;
  turnaroundFullWidth: number;
  turnaroundFullHeight: number;
}
const sizes: Record<string, Partial<CharacterSizes>> = recorded;

/** Explicitly selected website art, independent of local CMS project storage. */
export function characterArt(category: string, id: string) {
  if (category !== 'travelers' || !characterIds.has(id)) return undefined;
  const base = `/assets/wiki/characters/${id}`;
  const size: Partial<CharacterSizes> = sizes[id] ?? {};
  return {
    portrait: `${base}-portrait.webp`,
    thumbnail: `${base}-headshot.webp`,
    /**
     * The 3:2 head-and-shoulders crop of the same drawing. The phone's infobox showed it until
     * December 6, 2026 (the creator: one portrait on every screen); no screen draws it now. The
     * file and its ledger entries stay, and the field marks the six travelers' own art.
     */
    wide: `${base}-wide.webp`,
    ...size,
  };
}
