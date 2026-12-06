/**
 * The type: three faces and the ramp each carries, plus the three reserved
 * families tokens.fonts declares.
 */

import { Box, Typography } from '@mui/material';
import { tokens } from '@neverdieguy/tokens';
import { BaseCard, Chip } from '@neverdieguy/ui';
import { DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';

const mono = { fontFamily: tokens.fonts.mono, fontSize: '0.75rem', color: tokens.colors.text.secondary } as const;

const FACES = [
  { name: 'NDG Sans', token: 'fonts.primary', family: tokens.fonts.primary, sample: 'The quick brown fox jumps over the lazy dog', use: 'Every word. Light 300 for long reading, Book 350 for body, Regular 400 for supporting text, Medium 500 for interface emphasis, Semibold 600 for primary emphasis; there is no 700.' },
  { name: 'NDG Mono', token: 'fonts.mono', family: tokens.fonts.mono, sample: '4-5-6 pays 10 · seed table-x9 · 131–140', use: 'Numbers, specs, page citations, code. Regular and Medium.' },
  { name: 'NDG Pixel', token: 'fonts.gaming', family: tokens.fonts.gaming, sample: 'Never Die Guy', use: 'Display only, at 20px and up: the game\'s titles, menu buttons and the number on the felt. One Bold cut at 700, named by every request.' },
];

const faceOf = (face: 'primary' | 'mono' | 'gaming') => (face === 'mono' ? tokens.fonts.mono : face === 'gaming' ? tokens.fonts.gaming : tokens.fonts.primary);
const NOTES: Record<keyof typeof tokens.type, string> = {
  pageTitle: 'Main page title: Diepedia, the shelf, a support page. Role / Page title in the Figma library; the pixel face on Diepedia, Settings, About and Help.',
  articleTitle: 'A wiki article title. Role / Article title in the library.',
  sectionTitle: 'A section: 40 above, 12 below. Role / Section title in the library.',
  subheading: 'A subsection, a card title, an infobox name: 24 above, 8 below. Role / Subheading in the library.',
  intro: 'An article introduction, 24 to the first paragraph. Role / Intro in the library.',
  body1: 'Article prose only, 60 to 70 characters a line, 16 between paragraphs. Role / Body 1 in the library.',
  body2: 'Supporting prose: cards, infobox values, captions of equipment, footers. The interface default. Role / Body 2 in the library.',
  control: 'Navigation, tabs, buttons, controls. Role / Control in the library.',
  label: 'Labels, metadata, captions, in sentence case. Role / Label in the library.',
  stat: 'A featured number, its label 4 below. Role / Stat in the library.',
  quote: 'A wiki pull quote, in sentence case. Role / Quote in the library.',
  display0: 'The number on the felt, 2% tracking.',
  display1: 'Screen and menu-button titles on the game.',
  display2: 'Mid labels, stat values, card titles on the game.',
  display3: 'Menu-button subtitles on the game. The floor: pixel never below 20px.',
};
// The ramp is read from tokens.type, so this page cannot drift from the source.
const RAMP = (Object.keys(tokens.type) as (keyof typeof tokens.type)[]).map((key) => {
  const r = tokens.type[key];
  return { key, family: faceOf(r.face), size: r.size[0], mobile: r.size[1], leading: r.leading[0], mobileLeading: r.leading[1], weight: r.weight, tracking: 'tracking' in r ? r.tracking : undefined, note: NOTES[key] };
});

export function Type() {
  return (
    <DocPage
      eyebrow="Foundations"
      title="Type"
      lead="NDG Sans for words, NDG Mono for numbers and specs, NDG Pixel for the game's chrome: the company's own faces. Every text is one role from tokens.type: reading in Book, supporting text in Regular, interface emphasis in Medium, primary emphasis in Semibold, data in the mono face. Sentence case everywhere."
      meta={<><Chip label="tokens.fonts" variant="outline" /><Chip label="tokens.type" variant="outline" /></>}
      sections={[
        {
          id: 'faces',
          title: 'Faces',
          content: (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, mb: 3 }}>
              {FACES.map((f) => (
                <BaseCard key={f.name}>
                  <Typography sx={{ fontFamily: f.family, fontSize: f.family === tokens.fonts.gaming ? 36 : 28, lineHeight: 1.2, mb: 1.5, overflowWrap: 'anywhere' }}>{f.sample}</Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'baseline' }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{f.name}</Typography>
                    <Typography sx={mono}>{f.token}</Typography>
                    <Typography variant="body2" sx={{ color: tokens.colors.text.secondary, textWrap: 'pretty' }}>{f.use}</Typography>
                  </Box>
                </BaseCard>
              ))}
              <Prose>Three more families are declared in tokens.fonts and loaded only by a page that sets text in them, so they are not shown here: fonts.comic and fonts.comicCompact (NDG Comic and NDG Comic Compact, the rounded lettering face for a live comic view, nothing lighter than Bold) and fonts.editorial (an alias with no face behind it; it falls to its serif stack). Nothing on the site uses them yet.</Prose>
            </Box>
          ),
        },
        {
          id: 'ramp',
          title: 'The ramp',
          content: (
            <>
              <Prose>Sizes in pixels, desktop first and the mobile pair at 600px and under; line heights are the second number. The UI face has no 700, so bold is Semibold 600. The Display tiers are the pixel face at 100 percent line height. The Figma library carries the same ramp under the same names, as Role text styles with a Role / Mobile group for the pairs (renamed from Heading 0 to 6 on September 30, 2026); each style's description names its token, its CSS variable and its MUI variant. Two more styles, Theme / h4 and Theme / h6, are MUI variants kept for existing call sites, and Mono / Label is the mono face at the label size. The code reads tokens.type. September 24, 2026.</Prose>
              <Box sx={{ display: 'flex', flexDirection: 'column', mb: 2 }}>
                {RAMP.map((r) => (
                  <Box key={r.key} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'minmax(0, 1fr) 220px' }, alignItems: 'baseline', gap: 2, py: 1.5, borderBottom: `1px solid ${tokens.colors.border}` }}>
                    <Typography sx={{ fontFamily: r.family, fontSize: r.size, fontWeight: r.weight, lineHeight: r.leading / r.size, letterSpacing: r.tracking, overflowWrap: 'anywhere' }}>{r.key}</Typography>
                    <Box>
                      <Typography sx={mono}>{r.size}/{r.leading} · {r.mobile !== r.size ? `${r.mobile}/${r.mobileLeading} mobile · ` : ''}{r.weight}</Typography>
                      <Typography variant="caption" sx={{ color: tokens.colors.text.secondary }}>{r.note}</Typography>
                    </Box>
                  </Box>
                ))}
              </Box>
            </>
          ),
        },
        {
          id: 'usage',
          title: 'Usage',
          content: (
            <Guidance pairs={[
              { do: 'Write in sentence case, including buttons, tabs and eyebrows.', dont: "Don't set labels in all caps. Nothing in the system shouts; a proper name that is written in capitals, HERO CORP, is a name, not a style." },
              { do: 'Set numbers, dice values and page citations in the mono face.', dont: "Don't use the mono face for a sentence." },
              { do: 'Use the pixel face for titles and the felt, at 20px and up.', dont: "Don't put the pixel face in body copy, a form or the company's site." },
            ]} />
          ),
        },
      ]}
    />
  );
}
