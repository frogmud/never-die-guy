/**
 * WikiIndex - browse the comic wiki.
 *
 * Keeps the Diepedia layout: centred pixel title, triangle-marked tabs, a
 * rounded table card with a pill search, and a card grid that mobile always
 * gets. Cells carry their own skeletons so nothing pops in. The data behind it
 * is the comic articles compiled from Markdown.
 *
 * NEVER DIE GUY
 */

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { Link as RouterLink, useLocation, useNavigate, useNavigationType, useParams, useSearchParams } from 'react-router-dom';
import {
  Box,
  Chip as FilterChip,
  IconButton,
  Paper,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/SearchSharp';
import CloseSharpIcon from '@mui/icons-material/CloseSharp';
import ViewListIcon from '@mui/icons-material/ViewListSharp';
import GridViewIcon from '@mui/icons-material/GridViewSharp';
import content from 'virtual:ndg-wiki';
import type { Article } from '../../../../../content/wiki/types';
import { SortableHeader, useIsMobile } from '../../components/ds';
import { tokens } from '../../theme';
import { type } from '../../styles/type';
import { useArtwork } from './comic/artwork-project';
import { artworkFor, matterArtFor, readerArtFor } from './comic/in-app-art';
// From groups.ts itself: taking `groups` by way of ComicWiki put the whole
// article component in the index's download.
import { browseCategory, categoryOrder, groups, listName } from './comic/groups';
import { CARD_SIZES, PAGE_CHIP, WikiArticleCard, WikiArtworkCell, WikiPageCard, placeholderLabel } from './WikiArticleCard';
import { WIKI_LINK, WIKI_LINK_HOVER } from './colors';
import { SORT_LABEL_ID, WikiFilterSheet, WikiSearchField, WikiSortChip, wikiChipSx } from './WikiFilterSheet';
import { matchingRoutes, searchSections } from './search-index';
import { SAVED_SLUG, useSavedArticles } from './saved';
import { isSearchEntry } from '../../utils/installed';
import { BOOKMARKS_KEY, BOOKMARK_SIDES_KEY, bookmarkArrival, pageLabel, parseBookmarkSides, parseBookmarks, type Side } from './comic/reader-state';
import inApp from 'virtual:ndg-in-app';
import { hostedArt } from '../../../../../content/wiki/hosted-art';
import { buildReaderPages, isMatter } from './comic/reader-matter';
import { SORT_OPTIONS, compareArticles, configOf, defaultSort, readSort, sortKeyOf, writeSort, type Sort } from './wiki-sort';
import { Button, Chip, EmptyState, Select } from '@neverdieguy/ui';
import { PAGE_TITLES, inDiepedia, usePageTitle } from '../../data/page-titles';

const LAZY_LOAD_BATCH_SIZE = 15;

/**
 * Card zoom steps, small to large. Zoom changes the column count rather than
 * scaling a fixed layout, so the cards stay a real grid at every step; the
 * card itself takes its type and padding from the matching CARD_SIZES entry.
 */
const CARD_ZOOM = [
  { columns: { xs: 3, sm: 5, md: 7 }, size: CARD_SIZES[0] },
  { columns: { xs: 2, sm: 3, md: 4 }, size: CARD_SIZES[1] },
  { columns: { xs: 1, sm: 2, md: 3 }, size: CARD_SIZES[2] },
];
const DEFAULT_ZOOM = 1;
/**
 * A phone is one column of the middle card size and has no zoom (creator,
 * September 25): the cards read at phone width and the header stays a line.
 */
const MOBILE_STEP = { columns: { xs: 1, sm: 2, md: 3 }, size: CARD_SIZES[1] };
/** Table thumbnails. Big enough to read a face and to carry the row (creator, September 26: bigger). */
const TABLE_ART = 96;

/** The table row: the whole row opens the article and its hover underlines the name. */
const TABLE_ROW_SX = { cursor: 'pointer', '&:hover .wiki-row__name': { textDecoration: 'underline', color: WIKI_LINK_HOVER } };

/** The name link: a real link that truncates inside its fixed column. */
const KNOWN_ROUTES: ReadonlySet<string> = new Set(content.articles.map((a) => a.route));

/**
 * The comic pages the reader bookmarked, for the Saved tab: read from the
 * reader's own keys, never written. Each opens the reader at its page; the
 * reader is where a bookmark is made and removed.
 */
interface SavedPage {
  id: string;
  label: string;
  issue?: string;
  /** The issue's number alone, for the table's column. */
  number?: number;
  side?: Side;
  /** The matter slot its picture is filed under; a numbered spread has none. */
  matter?: string;
  /** What stands in the frame while there is no picture: the first page's number. */
  mark: string;
}
function readSavedPages(): SavedPage[] {
  try {
    const sides = parseBookmarkSides(localStorage.getItem(BOOKMARK_SIDES_KEY));
    // The reader's own page list (`buildReaderPages`, as ComicReader builds
    // it): the numbered spreads and the pages around them that this build
    // has, the cover, the contents, the back matter. A bookmark can sit on
    // any of them, and one on a page the book no longer has is read as the
    // page that took its place, exactly as the reader opens it. The pages
    // around the book have no number: they go by their name.
    const pages = buildReaderPages(content.spreads, inApp, hostedArt.slots);
    return parseBookmarks(localStorage.getItem(BOOKMARKS_KEY), pages).flatMap((id): SavedPage[] => {
      const spread = pages.find((page) => page.id === id);
      if (!spread) return [];
      if (isMatter(spread)) return [{ id, label: spread.label, issue: 'Volume 1', matter: spread.slot, mark: 'V1' }];
      const guide = content.articles.find((a) => a.category === 'issues' && a.issue === spread.issue);
      const label = pageLabel(spread, sides[id]);
      return [{ id, side: sides[id], mark: label.split('–')[0], number: spread.issue, label: `${label.includes('–') ? 'Pages' : 'Page'} ${label}`, issue: guide ? `Issue ${guide.issue}, ${guide.name}` : spread.issue ? `Issue ${spread.issue}` : undefined }];
    });
  } catch { return []; }
}

/** How many section matches the index lists; a short word can match hundreds. */
const WITHIN_LIMIT = 30;
const WITHIN_ROW_SX = {
  display: 'block', p: 1.5, borderRadius: 1, textDecoration: 'none',
  border: `1px solid ${tokens.colors.border}`, bgcolor: tokens.colors.background.paper,
  '&:hover .within__title': { color: WIKI_LINK_HOVER, textDecoration: 'underline', textUnderlineOffset: '3px' },
};
const TABLE_NAME_SX = { ...type.body1, display: 'block', color: WIKI_LINK, textDecoration: 'none', textUnderlineOffset: '3px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' };

/**
 * How long the list reads as settling after the order or a filter changes.
 * The sort itself is synchronous; this beat is so the reorder reads as a
 * response and not a jump (creator, September 26, 2026).
 */
const SETTLE_MS = 220;

/** How many articles an empty list offers as a way on. */
const SUGGESTIONS = 3;


function WikiTextCell({
  children,
  color = tokens.colors.text.secondary,
  loading = false,
  skeletonWidth = '60%',
  sx,
}: {
  children: ReactNode;
  color?: string;
  loading?: boolean;
  skeletonWidth?: number | string;
  sx?: Record<string, unknown>;
}) {
  if (loading) {
    return <Skeleton variant="text" width={skeletonWidth} sx={{ bgcolor: tokens.colors.background.elevated }} />;
  }
  // The table never scrolls sideways, so a long value truncates instead of
  // widening its column. No title= tooltip: the table has none (creator,
  // September 26); the name column carries its own link and styles.
  return (
    <Typography
      sx={{
        ...type.body2,
        color,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        ...sx,
      }}
    >
      {children}
    </Typography>
  );
}

export function WikiIndex() {
  const { category } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isMobile = useIsMobile();
  const artwork = useArtwork(content.review);

  // Seeded from ?q= so the sidebar's "View all results" lands with the search
  // already applied.
  const [query, setQuery] = useState(() => searchParams.get('q') ?? '');
  // A second search from the sidebar while this page is already up arrives as
  // a new ?q= on the same mounted component; the initializer above ran once.
  const urlQuery = searchParams.get('q');
  const location = useLocation();
  useEffect(() => { if (urlQuery !== null) setQuery(urlQuery); }, [urlQuery, location.key]);
  // The words ride in the address as they are typed (November 14, 2026), so
  // Back from a result returns to the search and the page can be shared. The
  // entry is rewritten in place, as the lightbox does with ?art=: no new
  // history entry per keystroke, and the scroll memory keeps its place.
  useEffect(() => {
    const url = new URL(window.location.href);
    const q = query.trim();
    if ((url.searchParams.get('q') ?? '') === q) return;
    if (q) url.searchParams.set('q', q); else url.searchParams.delete('q');
    window.history.replaceState(window.history.state, '', url.toString());
  }, [query]);
  // A tab change keeps the words in the address, so a reload or a shared
  // link of the new tab comes back filtered as the page was (N4).
  const goTab = useCallback((value: string) => {
    const q = query.trim();
    navigate({ pathname: value === 'all' ? '/wiki' : `/wiki/${value}`, search: q ? `?q=${encodeURIComponent(q)}` : '' });
  }, [navigate, query]);
  // The phone's search and filter sheet. It only opens and closes; the
  // filters live here and both surfaces read them, so nothing is lost
  // across a resize. A page arriving with a query shows the query as a chip.
  const [sheetOpen, setSheetOpen] = useState(false);
  // The installed layout's Search tab lands here with its word in the entry
  // (BottomNav): the page opens on the search, each time the tab is pressed.
  // Only on the way in: Back to this entry, or a reload of it, returns to the
  // results and leaves the sheet shut.
  const arrival = useNavigationType();
  const searchAsked = arrival !== 'POP' && isSearchEntry(location.state);
  useEffect(() => { if (searchAsked && isMobile) setSheetOpen(true); }, [searchAsked, isMobile, location.key]);
  // Cards by default. The artwork is the point of this index, and mobile was
  // already forced to cards, so the table is the deliberate choice now.
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('grid');
  const [zoom, setZoom] = useState(DEFAULT_ZOOM);
  // The reader's sort, once chosen, holds across the tabs and through the
  // session (the walk into an article and back remounts this page, and it
  // used to come back unsorted); until then each tab has its own default
  // (issue guides by issue).
  const [chosenSort, setChosenSortState] = useState<Sort | null>(() => readSort());
  const setChosenSort = useCallback((sort: Sort | null) => {
    setChosenSortState(sort);
    writeSort(sort);
  }, []);
  const [visibleCount, setVisibleCount] = useState(LAZY_LOAD_BATCH_SIZE);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const tabRow = useRef<HTMLElement>(null);

  const effectiveViewMode = isMobile ? 'grid' : viewMode;
  const emptyDirection = effectiveViewMode === 'table' ? 'row' : 'column';
  const step = isMobile ? MOBILE_STEP : CARD_ZOOM[zoom];
  // Saved is a tab of its own (`/wiki/saved`, November 14, 2026): the
  // articles the reader saved, with the comic pages they bookmarked under them.
  const onSaved = category === SAVED_SLUG;
  const activeTab = onSaved ? SAVED_SLUG : category && groups[category] ? browseCategory(category) : 'all';
  usePageTitle(onSaved ? PAGE_TITLES.saved : activeTab === 'all' ? PAGE_TITLES.diepedia : inDiepedia(groups[category!]));
  const { saved } = useSavedArticles(KNOWN_ROUTES);
  const inActiveTab = useCallback((a: Article) => activeTab === 'all' || (onSaved ? saved.includes(a.route) : browseCategory(a.category) === activeTab), [activeTab, onSaved, saved]);
  const savedPages = useMemo(() => (onSaved ? readSavedPages() : []), [onSaved]);
  // Memoised on purpose: the effects below key on it, and a fresh object on
  // every render restarted the settle beat and reset the lazy-load count each
  // time, so the table flashed forever and never loaded past the first batch
  // (creator, September 26, 2026).
  const sortConfig: Sort = useMemo(() => chosenSort ?? defaultSort(activeTab), [chosenSort, activeTab]);
  const sortKey = sortKeyOf(sortConfig);
  // The phone's pill row centres the active category, on arrival and on
  // change. Horizontal only: scrollIntoView could also move the page.
  useEffect(() => {
    const row = tabRow.current;
    const active = row?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!row || !active) return;
    row.scrollLeft = active.offsetLeft - row.offsetLeft - (row.clientWidth - active.offsetWidth) / 2;
  }, [activeTab, isMobile]);

  const tabs = useMemo(() => {
    const present = new Set(content.articles.map((a) => browseCategory(a.category)));
    return categoryOrder.filter((c) => present.has(c));
  }, []);

  // The sidebar's matcher (search-index.ts), so the two never disagree (W4):
  // name, aliases, category, lead, and every heading and section.
  const filtered = useMemo(() => {
    const matched = query.trim() ? matchingRoutes(query) : null;
    return content.articles.filter(
      (a) => inActiveTab(a) && (!matched || matched.has(a.route))
    );
  }, [inActiveTab, query]);
  // Within articles: the sections that carry the words, each a link to its
  // heading. Held to the tab like the list above it.
  const sectionHits = useMemo(() => {
    const inTab = new Set(content.articles.filter(inActiveTab).map((a) => `${a.category}/${a.id}`));
    return searchSections(query).filter((hit) => inTab.has(hit.result.key));
  }, [inActiveTab, query]);

  const sorted = useMemo(() => [...filtered].sort(compareArticles(sortConfig)), [filtered, sortConfig]);
  // The bookmarked pages sit in the same list, after the articles and in the
  // order they were bookmarked. The find field reads their page numbers and
  // their issue: every word, anywhere.
  const pages = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return savedPages.filter((page) => {
      const text = `${page.label} ${page.issue ?? ''} ${PAGE_CHIP}`.toLowerCase();
      return words.every((word) => text.includes(word));
    });
  }, [savedPages, query]);
  const total = sorted.length + pages.length;

  useEffect(() => setVisibleCount(LAZY_LOAD_BATCH_SIZE), [activeTab, query, sortKey]);

  // The list settles for a beat when its order or a filter changes; the
  // heading's count is the answer and updates at once. Not on arrival.
  const [settling, setSettling] = useState(false);
  const arrived = useRef(false);
  useEffect(() => {
    if (!arrived.current) { arrived.current = true; return; }
    setSettling(true);
    const timer = window.setTimeout(() => setSettling(false), SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [activeTab, query, sortKey]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisibleCount((prev) => Math.min(prev + LAZY_LOAD_BATCH_SIZE, sorted.length));
        }
      },
      { rootMargin: '320px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
    // visibleCount is a dependency on purpose: an observer only reports
    // crossings, so when a batch lands and the sentinel is still on screen
    // (small cards on a tall window) nothing fires again. Re-observing after
    // each batch asks the question once more until the list is complete.
  }, [sorted.length, visibleCount]);

  const visible = sorted.slice(0, visibleCount);
  const activeLabel = onSaved ? 'Saved' : activeTab === 'all' ? 'All articles' : groups[activeTab] || activeTab;

  const handleSort = (column: string) =>
    setChosenSort(sortConfig.column === column
      ? { column, direction: sortConfig.direction === 'asc' ? 'desc' : 'asc' }
      : { column, direction: 'asc' });
  /** The phone sheet's sort: a full field, a thumb's height. The desktop has the chip. */
  const sortField = (
    <Select
      labelId={SORT_LABEL_ID}
      value={sortKey}
      options={SORT_OPTIONS}
      onChange={(v) => setChosenSort(configOf(v as typeof sortKey))}
      sx={{ '& .MuiOutlinedInput-root': { minHeight: 48, fontSize: '1rem' } }}
    />
  );

  const portraitFor = (a: Article) => artworkFor(artwork.project, a.category, a.id, 'thumbnail');
  const pageArtFor = (page: SavedPage) => page.matter ? matterArtFor(artwork.project, page.matter, true) : readerArtFor(artwork.project, page.id, true);
  // The pages follow the last article, so they wait for the list to finish loading.
  const visiblePages = visibleCount >= sorted.length ? pages : [];
  const empty = !total && !sectionHits.length;
  const filtersActive = !!query.trim();
  // An empty list offers three articles with his drawing as a way on,
  // drawn fresh when the list empties or the tab changes, and held while the
  // reader keeps typing (creator, November 21, 2026).
  // Refresh suggestions draws three more, and the skull laughs: at that, and
  // at the view switching under him (creator, November 21, 2026).
  const [redraw, setRedraw] = useState(0);
  const [giggle, setGiggle] = useState(0);
  const refreshSuggestions = () => { setRedraw((n) => n + 1); setGiggle((n) => n + 1); };
  const switchView = (mode: 'table' | 'grid') => { if (mode !== viewMode) setGiggle((n) => n + 1); setViewMode(mode); };
  const suggestions = useMemo(() => {
    if (!empty) return [];
    const drawn = content.articles.filter((a) => artworkFor(artwork.project, a.category, a.id, 'thumbnail'));
    for (let i = drawn.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [drawn[i], drawn[j]] = [drawn[j], drawn[i]];
    }
    return drawn.slice(0, SUGGESTIONS);
  }, [empty, activeTab, artwork.project, redraw]);
  const suggestionChips = suggestions.length ? (
    <>
      <Typography component="span" sx={{ ...type.body2, color: tokens.colors.text.secondary }}>Try</Typography>
      {suggestions.map((a) => (
        <FilterChip key={a.route} component={RouterLink} to={a.route} clickable label={listName(a)} sx={wikiChipSx} />
      ))}
    </>
  ) : undefined;
  // The empty state's one button, wherever there is something to draw from.
  const refreshAction = suggestions.length ? <Button variant="outlined" size="small" onClick={refreshSuggestions}>Refresh suggestions</Button> : undefined;

  return (
    <Box sx={{ overflowX: 'hidden' }}>
      {isMobile && (
        <WikiFilterSheet
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          query={query}
          onQueryChange={setQuery}
          sort={sortField}
          count={total}
          onClear={() => setQuery('')}
        />
      )}

      <Typography
        variant="h1"
        sx={{ ...type.articleTitle, textAlign: 'center', mb: { xs: 2.5, sm: 3 } }}
      >
        Diepedia
      </Typography>

      {/* On a phone the categories are a row of pills in a plain scroller
          that centres the active one on arrival (creator, September 25: the
          MUI strip scrolled back to All on navigation and hid the rest). */}
      {isMobile ? (
        <Box
          ref={tabRow}
          component="nav"
          aria-label="Categories"
          sx={{
            display: 'flex',
            gap: 1,
            overflowX: 'auto',
            scrollbarWidth: 'none',
            '&::-webkit-scrollbar': { display: 'none' },
            // Bleed to the shell's gutter so the row scrolls edge to edge.
            mx: -2.5,
            px: 2.5,
            mb: 2,
          }}
        >
          {[['all', 'All'] as const, ...tabs.map((c) => [c, groups[c] || c] as const), [SAVED_SLUG, 'Saved'] as const].map(([value, label]) => {
            const on = value === activeTab;
            return (
              <Box
                key={value}
                component="button"
                type="button"
                aria-current={on ? 'page' : undefined}
                onClick={() => goTab(value)}
                sx={{
                  flex: '0 0 auto',
                  height: 44,
                  px: 2,
                  borderRadius: 999,
                  border: '1px solid',
                  borderColor: on ? tokens.colors.text.primary : tokens.colors.border,
                  bgcolor: on ? 'rgba(255,255,255,0.08)' : 'transparent',
                  color: on ? tokens.colors.text.primary : tokens.colors.text.secondary,
                  fontFamily: 'inherit',
                  fontSize: '1.0625rem',
                  fontWeight: 500,
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                  '&:focus-visible': { outline: `2px solid ${tokens.colors.text.primary}`, outlineOffset: 2 },
                }}
              >
                {label}
              </Box>
            );
          })}
        </Box>
      ) : (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 2, maxWidth: '100%' }}>
        <Tabs
          value={activeTab}
          onChange={(_, v) => goTab(v)}
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
          sx={{
            maxWidth: '100%',
            '& .MuiTabs-indicator': { display: 'none' },
            '& .MuiTab-root': {
              color: tokens.colors.text.secondary,
              textTransform: 'none',
              fontWeight: 500,
              fontSize: '0.9375rem',
              lineHeight: 20 / 15,
              minHeight: 56,
              px: 3,
              position: 'relative',
              // The active tab is colour and the triangle only: a weight
              // change moved every label (creator, September 26, 2026).
              '&.Mui-selected': {
                color: tokens.colors.text.primary,
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  top: 4,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: 0,
                  height: 0,
                  borderLeft: '6px solid transparent',
                  borderRight: '6px solid transparent',
                  borderTop: `6px solid ${tokens.colors.text.primary}`,
                },
              },
            },
          }}
        >
          <Tab value="all" label="All" />
          {tabs.map((c) => (
            <Tab key={c} value={c} label={groups[c] || c} />
          ))}
          <Tab value={SAVED_SLUG} label="Saved" />
        </Tabs>
      </Box>
      )}


      <Paper
        aria-busy={settling}
        sx={{
          bgcolor: tokens.colors.background.paper,
          border: `1px solid ${tokens.colors.border}`,
          borderRadius: '30px',
          overflow: 'hidden',
          mb: 3,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1.5,
            flexWrap: 'wrap',
            px: { xs: 2, md: 3 },
            py: 2.25,
            borderBottom: `1px solid ${tokens.colors.border}`,
          }}
        >
          <Typography component="h2" variant="h3" sx={{ m: 0 }}>
            {activeLabel} ({total})
          </Typography>
          {/* Desktop order, left to right (creator, September 26, 2026): the
              view's own controls, then the sort chip, then the find field. */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
            {isMobile && (
              <IconButton
                onClick={() => setSheetOpen(true)}
                aria-label="Search and filter"
                aria-haspopup="dialog"
                aria-expanded={sheetOpen}
              >
                <SearchIcon sx={{ color: filtersActive ? tokens.colors.text.primary : tokens.colors.text.disabled }} />
              </IconButton>
            )}
            {/* Zoom only means something for cards, so it is hidden with the
                table. A phone is one column and has no zoom. */}
            {effectiveViewMode === 'grid' && !isMobile && (
              // One slider over the three card sizes (creator, November 16, 2026;
              // two buttons before). A native range input: arrow keys step it,
              // and it adds nothing to the route's download.
              <Box
                component="input"
                type="range"
                min={0}
                max={CARD_ZOOM.length - 1}
                step={1}
                value={zoom}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setZoom(Number(e.target.value))}
                aria-label="Card size"
                aria-valuetext={['Small cards', 'Medium cards', 'Large cards'][zoom]}
                sx={{ width: 96, height: 32, m: 0, accentColor: tokens.colors.text.primary, cursor: 'pointer' }}
              />
            )}
            {!isMobile && (
              <Box sx={{ display: 'flex', gap: 0.5 }}>
                {/* Cards first: it is the default view, so the buttons run in
                    the same order the reader meets them. */}
                <IconButton size="small" onClick={() => switchView('grid')} aria-label="Card view">
                  <GridViewIcon
                    fontSize="small"
                    sx={{ color: viewMode === 'grid' ? tokens.colors.text.primary : tokens.colors.text.disabled }}
                  />
                </IconButton>
                <IconButton size="small" onClick={() => switchView('table')} aria-label="Table view">
                  <ViewListIcon
                    fontSize="small"
                    sx={{ color: viewMode === 'table' ? tokens.colors.text.primary : tokens.colors.text.disabled }}
                  />
                </IconButton>
              </Box>
            )}
            {!isMobile && (
              <>
                {/* One sort for every tab and both views; the table's headers write the same state. */}
                <WikiSortChip
                  sort={sortConfig}
                  fallback={defaultSort(activeTab)}
                  onChange={(key) => setChosenSort(configOf(key))}
                  onClear={() => setChosenSort(null)}
                />
                <WikiSearchField value={query} onChange={setQuery} width={140} />
              </>
            )}
          </Box>
          {/* On a phone the strip and the field are in the sheet, so an
              active filter shows here as a chip that clears it. */}
          {isMobile && filtersActive && (
            <Box sx={{ flexBasis: '100%', display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {query.trim() && <FilterChip label={`“${query.trim()}”`} onDelete={() => setQuery('')} deleteIcon={<CloseSharpIcon />} sx={wikiChipSx} />}
            </Box>
          )}
        </Box>

        {empty ? (
          // One skull for every list with nothing in it. An empty Saved tab says
          // how to fill it. The button draws three more suggestions.
          // The table reads across, so its empty state lies on its side; the
          // cards keep the skull over the words.
          query.trim() ? (
            <EmptyState
              direction={emptyDirection}
              jaw={giggle ? 'speak' : 'gape'}
              replay={giggle}
              message={`No articles match “${query.trim()}”`}
              action={refreshAction}
              suggestions={suggestionChips}
            />
          ) : onSaved ? (
            <EmptyState
              direction={emptyDirection}
              replay={giggle}
              message="Nothing saved yet"
              detail="Choose Save at the end of an article, or bookmark a page in the reader."
              action={refreshAction}
              suggestions={suggestionChips}
            />
          ) : (
            <EmptyState direction={emptyDirection} jaw={giggle ? 'speak' : 'still'} replay={giggle} action={refreshAction} message={content.articles.length ? 'No articles in this view' : 'No articles are published in this build'} suggestions={suggestionChips} />
          )
        ) : effectiveViewMode === 'table' ? (
          <Box>
            {/*
              No sideways scroll. tableLayout 'fixed' makes the column widths
              below authoritative, so a narrow viewport tightens the columns and
              long names ellipsis inside them instead of pushing the table wider.
            */}
            <Table sx={{ width: '100%', tableLayout: 'fixed' }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ width: TABLE_ART + 32 }} />
                  <SortableHeader column="name" label="Name" sortConfig={sortConfig} onSort={handleSort} width="50%" />
                  <SortableHeader column="category" label="Category" sortConfig={sortConfig} onSort={handleSort} width="25%" />
                  <SortableHeader column="first" label="First appears" sortConfig={sortConfig} onSort={handleSort} width="25%" />
                </TableRow>
              </TableHead>
              <TableBody>
                {settling ? visible.map((a) => (
                  <TableRow key={a.route}>
                    <TableCell sx={{ py: 1 }}>
                      <Skeleton variant="rectangular" width={TABLE_ART} height={TABLE_ART} sx={{ bgcolor: tokens.colors.background.elevated, borderRadius: 0.5 }} />
                    </TableCell>
                    <TableCell><WikiTextCell loading skeletonWidth="50%">{''}</WikiTextCell></TableCell>
                    <TableCell><Skeleton variant="rounded" width={72} height={22} sx={{ bgcolor: tokens.colors.background.elevated, borderRadius: 999 }} /></TableCell>
                    <TableCell><WikiTextCell loading skeletonWidth={56}>{''}</WikiTextCell></TableCell>
                  </TableRow>
                )) : visible.map((a) => (
                  /* The whole row opens the article; the name is a real link
                     (middle click, copy), and the row's hover underlines it.
                     No tooltip: the underline is the whole cue (creator,
                     September 26). */
                  <TableRow key={a.route} hover onClick={() => navigate(a.route)} sx={TABLE_ROW_SX}>
                    <TableCell sx={{ py: 1 }}>
                      <WikiArtworkCell src={portraitFor(a)} alt={a.name} fallback={placeholderLabel(a)} size={TABLE_ART} />
                    </TableCell>
                    <TableCell>
                      <Typography
                        component={RouterLink}
                        to={a.route}
                        className="wiki-row__name"
                        onClick={(e: React.MouseEvent) => e.stopPropagation()}
                        sx={TABLE_NAME_SX}
                      >
                        {listName(a)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {/* A design-system chip, outline and neutral, so the label reads as a
                          tag rather than competing with the name or the art. */}
                      <Chip label={groups[a.category] || a.category} variant="outline" color="neutral" />
                    </TableCell>
                    <TableCell>
                      {/* Derived from each article's earliest citation, so it is
                          filled for everything that touches the comic. The rest
                          is world background, and says so. */}
                      <WikiTextCell color={tokens.colors.text.primary} skeletonWidth={56}>
                        {a.firstAppearance ? `Issue ${a.firstAppearance.number}` : 'Background'}
                      </WikiTextCell>
                    </TableCell>
                  </TableRow>
                ))}
                {visiblePages.map((page) => {
                  const to = `/read?spread=${page.id}`;
                  const arrival = bookmarkArrival(page.id, page.side);
                  return (
                    <TableRow key={`page:${page.id}`} hover onClick={() => navigate(to, { state: arrival })} sx={TABLE_ROW_SX}>
                      <TableCell sx={{ py: 1 }}>
                        <WikiArtworkCell src={pageArtFor(page)} alt="" fallback={page.mark} size={TABLE_ART} />
                      </TableCell>
                      <TableCell>
                        <Typography component={RouterLink} to={to} state={arrival} className="wiki-row__name" onClick={(e: React.MouseEvent) => e.stopPropagation()} sx={TABLE_NAME_SX}>
                          {page.label}
                        </Typography>
                      </TableCell>
                      <TableCell><Chip label={PAGE_CHIP} variant="outline" color="neutral" /></TableCell>
                      <TableCell>
                        <WikiTextCell color={tokens.colors.text.primary} skeletonWidth={56}>{page.number ? `Issue ${page.number}` : page.issue}</WikiTextCell>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Box>
        ) : (
          /*
            A fixed column count, not a twelfths span. minmax(0, 1fr) is the
            part that matters: a bare 1fr track is minmax(auto, 1fr), which
            refuses to shrink under its content, so one long name pushed the
            whole row wider than the screen. With a 0 minimum the tracks always
            split the width evenly and the card contents fit themselves in.
          */
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: `repeat(${step.columns.xs}, minmax(0, 1fr))`,
                sm: `repeat(${step.columns.sm}, minmax(0, 1fr))`,
                md: `repeat(${step.columns.md}, minmax(0, 1fr))`,
              },
              gap: 2,
              p: { xs: 2, md: 3 },
              // The cards dim for the settle beat and take no clicks.
              opacity: settling ? 0.5 : 1,
              pointerEvents: settling ? 'none' : 'auto',
              transition: 'opacity 120ms ease',
            }}
          >
            {visible.map((a) => (
              <Box key={a.route} sx={{ minWidth: 0 }}>
                {/* On a category view the tab and the heading already say the
                    category, so the cards drop their chip; issue guides keep
                    their issue number either way. */}
                <WikiArticleCard article={a} portrait={portraitFor(a)} size={step.size} showCategory={activeTab === 'all' || onSaved} />
              </Box>
            ))}
            {visiblePages.map((page) => (
              <Box key={`page:${page.id}`} sx={{ minWidth: 0 }}>
                <WikiPageCard to={`/read?spread=${page.id}`} state={bookmarkArrival(page.id, page.side)} art={pageArtFor(page)} fallback={page.mark} name={page.label} issue={page.issue} size={step.size} />
              </Box>
            ))}
          </Box>
        )}

        {visiblePages.length > 0 && (
          <Typography component="p" sx={{ ...type.body2, color: tokens.colors.text.secondary, textAlign: 'center', px: 2, pb: 2.5 }}>
            Comic pages are bookmarks from the reader. Add or remove them there.
          </Typography>
        )}

        <div ref={sentinelRef} />
        {visibleCount < sorted.length && (
          <Box sx={{ p: 2, textAlign: 'center', fontSize: 13, color: tokens.colors.text.disabled }}>
            Showing {visible.length} of {sorted.length}
          </Box>
        )}
      </Paper>

      {sectionHits.length > 0 && (
        <Box component="section" aria-labelledby="within-articles" sx={{ mt: 4 }}>
          <Typography id="within-articles" variant="h2" sx={{ ...type.subheading, mb: 1.5 }}>
            Within articles <Box component="span" sx={{ ...type.body2, color: tokens.colors.text.secondary }}>{sectionHits.length}</Box>
          </Typography>
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1 }}>
            {sectionHits.slice(0, WITHIN_LIMIT).map((hit) => (
              <Box component="li" key={hit.key}>
                <Box component={RouterLink} to={hit.route} sx={WITHIN_ROW_SX}>
                  <Box component="span" className="within__title" sx={{ ...type.body1, display: 'block', color: WIKI_LINK }}>
                    {hit.section ? `${hit.result.name}: ${hit.section}` : hit.result.name}
                  </Box>
                  <Box component="span" sx={{ ...type.body2, display: 'block', color: tokens.colors.text.secondary, overflowWrap: 'anywhere' }}>
                    {hit.snippet[0]}{hit.snippet[1] && <Box component="mark" sx={{ bgcolor: 'transparent', color: tokens.colors.text.primary, fontWeight: 500 }}>{hit.snippet[1]}</Box>}{hit.snippet[2]}
                  </Box>
                </Box>
              </Box>
            ))}
          </Box>
          {sectionHits.length > WITHIN_LIMIT && (
            <Box sx={{ p: 2, textAlign: 'center', fontSize: 13, color: tokens.colors.text.disabled }}>
              Showing {WITHIN_LIMIT} of {sectionHits.length}. More words narrow the list.
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
}
