/** Public resources for BONES and the sites that use it. */

export const LINKS = {
  game: { label: 'neverdieguy.com', href: 'https://neverdieguy.com' },
  heroCorp: { label: 'herocorpusa.com', href: 'https://herocorpusa.com' },
};

/** The Community URL of the BONES library. The working file stays private. */
export const FIGMA_LIBRARY: string | null = 'https://www.figma.com/community/file/1711135009632260782';

/** The public repository: the packages, this site and the apps. */
export const REPOSITORY = 'https://github.com/frogmud/never-die-guy';

/** Where to get BONES. An entry without an href is not rendered. */
export const RESOURCES: { label: string; detail: string; href: string | null }[] = [
  { label: '@neverdieguy/ui', detail: 'npm', href: 'https://www.npmjs.com/package/@neverdieguy/ui' },
  { label: '@neverdieguy/tokens', detail: 'npm', href: 'https://www.npmjs.com/package/@neverdieguy/tokens' },
  { label: 'Source', detail: 'GitHub', href: REPOSITORY },
  { label: 'BONES library', detail: 'Figma Community', href: FIGMA_LIBRARY },
  { label: 'Using BONES', detail: 'neverdie.design', href: '/using-bones' },
];

/** The two packages and the peers a consumer installs beside them. */
export const INSTALL = 'npm install @neverdieguy/ui @neverdieguy/tokens @mui/material @mui/icons-material @emotion/react @emotion/styled';

/** Where the system runs, in the order a visitor meets it. */
export const USED_BY = [
  { name: 'The dice game', detail: 'The cabinet at /play/table: the felt, the bills, the dice, the beat chips and the table buttons.', href: LINKS.game.href },
  { name: 'The comic reader', detail: 'The shelf, the scrubber and the reading options, on the same type ramp and the same blue.', href: `${LINKS.game.href}/read` },
  { name: 'The wiki', detail: 'Infoboxes, chips for categories, the reference apparatus and the link previews.', href: `${LINKS.game.href}/wiki` },
  { name: 'HERO CORP USA', detail: 'The company\'s site, black and white, on the same components with its own palette.', href: LINKS.heroCorp.href },
];

export const INTRO = [
  'BONES is the design system behind NEVER DIE GUY. One set of tokens, one component library and one Figma file carry the game, the comic reader, the wiki and the company\'s public site, so a button on the dice table is the same button on a corporate page.',
  'The tokens package defines colors, spacing and type sizes. The Figma library defines component structure and names.',
];

export const PRINCIPLES = [
  { title: 'Code wins on values', detail: 'Use the values in the tokens package for color, size and duration. Match Figma variables to those values.' },
  { title: 'Figma wins on structure', detail: 'How a component is built, what its variants are called and which properties it exposes come from the BONES library. Code Connect ties each export to its component.' },
  { title: 'Dark first, pixel for chrome', detail: 'One dark theme. NDG Sans for words, NDG Mono for numbers and specs. The pixel face is the game\'s chrome, at 20px and up, never body copy.' },
];

/** The version of @neverdieguy/ui this build renders, set by vite.config.ts. */
export const VERSION = __BONES_VERSION__;
