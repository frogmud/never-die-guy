/**
 * The registry as cards, grouped and ordered the way the index of the Figma
 * file is. An export of @neverdieguy/ui shows its live preview; a piece drawn
 * in the app shows its Figma picture and says where it lives. The rows of the
 * Figma index with no page here are listed at the foot, with the reason.
 */

import { Box, Typography } from '@mui/material';
import ArrowIcon from '@mui/icons-material/ArrowForwardSharp';
import { Link as RouterLink } from 'react-router-dom';
import { tokens } from '@neverdieguy/tokens';
import { BaseCard, Chip } from '@neverdieguy/ui';
import { DocPage, Prose } from '../../docs/DocPage';
import { Body } from '../../docs/type';
import { COMPONENTS, COMPONENT_GROUPS, FIGMA_ONLY, PATTERNS, REGISTRY, componentPath, type ComponentEntry } from '../../nav';
import { PATTERN_DETAILS } from '../../patterns';
import { PREVIEWS } from './previews';

const GROUP_NOTES: Record<string, string> = {
  Input: 'Things you press and things you fill in.',
  'Surfaces and layout': 'Things other things sit on, and the frame around a screen.',
  Navigation: 'Things that take you somewhere or list what is there.',
  'Data display': 'Things that show a value, a state, a rank or a source.',
  Play: 'The dice table. Game-only pieces, with game-only colors.',
};

function Stage({ entry }: { entry: ComponentEntry }) {
  const stage = { minHeight: 132, p: 2.5, mb: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 1.5, borderRadius: `${tokens.radius.lg}px`, bgcolor: tokens.colors.background.default, overflow: 'hidden' } as const;
  if (entry.source === 'package') return <Box sx={stage}>{PREVIEWS[entry.slug]}</Box>;
  // Its first picture that is wider than tall (a tall one, the nav rail, would be a sliver), never
  // enlarged and never squeezed to the card's width: a long strip of variants keeps its scale and
  // runs off the right edge, so the first variant stays readable on a phone.
  const pictures = PATTERN_DETAILS[entry.slug].pictures;
  const picture = pictures.find((p) => p.width >= p.height) ?? pictures[0];
  const strip = picture.width / picture.height > 3;
  return (
    <Box sx={{ ...stage, height: 132, p: 1.5, flexWrap: 'nowrap', justifyContent: strip ? 'flex-start' : 'center' }}>
      <Box component="img" src={picture.src} alt="" width={picture.width} height={picture.height} loading="lazy" sx={{ display: 'block', flexShrink: 0, width: 'auto', height: 'auto', maxWidth: 'none', maxHeight: '100%' }} />
    </Box>
  );
}

export function Overview() {
  return (
    <DocPage
      eyebrow="Components"
      title="Components"
      lead={`${REGISTRY.length} entries, in the groups and the order of the BONES Figma library. ${COMPONENTS.length} are exports of the ui package, rendered here from the package itself and mapped to their Figma components by Code Connect. ${PATTERNS.length} are drawn in the app and shown as their Figma pictures.`}
      meta={<><Chip label={`${COMPONENTS.length} in @neverdieguy/ui`} variant="outline" /><Chip label={`${PATTERNS.length} in the app`} variant="outline" /></>}
      sections={[
        ...COMPONENT_GROUPS.map((group) => ({
          id: group.toLowerCase().replace(/\s+/g, '-'),
          title: group,
          content: (
            <>
              <Prose>{GROUP_NOTES[group]}</Prose>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' }, gap: 3 }}>
                {REGISTRY.filter((c) => c.group === group).map((c) => (
                  <Box key={c.slug} id={c.slug} component={RouterLink} to={componentPath(c)} sx={{ display: 'block', textDecoration: 'none', color: 'inherit', scrollMarginTop: 80 }}>
                    <BaseCard hover padding={2} sx={{ height: '100%' }}>
                      <Stage entry={c} />
                      <Typography component="h3" sx={{ fontSize: '1.1875rem', fontWeight: 600, lineHeight: 1.35, mb: 0.75, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                        {c.name}
                        <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
                          {c.source === 'app' && <Typography component="span" variant="caption" sx={{ color: tokens.colors.text.disabled, fontWeight: 400 }}>In the app</Typography>}
                          <ArrowIcon aria-hidden sx={{ fontSize: 18, color: tokens.colors.text.disabled }} />
                        </Box>
                      </Typography>
                      <Typography sx={{ fontSize: { xs: '0.9375rem', sm: '1rem' }, lineHeight: 1.65, color: tokens.colors.text.secondary }}>{c.summary}</Typography>
                    </BaseCard>
                  </Box>
                ))}
              </Box>
            </>
          ),
        })),
        {
          id: 'figma-only',
          title: 'In the Figma file only',
          content: (
            <>
              <Prose>The library's index lists these too. They have no page here, each for a reason.</Prose>
              <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', flexDirection: 'column', gap: 1.5, maxWidth: '65ch' }}>
                {FIGMA_ONLY.map((f) => (
                  <Box component="li" key={f.name}>
                    <Typography component="span" sx={{ fontWeight: 600, fontSize: { xs: '0.9375rem', sm: '1rem' } }}>{f.name}. </Typography>
                    <Body sx={{ display: 'inline' }}>{f.why}</Body>
                  </Box>
                ))}
              </Box>
            </>
          ),
        },
      ]}
    />
  );
}
