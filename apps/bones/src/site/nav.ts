/**
 * The site's map: the sidebar groups, the routes and the registry.
 *
 * The registry mirrors the index page of the BONES Figma file: the same
 * groups, the same names, the same order (figma-index.json is the snapshot of
 * that page, and registry.test.ts holds the two together). An entry is either
 * a component of @neverdieguy/ui, rendered live, or a piece that is drawn in
 * the app and has no home in the package, shown as its Figma picture.
 */

export type ComponentGroup = 'Input' | 'Surfaces and layout' | 'Navigation' | 'Data display' | 'Play';

export interface ComponentEntry {
  slug: string;
  /** As the Figma index names it. */
  name: string;
  group: ComponentGroup;
  /** `package`: an export of @neverdieguy/ui. `app`: drawn in apps/web, pictured here. */
  source: 'package' | 'app';
  /** One line, as the overview card and the search show it. */
  summary: string;
  /** The name of its component set in the BONES file, as the Assets panel lists it. */
  figma: string;
  /** Its node in the BONES v2 file, the one its Code Connect mapping names. */
  node: string;
}

/**
 * The BONES v2 working file. It is private, so the site never links to it:
 * the public link is the Community library, `FIGMA_LIBRARY` in content.ts.
 */
export const FIGMA_FILE = 'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv/BONES-v2';

export const COMPONENT_GROUPS: ComponentGroup[] = ['Input', 'Surfaces and layout', 'Navigation', 'Data display', 'Play'];

/** Every entry, in the order of the Figma index. */
export const REGISTRY: ComponentEntry[] = [
  { slug: 'button', name: 'Button', group: 'Input', source: 'package', summary: 'Five styles, two sizes. Contained is white; red is for Destructive.', figma: 'Button', node: '6:10' },
  { slug: 'menu-button', name: 'Menu Button', group: 'Input', source: 'package', summary: 'The big two-line pixel action: Die, Reroll, Continue.', figma: 'Menu Button', node: '32:25' },
  { slug: 'icon-button', name: 'Icon Button', group: 'Input', source: 'package', summary: 'A square control for one glyph, with a required label.', figma: 'IconButton', node: '84:1409' },
  { slug: 'chip', name: 'Chip', group: 'Input', source: 'package', summary: 'A pill for a category or a status. Solid or outline, five colors.', figma: 'Chip', node: '8:22' },
  { slug: 'text-field', name: 'Text Field', group: 'Input', source: 'package', summary: 'One line of text with a label, help and an error state.', figma: 'Text Field', node: '10:17' },
  { slug: 'textarea', name: 'Textarea', group: 'Input', source: 'package', summary: 'Several lines of text.', figma: 'Textarea', node: '86:16' },
  { slug: 'select', name: 'Select', group: 'Input', source: 'package', summary: 'One choice from a short list, opening a Menu.', figma: 'Select', node: '84:42' },
  { slug: 'autocomplete', name: 'Autocomplete', group: 'Input', source: 'package', summary: 'A field that suggests as you type.', figma: 'Autocomplete', node: '87:21' },
  { slug: 'checkbox', name: 'Checkbox', group: 'Input', source: 'package', summary: 'Checked, unchecked or indeterminate.', figma: 'Checkbox', node: '83:12' },
  { slug: 'switch', name: 'Switch', group: 'Input', source: 'package', summary: 'On or off. NDG switches are red, not green.', figma: 'Switch', node: '22:7' },

  { slug: 'base-card', name: 'Base Card', group: 'Surfaces and layout', source: 'package', summary: 'The blank surface everything else sits on: paper or elevated.', figma: 'Base Card', node: '9:8' },
  { slug: 'card-header', name: 'Card Header', group: 'Surfaces and layout', source: 'package', summary: 'A title, a count and an action at the top of a card.', figma: 'Card Header', node: '324:909' },
  { slug: 'infobox', name: 'Infobox', group: 'Surfaces and layout', source: 'app', summary: "A wiki article's standing facts: the portrait, then a label over each value.", figma: 'Infobox', node: '440:1637' },
  { slug: 'wiki-card', name: 'Wiki Card', group: 'Surfaces and layout', source: 'app', summary: 'A Diepedia article as a card: the picture, the name, the category.', figma: 'Wiki Article Card', node: '440:1658' },
  { slug: 'chrome', name: 'Chrome', group: 'Surfaces and layout', source: 'app', summary: "The app's frame: the nav rail, the phone's top bar and drawer, the footer.", figma: 'Nav Rail', node: '49:6073' },
  { slug: 'page-header', name: 'Page Header', group: 'Surfaces and layout', source: 'package', summary: 'Breadcrumbs, the page title and one action.', figma: 'Page Header', node: '71:1165' },
  { slug: 'section-header', name: 'Section Header', group: 'Surfaces and layout', source: 'package', summary: 'A title and a subtitle for a run of content.', figma: 'Section Header', node: '323:1456' },
  { slug: 'dialog-header', name: 'Dialog Header', group: 'Surfaces and layout', source: 'package', summary: 'The title bar of a dialog with its close.', figma: 'Dialog Header', node: '324:1448' },
  { slug: 'dialog', name: 'Dialog', group: 'Surfaces and layout', source: 'app', summary: 'The modal surface, with one action or two, plain or in the brand tone.', figma: 'Dialog', node: '335:1677' },
  { slug: 'artwork-placeholder', name: 'Artwork Placeholder', group: 'Surfaces and layout', source: 'package', summary: 'The empty image: a dashed box naming the art still to come.', figma: 'Artwork Placeholder', node: '397:1330' },

  { slug: 'tab', name: 'Tabs', group: 'Navigation', source: 'package', summary: 'One tab, with the primary underline when active.', figma: 'Tabs', node: '60:857' },
  { slug: 'drawer', name: 'Drawer', group: 'Navigation', source: 'package', summary: 'A side panel with a title, from the left or the right.', figma: 'Drawer', node: '73:867' },
  { slug: 'menu', name: 'Menu', group: 'Navigation', source: 'package', summary: 'A panel of Menu Items, selected or disabled.', figma: 'MenuItem', node: '85:15' },
  { slug: 'list-item-row', name: 'List Item Row', group: 'Navigation', source: 'package', summary: 'A thumb, a name, a line of meta and a trailing value.', figma: 'List Item Row', node: '62:6' },
  { slug: 'setting-row', name: 'Setting Row', group: 'Navigation', source: 'package', summary: 'A titled setting with a switch.', figma: 'Setting Row', node: '71:25' },
  { slug: 'link', name: 'Link', group: 'Navigation', source: 'package', summary: 'An inline link in the info blue, for routes or hrefs.', figma: 'Link', node: '102:1373' },

  { slug: 'data-badge', name: 'Data Badge', group: 'Data display', source: 'package', summary: 'A small tag on the rarity ramp or a semantic color.', figma: 'Data Badge', node: '60:16' },
  { slug: 'circle-icon', name: 'Circle Icon', group: 'Data display', source: 'package', summary: 'A glyph on a tinted disc, four sizes.', figma: 'Circle Icon', node: '324:1474' },
  { slug: 'stat-card', name: 'Stat Card', group: 'Data display', source: 'package', summary: 'A value over its label.', figma: 'Stat Card', node: '395:29' },
  { slug: 'data-table', name: 'Data Table', group: 'Data display', source: 'package', summary: 'Columns and rows, with loading and empty states.', figma: 'DataTable', node: '89:225' },
  { slug: 'empty-state', name: 'Empty State', group: 'Data display', source: 'package', summary: 'The skull, one line and one button, for a list with nothing in it.', figma: 'Empty State', node: '639:718' },
  { slug: 'linear-progress', name: 'Linear Progress', group: 'Data display', source: 'package', summary: 'A progress bar from 0 to 100, available in five colors.', figma: 'LinearProgress', node: '60:813' },
  { slug: 'status-banner', name: 'Status Banner', group: 'Data display', source: 'package', summary: 'A tinted line for a warning, a success or a note.', figma: 'Status Banner', node: '323:909' },
  { slug: 'tooltip', name: 'Tooltip', group: 'Data display', source: 'app', summary: 'The label on hover or focus, on any of four sides.', figma: 'Tooltip', node: '335:1703' },
  { slug: 'link-preview', name: 'Link Preview', group: 'Data display', source: 'app', summary: 'The card under a hovered wiki link: a spread, an article or the way out.', figma: 'Link Preview', node: '361:1168' },
  { slug: 'cite-mark', name: 'Cite Mark', group: 'Data display', source: 'app', summary: "The wiki's two inline marks: a page citation and a note.", figma: 'Cite Mark', node: '361:1192' },

  { slug: 'game-ui', name: 'Game UI', group: 'Play', source: 'app', summary: 'The dice table: the die, the bills, the beat chips, the table buttons and the marquee.', figma: 'D6', node: '326:1463' },
];

/** The exports of @neverdieguy/ui, each rendered live on its page. */
export const COMPONENTS = REGISTRY.filter((c) => c.source === 'package');
/** The pieces drawn in the app, each shown as its Figma picture. */
export const PATTERNS = REGISTRY.filter((c) => c.source === 'app');

/**
 * Rows of the Figma index with no page here, and why. registry.test.ts fails
 * when the index gains a row that is neither in the registry nor listed here.
 */
export const FIGMA_ONLY: { name: string; why: string }[] = [
  { name: 'Item Card', why: "Drawn for the battle's shop shelf. Retired with the battle: nothing in the app draws it." },
  { name: 'Full Art Card', why: "Drawn for the battle's draft card. Retired with the battle: nothing in the app draws it." },
  { name: 'Item Sprites / Pickups', why: 'Raw sprites, kept in the file; not part of the public reference yet.' },
  { name: 'Item Sprites / Items', why: 'Raw sprites, kept in the file; not part of the public reference yet.' },
  { name: 'Item Sprites / Weapons', why: 'Raw sprites, kept in the file; not part of the public reference yet.' },
];

export const componentPath = (c: ComponentEntry) => `/components/${c.slug}`;

export interface NavItem {
  label: string;
  to: string;
  /** Match the route exactly (for index routes). */
  end?: boolean;
  /** No page of its own yet: rendered quieter, never active. */
  muted?: boolean;
  /** Extra words the search matches. */
  keywords?: string;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const NAV: NavGroup[] = [
  {
    title: 'Getting started',
    items: [
      { label: 'Overview', to: '/', end: true, keywords: 'bones design system' },
      { label: 'Using BONES', to: '/using-bones', keywords: 'guide build pages wiki settings design system reference' },
      { label: 'Using the packages', to: '/use', keywords: 'install tokens ui theme npm' },
    ],
  },
  {
    title: 'Foundations',
    items: [
      { label: 'Color', to: '/foundations/colour', keywords: 'colour palette rarity red brand accent game' },
      { label: 'Type', to: '/foundations/type', keywords: 'typography font sans mono pixel roles ramp' },
      { label: 'Space', to: '/foundations/space', keywords: 'spacing radius layout breakpoints' },
      { label: 'Motion', to: '/foundations/motion', keywords: 'duration easing animation' },
    ],
  },
  {
    title: 'Components',
    items: [{ label: 'Overview', to: '/components', end: true, keywords: 'all components' }],
  },
  ...COMPONENT_GROUPS.map((group) => ({
    title: group,
    items: REGISTRY.filter((c) => c.group === group).map((c) => ({ label: c.name, to: componentPath(c), keywords: `${c.summary} ${c.figma}` })),
  })),
  {
    title: 'Raw assets',
    items: [
      { label: 'Icons', to: '/assets/icons', keywords: 'material symbols mui glyph' },
      { label: 'Logo', to: '/assets/logo', keywords: 'brand wordmark skull hero corp lockup download svg' },
    ],
  },
];

/** Where the site lives; the canonical links and the sitemap are built on it. */
export const ORIGIN = 'https://neverdie.design';

/** Every page's path once, in sidebar order. vite.config.ts writes the sitemap from it. */
export const PATHS: string[] = [...new Set(NAV.flatMap((g) => g.items.map((i) => i.to.split('#')[0])))];

const bare = (pathname: string) => pathname.replace(/\/+$/, '') || '/';

/** A page's own address, for its canonical link. */
export const canonicalFor = (pathname: string) => (bare(pathname) === '/' ? ORIGIN : `${ORIGIN}${bare(pathname)}`);

/** The site's name, and the home page's whole title. */
const SITE = 'BONES';

/**
 * A page's document title: its name and where it is, in plain words with no
 * separator between them (the creator's word, December 6, 2026). An index
 * page takes its group's name, and a name that already says BONES stands as
 * it is.
 */
export function titleFor(pathname: string): string {
  const path = bare(pathname);
  if (path === '/') return SITE;
  for (const g of NAV) {
    const item = g.items.find((i) => i.to === path);
    if (!item) continue;
    const name = item.label === 'Overview' ? g.title : item.label;
    return name.includes(SITE) ? name : `${name} in ${SITE}`;
  }
  return SITE;
}

/** Metadata shared by the built guide entry point and client-side navigation. */
export function pageMetadata(pathname: string) {
  const guide = bare(pathname) === '/using-bones';
  const description = guide
    ? 'Build wiki articles, browse screens and settings lists with BONES, the NEVER DIE GUY design system. Includes a component and asset index.'
    : 'BONES is the NEVER DIE GUY design system: the tokens, the components and the Figma library behind the game, the comic reader, the wiki and HERO CORP USA.';
  return {
    title: titleFor(pathname),
    canonical: canonicalFor(pathname),
    description,
    socialDescription: guide ? description : 'The NEVER DIE GUY design system.',
  };
}
