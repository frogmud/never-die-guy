/**
 * Spacing, radius and the layout breakpoints.
 */

import { Box, Typography } from '@mui/material';
import { tokens } from '@neverdieguy/tokens';
import { Chip } from '@neverdieguy/ui';
import { DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';

const mono = { fontFamily: tokens.fonts.mono, fontSize: '0.8125rem', color: tokens.colors.text.secondary } as const;

const BREAKPOINTS = [
  { name: 'Mobile', width: 400, note: 'One column. The sidebar is a drawer; the cabinet fills the width.' },
  { name: 'Tablet', width: 768, note: 'Two columns where a page has a side panel.' },
  { name: 'Desktop', width: 1200, note: 'The nav rail, the stage and the side panel. Layouts are built here with fill widths.' },
  { name: 'Wide', width: 1536, note: 'The same layout with more air; nothing new appears.' },
];

export function Space() {
  return (
    <DocPage
      eyebrow="Foundations"
      title="Space"
      lead="A ten-step spacing scale on a four-pixel grid, a radius ramp on a three-pixel grid with a pill, and four breakpoints. A gap has one owner, the block that follows; the larger gap sits above a heading and the smaller one attaches it to the text beneath."
      meta={<><Chip label="tokens.space" variant="outline" /><Chip label="tokens.radius" variant="outline" /></>}
      sections={[
        {
          id: 'spacing',
          title: 'Spacing',
          content: (
            <>
              <Prose>The contract, September 24, 2026: a section heading sits 40 above and 12 below (24 and 8 for a subsection), paragraphs 16 apart in reading copy and 12 in supporting copy, a figure 24 from prose with its caption 8 under the image, a stat's label 4 under its value. Containers: the page gutter is 32 on desktop and 20 on phones, the main content 40 and 24 at top and bottom, a card 24, a compact panel 20. First children carry no top margin and last children no bottom margin; the container's padding supplies the edges. The older six-step tokens.spacing stays for the components that read it.</Prose>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mb: 2 }}>
                {Object.entries(tokens.space).map(([k, v]) => (
                  <Box key={k} sx={{ display: 'grid', gridTemplateColumns: '48px 1fr', alignItems: 'center', gap: 2 }}>
                    <Typography sx={mono}>{k}</Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Box aria-hidden sx={{ width: v, height: 16, bgcolor: tokens.colors.info, borderRadius: `${tokens.radius.sm}px`, flexShrink: 0 }} />
                      <Typography sx={mono}>{v}px</Typography>
                    </Box>
                  </Box>
                ))}
              </Box>
            </>
          ),
        },
        {
          id: 'radius',
          title: 'Radius',
          content: (
            <>
              <Prose>The three-pixel ramp, 3, 6, 9 and 12 (restored September 30, 2026): small for checkboxes and small marks, medium for buttons, fields, menu items and rows, large for cards, extra large for dialogs, tables, stat cards and the menu button. The pill is for chips, badges, switches, progress bars and round icon buttons. In the apps the MUI shape unit is medium, so an sx radius of 1, 1.5 or 2 lands on 6, 9 or 12. Figma binds the same values as radius/sm to radius/full.</Prose>
              <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap', mb: 2 }}>
                {Object.entries(tokens.radius).map(([k, v]) => (
                  <Box key={k} sx={{ textAlign: 'center' }}>
                    <Box aria-hidden sx={{ width: 72, height: 72, bgcolor: tokens.colors.background.elevated, border: `1px solid ${tokens.colors.border}`, borderRadius: `${Math.min(v, 36)}px`, mb: 1 }} />
                    <Typography sx={mono}>{k} · {v === 9999 ? 'pill' : `${v}px`}</Typography>
                  </Box>
                ))}
              </Box>
            </>
          ),
        },
        {
          id: 'breakpoints',
          title: 'Breakpoints',
          content: (
            <>
              <Prose>Every screen is designed as a pair, desktop at 1200 and mobile at 400, with fill layouts so 1200 carries to 1536 unchanged.</Prose>
              <Box sx={{ display: 'flex', flexDirection: 'column', mb: 2 }}>
                {BREAKPOINTS.map((b) => (
                  <Box key={b.name} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '120px 80px 1fr' }, gap: 1.5, py: 1.5, borderBottom: `1px solid ${tokens.colors.border}` }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{b.name}</Typography>
                    <Typography sx={mono}>{b.width}px</Typography>
                    <Typography variant="body2" sx={{ color: tokens.colors.text.secondary }}>{b.note}</Typography>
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
              { do: 'Pick a step from the scale for every gap and padding.', dont: "Don't use odd values like 10 or 18 to nudge something into place." },
              { do: 'Round a card with large, a control with medium, a chip or badge with the pill.', dont: "Don't round a card to a pill or a button to a square." },
            ]} />
          ),
        },
      ]}
    />
  );
}
