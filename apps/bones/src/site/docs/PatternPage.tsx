/**
 * The page of a piece that is drawn in the app and has no export in the ui
 * package: its Figma pictures, its rules and where its code is. No playground
 * and no props table, because there is nothing here to import; the page says
 * so at the top, so nobody goes looking in the package.
 */

import { Box, Typography } from '@mui/material';
import { tokens } from '@neverdieguy/tokens';
import { Chip, Link, StatusBanner } from '@neverdieguy/ui';
import { FIGMA_LIBRARY, REPOSITORY } from '../content';
import { PATTERNS } from '../nav';
import { PATTERN_DETAILS, type PatternPicture } from '../patterns';
import { DocPage } from './DocPage';
import { Body, mono } from './type';

function Picture({ picture }: { picture: PatternPicture }) {
  return (
    <Box component="figure" sx={{ m: 0, mb: 3 }}>
      <Box sx={{ p: { xs: 1.5, sm: 3 }, borderRadius: `${tokens.radius.lg}px`, border: `1px solid ${tokens.colors.border}`, bgcolor: tokens.colors.background.default, display: 'flex', justifyContent: 'center', overflowX: 'auto' }}>
        <Box component="img" src={picture.src} alt={picture.alt} width={picture.width} height={picture.height} loading="lazy" sx={{ display: 'block', maxWidth: '100%', height: 'auto' }} />
      </Box>
      <Typography component="figcaption" sx={{ ...mono, fontSize: '0.75rem', color: tokens.colors.text.disabled, mt: 1 }}>{picture.caption}</Typography>
    </Box>
  );
}

export function PatternPage({ slug }: { slug: string }) {
  const entry = PATTERNS.find((p) => p.slug === slug);
  const detail = PATTERN_DETAILS[slug];
  if (!entry || !detail) throw new Error(`No pattern registered as ${slug}`);
  return (
    <DocPage
      eyebrow={entry.group}
      title={entry.name}
      lead={detail.lead}
      meta={
        <>
          <Chip label="In the app" variant="outline" />
          <Chip label={entry.group} variant="outline" />
          <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', fontSize: '0.875rem', color: tokens.colors.text.secondary }}>
            {FIGMA_LIBRARY ? <Link href={FIGMA_LIBRARY}>{entry.figma} in the Figma library</Link> : <>{entry.figma} in the Figma library</>}
          </Box>
        </>
      }
      sections={[
        {
          id: 'in-figma',
          title: 'In Figma',
          content: (
            <>
              <Box sx={{ mb: 3, maxWidth: '65ch' }}>
                <StatusBanner variant="info">This piece is part of the BONES library but not of @neverdieguy/ui. It is drawn in the app, so these are pictures of the Figma component, not live code.</StatusBanner>
              </Box>
              {detail.pictures.map((p) => <Picture key={p.src} picture={p} />)}
            </>
          ),
        },
        {
          id: 'rules',
          title: 'Rules',
          content: (
            <Box component="ul" sx={{ m: 0, pl: 2.5, display: 'flex', flexDirection: 'column', gap: 1, maxWidth: '65ch' }}>
              {detail.rules.map((r) => <Box component="li" key={r}><Body>{r}</Body></Box>)}
            </Box>
          ),
        },
        {
          id: 'code',
          title: 'Where the code is',
          content: (
            <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {detail.code.map((c) => (
                <Box component="li" key={c.file + c.name} sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 1.5 }}>
                  <Typography component="span" sx={{ fontWeight: 600, fontSize: { xs: '0.9375rem', sm: '1rem' } }}>{c.name}</Typography>
                  <Typography component="span" sx={{ ...mono, overflowWrap: 'anywhere' }}>
                    <Link href={`${REPOSITORY}/blob/main/${c.file}`}>{c.file}</Link>
                  </Typography>
                </Box>
              ))}
            </Box>
          ),
        },
      ]}
    />
  );
}
