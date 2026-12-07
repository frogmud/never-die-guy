import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArtworkPlaceholder } from '@neverdieguy/ui';
import type { Spread } from '../../../../../../content/wiki/types';
import { HOLD_LIMIT_MS, isReaderImageReady, markReaderImageReady } from './reader-preload';
import type { Side } from './reader-state';

/**
 * A page of the book. `label` names a page that has no spread number: the
 * front and back matter, which is drawn but sits outside the numbered 107.
 * Memoised: its props are strings and the module's own page objects, and a
 * scroll or a filmstrip hover used to re-render every page of the book.
 */
export const ReaderArtwork = memo(function ReaderArtwork({ spread, src, label, side, compact = false, eager = false, waiting = false, onSettled }: {
  spread: Spread; src?: string; label?: string; side?: Side; compact?: boolean; eager?: boolean;
  /** The stage's incoming page (reader-hold.ts): mounted out of sight behind the page showing, decoding, until it can be painted. */
  waiting?: boolean;
  /** Called once while `waiting`: the picture is decoded (`painted`), or has failed, or the hold's limit has passed. */
  onSettled?: (painted: boolean) => void;
}) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(
    () => isReaderImageReady(src) ? 'ready' : 'loading'
  );
  useEffect(() => setStatus(isReaderImageReady(src) ? 'ready' : 'loading'), [src]);
  const image = useRef<HTMLImageElement>(null);
  const settled = useRef(onSettled);
  useLayoutEffect(() => { settled.current = onSettled; });
  // Before the paint, so the decode starts in the frame the turn was asked for. This element is the one
  // shown afterwards, so the pixels decoded here are the pixels painted, and only this one page is decoded ahead.
  useLayoutEffect(() => {
    if (!waiting) return;
    let live = true;
    const done = (painted: boolean) => {
      if (!live) return;
      live = false;
      clearTimeout(limit);
      settled.current?.(painted);
    };
    const limit = setTimeout(() => done(false), HOLD_LIMIT_MS);
    const img = image.current;
    if (!img || typeof img.decode !== 'function') done(false);
    else img.decode().then(() => done(true), () => done(false));
    return () => { live = false; clearTimeout(limit); };
  }, [waiting, src]);
  return (
    <div className={['book-artwork', compact && 'book-artwork--compact', label && 'book-artwork--named'].filter(Boolean).join(' ')} data-side={side} data-waiting={waiting || undefined}>
      {src && status !== 'error' && (
        <img ref={image} src={src} alt={compact ? '' : `${label ? `Volume 1, ${label}` : `Volume 1, issue ${spread.issue}, spread ${spread.order}`}${side ? `, ${side} page` : ''}`}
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
