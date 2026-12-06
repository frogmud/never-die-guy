/**
 * The creator's drawings the site shows: the six travelers' headshots and
 * three pieces of equipment, as the wiki serves them. Each `src` under
 * public/art/ is a copy of `source` under apps/web/public, made by
 * scripts/bones/art.mjs and never edited: the drawings are his, on their own
 * white ground.
 */

export interface Drawing {
  src: string;
  /** The file in apps/web/public this is a copy of. */
  source: string;
  name: string;
  alt: string;
}

export const CAST: Drawing[] = [
  { src: '/art/never-die-guy.webp', source: '/assets/wiki/characters/never-die-guy-headshot.webp', name: 'Never Die Guy', alt: 'Never Die Guy: long hair, dark rectangular sunglasses, a level mouth.' },
  { src: '/art/stitch-up-girl.webp', source: '/assets/wiki/characters/stitch-up-girl-headshot.webp', name: 'Stitch Up Girl', alt: 'Stitch Up Girl: curls under a bow, a line of stitches across her face.' },
  { src: '/art/the-general.webp', source: '/assets/wiki/characters/the-general-headshot.webp', name: 'The General', alt: 'The General: a skull under a wide officer\'s hat, in a jacket with epaulettes.' },
  { src: '/art/clausen.webp', source: '/assets/wiki/characters/clausen-headshot.webp', name: 'Detective Dr. Clausen', alt: 'Detective Dr. Clausen: hair pulled back, a mark on the forehead, a hard look.' },
  { src: '/art/keith-man.webp', source: '/assets/wiki/characters/keith-man-headshot.webp', name: 'Keith Man', alt: 'Keith Man: a top hat, a smile, goggles round his neck.' },
  { src: '/art/mr-kevin.webp', source: '/assets/wiki/characters/mr-kevin-headshot.webp', name: 'Mr. Kevin', alt: 'Mr. Kevin: round glasses, a drop of sweat, a flat mouth.' },
];

export const EQUIPMENT: Record<'casket' | 'cigarettes' | 'suitcase', Drawing> = {
  casket: { src: '/art/retrieval-casket.webp', source: '/assets/wiki/equipment/ndg-retrieval-casket.webp', name: 'Retrieval casket', alt: 'A long strapped case with a single clasp.' },
  cigarettes: { src: '/art/cigarettes.webp', source: '/assets/wiki/equipment/stitch-cigarettes.webp', name: 'Cigarettes', alt: 'An open case holding a pack of cigarettes.' },
  suitcase: { src: '/art/suitcase.webp', source: '/assets/wiki/equipment/clausen-suitcase.webp', name: 'Suitcase', alt: 'A hard-sided suitcase standing upright.' },
};

export const ART: Drawing[] = [...CAST, ...Object.values(EQUIPMENT)];
