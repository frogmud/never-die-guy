import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Link, Typography } from '@mui/material';
import { SupportMeta, SupportPage, SupportSection } from '../../components/SupportPage';
import { PAGE_TITLES, usePageTitle } from '../../data/page-titles';
import { ERAS, MAKING_BYLINE, MAKING_INTRO, type Figure, type Post, type Run } from '../../data/making-never-die-guy';
import { hostedArt, hostedArtFor } from '../../../../../content/wiki/hosted-art';
import { tokens } from '../../theme';
import { type } from '../../styles/type';
import { WikiLightbox, type LightboxItem } from '../wiki/comic/WikiLightbox';
import { resolveArt } from '../wiki/comic/lightbox-step';

/**
 * Making Never Die Guy: the creator's dev blog (November 22, 2026), after
 * LocalThunk's Balatro timeline. Newest first under three headings (2026,
 * 2025, Before this build), on the support pages' reading column. The words
 * are `data/making-never-die-guy.ts`.
 *
 * A picture opens in the wiki's lightbox, as on Before Never Die Guy: every
 * picture on the page is one set in reading order, and `?art=<key>` names the
 * open one. A reader slot that the manifest does not list is left out, never
 * drawn empty.
 */
type Shown = LightboxItem & { width: number; height: number };

function shown(figure: Figure): Shown | null {
  if (figure.kind === 'before') {
    return {
      key: figure.id,
      image: `/assets/before/${figure.id}.jpg`,
      thumbnail: `/assets/before/thumbs/${figure.id}.jpg`,
      caption: figure.caption,
      alt: figure.alt,
      width: figure.width,
      height: figure.height,
    };
  }
  const entry = hostedArt.slots[figure.slot];
  const image = hostedArtFor(figure.slot);
  const thumbnail = hostedArtFor(figure.slot, true);
  if (!entry || !image || !thumbnail) return null;
  return { key: figure.slot.replace(':', '-'), image, thumbnail, caption: figure.caption, alt: figure.alt, width: entry.width, height: entry.height };
}

/** Each post's pictures, resolved once, and the lightbox's set in page order. */
const FIGURES = new Map<string, Shown[]>(ERAS.flatMap(era => era.posts.map(post => [post.id, (post.figures ?? []).map(shown).filter((f): f is Shown => f !== null)] as const)));
const ITEMS: LightboxItem[] = ERAS.flatMap(era => era.posts.flatMap(post => FIGURES.get(post.id) ?? []));
const KEYS = ITEMS.map(item => item.key);

function RunText({ run }: { run: Run }) {
  if (typeof run === 'string') return <>{run}</>;
  if ('to' in run) return <Link component={RouterLink} to={run.to}>{run.text}</Link>;
  return <Link href={run.href} target="_blank" rel="noopener noreferrer">{run.text}</Link>;
}

function Picture({ item, onOpen }: { item: Shown; onOpen: (key: string) => void }) {
  return (
    <Box component="figure" sx={{ m: 0, minWidth: 0 }}>
      <Box
        component="button"
        type="button"
        onClick={() => onOpen(item.key)}
        aria-label={`View ${item.caption}`}
        sx={{ display: 'block', width: '100%', p: 0, border: 0, background: 'none', font: 'inherit', cursor: 'zoom-in' }}
      >
        <Box
          component="img"
          src={item.image}
          alt={item.alt ?? item.caption}
          width={item.width}
          height={item.height}
          loading="lazy"
          decoding="async"
          sx={{ display: 'block', width: '100%', height: 'auto', bgcolor: tokens.colors.background.paper }}
        />
      </Box>
      <Typography component="figcaption" sx={{ ...type.label, mt: 1, color: tokens.colors.text.secondary }}>
        {item.caption}
      </Typography>
    </Box>
  );
}

function PostBlock({ post, onOpen }: { post: Post; onOpen: (key: string) => void }) {
  const figures = FIGURES.get(post.id) ?? [];
  const headingId = `making-${post.id}`;
  return (
    <Box component="section" aria-labelledby={headingId} sx={{ mt: { xs: 4, sm: 5 }, '&:first-of-type': { mt: 2 }, scrollMarginTop: 72 }}>
      <Typography id={headingId} variant="h3" sx={{ ...type.subheading, color: tokens.colors.text.primary, m: 0 }}>
        {post.title}
      </Typography>
      <Typography component="p" sx={{ '&&': { ...type.label, color: tokens.colors.text.disabled, mt: 0.5, mb: 1.5 } }}>
        {post.date}
      </Typography>
      {post.paragraphs.map((runs, i) => (
        <Typography key={i} component="p">
          {runs.map((run, j) => <RunText key={j} run={run} />)}
        </Typography>
      ))}
      {post.link && (
        <Typography component="p">
          <Link href={post.link.href} target="_blank" rel="noopener noreferrer">{post.link.text}</Link>
        </Typography>
      )}
      {figures.length > 0 && (
        <Box
          sx={{
            display: 'grid',
            // Two pictures sit side by side, like pages together; one is the column's width, capped so a tall page fits a screen.
            gridTemplateColumns: { xs: '1fr', sm: figures.length > 1 ? 'repeat(2, minmax(0, 1fr))' : 'minmax(0, 360px)' },
            alignItems: 'start',
            gap: { xs: 3, sm: 2 },
            mt: 3,
          }}
        >
          {figures.map(item => <Picture key={item.key} item={item} onOpen={onOpen} />)}
        </Box>
      )}
    </Box>
  );
}

export function MakingNeverDieGuy() {
  usePageTitle(PAGE_TITLES.making);
  // As on Before Never Die Guy: a shared link names its picture, and the open one is written back.
  const [lightbox, setLightbox] = useState<number | null>(() => resolveArt(new URLSearchParams(window.location.search).get('art'), KEYS));
  useEffect(() => {
    const url = new URL(window.location.href);
    if (lightbox === null) { if (!url.searchParams.has('art')) return; url.searchParams.delete('art'); }
    else url.searchParams.set('art', KEYS[lightbox]);
    window.history.replaceState(window.history.state, '', url.toString());
  }, [lightbox]);
  const open = (key: string) => setLightbox(KEYS.indexOf(key));
  return (
    <SupportPage title="Making Never Die Guy" intro={MAKING_INTRO}>
      <SupportMeta>{MAKING_BYLINE}</SupportMeta>
      <Box component="nav" aria-label="Years" sx={{ ...type.label, display: 'flex', flexWrap: 'wrap', columnGap: 2, rowGap: 1 }}>
        {ERAS.map(era => <Link key={era.id} href={`#${era.id}`}>{era.title}</Link>)}
      </Box>
      {ERAS.map(era => (
        <SupportSection key={era.id} id={era.id} title={era.title}>
          {era.posts.map(post => <PostBlock key={post.id} post={post} onOpen={open} />)}
        </SupportSection>
      ))}
      <WikiLightbox items={ITEMS} index={lightbox} onClose={() => setLightbox(null)} onChange={setLightbox} title="Making Never Die Guy" stripLabel="Every picture on this page" />
    </SupportPage>
  );
}
