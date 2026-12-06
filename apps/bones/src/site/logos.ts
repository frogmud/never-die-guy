/**
 * The logos the site shows and offers: the wordmark, the skull and the HERO
 * CORP lockup. The files in public/logos/ are written by
 * scripts/bones/logos.mjs from the ones the apps ship, each in white, black
 * and the brand red, so this page cannot show a mark the apps do not use.
 */

export type LogoColour = 'white' | 'black' | 'red';

export const LOGO_COLOURS: LogoColour[] = ['white', 'black', 'red'];

export interface LogoMark {
  /** The file stem in public/logos/: `<file>-<colour>.svg`. */
  file: string;
  name: string;
  /** Its component set in the BONES file. */
  figma: string;
  detail: string;
  /** Width over height, so the tile can hold its place before the file loads. */
  ratio: number;
  /** How wide it is drawn on its tile, in px. */
  shown: number;
  alt: string;
}

export const LOGO_MARKS: LogoMark[] = [
  { file: 'wordmark-stacked', name: 'Wordmark, stacked', figma: 'ndg-brand-wordmark', detail: 'The name on two lines, with the trademark sign. For a square or a tall space.', ratio: 1233.28 / 722, shown: 260, alt: 'NEVER DIE GUY, hand-lettered on two lines' },
  { file: 'wordmark-horizontal', name: 'Wordmark, horizontal', figma: 'ndg-brand-wordmark', detail: 'The name on one line, with the trademark sign. For a header or a footer.', ratio: 2307.56 / 402.53, shown: 300, alt: 'NEVER DIE GUY, hand-lettered on one line' },
  { file: 'skull', name: 'Skull', figma: 'ndg-brand-skull-icon', detail: 'The pixel skull. The favicon, the app icon and the small mark where the name will not fit.', ratio: 50 / 56, shown: 72, alt: 'A pixel skull' },
  { file: 'hero-corp-lockup', name: 'HERO CORP lockup', figma: 'hero-corp-brand-lockup', detail: "The company's name over its tagline, as herocorpusa.com and the company's ads in the game set it.", ratio: 543 / 173, shown: 300, alt: 'HERO CORP, with its tagline beneath' },
];

export const logoSrc = (mark: LogoMark, colour: LogoColour) => `/logos/${mark.file}-${colour}.svg`;
