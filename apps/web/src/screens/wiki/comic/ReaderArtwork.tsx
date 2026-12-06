import { memo, useEffect, useState } from 'react';
import { ArtworkPlaceholder } from '@neverdieguy/ui';
import type { Spread } from '../../../../../../content/wiki/types';
import { isReaderImageReady, markReaderImageReady } from './reader-preload';
import type { Side } from './reader-state';

/**
 * A page of the book. `label` names a page that has no spread number: the
 * front and back matter, which is drawn but sits outside the numbered 107.
 * Memoised: its props are strings and the module's own page objects, and a
 * scroll or a filmstrip hover used to re-render every page of the book.
 */
export const ReaderArtwork = memo(function ReaderArtwork({ spread, src, label, side, compact = false, eager = false }: {
  spread: Spread; src?: string; label?: string; side?: Side; compact?: boolean; eager?: boolean;
}) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(
    () => isReaderImageReady(src) ? 'ready' : 'loading'
  );
  useEffect(() => setStatus(isReaderImageReady(src) ? 'ready' : 'loading'), [src]);
  return (
    <div className={['book-artwork', compact && 'book-artwork--compact', label && 'book-artwork--named'].filter(Boolean).join(' ')} data-side={side}>
      {src && status !== 'error' && (
        <img src={src} alt={compact ? '' : `${label ? `Volume 1, ${label}` : `Volume 1, issue ${spread.issue}, spread ${spread.order}`}${side ? `, ${side} page` : ''}`}
          loading={eager ? 'eager' : 'lazy'} decoding={eager ? 'sync' : 'async'} fetchPriority={eager ? 'high' : 'auto'} draggable={false}
          onLoad={() => { markReaderImageReady(src); setStatus('ready'); }} onError={() => setStatus('error')} />
      )}
      {(!src || status !== 'ready') && (
        <ArtworkPlaceholder fill className="book-artwork__placeholder" decorative={compact}
          eyebrow={label ? 'Volume 1' : `Issue ${spread.issue}`} label={label || String(spread.order)}
          // A thumbnail has no note. Empty, not undefined: undefined takes the
          // placeholder's default, which filled every filmstrip mark with a
          // clipped "Artwork to come" at 60% (3.9 to 1, the audit's one case).
          note={compact ? '' : !src ? 'Artwork to come' : status === 'error' ? 'This page could not load.' : 'Loading artwork…'}
          sx={{ background: 'var(--book-bg, #1c1c1e)', border: 0, borderRadius: 0 }}>
          {!compact && src && status === 'error' && <button type="button" onClick={e => { e.stopPropagation(); setStatus('loading'); }}>Try again</button>}
        </ArtworkPlaceholder>
      )}
    </div>
  );
});
