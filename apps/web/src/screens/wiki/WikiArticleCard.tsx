/**
 * The Diepedia article card: artwork over name over category. Shared by the
 * index grid and the Keep reading section at the end of every article, so the
 * two never drift apart.
 *
 * NEVER DIE GUY
 */

import { useEffect, useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Paper, Skeleton, Typography } from '@mui/material';
import type { Article } from '../../../../../content/wiki/types';
import { tokens } from '../../theme';
import { groups, listName } from './comic/groups';
import { Chip } from '@neverdieguy/ui';

/**
 * Card sizing, small to large. The index maps its zoom steps onto these; the
 * article footer uses the middle one. The artwork takes the card's full width,
 * so it grows with the card on its own.
 */
export const CARD_SIZES = [
  { padding: 1.5, name: '0.75rem', meta: '0.65rem' },
  { padding: 2.5, name: '0.9rem', meta: '0.75rem' },
  { padding: 3.5, name: '1.05rem', meta: '0.85rem' },
] as const;
export type CardSize = (typeof CARD_SIZES)[number];

/** Issue number or initials, shown when no portrait is assigned. */
export function placeholderLabel(a: Article): string {
  if (a.issue) return String(a.issue).padStart(2, '0');
  return a.name.split(' ').map((w) => w[0]).slice(0, 3).join('');
}

/** True once the browser has the file decoded, however it got there. */
const settled = (img: HTMLImageElement | null) => Boolean(img && img.complete && img.naturalWidth > 0);

/**
 * Portrait cell. Holds a skeleton until the image decodes, so rows never jump.
 *
 * A thumbnail the browser already holds (the walk back from an article, a
 * card the hover preview warmed) can fire its load event before the effect
 * that resets the flag runs, which left the picture at zero opacity over the
 * skeleton for good: the grey squares on a phone after sort, open, back
 * (creator, September 27, 2026). The effect asks the element itself, the way
 * WikiImage does, and a file that fails shows the initials instead.
 *
 * A fixed square by default, which is what the table rows want. `fluid`
 * instead takes the full width of its container at a 4:3 frame, for the
 * cards. Subject thumbnails are cropped to 4:3 by `prepare-subject-art.mjs`,
 * so they fill it exactly. The art that does not - character headshots are
 * square, issue covers are portrait - keeps `contain` and letterboxes rather
 * than being cropped through a face or a cover.
 */
export function WikiArtworkCell({
  src,
  alt,
  fallback,
  size = 48,
  fluid = false,
}: {
  src?: string;
  alt: string;
  fallback: string;
  size?: number;
  fluid?: boolean;
}) {
  const img = useRef<HTMLImageElement>(null);
  // The source that failed, so an error that fires before the effect (a cached
  // 404) is not reset to loading, which would hold the skeleton for good.
  const failed = useRef<string | undefined>(undefined);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  // The img is keyed on its source, so a new file mounts a new element and
  // this effect reads that element, never the old one.
  useEffect(() => setState(settled(img.current) ? 'ready' : failed.current === src ? 'error' : 'loading'), [src]);
  const loaded = state === 'ready';

  const frame = fluid
    ? { width: '100%', aspectRatio: '4 / 3' }
    : { width: size, height: size };

  if (!src || state === 'error') {
    return (
      <Box
        sx={{
          ...frame,
          display: 'grid',
          placeItems: 'center',
          borderRadius: 0.5,
          bgcolor: tokens.colors.background.elevated,
          color: tokens.colors.text.disabled,
          fontFamily: tokens.fonts.mono,
          fontSize: fluid ? 20 : 13,
        }}
      >
        {fallback}
      </Box>
    );
  }

  return (
    <Box sx={{ ...frame, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {state === 'loading' && (
        <Skeleton
          variant="rectangular"
          sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', bgcolor: tokens.colors.background.elevated, borderRadius: 0.5 }}
        />
      )}
      <Box
        key={src}
        ref={img}
        component="img"
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={() => setState('ready')}
        onError={() => { failed.current = src; setState('error'); }}
        sx={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          borderRadius: 0.5,
          opacity: loaded ? 1 : 0,
          transition: 'opacity 120ms ease-out',
        }}
      />
    </Box>
  );
}

export function WikiArticleCard({
  article: a,
  portrait,
  size = CARD_SIZES[1],
  showCategory = true,
}: {
  article: Article;
  portrait?: string;
  size?: CardSize;
  /** Off when the surrounding view already names the category; an issue guide still shows its number. */
  showCategory?: boolean;
}) {
  const issueLabel = a.category === 'issues' && a.issue ? `Issue ${a.issue}` : undefined;
  const chip = issueLabel ?? (showCategory ? groups[a.category] || a.category : undefined);
  return <WikiCard to={a.route} art={portrait} fallback={placeholderLabel(a)} name={listName(a)} chip={chip} size={size} />;
}

/**
 * A bookmarked comic page as a card, for the Saved tab, where the pages sit
 * in the grid with the saved articles (creator, November 21, 2026): the
 * spread's own thumbnail, its page numbers for a name, its issue under them.
 */
export function WikiPageCard({ to, state, art, fallback, name, issue, size = CARD_SIZES[1] }: {
  to: string;
  /** The router state the reader arrives with. */
  state?: unknown;
  art?: string;
  fallback: string;
  name: string;
  issue?: string;
  size?: CardSize;
}) {
  return <WikiCard to={to} state={state} art={art} fallback={fallback} name={name} note={issue} chip={PAGE_CHIP} size={size} />;
}

/** What a bookmarked page is called beside the articles' categories. */
export const PAGE_CHIP = 'Comic page';

function WikiCard({ to, state, art, fallback, name, note, chip, size }: {
  to: string;
  state?: unknown;
  art?: string;
  fallback: string;
  name: string;
  /** A quiet line under the name. */
  note?: string;
  chip?: string;
  size: CardSize;
}) {
  return (
    <Paper
      component={RouterLink}
      to={to}
      state={state}
      elevation={0}
      className="wiki-card"
      sx={{
        p: size.padding,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        cursor: 'pointer',
        textDecoration: 'none',
        color: 'inherit',
        bgcolor: tokens.colors.background.paper,
        // A hairline, the same one the infobox and the index chrome carry:
        // paper on the page background alone read as unbounded (creator,
        // September 25). Neutral, never a coloured rule.
        border: `1px solid ${tokens.colors.border}`,
        boxShadow: '0px 3px 1px 0px rgba(0,0,0,0.5)',
        borderRadius: '20px',
        textAlign: 'center',
        // The fill changes at once, with no fade (quiet interaction states).
        '&:hover': { bgcolor: tokens.colors.background.elevated },
        // The name alone underlines on hover, the way a link does (creator,
        // September 26); the chip under it stays a chip.
        '&:hover .wiki-card__name': { textDecoration: 'underline', textUnderlineOffset: '3px' },
      }}
    >
      {/* Full card width at 4:3, so the art grows with the card. */}
      <Box sx={{ mb: 2 }}>
        <WikiArtworkCell src={art} alt="" fallback={fallback} fluid />
      </Box>
      <Typography
        className="wiki-card__name"
        sx={{
          color: tokens.colors.text.primary,
          fontWeight: 500,
          fontSize: size.name,
          lineHeight: 1.3,
          mb: 0.5,
          // A long unbroken name would otherwise be the one thing still able
          // to widen its own card.
          overflowWrap: 'anywhere',
        }}
      >
        {name}
      </Typography>
      {note && <Typography sx={{ color: tokens.colors.text.secondary, fontSize: size.meta, lineHeight: 1.3, mb: 0.5, overflowWrap: 'anywhere' }}>{note}</Typography>}
      {/* The category as a quiet outline chip under the name, so the art
          above it carries the card. */}
      {chip && <Box sx={{ mt: 'auto', pt: 0.5 }}>
        <Chip label={chip} variant="outline" color="neutral" sx={{ fontSize: size.meta }} />
      </Box>}
    </Paper>
  );
}
