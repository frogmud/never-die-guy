/**
 * The article's quick gallery. Tapping any picture on a wiki article used to
 * open the raw file in a new tab, a full-size image on a blank white page
 * (creator, September 25). Now it opens this: the picture on black, its
 * place in the article's set, its caption, a link to the comic where it has
 * one, and a strip of every other picture on the page. Arrow keys, a swipe
 * on a phone and the edge zones move through the set, which wraps at both
 * ends; Escape and the cross close it.
 *
 * On a phone it fills the screen. On a desktop it is a modal, a lightbox in
 * the reader's spirit but its own thing (creator, September 26): the wiki's
 * pictures never enter the reader. The header carries the caption, the
 * issue and pages, the comic page, Full size (the file in a new tab) and
 * Share (the article's link with the picture in it).
 *
 * The article assembles the set in reading order (the portrait, the
 * equipment, then every figure with an image) and hands it down through
 * `LightboxOpen`, so a figure only has to say which picture it shows.
 *
 * NEVER DIE GUY
 */

import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type TouchEvent } from 'react';
import { Dialog, IconButton, Skeleton, Snackbar, useMediaQuery } from '@mui/material';
import CloseSharpIcon from '@mui/icons-material/CloseSharp';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeftSharp';
import ChevronRightIcon from '@mui/icons-material/ChevronRightSharp';
import AutoStoriesIcon from '@mui/icons-material/AutoStoriesSharp';
import OpenInNewIcon from '@mui/icons-material/OpenInNewSharp';
import ShareIcon from '@mui/icons-material/ShareSharp';
import { tokens } from '../../../theme';
import { trackEvent } from '../../../analytics';
import { useNavigate } from 'react-router-dom';
import { FROM_ARTICLE, READER_WINDOW, readerWindowHref, readsInTab } from './citations';
import { lightboxSubtitle, needsFullTier, wrapIndex } from './lightbox-step';
import { HELD_STILL, usePictureState } from './picture-state';
import './wiki-lightbox.css';

export interface LightboxItem {
  key: string;
  image: string;
  thumbnail: string;
  caption: string;
  /** Optional image description when the visible caption is a file label. */
  alt?: string;
  width?: number;
  height?: number;
  /** The reader spread the picture comes from, when it is a comic panel. */
  spread?: string;
  /** Its printed pages, "79–80". */
  pages?: string;
  /** The issue those pages are in. */
  issue?: number;
  /** A last word for the line under the caption, where the set is not the comic's (the archive's year and town). */
  note?: string;
  /** The picture at the resolution it was drawn (prepare-full-art.mjs): the stage on a dense screen, and Full size. */
  full?: string;
  fullWidth?: number;
  fullHeight?: number;
}

/** Open the article's gallery on a picture, by its image URL. A no-op outside an article. */
export const LightboxOpen = createContext<(image: string) => void>(() => {});
export const useLightboxOpen = () => useContext(LightboxOpen);

/** How far a finger travels sideways before it counts as a swipe. */
const SWIPE_PX = 48;

/** The link a shared picture opens on: this article, this picture, by the item's key (resolveArt reads it back). */
export const shareHref = (key: string) => {
  const url = new URL(window.location.href);
  url.searchParams.set('art', key);
  url.hash = '';
  return url.toString();
};

export function WikiLightbox({ items, index, onClose, onChange, title, stripLabel = 'Pictures in this article' }: {
  items: LightboxItem[];
  /** The open picture, or null when closed. */
  index: number | null;
  onClose: () => void;
  onChange: (index: number) => void;
  /** The article's name, for the share sheet. */
  title: string;
  /** What the strip of thumbnails is called, where the page is not an article. */
  stripLabel?: string;
}) {
  const open = index !== null && index >= 0 && index < items.length;
  const at = index ?? 0;
  const item = open ? items[at] : undefined;
  const phone = useMediaQuery('(max-width: 800px)');
  const navigate = useNavigate();
  // The stage's picture, by its key. A step used to paint the next picture
  // once as the last one stood (shown), then hide it under the skeleton in an
  // effect, then fade it in when its load event came: three states for a
  // picture the neighbours' preload had already fetched. Its state is now its
  // own from the render that brings it, and a picture the browser holds is
  // shown from its first paint (picture-state.ts).
  const picture = usePictureState(item?.key ?? '');
  const loaded = picture.shown;
  const [notice, setNotice] = useState('');
  // The stage paints the 1200 px file the article already holds and, on a
  // dense screen, swaps in the full tier once it has arrived (a swap of a
  // cached file, so no flash); a 1x screen never fetches it. Nor does a
  // screen the 1200 px file already fills (most pictures on a phone), until
  // the reader pinches to look closer.
  const dense = useMediaQuery('(min-resolution: 1.5dppx)');
  const [sharp, setSharp] = useState<string | null>(null);
  const [pinched, setPinched] = useState(false);
  // State, not a ref: the dialog mounts its stage a render after it opens,
  // so the effect has to run again once there is a box to measure.
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  useEffect(() => { if (!open) setPinched(false); }, [open]);
  // The full file in hand counts only for the picture it belongs to, so a
  // change of picture falls back at once and a pinch, which reruns the effect
  // below, never drops a picture that is already sharp (N3, November 13, 2026).
  const sharpSrc = open && dense && sharp && sharp === item?.full ? sharp : null;
  useEffect(() => {
    if (!open || !item?.full || !dense || sharp === item.full) return;
    if (!pinched && (!stage || !needsFullTier(item, { width: stage.clientWidth, height: stage.clientHeight }, window.devicePixelRatio || 1))) return;
    const full = item.full;
    let live = true;
    const image = new Image();
    image.onload = () => { if (live) setSharp(full); };
    image.src = full;
    return () => { live = false; };
  }, [open, item?.key, item?.full, dense, pinched, stage, sharp]);
  const strip = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);

  const step = (by: number) => {
    if (!open || items.length < 2) return;
    onChange(wrapIndex(at, by, items.length));
  };

  // The neighbours are fetched ahead so a step lands on a picture, not a wait.
  useEffect(() => {
    if (!open) return;
    for (const near of [items[wrapIndex(at, -1, items.length)], items[wrapIndex(at, 1, items.length)]]) if (near) new Image().src = near.image;
  }, [open, at, items]);

  // The strip follows the picture.
  useEffect(() => {
    if (!open) return;
    strip.current?.querySelector<HTMLElement>('[aria-current="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [open, at]);

  // Two fingers are a pinch (the stage allows one), never a swipe.
  const onTouchStart = (e: TouchEvent) => { if (e.touches.length > 1) setPinched(true); touch.current = e.touches.length > 1 ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
  const onTouchEnd = (e: TouchEvent) => {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
  };

  const share = async () => {
    if (!item) return;
    const url = shareHref(item.key);
    const text = `${item.caption} (${title})`;
    trackEvent('wiki_art_share', { article: title });
    try {
      if (navigator.share) { await navigator.share({ title: text, url }); return; }
      await navigator.clipboard.writeText(url);
      setNotice('Link copied');
    } catch (error) {
      if ((error as { name?: string }).name === 'AbortError') return;
      setNotice(url);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullScreen={phone}
      maxWidth={false}
      aria-label="Artwork"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') step(1);
        if (e.key === 'ArrowLeft') step(-1);
      }}
      PaperProps={{ className: `lightbox${phone ? '' : ' lightbox--modal'}`, style: { '--lightbox-accent': tokens.colors.primary } as CSSProperties }}
    >
      {item && (
        <>
          <header className="lightbox__header">
            <div className="lightbox__text">
              <p className="lightbox__caption">{item.caption}</p>
              <p className="lightbox__count">{lightboxSubtitle(at, items.length, item.issue, item.pages, item.note)}</p>
            </div>
            <div className="lightbox__actions">
              {item.spread && (
                <IconButton
                  component="a"
                  href={readerWindowHref(`/read?spread=${item.spread}`)}
                  target={READER_WINDOW}
                  onClick={(event: MouseEvent<HTMLAnchorElement>) => {
                    trackEvent('wiki_comic_open', { spread: item.spread!, from: 'lightbox' });
                    // On a phone the reader opens in this tab; Back returns to this picture.
                    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !readsInTab()) return;
                    event.preventDefault();
                    navigate(event.currentTarget.getAttribute('href')!, { state: FROM_ARTICLE });
                  }}
                  aria-label={`Open the comic at ${item.pages?.includes('–') ? 'pages' : 'page'} ${item.pages ?? ''}`.trim()}
                  title="Open in the comic"
                  className="lightbox__action"
                >
                  <AutoStoriesIcon />
                </IconButton>
              )}
              <IconButton component="a" href={item.full ?? item.image} target="_blank" rel="noopener noreferrer" aria-label="Full size, in a new tab" title="Full size" className="lightbox__action">
                <OpenInNewIcon />
              </IconButton>
              <IconButton onClick={share} aria-label="Share this picture" title="Share" className="lightbox__action">
                <ShareIcon />
              </IconButton>
              <IconButton className="lightbox__action lightbox__close" onClick={onClose} aria-label="Close">
                <CloseSharpIcon />
              </IconButton>
            </div>
          </header>
          <div className="lightbox__stage" ref={setStage} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
            {!loaded && <Skeleton variant="rectangular" animation="wave" className="lightbox__skeleton" sx={{ bgcolor: 'rgba(255,255,255,0.08)' }} />}
            <img
              key={item.key}
              ref={picture.attach}
              src={sharpSrc ?? item.image}
              alt={item.alt ?? item.caption}
              width={sharpSrc ? item.fullWidth : item.width}
              height={sharpSrc ? item.fullHeight : item.height}
              onLoad={picture.onLoad}
              style={{ opacity: loaded ? 1 : 0, ...(picture.state === 'held' ? HELD_STILL : null) }}
            />
            {items.length > 1 && (
              <>
                <button type="button" className="lightbox__nav lightbox__nav--prev" onClick={() => step(-1)} aria-label="Previous picture">
                  <span className="lightbox__nav-glyph"><ChevronLeftIcon /></span>
                </button>
                <button type="button" className="lightbox__nav lightbox__nav--next" onClick={() => step(1)} aria-label="Next picture">
                  <span className="lightbox__nav-glyph"><ChevronRightIcon /></span>
                </button>
              </>
            )}
          </div>
          {items.length > 1 && (
            <div className="lightbox__thumbs" ref={strip} role="list" aria-label={stripLabel}>
              {items.map((thumb, i) => (
                <button
                  key={thumb.key}
                  type="button"
                  role="listitem"
                  className="lightbox__thumb"
                  aria-current={i === at ? 'true' : undefined}
                  aria-label={`${i + 1} of ${items.length}: ${thumb.caption}`}
                  onClick={() => onChange(i)}
                >
                  <img src={thumb.thumbnail} alt="" loading="lazy" decoding="async" />
                </button>
              ))}
            </div>
          )}
          <Snackbar open={!!notice} message={notice} autoHideDuration={3000} onClose={() => setNotice('')} />
        </>
      )}
    </Dialog>
  );
}
