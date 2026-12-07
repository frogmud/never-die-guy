/**
 * The pieces of BONES that are drawn in the app and have no export in
 * @neverdieguy/ui: what each is, its rules, where its code is, and its
 * pictures. The words follow the component descriptions in the Figma file;
 * the pictures are exports of the component sets, in public/figma/, at the
 * size they are drawn. registry.test.ts checks that every file named here
 * exists, pictures and code alike.
 */

export interface PatternPicture {
  /** Under public/. */
  src: string;
  width: number;
  height: number;
  alt: string;
  /** The Figma component the picture is of, and what its variants are. */
  caption: string;
}

export interface PatternCode {
  /** From the repository root. */
  file: string;
  /** The component in that file. */
  name: string;
}

export interface PatternDetail {
  lead: string;
  pictures: PatternPicture[];
  /** One rule per line: sizes, spacing, when to use which variant. */
  rules: string[];
  code: PatternCode[];
}

export const PATTERN_DETAILS: Record<string, PatternDetail> = {
  infobox: {
    lead: 'The standing facts of a wiki article, beside the prose: the name, a portrait, then a label over each value. One fact can be held back behind a link, so a reader chooses whether to learn if a character is alive.',
    pictures: [
      { src: '/figma/infobox.png', width: 740, height: 712, alt: 'Two infoboxes for Detective Dr. Clausen, one with the status hidden behind a Show status link, one with it shown as Alive.', caption: 'Infobox. Status hidden, status shown.' },
    ],
    rules: [
      'The name is a subheading; the portrait is a square headshot on white with a caption under it.',
      'Each row is a label over its value, 4 apart. Groups are 12 apart, and the row owns the hairline under it.',
      'Padding is 20 on every side.',
      'Status starts hidden. The link reads [Show status], then [Hide status].',
    ],
    code: [{ file: 'apps/web/src/screens/wiki/comic/ComicWiki.tsx', name: 'ArticleInfobox' }],
  },
  'wiki-card': {
    lead: 'A Diepedia article as a card: its picture at 4:3 on white, its name, and an outline chip for its category or issue number.',
    pictures: [
      { src: '/figma/wiki-card.png', width: 652, height: 364, alt: 'Two article cards for Never Die Guy, one with a Characters chip under the name and one without.', caption: 'Wiki Article Card. Chip shown, chip hidden.' },
    ],
    rules: [
      'Hide the chip when the view around the card already names the category, such as a category tab.',
      'An issue guide keeps its number either way.',
      'Padding is 24; the parts are 12 apart.',
    ],
    code: [{ file: 'apps/web/src/screens/wiki/WikiArticleCard.tsx', name: 'WikiArticleCard' }],
  },
  chrome: {
    lead: "The frame around every screen of the app: a navigation rail on a desktop, a top bar and a drawer on a phone, and the footer. The phone has no footer, so its drawer is the one place there for Help, Privacy and Search.",
    pictures: [
      { src: '/figma/nav-rail.png', width: 140, height: 982, alt: 'The navigation rail: the wordmark, then Comic, Play and Wiki with Play selected, and Search, About, Settings and Help at the foot.', caption: 'Nav Rail, expanded.' },
      { src: '/figma/drawer-mobile.png', width: 280, height: 860, alt: "The phone's drawer: the skull, a search pill, Comic, Play and Wiki with Wiki selected, then About, Settings and Help, then the footer's links and the version.", caption: 'Drawer / Mobile.' },
      { src: '/figma/top-bar-mobile.png', width: 400, height: 73, alt: "The phone's top bar: a menu button on the left and the skull in the center.", caption: 'Top Bar Mobile.' },
      { src: '/figma/footer.png', width: 1000, height: 54, alt: 'The desktop footer: the copyright line, the Terms, Privacy, Help and Sitemap links, and the version.', caption: 'Footer.' },
    ],
    rules: [
      'The rail holds three destinations, Comic, Play and Wiki. The open one is filled.',
      'The drawer is 280 wide and never more than 85 percent of the screen.',
      "The drawer's search field is set at 16px so iOS does not zoom into it.",
      'In the drawer the three destinations are 48 tall; About, Settings and Help sit a size down, as text only.',
    ],
    code: [
      { file: 'apps/web/src/components/layout/AppSidebar.tsx', name: 'AppSidebar' },
      { file: 'apps/web/src/components/layout/AppTopbar.tsx', name: 'AppTopbar' },
      { file: 'apps/web/src/components/layout/AppFooter.tsx', name: 'AppFooter' },
    ],
  },
  dialog: {
    lead: 'The modal surface: a Dialog Header, a paragraph, and one or two buttons on the right. The brand tone swaps the hairline for a red border, for the one offer the house makes.',
    pictures: [
      { src: '/figma/dialog.png', width: 2040, height: 352, alt: 'Four dialogs: Leave the machine with one button and with two, and the soul offer with one button and with two inside a red border.', caption: 'Dialog. One or two actions, neutral or brand.' },
    ],
    rules: [
      'Paper fill, a 1px hairline border, 12 radius, 24 padding, 16 between parts.',
      'The brand tone has a 2px border in the primary red.',
      'No drop shadow on dark: the border carries the edge.',
      'Built from the package: Dialog Header for the title bar, Button for the actions.',
    ],
    code: [
      { file: 'apps/web/src/screens/table/TablePauseDialog.tsx', name: 'TablePauseDialog' },
      { file: 'apps/web/src/screens/table/SoulOfferDialog.tsx', name: 'SoulOfferDialog' },
    ],
  },
  tooltip: {
    lead: 'A label on hover or focus, with a small tail toward what it names. One line only: anything longer belongs in a Dialog.',
    pictures: [
      { src: '/figma/tooltip.png', width: 1190, height: 39, alt: 'One tooltip four times, with its tail at the bottom, the top, the right and the left.', caption: 'Tooltip. Placed above, below, left and right.' },
    ],
    rules: [
      'Elevated fill, a hairline border, 6 radius, 6 by 10 padding, label text.',
      'The tail is 8 and points at the target.',
      "Used on the money piles of the dice table, where a pile says its count, and on the reader's toolbar.",
    ],
    code: [{ file: 'apps/web/src/components/LateTooltip.tsx', name: 'LateTooltip' }],
  },
  'link-preview': {
    lead: 'The card that floats under a hovered or focused link in the wiki, so a reader knows where a link goes before following it: into the comic, to another article, or off the site.',
    pictures: [
      { src: '/figma/link-preview.png', width: 1232, height: 180, alt: 'Three previews: a comic spread with its pages and issue, an article with its category and first line, and a notice that the link leaves Never Die Guy.', caption: 'Link Preview. Reader, wiki and external.' },
    ],
    rules: [
      'The kind follows the link: a spread shows its pages and issue, an article its name, category, picture and first line.',
      'An external link says it leaves the site and opens a new tab.',
      'It is fixed in place and never takes a pointer. Touch screens get none.',
    ],
    code: [{ file: 'apps/web/src/screens/wiki/comic/LinkPreview.tsx', name: 'LinkPreview' }],
  },
  'cite-mark': {
    lead: "The wiki's two inline marks. A page mark cites the comic and opens the reader at that spread. A note mark is a lettered footnote and opens the notes list.",
    pictures: [
      { src: '/figma/cite-mark.png', width: 300, height: 70, alt: 'A page mark reading 79 to 80 in square brackets, and a note mark reading a in square brackets.', caption: 'Cite Mark. Page and note.' },
    ],
    rules: [
      'A page mark is the page numbers of the digital edition in brackets, in the mono face and the link blue.',
      'A note mark is a lettered superscript in the prose.',
      'Both are listed again at the foot of the article, under References and Notes.',
    ],
    code: [{ file: 'apps/web/src/screens/wiki/comic/ComicWiki.tsx', name: 'SpreadCite' }],
  },
  'game-ui': {
    lead: 'The pieces of the dice table at /play/table: the die, the bills, the beat chips, the table buttons and the marquee. The greens and the Go blue are game-only colors, kept out of the tokens package on purpose.',
    pictures: [
      { src: '/figma/d6.png', width: 600, height: 408, alt: 'Six dice, one to six, each number a shape of its own, in four rows: yellow for a point, grey for a quiet die, white for trips and red for a bust.', caption: 'D6. One to six, as a point, quiet, trips and a bust.' },
      { src: '/figma/bill.png', width: 534, height: 90, alt: 'Four green HERO CORP bills, for 1, 2, 5 and 10.', caption: 'Bill. One bill per point; the denomination is the stake.' },
      { src: '/figma/beat-chip.png', width: 416, height: 95, alt: 'The four beats, Roll, Decide, Settle and Match, each as an active chip in its color and as an inactive chip.', caption: 'Beat Chip. Active and inactive.' },
      { src: '/figma/table-button.png', width: 828, height: 104, alt: 'Four table buttons: a blue Roll, a yellow Bank 5, a red Press and a dark Main menu.', caption: 'Table Button. Go, Bank, Press and Neutral.' },
      { src: '/figma/marquee-sign.png', width: 361, height: 198, alt: 'A dark sign ringed with yellow and white bulbs, reading Never Die Guy, Dice game, From HERO CORP.', caption: 'Marquee Sign.' },
    ],
    rules: [
      'Go is blue, to roll or continue. Bank is the warning yellow, to keep. Press is the primary red, to risk. Neutral is the second choice.',
      'A table button is 56 tall on a desktop and 64 on a phone, with a hard 4px drop shadow and no glow.',
      'The active beat chip takes its beat color; the rest sit on the border color.',
      "The marquee's bulbs are whole circles in two circuits, yellow and white, that take turns being lit: each frame is held for half a second, then replaced. They stand still, all lit, when motion is reduced. Nothing on the table glows or fades.",
    ],
    code: [
      { file: 'apps/web/src/components/DiceShapes.tsx', name: 'DiceShape' },
      { file: 'apps/web/src/screens/table/MoneyPile.tsx', name: 'MoneyPile' },
      { file: 'apps/web/src/screens/table/Pill.tsx', name: 'Pill' },
      { file: 'apps/web/src/screens/table/TableMachine.tsx', name: 'ActionButton' },
      { file: 'apps/web/src/screens/table/MarqueeSign.tsx', name: 'MarqueeSign' },
    ],
  },
};
