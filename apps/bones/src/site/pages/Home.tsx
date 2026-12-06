/**
 * Getting started: what BONES is, the three places to go next, the rules it
 * runs on and where it runs.
 */

import { Box, Typography } from '@mui/material';
import ArrowIcon from '@mui/icons-material/ArrowForwardSharp';
import OpenInNewIcon from '@mui/icons-material/OpenInNewSharp';
import { Link as RouterLink } from 'react-router-dom';
import { tokens } from '@neverdieguy/tokens';
import { BaseCard } from '@neverdieguy/ui';
import { Body, CardTitle, Eyebrow, SectionHeading } from '../docs/type';
import { INTRO, PRINCIPLES, RESOURCES, USED_BY } from '../content';
import { CAST } from '../art';
import { COMPONENTS, PATTERNS } from '../nav';

const START = [
  { title: 'Foundations', detail: 'Color, type, space and motion, read from the tokens package.', to: '/foundations/colour' },
  { title: 'Components', detail: `${COMPONENTS.length} exports of the ui package, rendered live with their props, and ${PATTERNS.length} pieces drawn in the app.`, to: '/components' },
  { title: 'Using the packages', detail: 'The two packages, the theme and the rule that keeps code and Figma agreeing.', to: '/use' },
];

const cardStack = { height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 1.5 } as const;

export function Home() {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
      <Box>
        <Eyebrow>Design system</Eyebrow>
        <Typography variant="h1" component="h1" sx={{ fontFamily: tokens.fonts.gaming, fontSize: { xs: '3rem', sm: '4.5rem' }, fontWeight: 400, letterSpacing: 0, lineHeight: 1 }}>
          BONES
        </Typography>
        <Body size="large" sx={{ mt: 2 }}>The Never Die Guy design system.</Body>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, maxWidth: '65ch', mt: 3 }}>
          {INTRO.map((p) => <Body key={p} size="large">{p}</Body>)}
        </Box>
        <Box component="ul" aria-label="Get BONES" sx={{ listStyle: 'none', m: 0, mt: 3, p: 0, display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
          {RESOURCES.filter((r) => r.href).map((r) => (
            <Box component="li" key={r.label}>
              <Box component="a" href={r.href ?? undefined} target={r.href?.startsWith('/') ? undefined : '_blank'} rel="noopener noreferrer" sx={{ display: 'inline-flex', alignItems: 'baseline', gap: 1, px: 1.5, py: 0.75, borderRadius: `${tokens.radius.md}px`, border: `1px solid ${tokens.colors.border}`, textDecoration: 'none', color: tokens.colors.text.primary, '&:hover': { bgcolor: tokens.colors.background.elevated } }}>
                <Typography component="span" sx={{ fontFamily: tokens.fonts.mono, fontSize: '0.8125rem' }}>{r.label}</Typography>
                <Typography component="span" sx={{ fontSize: '0.8125rem', color: tokens.colors.text.disabled }}>{r.detail}</Typography>
              </Box>
            </Box>
          ))}
        </Box>
      </Box>

      <Box component="section" aria-labelledby="cast">
        <SectionHeading id="cast">What it carries</SectionHeading>
        <Body sx={{ maxWidth: '65ch', mb: 3 }}>The comic's six travelers, in the creator's own line. Their portraits sit in the wiki's infoboxes and on its cards, and every surface here was built to hold drawings like these: black line on white, on a dark page.</Body>
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(3, minmax(0, 1fr))', md: 'repeat(6, minmax(0, 1fr))' }, gap: 2 }}>
          {CAST.map((d) => (
            <Box component="li" key={d.src}>
              <Box component="img" src={d.src} alt={d.alt} width={512} height={512} loading="lazy" sx={{ display: 'block', width: '100%', height: 'auto', aspectRatio: '1', bgcolor: '#ffffff', borderRadius: `${tokens.radius.lg}px` }} />
              <Typography sx={{ mt: 1, fontSize: '0.875rem', fontWeight: 500 }}>{d.name}</Typography>
            </Box>
          ))}
        </Box>
      </Box>

      <Box component="section" aria-labelledby="start">
        <SectionHeading id="start">Start here</SectionHeading>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' }, gap: 3 }}>
          {START.map((s) => (
            <Box key={s.to} component={RouterLink} to={s.to} sx={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
              <BaseCard hover sx={cardStack}>
                <CardTitle>{s.title}</CardTitle>
                <Body>{s.detail}</Body>
                <ArrowIcon aria-hidden sx={{ fontSize: 20, color: tokens.colors.text.disabled, mt: 'auto' }} />
              </BaseCard>
            </Box>
          ))}
        </Box>
      </Box>

      <Box component="section" aria-labelledby="principles">
        <SectionHeading id="principles">Three rules</SectionHeading>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' }, gap: 3 }}>
          {PRINCIPLES.map((p, i) => (
            <BaseCard key={p.title} sx={cardStack}>
              <Typography sx={{ fontFamily: tokens.fonts.mono, fontSize: '0.8125rem', color: tokens.colors.text.disabled }}>0{i + 1}</Typography>
              <CardTitle>{p.title}</CardTitle>
              <Body>{p.detail}</Body>
            </BaseCard>
          ))}
        </Box>
      </Box>

      <Box component="section" aria-labelledby="used-by">
        <SectionHeading id="used-by">Where it runs</SectionHeading>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }, gap: 3 }}>
          {USED_BY.map((u) => (
            <BaseCard key={u.name} sx={cardStack}>
              <CardTitle>{u.name}</CardTitle>
              <Body>{u.detail}</Body>
              <Box component="a" href={u.href} target="_blank" rel="noopener noreferrer" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, mt: 'auto', fontSize: '0.875rem', fontWeight: 500, color: tokens.colors.info, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>
                Open
                <OpenInNewIcon aria-hidden sx={{ fontSize: '0.875rem' }} />
              </Box>
            </BaseCard>
          ))}
        </Box>
      </Box>
    </Box>
  );
}
