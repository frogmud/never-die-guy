/**
 * An article image that never shows the previous article's picture. The
 * loaded flag resets whenever the source changes, and until the new file has
 * arrived a skeleton covers the box the image will fill, so navigation swaps
 * a placeholder for a picture instead of one picture for another.
 *
 * A picture the browser already holds (the second visit to an article, or a
 * portrait preloaded by a hover card) can fire its load event before the
 * effect that resets the flag runs, which used to leave the image at zero
 * opacity over a white frame for good. The effect now asks the element
 * itself: an image that is complete with a width is shown at once, whatever
 * order the events came in. A file that fails to load shows the placeholder
 * named for the subject instead of a white box.
 *
 * The img keeps the article's own CSS (width, max-height, object-fit); this
 * only adds the cover. With width and height known the browser reserves the
 * box from the attributes; without them the wrapper holds a fallback ratio
 * until the file lands.
 *
 * NEVER DIE GUY
 */

import { useEffect, useRef, useState } from 'react';
import { Box, Skeleton } from '@mui/material';
import { ArtworkPlaceholder } from '@neverdieguy/ui';

interface WikiImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  /** Aspect ratio for the box while loading, when the file's size is unknown. */
  fallbackRatio?: string;
  /** Alternate files by media query, rendered as <source> elements ahead of the img. */
  sources?: { media: string; srcSet: string }[];
  /**
   * The picture above the fold (the infobox lead): fetched at once and first,
   * not lazily, so the largest paint is not waiting on layout.
   */
  priority?: boolean;
  /** The 1200 px file and its full tier as width candidates (art-srcset.ts), with the slot's size hint. */
  srcSet?: string;
  sizes?: string;
}

/** True once the browser has the file decoded, however it got there. */
const settled = (img: HTMLImageElement | null) => Boolean(img && img.complete && img.naturalWidth > 0);

export function WikiImage({ src, alt, width, height, fallbackRatio = '4 / 3', sources, priority = false, srcSet, sizes }: WikiImageProps) {
  const img = useRef<HTMLImageElement>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  // The picture is keyed on its files, so a new source mounts a new element
  // and this effect reads that element, never the old one.
  const files = [src, srcSet ?? '', ...(sources?.map((s) => s.srcSet) ?? [])].join('|');
  useEffect(() => setState(settled(img.current) ? 'ready' : 'loading'), [files]);
  const loaded = state === 'ready';
  const sized = Boolean(width && height);
  return (
    <Box sx={{ position: 'relative' }} style={!loaded && !sized ? { aspectRatio: fallbackRatio } : undefined}>
      {state === 'loading' && <Skeleton variant="rectangular" animation="wave" sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', bgcolor: 'rgba(255,255,255,0.06)', borderRadius: 'inherit' }} />}
      {state === 'error' && <ArtworkPlaceholder fill label={alt} note="This picture could not load." sx={{ position: 'absolute', inset: 0, border: 0, borderRadius: 0 }} />}
      <picture key={files}>
        {sources?.map((source) => <source key={source.media} media={source.media} srcSet={source.srcSet} />)}
        <img
          ref={img}
          src={src}
          srcSet={srcSet}
          sizes={srcSet ? sizes : undefined}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          width={width}
          height={height}
          onLoad={() => setState('ready')}
          onError={() => setState('error')}
          style={{ opacity: loaded ? 1 : 0, transition: 'opacity 160ms ease' }}
        />
      </picture>
    </Box>
  );
}
