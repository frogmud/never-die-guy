import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Drawer } from '@mui/material';
import { Button } from '@neverdieguy/ui';
import { trackEvent } from '../../../analytics';
import content from 'virtual:ndg-wiki';
import { hostedArtFor } from '../../../../../../content/wiki/hosted-art';
import { plainText } from '../../../../../../content/wiki/text.mjs';
import { groups, listName } from './groups';
import { FROM_ARTICLE, READER_WINDOW, isSheetEntry, readerWindowHref, readsInTab, sheetEntry } from './citations';

/**
 * One floating preview for every link in an article. Hovering or focusing a
 * link shows what it opens: a reader link shows the spread and its pages, a
 * wiki link shows the article's name, category and first line, and anything
 * off the site says so. Event delegation from the article root, so the links
 * themselves stay plain anchors.
 *
 * A touch screen has no hover, so there a citation mark's tap opens the same
 * preview as a sheet from the bottom of the screen (November 12, 2026): the
 * spread, its pages and issue, Read this page, and the way to the entry
 * under References. Until then the tap jumped to References and the reader
 * lost the sentence. Closing the sheet leaves the page where it was. Since
 * November 14, 2026 the sheet is a history entry (`sheetEntry`), so Back
 * closes it, and it names the issue's guide beside the page.
 */
type ReaderPreview = { kind: 'reader'; href: string; thumb?: string; pages: string; issue?: string; guide?: string; ref?: string };
type Preview =
  | ReaderPreview
  | { kind: 'wiki'; href: string; name: string; category: string; lead: string; thumb?: string }
  | { kind: 'external'; host: string };

const SHOW_DELAY = 320;

function describe(a: HTMLAnchorElement, thumbnailFor: (a: (typeof content.articles)[number]) => string | undefined): Preview | null {
  // A citation mark links to its References entry; the comic link rides on data-cite.
  const href = a.dataset.cite || a.getAttribute('href') || '';
  if (/^https?:\/\//.test(href)) { try { return { kind: 'external', host: new URL(href).hostname.replace(/^www\./, '') }; } catch { return { kind: 'external', host: href }; } }
  const spread = href.match(/^\/read\?spread=([^&#]+)/);
  if (spread) {
    const s = content.spreads.find(x => x.id === spread[1]);
    const issue = s && content.articles.find(x => x.category === 'issues' && x.issue === s.issue);
    const pages = a.dataset.pages?.trim() || (s ? (s.pages === 2 ? `${s.page}–${s.page + 1}` : `${s.page}`) : a.textContent?.replace(/[[\]]/g, '').trim() || '');
    const ref = a.textContent?.match(/^\[(\d+)\]$/)?.[1];
    return { kind: 'reader', href, thumb: hostedArtFor(`reader:${spread[1]}`, true), pages, issue: issue ? `Issue ${issue.issue}, ${issue.name}` : s ? `Issue ${s.issue}` : undefined, guide: issue?.route, ref };
  }
  if (href.startsWith('/wiki/')) {
    const target = content.articles.find(x => x.route === href.split('#')[0]);
    if (!target) return null;
    const first = target.blocks.find(b => b.type === 'paragraph');
    // The lead is prose only: citations and note marks belong to the article,
    // not to a one-line preview of it.
    const lead = first && first.type === 'paragraph' ? plainText(first.content) : '';
    // The blurb clamps to three lines in CSS; the cut here only keeps the
    // node light. Issue guides read "Issue N" as their category.
    const category = target.category === 'issues' && target.issue ? `Issue ${target.issue}` : groups[target.category] || target.category;
    return { kind: 'wiki', href: target.route, name: listName(target), category, lead: lead.length > 240 ? lead.slice(0, 237).replace(/\s+\S*$/, '') + '…' : lead, thumb: thumbnailFor(target) };
  }
  return null;
}

export function LinkPreview({ root, thumbnailFor }: { root: React.RefObject<HTMLElement | null>; thumbnailFor: (a: (typeof content.articles)[number]) => string | undefined }) {
  const [state, setState] = useState<{ preview: Preview; x: number; y: number; above: boolean } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const hide = useRef<number | undefined>(undefined);
  const current = useRef<HTMLAnchorElement | null>(null);
  // A new route means the hovered link is gone; drop any pending card with it.
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => { window.clearTimeout(timer.current); current.current = null; setState(null); setSheet(null); }, [location.key]);
  // Touch: a tap on a citation mark opens the sheet in place of its jump.
  const [sheet, setSheet] = useState<ReaderPreview | null>(null);
  useEffect(() => {
    const node = root.current;
    if (!node || window.matchMedia('(hover: hover)').matches) return;
    const tap = (e: MouseEvent) => {
      // The article's own handler may run first once this effect has re-run
      // (the artwork project loads after mount on staging); a tap it took
      // is not the sheet's, or the reader would open with a stray entry (N3).
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a.spread-cite[data-cite]') : null;
      const preview = a && describe(a, thumbnailFor);
      if (!preview || preview.kind !== 'reader') return;
      e.preventDefault();
      if (!isSheetEntry(window.history.state)) { try { window.history.pushState(sheetEntry(window.history.state), ''); } catch { /* no entry: Close still closes */ } }
      setSheet(preview);
    };
    // Back, on the sheet's entry or past it, puts the sheet away.
    const back = () => setSheet(null);
    node.addEventListener('click', tap);
    window.addEventListener('popstate', back);
    return () => { node.removeEventListener('click', tap); window.removeEventListener('popstate', back); };
  }, [root, thumbnailFor]);
  // Close, Escape and the backdrop step back off the sheet's entry, which
  // closes it; with no entry (history refused one) they close it directly.
  const closeSheet = () => { if (isSheetEntry(window.history.state)) window.history.back(); else setSheet(null); };
  // A link out of the sheet takes the sheet's entry for itself.
  const leaving = () => ({ replace: isSheetEntry(window.history.state) });
  useEffect(() => {
    const node = root.current;
    if (!node || !window.matchMedia('(hover: hover)').matches) return;
    const clear = () => { window.clearTimeout(timer.current); window.clearTimeout(hide.current); current.current = null; setState(null); };
    // Leaving the link gives the pointer a moment to reach the card, which is
    // itself a link to the same place.
    const soon = () => { window.clearTimeout(hide.current); hide.current = window.setTimeout(clear, 220); };
    const arm = (a: HTMLAnchorElement) => {
      if (current.current === a) return;
      window.clearTimeout(timer.current); current.current = a;
      timer.current = window.setTimeout(() => {
        // The link may have left the page while the timer ran (a click that
        // navigated); a detached anchor measures as zero and would put the
        // card in the corner.
        if (!a.isConnected || current.current !== a) return;
        const r = a.getBoundingClientRect(); if (!r.width || !r.height) return;
        const preview = describe(a, thumbnailFor); if (!preview) return;
        const above = r.bottom > window.innerHeight - 260;
        setState({ preview, x: Math.min(Math.max(12, r.left), window.innerWidth - 332), y: above ? r.top - 8 : r.bottom + 8, above });
      }, SHOW_DELAY);
    };
    const anchorOf = (t: EventTarget | null) => (t instanceof Element ? t.closest('a[href]') : null) as HTMLAnchorElement | null;
    // Only the citation marks and the lists at the foot of the article get a
    // card (creator, September 26, 2026): a link in the prose is a plain link,
    // so reading is not interrupted by a preview of every name.
    const previews = (a: HTMLAnchorElement) => Boolean(a.dataset.cite || a.closest('.apparatus')) && !a.closest('.link-preview');
    const over = (e: Event) => { const a = anchorOf(e.target); if (a && previews(a)) arm(a); };
    const out = (e: MouseEvent) => { const a = anchorOf(e.target); if (a && !a.closest('.link-preview') && !(e.relatedTarget instanceof Element && a.contains(e.relatedTarget))) soon(); };
    const click = (e: MouseEvent) => { if (!(e.target instanceof Element && e.target.closest('.link-preview'))) clear(); };
    const focus = (e: FocusEvent) => { const a = anchorOf(e.target); if (a && previews(a)) arm(a); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') clear(); };
    node.addEventListener('mouseover', over); node.addEventListener('mouseout', out); node.addEventListener('focusin', focus); node.addEventListener('focusout', soon); node.addEventListener('click', click);
    window.addEventListener('scroll', clear, { passive: true }); window.addEventListener('keydown', key);
    return () => { window.clearTimeout(timer.current); window.clearTimeout(hide.current); node.removeEventListener('mouseover', over); node.removeEventListener('mouseout', out); node.removeEventListener('focusin', focus); node.removeEventListener('focusout', soon); node.removeEventListener('click', click); window.removeEventListener('scroll', clear); window.removeEventListener('keydown', key); };
  }, [root, thumbnailFor]);
  if (sheet) {
    const several = sheet.pages.includes('–');
    return (
      <Drawer anchor="bottom" open onClose={closeSheet}
        slotProps={{ paper: { className: 'cite-sheet', role: 'dialog', 'aria-label': `${several ? 'Pages' : 'Page'} ${sheet.pages} of the comic` } as object }}>
        {sheet.thumb ? <img src={sheet.thumb} alt="" className="cite-sheet__art" decoding="async" /> : <div className="cite-sheet__art" aria-hidden="true" />}
        <p className="cite-sheet__title">{several ? 'Pages' : 'Page'} {sheet.pages}</p>
        {sheet.issue && <p className="cite-sheet__meta">{sheet.issue}</p>}
        <div className="cite-sheet__actions">
          {/* A real link. Under the phone width it is opened by the router so
              the history entry can say where it came from (the ui Button
              passes no router state); wider, on a tablet, it opens the
              reader's own window like every other comic link (N4, November
              13, 2026). */}
          <Button href={readerWindowHref(sheet.href)} target={READER_WINDOW} variant="contained"
            onClick={(event) => {
              trackEvent('wiki_comic_open', { spread: sheet.href.replace(/^.*spread=/, ''), from: 'sheet' });
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !readsInTab()) return;
              event.preventDefault();
              navigate(readerWindowHref(sheet.href), { state: FROM_ARTICLE, ...leaving() });
            }}>
            {several ? 'Read these pages' : 'Read this page'}
          </Button>
          <Button variant="outlined" onClick={closeSheet}>Close</Button>
        </div>
        <div className="cite-sheet__links">
          {sheet.guide && sheet.guide !== location.pathname && <Link to={sheet.guide} {...leaving()}>Issue guide</Link>}
          {sheet.ref && <Link to={`#ref-${sheet.ref}`} {...leaving()}>Reference {sheet.ref}, under References</Link>}
        </div>
      </Drawer>
    );
  }
  if (!state) return null;
  const { preview, x, y, above } = state;
  const keep = () => window.clearTimeout(hide.current);
  const leave = () => { window.clearTimeout(timer.current); current.current = null; setState(null); };
  const style = { left: x, top: y, transform: above ? 'translateY(-100%)' : undefined };
  // The card is a link to the same place for the reader and wiki kinds, so a
  // pointer can travel onto it and click through; the external notice stays
  // a plain tooltip.
  if (preview.kind === 'external') return (
    <div className="link-preview link-preview--external" role="tooltip" style={style}>
      <div className="link-preview__text">
        <p className="link-preview__title">Leaving Never Die Guy</p>
        <p className="link-preview__meta">{preview.host} · opens in a new tab</p>
      </div>
    </div>
  );
  if (preview.kind === 'reader') return (
    <a className="link-preview link-preview--reader" href={readerWindowHref(preview.href)} target={READER_WINDOW} style={style} onMouseEnter={keep} onMouseLeave={leave} aria-label={`Open the comic at pages ${preview.pages} in its own window`}>
      {preview.thumb ? <img src={preview.thumb} alt="" className="link-preview__thumb link-preview__thumb--spread" /> : <div className="link-preview__thumb link-preview__thumb--spread" aria-hidden="true" />}
      <div className="link-preview__text">
        <p className="link-preview__title">Pages {preview.pages}</p>
        {preview.issue && <p className="link-preview__meta">{preview.issue}</p>}
        <p className="link-preview__lead">{preview.ref ? `Reference ${preview.ref}. Opens the comic in its own window; click the mark for the entry.` : 'Opens the comic in its own window.'}</p>
      </div>
    </a>
  );
  return (
    <Link className={`link-preview link-preview--${preview.kind}`} to={preview.href} style={style} onMouseEnter={keep} onMouseLeave={leave} aria-label={`Open ${preview.name}`}>
      {/* One shape for every kind: the picture on the left, the words on the
          right, the blurb held to three lines. External links have no
          picture, only the notice. */}
      {preview.kind === 'wiki' && <>
        {preview.thumb ? <img src={preview.thumb} alt="" className="link-preview__thumb" /> : <div className="link-preview__thumb" aria-hidden="true" />}
        <div className="link-preview__text">
          <p className="link-preview__title">{preview.name}</p>
          <p className="link-preview__meta">{preview.category}</p>
          {preview.lead && <p className="link-preview__lead">{preview.lead}</p>}
        </div>
      </>}
    </Link>
  );
}
