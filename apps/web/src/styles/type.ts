/**
 * The publisher roles as sx presets, from tokens.type: the roles the MUI theme
 * does not carry as variants (article prose and introduction, the two titles,
 * the featured stat, the pull quote) plus the interface roles for call sites
 * that size text explicitly. Same pattern as screens/table/type.ts, which keeps
 * the game's presets. Mobile pairs switch at MUI's sm breakpoint, 600px.
 *
 * Body 1 is article prose only: use `type.body1` on a reading column, never on
 * an interface paragraph, which is `body1` in the theme (Body 2, 16/24).
 */
import { fonts, type as roles } from '@neverdieguy/tokens';

type RoleName = keyof typeof roles;

const rem = (px: number) => `${px / 16}rem`;

export function roleSx(name: RoleName) {
  const r = roles[name];
  const fontFamily = r.face === 'mono' ? fonts.mono : r.face === 'gaming' ? fonts.gaming : fonts.primary;
  return {
    fontFamily,
    fontWeight: r.weight,
    letterSpacing: 'tracking' in r ? r.tracking : 0,
    fontSize: { xs: rem(r.size[1]), sm: rem(r.size[0]) },
    lineHeight: { xs: r.leading[1] / r.size[1], sm: r.leading[0] / r.size[0] },
  } as const;
}

export const type = {
  pageTitle: roleSx('pageTitle'),
  /** The one big word of a page, in the pixel face with no tracking: the wiki's
   *  articles, the Diepedia, the shelf, About, Help, Settings and the policies
   *  (creator, November 21, 2026: tracking is for the game's all-caps buttons). */
  articleTitle: roleSx('articleTitle'),
  sectionTitle: roleSx('sectionTitle'),
  subheading: roleSx('subheading'),
  intro: roleSx('intro'),
  body1: roleSx('body1'),
  body2: roleSx('body2'),
  control: roleSx('control'),
  label: roleSx('label'),
  stat: roleSx('stat'),
  quote: roleSx('quote'),
} as const;
