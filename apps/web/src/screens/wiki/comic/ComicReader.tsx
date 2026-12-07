import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type MouseEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Drawer, IconButton, Popover, Snackbar, Tooltip, useMediaQuery } from '@mui/material';
import { Switch } from '@neverdieguy/ui';
import ArrowBackSharp from '@mui/icons-material/ArrowBackSharp';
import BookmarkBorderSharp from '@mui/icons-material/BookmarkBorderSharp';
import BookmarkSharp from '@mui/icons-material/BookmarkSharp';
import OpenInNewSharp from '@mui/icons-material/OpenInNewSharp';
import FullscreenSharp from '@mui/icons-material/FullscreenSharp';
import ChevronLeftSharp from '@mui/icons-material/ChevronLeftSharp';
import ChevronRightSharp from '@mui/icons-material/ChevronRightSharp';
import FormatListBulletedSharp from '@mui/icons-material/FormatListBulletedSharp';
import MoreHorizSharp from '@mui/icons-material/MoreHorizSharp';
import content from 'virtual:ndg-reader';
import inApp from 'virtual:ndg-in-app';
import { inAppAssetFor } from '../../../../../../content/wiki/in-app';
import { useArtwork } from './artwork-project';
import { READER_WINDOW, cameFromArticle } from './citations';
import { ReaderArtwork } from './ReaderArtwork';
import { useHeldPage } from './reader-hold';
import { ReaderLibrary, type LibraryView } from './ReaderLibrary';
import { buildReaderPages, chapterOf, chapterOpenings, isMatter, nearestSpread } from './reader-matter';
import { hostedArt, hostedArtFor } from '../../../../../../content/wiki/hosted-art';
import { matterArtFor, readerArtFor } from './reader-art';
import { READER_HOST } from './reader-host';
import { WORKSHOP_ART_KEY, hasWorkshopArt, readWorkshopChoice, readerSliverFor, workshopArtFor } from './workshop-art';
import { backgroundAhead, clearReaderQueue, issueFrom, preloadReaderImages, queueReaderImages, turnWindow } from './reader-preload';
import { PreparingOverlay, usePreparing } from './ReaderPreparing';
import { ElsewherePanel, useReaderWindow, type WindowWord } from './ReaderWindow';
import { ARRIVAL_NOTICE_KEY, BOOKMARKS_KEY, BOOKMARK_SIDES_KEY, POSITION_KEY, SIDE_KEY, arrivalSide, fitSpread, formatSide, landingSide, layoutFor, mergeBookmarks, pageLabel, parseArrivalNotice, parseBookmarkSides, parseBookmarks, parsePreferences, parseSide, readingSequence, resolveSpread, returnPlace, sideIn, splitsIntoPages, stageTap, stepFrom, visibleRow, withoutArrival, type ReadingMode, type Side, type Stop } from './reader-state';
import './comic-reader.css';
import { trackEvent } from '../../../analytics';
import { PAGE_TITLES } from '../../../data/page-titles';
import { GLIDE_MS, isInstalled } from '../../../utils/installed';

// File-backed selections also own the actual canvas ratio of portrait title pages.
const readerSpreads = content.spreads.map(spread => {
  const asset = inAppAssetFor(inApp, `reader:${spread.id}`);
  return asset ? { ...spread, width: asset.width, height: asset.height } : spread;
});

/**
 * Every page of the book: each chapter's cover and leaves, its drawn spreads,
 * its closing leaves. `readerSpreads` stays the artwork alone, so counts,
 * preloading, and the issue lists keep reporting the size of the book rather
 * than the size of the reading sequence. The reader turns through one chapter
 * of it at a time (`chapterOf`).
 */
const readerPages = buildReaderPages(readerSpreads, inApp, hostedArt.slots);
const openings = chapterOpenings(readerPages);

const PREFERENCES_KEY = 'ndg-reader-preferences-v1';
function stored(key: string) { try { return localStorage.getItem(key); } catch { return null; } }

export function ComicReader({ standalone = false }: { standalone?: boolean }) {
  // A phone has no second window worth opening: the pop-out becomes the same
  // standalone route in the same tab, which drops the site chrome for swiping
  // and keeps the Return to website arrow (creator, September 25).
  const handheld = useMediaQuery('(max-width: 768px)');
  const [params, setParams] = useSearchParams();
  // An article on a phone opens the reader in its own tab and says so in the
  // history entry; the entry keeps the word through every turn, so the arrow
  // goes back to the article however far the reader has read.
  const entryState = useLocation().state;
  const entryStateRef = useRef(entryState);
  entryStateRef.current = entryState;
  const fromArticle = standalone && cameFromArticle(entryState);
  const installed = isInstalled();
  const navigate = useNavigate();
  const artwork = useArtwork(content.review);
  const stage = useRef<HTMLDivElement>(null);
  const filmstrip = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(() => resolveSpread(readerPages, params.get('spread'), stored(POSITION_KEY)));
  const activeRef = useRef(active);
  const lastRequested = useRef<string | null | undefined>(undefined);
  const pendingJump = useRef<string | null>(active);
  const [jump, setJump] = useState({ id: active });
  const [preferences] = useState(() => parsePreferences(stored(PREFERENCES_KEY)));
  // The workshop edition's switch, remembered on this device. A production build has no edition and no switch.
  const [workshop, setWorkshop] = useState(() => readWorkshopChoice(stored(WORKSHOP_ART_KEY)));
  const [mode, setMode] = useState<ReadingMode>(preferences.mode);
  // One choice: turn spreads, or scroll single pages. The layout follows it.
  // A phone held upright reads single pages in Read mode too, since a whole
  // spread at that width is too small; that is the page view doing the job
  // it will eventually do on its own, paging spreads down for mobile.
  const upright = useMediaQuery('(orientation: portrait)');
  const layout = layoutFor(mode, upright);
  // Which page of a split spread is showing. Undefined when the spread is whole.
  // It starts on the page the reader left (SIDE_KEY), not on the left by rule.
  // A bookmark opened from the wiki's Saved tab names its page in the entry.
  const [side, setSide] = useState<Side | undefined>(() => arrivalSide(entryState, active) ?? parseSide(stored(SIDE_KEY), active));
  const sideRef = useRef(side);
  sideRef.current = side;
  // Scroll mode's own side: the page row at the top of the stage. The scroll
  // handler keeps it, and a jump or a resize lands on that row.
  const scrollSide = useRef<Side | undefined>(side);
  // One chapter at a time since December 6, 2026 (the creator's word: the
  // volume straight through is the print edition's). The turns, the filmstrip,
  // the page count and Home and End stay inside the chapter showing; the next
  // chapter is a choice, its own button at the chapter's end.
  const chapter = readerPages.find(page => page.id === active)?.issue;
  const chapterPages = useMemo(() => chapter === undefined ? readerPages : chapterOf(readerPages, chapter), [chapter]);
  const sequence = useMemo(() => readingSequence(chapterPages, layout), [chapterPages, layout]);
  const [bookmarks, setBookmarks] = useState(() => parseBookmarks(stored(BOOKMARKS_KEY), readerPages));
  const [size, setSize] = useState({ width: 1, height: 1 });
  const measuredSize = useRef({ width: 1, height: 1 });
  // The filmstrip dock, independent of the toolbar at the top. The turn
  // arrows are not part of it: they stay whether or not it is showing.
  const [controls, setControls] = useState(true);
  const [toolbarOpen, setToolbarOpen] = useState(false);
  const toolbarZone = useRef<HTMLDivElement>(null);
  const [library, setLibrary] = useState<LibraryView | null>(null);
  // The quick nav is a popover now, so it needs the button it hangs off.
  const [libraryAnchor, setLibraryAnchor] = useState<HTMLElement | null>(null);
  const [optionsAnchor, setOptionsAnchor] = useState<HTMLElement | null>(null);
  const [notice, setNotice] = useState('');
  const { preparing, prepare } = usePreparing(() => {
    if (!standalone) return null;
    const opening = nearestSpread(readerPages, active);
    return opening ? { issue: opening.issue, done: 0, total: 0 } : null;
  });
  const prepareStandalone = useRef(standalone);
  // The position readout is for while you are moving through the book. It
  // shows on every turn and fades once you have stayed on a spread.
  const [settled, setSettled] = useState(false);
  const pointer = useRef<{ id: number; x: number; y: number; toolbarOpen: boolean; dragging?: boolean } | null>(null);
  // Installed, a page follows the finger and glides to rest (creator,
  // November 22, 2026: as the well known readers turn). The canvas is moved
  // by hand, outside React: a render per pixel would decode nothing new and
  // still cost a frame.
  const canvas = useRef<HTMLDivElement>(null);
  /** The side the next page comes in from once the turn lands: 1 from the right, -1 from the left. */
  const enterFrom = useRef(0);
  const glideTimer = useRef(0);
  const [menu, setMenu] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  const index = chapterPages.findIndex(page => page.id === active);
  const current = chapterPages[index];
  const nextChapter = openings.find(opening => chapter !== undefined && opening.issue > chapter);
  // Where you are in the drawn book. Matter has no spread number, so it names
  // itself instead of claiming a place in a count the artwork owns.
  // The book counts pages, as the wiki cites them: a spread is two facing
  // pages, and its label is either the pair or, on a split spread, the one
  // page showing. Matter has no number and names itself.
  const chapterSpreads = chapterPages.filter(page => !isMatter(page));
  const pageCount = chapterSpreads.reduce((n, spread) => n + spread.pages, 0);
  const pagesOf = pageLabel;
  const spreadNumber = current && !isMatter(current) ? chapterSpreads.findIndex(spread => spread.id === current.id) + 1 : 0;
  // One phrasing of where you are, in the title and in the quiet pill alike.
  const place = current && isMatter(current) ? current.label : `${pagesOf(current, side)} of ${pageCount}`;
  const issues = content.issues;
  const issue = issues.find(a => a.issue === current?.issue);
  // The workshop edition (previews and staging only) replaces the hosted v1 page alone: a review
  // library's or a browser project's choice still wins, and a slot the edition lacks keeps v1.
  const pageArt = useCallback((page: (typeof readerPages)[number], thumbnail = false) => {
    const slot = isMatter(page) ? page.slot : `reader:${page.id}`;
    const chosen = isMatter(page) ? matterArtFor(artwork.project, page.slot, thumbnail) : readerArtFor(artwork.project, page.id, thumbnail);
    return (workshop && chosen && chosen === hostedArtFor(slot, thumbnail) && workshopArtFor(slot, thumbnail)) || chosen;
  }, [artwork.project, workshop]);
  const images = useMemo(() => new Map(readerPages.map(page => [page.id, pageArt(page)])), [pageArt]);
  const thumbnails = useMemo(() => new Map(readerPages.map(page => [page.id, pageArt(page, true)])), [pageArt]);
  // The filmstrip draws every page a few pixels wide, so it takes the hosted
  // sliver (128px) and falls back to the thumbnail only where a review library
  // or a browser project has replaced the hosted page.
  const slivers = useMemo(() => new Map(readerPages.map(page => {
    const slot = isMatter(page) ? page.slot : `reader:${page.id}`;
    return [page.id, readerSliverFor(slot, thumbnails.get(page.id))];
  })), [thumbnails]);
  const bookmarked = bookmarks.includes(active);

  const setPosition = useCallback((id: string) => {
    if (!readerPages.some(page => page.id === id)) return;
    activeRef.current = id;
    setActive(id);
    setParams(previous => {
      const next = new URLSearchParams(previous);
      next.set('spread', id);
      return next;
    }, { replace: true, state: withoutArrival(entryStateRef.current) });
  }, [setParams]);

  const goTo = useCallback((stop: Stop) => {
    if (!readerPages.some(page => page.id === stop.id)) return;
    pendingJump.current = stop.id;
    scrollSide.current = stop.side;
    setJump({ id: `${stop.id}:${stop.side ?? ''}` });
    setSide(stop.side);
    setPosition(stop.id);
  }, [setPosition]);

  /** Jump to a spread. Lands on its near page when moving backward into it; scrolling lands on its first page. */
  const go = useCallback((id: string) => {
    goTo({ id, side: mode === 'scroll' ? undefined : landingSide(sequence, id, { id: activeRef.current, side: sideRef.current }) });
  }, [goTo, sequence, mode]);
  /** Jump to a bookmark, on the page it was made on. */
  const goSaved = useCallback((id: string) => {
    goTo({ id, side: sideIn(sequence, id, parseBookmarkSides(stored(BOOKMARK_SIDES_KEY))[id]) });
  }, [goTo, sequence]);

  /** Turn one stop forward or back: a page in page layout, a spread otherwise. */
  const turn = useCallback((delta: number) => {
    const next = stepFrom(sequence, { id: activeRef.current, side: sideRef.current }, delta);
    if (next) goTo(next);
  }, [goTo, sequence]);
  const canTurn = (delta: number) => !!stepFrom(sequence, { id: active, side }, delta);

  // The book in its own window. This tab stops turning pages and holds a
  // panel until the book comes back, then carries on where the window got to,
  // at the start of that spread, with any bookmark the window kept.
  const comeBack = useCallback((word: WindowWord) => {
    if (word.bookmarks) { const theirs = word.bookmarks; setBookmarks(mine => mergeBookmarks(mine, theirs, readerPages)); }
    goTo({ id: returnPlace(readerPages, word.place, stored(POSITION_KEY), activeRef.current) });
    requestAnimationFrame(() => stage.current?.focus({ preventScroll: true }));
  }, [goTo]);
  const { away, handOff, returnHere, leaveWindow } = useReaderWindow({ standalone, requested: params.get('spread'), place: active, bookmarks, onReturn: comeBack });

  // Keep the side honest when the layout, the mode, or the spread changes.
  useEffect(() => {
    if (!current) return;
    const split = mode === 'read' && layout === 'page' && splitsIntoPages(current);
    if (split && !side) setSide(scrollSide.current ?? parseSide(stored(SIDE_KEY), current.id) ?? 'left');
    if (!split && side) setSide(undefined);
  }, [current, layout, mode, side]);

  // Preparing an issue waits for the page the reader lands on and no more
  // (November 12, 2026: a page is about 850 KB now, and the turn window was
  // 4 MB before the first page showed). The turn window and the rest of the
  // issue load behind the reader, so the first page is held for nothing.
  const warmStart = useCallback((id: string, report?: (done: number, total: number) => void) => {
    return preloadReaderImages([images.get(id)], { onProgress: report });
  }, [images]);

  const goToIssue = useCallback(async (id: string) => {
    const spread = nearestSpread(readerPages, id);
    if (!spread || preparing) return;
    if (await prepare(spread.issue, report => warmStart(id, report))) { trackEvent('issue_open', { issue: spread.issue }); go(id); }
    else setNotice('The issue could not be prepared. Check your connection and try again.');
  }, [go, prepare, preparing, warmStart]);

  // The full-screen window prepares where it starts behind the overlay, as the
  // shelf does. A direct link has no overlay and starts reading at once.
  useEffect(() => {
    if (!current || !prepareStandalone.current) return;
    prepareStandalone.current = false;
    void prepare(current.issue, report => warmStart(current.id, report));
  }, [current?.issue, prepare, warmStart]);
  // Keep the turn window hot while the reader moves through the book, and put
  // the rest of the issue, from here on, at the front of the background queue.
  // A turn or a jump moves the queue; turning into the next issue queues that
  // one. Nothing is queued while the overlay is still counting.
  useEffect(() => {
    void preloadReaderImages(turnWindow(chapterPages, index).map(page => images.get(page.id)), { concurrency: 3 });
    if (!preparing && current) {
      const rest = issueFrom(readerPages, current.id).map(page => images.get(page.id));
      const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
      const ahead = backgroundAhead({ saveData: connection?.saveData, effectiveType: connection?.effectiveType, handheld });
      queueReaderImages(ahead === undefined ? rest : rest.slice(0, ahead), { replace: ahead !== undefined });
    }
  }, [images, chapterPages, index, !!preparing, handheld]);
  // Leaving the reader ends its background loading.
  useEffect(() => clearReaderQueue, []);

  // A shared spread link or browser history navigation takes precedence over the saved place.
  useEffect(() => {
    const requested = params.get('spread');
    if (requested === lastRequested.current) return;
    lastRequested.current = requested;
    const id = resolveSpread(readerPages, requested, activeRef.current);
    if (id && id !== activeRef.current) {
      activeRef.current = id;
      pendingJump.current = id;
      setActive(id);
      setJump({ id });
    }
    if (id && requested !== id) setPosition(id);
  }, [params, setPosition]);

  // Away, the saved place is the window's to keep.
  useEffect(() => { if (active && !away) { try { localStorage.setItem(POSITION_KEY, active); } catch {} } }, [active, away]);
  // The page of that spread. Scroll mode writes it from its scroll handler;
  // here a whole spread (no side) only clears a side kept for another spread.
  useEffect(() => {
    if (!active || away || mode === 'scroll') return;
    try {
      if (side) localStorage.setItem(SIDE_KEY, formatSide(active, side));
      else if (!parseSide(localStorage.getItem(SIDE_KEY), active)) localStorage.removeItem(SIDE_KEY);
    } catch {}
  }, [active, side, away, mode]);
  // A line left for this reader by the page that opened it (an issue guide
  // that bookmarked the place it moved off). Shown once, then cleared.
  useEffect(() => {
    let text: string | null = null;
    try {
      text = parseArrivalNotice(localStorage.getItem(ARRIVAL_NOTICE_KEY), Date.now());
      localStorage.removeItem(ARRIVAL_NOTICE_KEY);
    } catch {}
    if (text) setNotice(text);
  }, []);
  useEffect(() => {
    setSettled(false);
    const timer = setTimeout(() => setSettled(true), 2600);
    return () => clearTimeout(timer);
  }, [active]);
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === BOOKMARKS_KEY) setBookmarks(parseBookmarks(event.newValue, readerPages));
      // Away, the other window turns the book and this one keeps its page.
      if (event.key === POSITION_KEY && !away && event.newValue && event.newValue !== activeRef.current) go(event.newValue);
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [go, away]);
  useEffect(() => { try { localStorage.setItem(PREFERENCES_KEY, JSON.stringify({ mode })); } catch {} }, [mode]);
  useEffect(() => { if (!__WORKSHOP_ART__ || !hasWorkshopArt) return; try { localStorage.setItem(WORKSHOP_ART_KEY, workshop ? '1' : '0'); } catch {} }, [workshop]);
  useEffect(() => {
    const previousTitle = document.title;
    const previousOverflow = document.documentElement.style.overflow;
    document.title = PAGE_TITLES.reader;
    if (standalone) document.documentElement.style.overflow = 'hidden';
    return () => { document.title = previousTitle; document.documentElement.style.overflow = previousOverflow; };
  }, [standalone]);

  useLayoutEffect(() => {
    const node = stage.current;
    if (!node) return;
    const resize = () => {
      if (node.clientWidth === measuredSize.current.width && node.clientHeight === measuredSize.current.height) return;
      pendingJump.current = activeRef.current;
      setSize({ width: node.clientWidth, height: node.clientHeight });
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(node);
    return () => observer.disconnect();
  }, [!!current]);

  useLayoutEffect(() => {
    const node = stage.current;
    if (!node) return;
    measuredSize.current = size;
    pendingJump.current = activeRef.current;
    if (mode === 'scroll') {
      const rows = Array.from(node.querySelectorAll<HTMLElement>('[data-spread]')).filter(row => row.dataset.spread === activeRef.current);
      const target = rows.find(row => row.dataset.side === scrollSide.current) ?? rows[0];
      if (target) node.scrollTop += target.getBoundingClientRect().top - node.getBoundingClientRect().top;
    } else {
      node.scrollTop = 0;
      node.scrollLeft = 0;
    }
    const frame = requestAnimationFrame(() => { pendingJump.current = null; });
    return () => cancelAnimationFrame(frame);
  }, [jump, mode, size.width, size.height]);

  // Read the complete visible geometry, rather than only the last IntersectionObserver batch.
  useEffect(() => {
    const node = stage.current;
    if (mode !== 'scroll' || away || !node) return;
    let frame = 0;
    // Where every row sits in the scrolled content, measured once for this
    // size of stage: a row's box comes from its width and ratio alone, so it
    // does not move until the stage does (this effect runs again then). The
    // handler used to measure all 278 rows on every frame of a scroll. Not
    // while the book is in its own window: the panel stands where the rows
    // were, and a scroll read against them would move the place to page one.
    // The rows are one chapter's, so the effect runs again when the chapter
    // (or the layout) changes what is in the stage: Next thread scrolls the
    // new chapter to its top, and read against the last chapter's rows that
    // scroll put the place back on the last chapter's cover (December 6, 2026).
    let rows: { id: string; side?: Side; top: number; bottom: number }[] | null = null;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (pendingJump.current || node.clientWidth !== measuredSize.current.width || node.clientHeight !== measuredSize.current.height) return;
        if (!rows) {
          const origin = node.getBoundingClientRect().top - node.scrollTop;
          rows = Array.from(node.querySelectorAll<HTMLElement>('[data-spread]')).map(row => {
            const bounds = row.getBoundingClientRect();
            return { id: row.dataset.spread!, side: row.dataset.side as Side | undefined, top: bounds.top - origin, bottom: bounds.bottom - origin };
          });
        }
        const scrolled = node.scrollTop;
        const row = visibleRow(rows.map(r => ({ ...r, top: r.top - scrolled, bottom: r.bottom - scrolled })), node.clientHeight);
        if (!row) return;
        if (row.id !== activeRef.current || row.side !== scrollSide.current) {
          scrollSide.current = row.side;
          try { if (row.side) localStorage.setItem(SIDE_KEY, formatSide(row.id, row.side)); else localStorage.removeItem(SIDE_KEY); } catch {}
        }
        if (row.id !== activeRef.current) setPosition(row.id);
      });
    };
    node.addEventListener('scroll', update, { passive: true });
    return () => { node.removeEventListener('scroll', update); cancelAnimationFrame(frame); };
  }, [mode, away, setPosition, size.width, size.height, sequence]);

  // The strip's pointer target: which page sits under x, across the full width.
  const [preview, setPreview] = useState<number | null>(null);
  const previewPage = preview == null ? undefined : chapterPages[preview];
  // The card centres on the page under the pointer and stops at the strip's
  // ends, so the first and last pages get a card that is still in view.
  const previewLeft = (width: number) => {
    const strip = filmstrip.current?.clientWidth ?? 0;
    const centre = ((preview ?? 0) + 0.5) / chapterPages.length * strip;
    return Math.round(Math.min(Math.max(0, centre - width / 2), Math.max(0, strip - width)));
  };
  const previewWidth = size.width < 700 ? 160 : 200;
  const pageAt = (event: PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width) return null;
    const at = Math.floor(((event.clientX - bounds.left) / bounds.width) * chapterPages.length);
    return Math.min(chapterPages.length - 1, Math.max(0, at));
  };

  function changeMode(value: ReadingMode) {
    // The page showing stays the page showing: Read mode's side becomes the
    // row Scroll mode lands on, and the row at the top comes back as the side.
    if (value === 'scroll') scrollSide.current = sideRef.current ?? scrollSide.current;
    else setSide(sideIn(readingSequence(chapterPages, layoutFor(value, upright)), activeRef.current, scrollSide.current));
    pendingJump.current = activeRef.current;
    setJump({ id: activeRef.current });
    setMode(value);
    trackEvent('reader_mode', { mode: value });
    // The switch is the whole menu, so flipping it is also leaving it. Left
    // open, the popover's backdrop would take the first scroll or click.
    setOptionsAnchor(null);
    requestAnimationFrame(() => stage.current?.focus({ preventScroll: true }));
  }
  const toggleBookmark = useCallback(() => {
    const next = bookmarks.includes(active) ? bookmarks.filter(id => id !== active) : [...bookmarks, active];
    setBookmarks(next);
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
      // The page the bookmark was made on, so Saved opens it there.
      const sides = parseBookmarkSides(localStorage.getItem(BOOKMARK_SIDES_KEY));
      const on = mode === 'scroll' ? scrollSide.current : sideRef.current;
      delete sides[active];
      if (on && next.includes(active)) sides[active] = on;
      localStorage.setItem(BOOKMARK_SIDES_KEY, JSON.stringify(sides));
    }
    catch { setNotice('Bookmark kept for this visit. Browser storage is unavailable.'); }
  }, [active, bookmarks, mode]);

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      // While preparing, the opaque overlay hides the stage; navigating under
      // it would be thrown away when the pending go() lands.
      if (away || preparing || library || optionsAnchor || event.altKey || event.metaKey || event.ctrlKey ||
          (event.target instanceof Element && event.target.closest('input, textarea, select, button, a, [contenteditable="true"], [role="dialog"]'))) return;
      if (event.key === 'Escape') { setControls(true); return; }
      if (event.key.toLowerCase() === 'b') { event.preventDefault(); toggleBookmark(); return; }
      if (event.key === ' ') { event.preventDefault(); setControls(value => !value); return; }
      if (mode !== 'read') return;
      if (event.key === 'ArrowRight') turn(1);
      else if (event.key === 'ArrowLeft') turn(-1);
      else if (event.key === 'Home') goTo(sequence[0]);
      else if (event.key === 'End') goTo(sequence[sequence.length - 1]);
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [away, mode, library, optionsAnchor, preparing, turn, goTo, sequence, toggleBookmark]);

  // The zone is pointer-transparent so the artwork below it keeps its
  // gestures; hit-testing by height here is what reveals the toolbar instead.
  function withinToolbarZone(event: { clientY: number }) {
    const zone = toolbarZone.current;
    return !!zone && event.clientY <= zone.getBoundingClientRect().bottom;
  }
  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || (event.target instanceof Element && event.target.closest('button, a'))) { pointer.current = null; return; }
    pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY, toolbarOpen };
  }
  /** Whether the page is under the finger: installed, a touch, in Read mode. */
  const follows = (pointerType: string) => installed && mode === 'read' && !away && pointerType !== 'mouse';
  const stillMotion = () => document.documentElement.classList.contains('reduced-motion') || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  /** Puts the canvas at an offset, gliding there or at once. */
  function moveCanvas(x: string, glide: boolean) {
    const el = canvas.current;
    if (!el) return;
    el.dataset.glide = glide ? 'true' : 'false';
    el.style.transform = x ? `translateX(${x})` : '';
  }
  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const start = pointer.current;
    if (!start || start.id !== event.pointerId || !follows(event.pointerType)) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!start.dragging) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * 2) return;
      start.dragging = true;
      window.clearTimeout(glideTimer.current);
    }
    // At either end of the book the page gives a little and no more.
    moveCanvas(`${canTurn(dx < 0 ? 1 : -1) ? dx : dx / 3}px`, false);
  }
  function pointerUp(event: PointerEvent<HTMLDivElement>) {
    const start = pointer.current;
    pointer.current = null;
    if (!start || start.id !== event.pointerId || away) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (mode === 'read' && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 2) {
      const delta = dx < 0 ? 1 : -1;
      if (follows(event.pointerType) && canTurn(delta) && !stillMotion()) {
        // The page leaves the way the finger sent it; the next comes in behind it.
        moveCanvas(`${-delta * 100}vw`, true);
        enterFrom.current = delta;
        window.clearTimeout(glideTimer.current);
        glideTimer.current = window.setTimeout(() => turn(delta), GLIDE_MS);
      } else {
        moveCanvas('', !stillMotion());
        turn(delta);
      }
    } else if (start.dragging) {
      moveCanvas('', !stillMotion());
    } else if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
      // The art, not the margin: a tap aimed at an arrow that lands beside the
      // page must not hide anything. The arrows stay either way, and on an
      // upright phone the page keeps its size (the stylesheet holds the stage).
      const onArt = event.target instanceof Element && !!event.target.closest('.book-canvas');
      const tap = stageTap({ pointerType: event.pointerType, mode, inToolbarZone: withinToolbarZone(event), onArt, toolbarOpen: start.toolbarOpen });
      if (tap === 'toolbar') setToolbarOpen(value => !value);
      else if (tap === 'filmstrip') setControls(value => !value);
    }
  }

  const half = !!current && mode === 'read' && layout === 'page' && !!side && splitsIntoPages(current);
  // The stage's page: the page turned to, once its picture can be painted (reader-hold.ts). One half of a
  // spread is the same picture as the other, so a half-page turn waits for nothing.
  const turnedTo = useMemo(() => ({ page: current, side: half ? side : undefined, src: current && images.get(current.id) }), [current, half, side, images]);
  const hold = useHeldPage(turnedTo, mode === 'read' && !away);

  // A turn that began under the finger lands here: the new page starts at
  // the far edge and glides in. The two pages of a spread are one canvas, so
  // the same element may be the one that just left. It follows the page
  // shown, which is the page turned to once its picture can be painted.
  useLayoutEffect(() => {
    const from = enterFrom.current;
    enterFrom.current = 0;
    const el = canvas.current;
    if (!el) return;
    if (!from) { moveCanvas('', false); return; }
    moveCanvas(`${from * 100}vw`, false);
    void el.getBoundingClientRect();
    moveCanvas('', true);
  }, [hold.shown.page?.id, hold.shown.side]);
  useEffect(() => () => window.clearTimeout(glideTimer.current), []);

  function popOut(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    // The wiki's named window: a citation clicked later turns this window's page instead of opening a second reader.
    const popup = window.open(event.currentTarget.href, READER_WINDOW, 'popup,width=1200,height=850');
    if (popup) {
      event.preventDefault();
      popup.opener = null;
      popup.focus();
      trackEvent('reader_popout');
    }
    // If popups are blocked, the ordinary link can still open a browser tab,
    // and the book is there all the same, with no handle to watch it by.
    handOff(popup, active);
  }

  if (!current) return (
    <section className="book-reader book-unreleased" data-standalone={standalone}>
      <h1>The book is on its way.</h1>
      <p>The digital edition has not been released yet.</p>
      {READER_HOST.wiki && <Button component={Link} to="/wiki" color="inherit" variant="outlined">Explore Diepedia</Button>}
    </section>
  );

  // A book with a page has a page on its stage: `turnedTo` was made from `current`.
  const shown = { ...hold.shown, page: hold.shown.page! };
  const incoming = hold.incoming && { ...hold.incoming, page: hold.incoming.page! };
  const dimensions = fitSpread(shown.side ? shown.page.width / 2 : shown.page.width, shown.page.height, size.width, size.height);
  const pageWord = half ? (side === 'left' ? 'left page' : 'right page') : '';
  // Scroll mode is single pages, one under the next. A row takes the full
  // width unless that would make it taller than the stage; then it fits the
  // height, so a page never needs more than a screen of its own.
  const scrollRows = sequence.map(stop => {
    const page = readerPages.find(p => p.id === stop.id)!;
    const width = stop.side ? page.width / 2 : page.width;
    return { stop, page, width: Math.min(size.width, size.height * width / page.height), ratio: `${width} / ${page.height}` };
  });
  const lastRow = scrollRows[scrollRows.length - 1];
  const scrollTail = Math.max(0, size.height - lastRow.width * lastRow.page.height / (lastRow.stop.side ? lastRow.page.width / 2 : lastRow.page.width));
  return (
    <section className="book-reader" aria-label="Comic reader" data-standalone={standalone} data-controls={controls ? 'shown' : 'hidden'} data-preparing={preparing ? 'true' : 'false'}
      onPointerDown={event => {
        if (!toolbarZone.current?.contains(event.target as Node) && !withinToolbarZone(event)) setToolbarOpen(false);
      }}
      onPointerMove={event => {
        if (event.pointerType === 'mouse') setToolbarOpen(withinToolbarZone(event));
      }}>
      {/* Installed, the reader has no bar at its head: one button at its
          foot opens a sheet, as the well known readers do, and the page has
          the rest of the glass. */}
      {installed && <h1 className="book-sr-only">Never Die Guy, Volume 1. {isMatter(current) ? 'Volume 1' : issue?.name || `Issue ${current.issue}`}</h1>}
      {!installed && <div ref={toolbarZone} className="book-toolbar-zone" data-open={!!library || !!optionsAnchor} data-pointer-open={toolbarOpen}>
        <header className="book-toolbar">
          <nav className="book-control-group" aria-label="Book navigation">
            {/* In a window a reader tab is waiting on, the way back is that tab. */}
            {fromArticle && <Tooltip title="Back to the article"><IconButton onClick={() => navigate(-1)} aria-label="Back to the article"><ArrowBackSharp /></IconButton></Tooltip>}
            {/* Installed, this route is the reader and its way out is the shelf. */}
            {standalone && !fromArticle && installed && <Tooltip title="All issues"><IconButton component={Link} to="/read" aria-label="Back to the shelf"><ArrowBackSharp /></IconButton></Tooltip>}
            {standalone && !fromArticle && !installed && <Tooltip title="Return to website"><IconButton component={Link} to={`/read?spread=${active}`} onClick={(event: MouseEvent<HTMLAnchorElement>) => { if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && leaveWindow()) event.preventDefault(); }} aria-label="Return to website"><ArrowBackSharp /></IconButton></Tooltip>}
            {/* Back to the shelf. Bare /read is the shelf, so this drops the
                spread param rather than pointing at a second route. */}
            {!standalone && <Tooltip title="All issues"><IconButton component={Link} to="/read" aria-label="Back to the shelf"><ArrowBackSharp /></IconButton></Tooltip>}
            {!away && <Tooltip title="Contents"><IconButton onClick={event => { setLibraryAnchor(event.currentTarget); setLibrary('contents'); }} aria-label="Open contents" aria-haspopup="dialog" aria-expanded={!!library}><FormatListBulletedSharp /></IconButton></Tooltip>}
          </nav>
          <div className="book-title" data-settled={settled}><h1><span className="book-sr-only">Never Die Guy, Volume 1. </span>{isMatter(current) ? 'Volume 1' : issue?.name || `Issue ${current.issue}`}</h1><span>{place}{pageWord ? ` · ${pageWord}` : ''}</span></div>
          <div className="book-control-group">
            {/* The window route is the host's (reader-host.ts): the standalone game has one window and reads in it. */}
            {READER_HOST.ownWindow && !standalone && handheld && <Tooltip title="Read full screen"><IconButton component={Link} to={`/read/window?spread=${active}`} onClick={() => trackEvent('reader_fullscreen')} aria-label="Read full screen"><FullscreenSharp /></IconButton></Tooltip>}
            {READER_HOST.ownWindow && !standalone && !handheld && !away && <Tooltip title="Open in a separate window"><IconButton component="a" href={`/read/window?spread=${active}`} target="_blank" rel="noopener" onClick={popOut} aria-label="Open reader in a separate window"><OpenInNewSharp /></IconButton></Tooltip>}
            <Tooltip title="Reading options"><IconButton onClick={event => setOptionsAnchor(event.currentTarget)} aria-label="Reading options" aria-haspopup="dialog" aria-expanded={!!optionsAnchor}><span className="book-options-icon" aria-hidden="true">Aa</span></IconButton></Tooltip>
            {!away && <Tooltip title={bookmarked ? 'Remove bookmark (B)' : 'Bookmark this spread (B)'}><IconButton onClick={toggleBookmark} aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark this spread'} aria-pressed={bookmarked}>{bookmarked ? <BookmarkSharp /> : <BookmarkBorderSharp />}</IconButton></Tooltip>}
          </div>
        </header>
      </div>}

      <div ref={stage} className="book-stage" data-mode={mode} tabIndex={0}
        aria-label="Comic pages" role="region" aria-describedby={away ? undefined : 'reader-instructions'}
        onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={() => { if (pointer.current?.dragging) moveCanvas('', false); pointer.current = null; }}>
        {away ? <ElsewherePanel onReturn={returnHere} /> : mode === 'read' ? (
          // The canvas holds the page showing, which a turn leaves up until
          // the page turned to can be painted (reader-hold.ts, December 6,
          // 2026): that one waits behind it, out of sight. Each is keyed on
          // its picture, so the element that decoded is the element shown,
          // and the two pages of a spread are one picture: a half-page turn
          // moves it and never loads or decodes it again.
          <div ref={canvas} className="book-canvas" style={dimensions}>
            <ReaderArtwork key={shown.src ?? shown.page.id} spread={shown.page} src={shown.src} label={isMatter(shown.page) ? shown.page.label : undefined} side={shown.side} eager />
            {incoming && <ReaderArtwork key={incoming.src ?? incoming.page.id} spread={incoming.page} src={incoming.src} label={isMatter(incoming.page) ? incoming.page.label : undefined} side={incoming.side} eager waiting onSettled={hold.settle} />}
          </div>
        ) : <>{scrollRows.map(({ stop, page, width, ratio }) => (
          <div key={`${page.id}:${stop.side ?? ''}`} data-spread={page.id} data-side={stop.side} className="book-scroll-spread"
            style={{ width, aspectRatio: ratio } as CSSProperties}>
            <ReaderArtwork key={images.get(page.id)} spread={page} src={images.get(page.id)} label={isMatter(page) ? page.label : undefined} side={stop.side} />
          </div>
        ))}<span aria-hidden="true" className="book-scroll-tail" style={{ height: scrollTail }} /></>}
      </div>
      {/* The turns are mounted whenever there is a page to turn, with the
          filmstrip or without it, and sit in a place of their own: beside the
          spread, or on a phone either side of the filmstrip. */}
      {mode === 'read' && !away && <nav className="book-turns" aria-label="Turn pages">
        <button type="button" className="book-turn" onClick={() => turn(-1)} disabled={!canTurn(-1)} aria-label="Previous page"><ChevronLeftSharp /></button>
        <button type="button" className="book-turn" onClick={() => turn(1)} disabled={!canTurn(1)} aria-label="Next page"><ChevronRightSharp /></button>
      </nav>}
      {/* The chapter's last page: the next chapter opens on its cover, by a
          button of its own rather than by turning past the end. His word for
          it is "Next thread" (December 6, 2026). */}
      {!away && nextChapter && current.id === chapterPages[chapterPages.length - 1]?.id && (!half || side === 'right') && (
        <button type="button" className="book-next-chapter" onClick={() => go(nextChapter.opening.id)}
          aria-label={`Next thread${issues.find(a => a.issue === nextChapter.issue)?.name ? `, ${issues.find(a => a.issue === nextChapter.issue)!.name}` : ''}`}>
          Next thread<ChevronRightSharp aria-hidden="true" />
        </button>
      )}
      <p id="reader-instructions" className="book-sr-only">Read whole spreads from left to right. Hover at the top to show the toolbar, or reach it with Tab. On touch screens, tap the top area. In Read mode, use the Previous page and Next page buttons, the arrow keys, or a swipe to turn whole spreads, or single pages on an upright phone. Scrolling shows single pages one under the next. Press Space to hide or show the filmstrip, and Escape to show it. On touch screens in Read mode, a tap on the art hides the filmstrip or brings it back. Press B to bookmark.</p>
      <span className="book-sr-only" aria-live="polite">{away ? 'This is in a separate window.' : <>{isMatter(current) ? `${current.label}. Volume 1.` : `${issue?.name || `Issue ${current.issue}`}. Page${current.pages === 2 && !side ? 's' : ''} ${pagesOf(current, side)} of ${pageCount}, spread ${spreadNumber}.`}{pageWord ? ` ${pageWord[0].toUpperCase()}${pageWord.slice(1)}.` : ''}</>}</span>

      {/* Away, the filmstrip holds the place this tab left and turns nothing. */}
      {controls ? (
        <footer className="book-dock" inert={away}>
          {/* The whole book in one strip, the way Apple Books does it: every
              page across the full width, no scrolling, and a floating preview
              of whatever the pointer is over with a page number under each
              half. Pointer position picks the page, so the strip works at any
              width, phone included, where each page is a few pixels wide. */}
          <div className="book-filmstrip" ref={filmstrip} aria-label="Page thumbnails"
            onPointerMove={event => setPreview(pageAt(event))}
            onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); setPreview(pageAt(event)); }}
            onPointerUp={event => { const at = pageAt(event); if (at != null) go(chapterPages[at].id); if (event.pointerType !== 'mouse') setPreview(null); }}
            onPointerLeave={() => setPreview(null)}>
            {chapterPages.map((page, at) => (
              <button type="button" key={page.id} tabIndex={page.id === active ? 0 : -1}
                onFocus={() => setPreview(at)} onBlur={() => setPreview(null)}
                onKeyDown={event => {
                  const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
                  if (!step) return;
                  event.preventDefault();
                  const next = chapterPages[index + step];
                  if (next) { go(next.id); requestAnimationFrame(() => filmstrip.current?.querySelector<HTMLButtonElement>('[aria-current="page"]')?.focus()); }
                }}
                aria-label={isMatter(page) ? `Go to ${page.label}` : `Go to pages ${pagesOf(page)}`} aria-current={page.id === active ? 'page' : undefined}>
                <ReaderArtwork spread={page} src={slivers.get(page.id)} label={isMatter(page) ? page.label : undefined} compact />
              </button>
            ))}
            {previewPage && (
              <div className="book-scrub-preview" style={{ left: previewLeft(previewWidth), width: previewWidth }} aria-hidden="true">
                <div className="book-scrub-preview__art">
                  <ReaderArtwork spread={previewPage} src={thumbnails.get(previewPage.id)} label={isMatter(previewPage) ? previewPage.label : undefined} compact />
                </div>
                <div className="book-scrub-preview__pages">
                  {isMatter(previewPage) ? <span>{previewPage.label}</span>
                    : previewPage.pages === 2 ? <><span>Page {previewPage.page}</span><span>Page {previewPage.page + 1}</span></>
                    : <span>Page {previewPage.page}</span>}
                </div>
              </div>
            )}
          </div>
        </footer>
      ) : <button type="button" className="book-quiet-position" inert={away} onClick={() => setControls(true)} aria-label="Show the filmstrip">{place}</button>}

      {installed && controls && <button ref={menuButton} type="button" className="book-menu-button" onClick={() => setMenu(true)} aria-label="Reader menu" aria-haspopup="dialog" aria-expanded={menu}><MoreHorizSharp /></button>}
      {installed && (
        <Drawer anchor="bottom" open={menu} onClose={() => setMenu(false)} slotProps={{ paper: { className: 'book-options book-sheet', role: 'dialog', 'aria-label': 'Reader menu' } as object }}>
          <div className="book-sheet__head">
            <p><strong>{isMatter(current) ? 'Volume 1' : issue?.name || `Issue ${current.issue}`}</strong><span>{place}{pageWord ? ` · ${pageWord}` : ''}</span></p>
            <Button variant="outlined" color="inherit" onClick={() => setMenu(false)}>Close</Button>
          </div>
          <div className="book-sheet__rows">
            {!away && <button type="button" onClick={() => { setMenu(false); setLibraryAnchor(menuButton.current); setLibrary('contents'); }}><FormatListBulletedSharp aria-hidden="true" />Contents</button>}
            {!away && <button type="button" onClick={toggleBookmark} aria-pressed={bookmarked}>{bookmarked ? <BookmarkSharp aria-hidden="true" /> : <BookmarkBorderSharp aria-hidden="true" />}{bookmarked ? 'Remove bookmark' : 'Bookmark this spread'}</button>}
            {fromArticle
              ? <button type="button" onClick={() => navigate(-1)}><ArrowBackSharp aria-hidden="true" />Back to the article</button>
              : <Link to="/read"><ArrowBackSharp aria-hidden="true" />Back to the shelf</Link>}
          </div>
          <Switch label="Scroll single pages" checked={mode === 'scroll'} onChange={checked => changeMode(checked ? 'scroll' : 'read')} />
          {__WORKSHOP_ART__ && hasWorkshopArt && <Switch label="Workshop art" checked={workshop} onChange={setWorkshop} />}
        </Drawer>
      )}
      <ReaderLibrary view={library} setView={setLibrary} close={() => { setLibrary(null); setLibraryAnchor(null); }} anchorEl={libraryAnchor} issues={issues} spreads={readerSpreads} pages={readerPages} images={thumbnails} active={active} bookmarks={bookmarks} go={go} goSaved={goSaved} goToIssue={goToIssue} />
      {preparing && <PreparingOverlay preparing={preparing} />}
      <Popover open={!!optionsAnchor} anchorEl={optionsAnchor} onClose={() => setOptionsAnchor(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { className: 'book-options' } }}>
        <div role="dialog" aria-label="Reading options">
          {/* One toggle. Scrolling is always single pages; off means spreads. */}
          <Switch label="Scroll single pages" checked={mode === 'scroll'} onChange={checked => changeMode(checked ? 'scroll' : 'read')} />
          {/* Previews and staging only: the newer pages of the workshop edition against the hosted book. */}
          {__WORKSHOP_ART__ && hasWorkshopArt && <Switch label="Workshop art" checked={workshop} onChange={setWorkshop} />}
        </div>
      </Popover>
      <Snackbar open={!!notice} message={notice} autoHideDuration={3500} onClose={() => setNotice('')} />
    </section>
  );
}
