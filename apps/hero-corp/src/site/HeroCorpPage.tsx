import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Box, Container, Typography } from '@mui/material';
import { tokens } from '@neverdieguy/tokens';
import { HeroCorpShell } from './HeroCorpShell';
import { ImageSlot } from './ImageSlot';
import { useHeroCorpTheme } from './palette';
import {
  BodyText,
  CardTitle,
  CorporateCard,
  Eyebrow,
  Grid,
  NoteText,
  SectionHeading,
  roleSx,
} from './primitives';
import { EnquiryForm, LocationsMap, ShowSchedule } from './interactive';
import { company } from './content';
import { pagesByPath, sectionForPath, type CorporatePage, type PageBlock } from './siteMap';

/**
 * Renderer for every corporate page other than the home.
 *
 * The pages are data, not components: `siteMap.ts` holds their content and this
 * file decides how a block looks. That is what keeps a sprawling corporate
 * structure cheap to extend, and it means a new page is an entry in a list
 * rather than a new file to style.
 */

/** Blocks that are layout rather than reading, and take the full container. */
const WIDE_BLOCKS = new Set<PageBlock['kind']>([
  'cards',
  'image',
  'imageRow',
  'form',
  'map',
  'schedule',
]);

function Block({ block }: { block: PageBlock }) {
  switch (block.kind) {
    case 'paragraph':
      return <BodyText size="large">{block.text}</BodyText>;

    case 'heading':
      return (
        <Box sx={{ pt: 2 }}>
          <SectionHeading>{block.text}</SectionHeading>
        </Box>
      );

    case 'note':
      return <NoteText>{block.text}</NoteText>;

    case 'list':
      return <BulletList items={block.items} />;

    case 'cards': {
      // One row wherever the count allows it. The old rule was "two items go
      // 2-up, everything else 3-up", which left the four values as a row of
      // three and one stranded card underneath.
      const columns = block.items.length === 4 ? 4 : block.items.length % 3 === 0 ? 3 : 2;
      // Five cards two across stranded the last one the same way. The first
      // card takes the whole row instead, so the rest pair off under it.
      const leads = columns === 2 && block.items.length > 2 && block.items.length % 2 === 1;
      return (
        <Grid columns={columns} gap={4}>
          {block.items.map((item, index) => {
            const wide = leads && index === 0;
            const words = (
              <>
                <CardTitle>{item.title}</CardTitle>
                <BodyText>{item.body}</BodyText>
              </>
            );
            return (
              <Box key={item.title} sx={{ minWidth: 0, gridColumn: wide ? { md: '1 / -1' } : undefined }}>
                <CorporateCard>
                  {item.image && wide ? (
                    // Across the row the photograph sits beside the words, at the
                    // width of a card under it, so it is no taller than they are.
                    <Box
                      sx={{
                        width: '100%',
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' },
                        columnGap: 4,
                        rowGap: 1.5,
                        alignItems: 'center',
                      }}
                    >
                      <ImageSlot spec={item.image} />
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>{words}</Box>
                    </Box>
                  ) : (
                    <>
                      {item.image && (
                        <Box sx={{ width: '100%' }}>
                          <ImageSlot spec={item.image} />
                        </Box>
                      )}
                      {words}
                    </>
                  )}
                </CorporateCard>
              </Box>
            );
          })}
        </Grid>
      );
    }

    case 'image':
      return <ImageSlot spec={block.spec} />;

    case 'imageRow':
      return (
        <Grid columns={2}>
          {block.specs.map((spec) => (
            <ImageSlot key={spec.id} spec={spec} />
          ))}
        </Grid>
      );

    case 'timeline':
      return <Timeline entries={block.entries} />;

    case 'form':
      // Width comes from wherever it is placed. On contact that is the right
      // half of the split header, which is what keeps it off full width.
      return <EnquiryForm />;

    case 'map':
      return <LocationsMap />;

    case 'schedule':
      return <ShowSchedule />;
  }
}

/**
 * Company history, as a dated list.
 *
 * An ordered list rather than a stack of divs, because that is what it is: the
 * order carries the meaning, and a screen reader should say so. The rule and
 * markers are drawn on the list items themselves, so nothing decorative is in
 * the document for a reader to wade through.
 */
function Timeline({
  entries,
}: {
  entries: { year: string; title: string; body: string }[];
}) {
  const { palette } = useHeroCorpTheme();

  return (
    <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {entries.map((entry, index) => (
        <Box
          component="li"
          key={entry.year}
          sx={{
            position: 'relative',
            pl: { xs: 3, sm: 4 },
            pb: index === entries.length - 1 ? 0 : 5,
            // The rule joins one marker to the next, so it stops at the last
            // entry instead of trailing into whatever follows.
            '&::before': {
              content: '""',
              position: 'absolute',
              left: 4,
              top: 12,
              bottom: 0,
              width: '1px',
              backgroundColor: palette.border,
              display: index === entries.length - 1 ? 'none' : 'block',
            },
            '&::after': {
              content: '""',
              position: 'absolute',
              left: 0,
              top: 8,
              width: 9,
              height: 9,
              borderRadius: '50%',
              backgroundColor: palette.textPrimary,
            },
          }}
        >
          <Typography
            component="p"
            sx={{
              fontFamily: tokens.fonts.mono,
              fontSize: '0.8125rem',
              letterSpacing: '0.08em',
              color: palette.textMuted,
              mb: 0.75,
            }}
          >
            {entry.year}
          </Typography>
          <CardTitle>{entry.title}</CardTitle>
          <Box sx={{ mt: 1, maxWidth: 640 }}>
            <BodyText>{entry.body}</BodyText>
          </Box>
        </Box>
      ))}
    </Box>
  );
}

function BulletList({ items }: { items: string[] }) {
  const { palette } = useHeroCorpTheme();
  return (
    <Box component="ul" sx={{ m: 0, pl: 3, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
      {items.map((item) => (
        <Typography
          component="li"
          key={item}
          sx={{
            fontFamily: tokens.fonts.primary,
            fontSize: { xs: '1.0625rem', sm: '1.1875rem' },
            lineHeight: 1.7,
            color: palette.textSecondary,
            '&::marker': { color: palette.textMuted },
          }}
        >
          {item}
        </Typography>
      ))}
    </Box>
  );
}

function PageBody({ page }: { page: CorporatePage }) {
  const { palette } = useHeroCorpTheme();
  const section = sectionForPath(page.path);

  return (
    <Box sx={{ py: { xs: 5, md: 9 } }}>
      <Container maxWidth="lg">
        {/*
          With an aside the top of the page is two equal columns, header beside
          panel. Without one it stays a single column at a reading measure.
          `alignItems: start` keeps the header at the top rather than centring
          it against a much taller panel.
        */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: page.aside
              ? { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' }
              : '1fr',
            gap: { xs: 4, md: 6 },
            alignItems: 'start',
            mb: { xs: 4, md: 7 },
          }}
        >
          <Box sx={{ maxWidth: 760 }}>
            {section && <Eyebrow>{section.label}</Eyebrow>}
            <Typography
              component="h1"
              sx={{
                fontFamily: tokens.fonts.primary,
                ...roleSx(tokens.type.pageTitle),
                color: palette.textPrimary,
                mb: 2,
              }}
            >
              {page.title}
            </Typography>
            <Typography
              sx={{
                fontFamily: tokens.fonts.primary,
                fontSize: { xs: '1.0625rem', md: '1.375rem' },
                lineHeight: 1.6,
                color: palette.textSecondary,
              }}
            >
              {page.lead}
            </Typography>

            {page.intro && (
              <Box sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                {page.intro.map((block, index) => (
                  <Block key={`intro-${block.kind}-${index}`} block={block} />
                ))}
              </Box>
            )}
          </Box>

          {page.aside && <Block block={page.aside} />}
        </Box>

        {/*
          Prose keeps a reading measure; cards, photographs, and the interactive
          panels take the whole container, which is what the design shows and
          what four cards across needs to stay legible.
        */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5 }}>
          {page.blocks.map((block, index) => (
            <Box
              key={`${block.kind}-${index}`}
              sx={{ maxWidth: WIDE_BLOCKS.has(block.kind) ? '100%' : 900 }}
            >
              <Block block={block} />
            </Box>
          ))}
        </Box>
      </Container>
    </Box>
  );
}

/** Corporate 404. Stays inside the corporate shell rather than falling through
 *  to the app's NotFound, which carries NDG navigation. */
function PageNotFound() {
  return (
    <Box sx={{ py: { xs: 8, md: 12 } }}>
      <Container maxWidth="lg">
        <Box sx={{ maxWidth: 640 }}>
          <Eyebrow>Page not found</Eyebrow>
          <SectionHeading>This page is not available</SectionHeading>
          <BodyText size="large">
            The page you requested is not part of the company site. Use the navigation above.
          </BodyText>
        </Box>
      </Container>
    </Box>
  );
}

export function HeroCorpPage() {
  const params = useParams();
  const path = params['*'] ?? '';
  const page = pagesByPath.get(path);

  // Same title handling as the home route. index.html already titles the
  // document HERO CORP, so this only sets the per-page title and restores it.
  useEffect(() => {
    const previousTitle = document.title;
    document.title = page ? `${page.title} · ${company.name}` : company.name;
    return () => {
      document.title = previousTitle;
    };
  }, [page]);

  // Landing on a deep page should start at the top, not wherever the previous
  // page was scrolled to.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [path]);

  return <HeroCorpShell>{page ? <PageBody page={page} /> : <PageNotFound />}</HeroCorpShell>;
}
