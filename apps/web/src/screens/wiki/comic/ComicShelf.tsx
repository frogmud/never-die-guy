import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { IconButton, Menu, MenuItem, ListItemIcon, ListItemText, Snackbar } from '@mui/material';
import MoreVertSharp from '@mui/icons-material/MoreVertSharp';
import PlayArrowSharp from '@mui/icons-material/PlayArrowSharp';
import MenuBookSharp from '@mui/icons-material/MenuBookSharp';
import OpenInNewSharp from '@mui/icons-material/OpenInNewSharp';
import LinkSharp from '@mui/icons-material/LinkSharp';
import ViewListIcon from '@mui/icons-material/ViewListSharp';
import GridViewIcon from '@mui/icons-material/GridViewSharp';
import content from 'virtual:ndg-reader';
import inApp from 'virtual:ndg-in-app';
import type { ReaderIssue } from '../../../../../../content/wiki/types';
import { buildReaderPages, chapterOpenings, isMatter, nearestSpread, type ReaderPage } from './reader-matter';
import { POSITION_KEY, SIDE_KEY, pageLabel, parseSide } from './reader-state';
import { statusFor } from './shelf-status';
import { hostedArt } from '../../../../../../content/wiki/hosted-art';
import { useArtwork } from './artwork-project';
import { matterArtFor, readerArtFor } from './reader-art';
import { READER_HOST, coverFor } from './reader-host';
import { preloadReaderImages } from './reader-preload';
import { PreparingOverlay, usePreparing } from './ReaderPreparing';
import './comic-shelf.css';
import { PAGE_TITLES, usePageTitle } from '../../../data/page-titles';

/**
 * The shelf - what `/read` shows before you are reading anything.
 *
 * The reader used to be the whole of `/read`, so opening the comic dropped you
 * back wherever you stopped with no way to look at the book as a book. This is
 * the room you walk into first: every issue, cover out.
 *
 * A spread in the URL still goes straight to the reader, because that is what
 * the wiki's spread citations link to and what resuming does. Only a bare
 * `/read` lands here.
 *
 * NEVER DIE GUY
 */


function stored(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * An issue cover: the chapter's own cover page since December 6, 2026, when
 * each chapter opens on it, else the artwork selected for its wiki article.
 *
 * These are real 2:3 covers, not spreads, so they do not go through
 * ReaderArtwork - that frame is spread-shaped and labels itself with a spread
 * number. A missing cover falls back to the issue number and name rather than
 * an empty box.
 */
function Cover({ article, src }: { article: ReaderIssue; src?: string }) {
  const [failed, setFailed] = useState(false);
  const number = String(article.issue ?? 0).padStart(2, '0');

  if (!src || failed) {
    return (
      <div className="comic-shelf__fallback" aria-hidden="true">
        <span>{number}</span>
        <strong>{article.name}</strong>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={`Cover of issue ${number}, ${article.name}`}
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
}

/**
 * Whether an issue has a menu: what it offers past reading is the issue
 * guide, a second window and a link to copy, and each is the host's to give
 * (reader-host.ts). The standalone game gives none.
 */
const MENU = READER_HOST.wiki || READER_HOST.ownWindow || READER_HOST.address;

/** The issue guide's opening paragraph, used as the list-view description. */
const blurb = (article: ReaderIssue): string => article.lead;

export function ComicShelf() {
  usePageTitle(PAGE_TITLES.shelf);
  const navigate = useNavigate();
  const artwork = useArtwork(content.review);

  // The issue guides, in issue order already.
  const issues = content.issues;

  // The reader's own sequence, matter included, so opening an issue warms the
  // same pages the reader keeps hot once it lands.
  const pages = useMemo(() => buildReaderPages(content.spreads, inApp, hostedArt.slots), []);
  /**
   * One entry per issue that actually has spreads. `first` is where the card
   * opens to: the chapter's cover, where each chapter is read from since
   * December 6, 2026, or its first spread when it has no cover.
   */
  const shelf = useMemo(() => {
    const openings = new Map(chapterOpenings(pages).map(({ issue, opening }) => [issue, opening]));
    return issues
      .map((issue) => {
        const spreads = content.spreads.filter((s) => s.issue === issue.issue);
        const first: ReaderPage | undefined = openings.get(issue.issue ?? 0) ?? spreads[0];
        return { issue, spreads, first };
      })
      .filter((entry) => entry.spreads.length && entry.first);
  }, [issues, pages]);
  /** The chapter's cover page as a thumbnail, else the wiki article's cover. */
  const coverOf = (issue: ReaderIssue) => {
    const page = pages.find((p) => p.issue === issue.issue && isMatter(p) && p.slot.endsWith('-cover'));
    return (page && isMatter(page) && matterArtFor(artwork.project, page.slot, true)) || coverFor(artwork.project, issue.issue, issue.id);
  };
  const images = useMemo(
    () => new Map(pages.map((page) => [page.id, isMatter(page) ? matterArtFor(artwork.project, page.slot) : readerArtFor(artwork.project, page.id)])),
    [artwork.project, pages]
  );

  // Only offer to resume if the saved page still exists in this build. A
  // reader who stopped on an ad page or on the cover resumes at the spread
  // that page sits against, because the shelf reads the book by issue.
  const saved = stored(POSITION_KEY);
  const resume = nearestSpread(pages, saved);
  const resumeIssue = resume && issues.find((a) => a.issue === resume.issue);
  // On a phone the place is one page of the spread; the card names that page.
  const resumeSide = resume && resume.pages === 2 ? parseSide(stored(SIDE_KEY), resume.id) : undefined;

  // Covers by default. The list is for reading the blurbs, the grid for
  // looking at the art, which is the reason this page exists.
  const [view, setView] = useState<'cards' | 'list'>('cards');
  const [notice, setNotice] = useState('');
  const { preparing: opening, prepare } = usePreparing();

  const warmStart = useCallback((spreadId: string, report?: (done: number, total: number) => void) => {
    // Warm the route chunk and the page the reader lands on together, and no
    // more: the reader loads its turn window and the rest behind itself.
    return Promise.all([
      import('./ComicReader'),
      preloadReaderImages([images.get(spreadId)], { onProgress: report }),
    ]).then(() => undefined);
  }, [images]);

  const open = useCallback(async (spreadId: string) => {
    const spread = pages.find((candidate) => candidate.id === spreadId);
    if (!spread || opening) return;
    // A failed warm (a rejected route chunk, most likely) stays on the shelf:
    // navigating anyway would land on a reader that cannot render.
    if (await prepare(spread.issue, (report) => warmStart(spreadId, report))) {
      navigate(`/read?spread=${spreadId}`);
    } else {
      setNotice('The issue could not be opened. Check your connection and try again.');
    }
  }, [navigate, opening, pages, prepare, warmStart]);

  /*
    Per-issue menu. The actions mirror what the reader toolbar already does -
    read, the issue guide, a separate window, a spread link - rather than
    inventing shelf features. There is no account and no store on this site, so
    there is nothing here to collect, rate, or buy.
  */
  const [menu, setMenu] = useState<{ anchor: HTMLElement; issue: ReaderIssue; first: ReaderPage } | null>(
    null
  );
  const closeMenu = () => setMenu(null);

  async function copyIssueLink(first: ReaderPage) {
    const url = new URL(window.location.href);
    url.pathname = '/read';
    url.searchParams.set('spread', first.id);
    try {
      await navigator.clipboard.writeText(url.href);
      setNotice('Link to this issue copied.');
    } catch {
      setNotice('Copy this page\u2019s address to share this issue.');
    }
  }

  if (!shelf.length) {
    return (
      <div className="comic-shelf comic-shelf--empty">
        <h1>The book is on its way.</h1>
        <p>The digital edition has not been released yet.</p>
        {READER_HOST.wiki && <Link to="/wiki">Explore the wiki</Link>}
      </div>
    );
  }

  return (
    <div className="comic-shelf">
      <header className="comic-shelf__head">
        <div>
          <h1>Volume 1</h1>
          <p>
            {shelf.length} issues, {content.spreads.length} spreads. Free to read.
          </p>
        </div>
        <div className="comic-shelf__views">
          <IconButton
            size="small"
            aria-label="Card view"
            aria-pressed={view === 'cards'}
            onClick={() => setView('cards')}
          >
            <GridViewIcon fontSize="small" />
          </IconButton>
          <IconButton
            size="small"
            aria-label="List view"
            aria-pressed={view === 'list'}
            onClick={() => setView('list')}
          >
            <ViewListIcon fontSize="small" />
          </IconButton>
        </div>
      </header>

      {resume && (
        <button type="button" className="comic-shelf__resume" onClick={() => void open(resume.id)}>
          {/* The issue cover, cropped to a landscape thumbnail. A spread would
              letterbox here, and the cover is what identifies the issue. */}
          <div className="comic-shelf__resume-art">
            {resumeIssue && (
              <Cover
                article={resumeIssue}
                src={coverOf(resumeIssue)}
              />
            )}
          </div>
          <div>
            <small>Continue reading</small>
            <strong>{resumeIssue?.name ?? `Issue ${resume.issue}`}</strong>
            <span>{resumeSide ? `Page ${pageLabel(resume, resumeSide)}` : `Pages ${pageLabel(resume)}`}</span>
          </div>
        </button>
      )}

      <ol className={view === 'cards' ? 'comic-shelf__grid' : 'comic-shelf__list'}>
        {shelf.map(({ issue, spreads, first }) => {
          const status = statusFor(spreads, resume);
          const cover = (
            <Cover
              article={issue}
              src={coverOf(issue)}
            />
          );
          // Where the menu would hold Read from the start alone, the card is that already.
          const kebab = MENU && (
            /* Outside the card button: a button cannot nest inside a button. */
            <IconButton
              className="comic-shelf__kebab"
              size="small"
              aria-label={`More for ${issue.name}`}
              aria-haspopup="menu"
              onClick={(event) => setMenu({ anchor: event.currentTarget, issue, first: first! })}
            >
              <MoreVertSharp fontSize="small" />
            </IconButton>
          );

          if (view === 'list') {
            return (
              <li key={issue.id}>
                <button
                  type="button"
                  className="comic-shelf__row-art"
                  onClick={() => void open(first!.id)}
                  aria-label={`Read ${issue.name}`}
                >
                  <div className="comic-shelf__cover">{cover}</div>
                </button>
                <div className="comic-shelf__row-body">
                  <small>
                    Issue {String(issue.issue).padStart(2, '0')}
                    <span className={`comic-shelf__status is-${status.kind}`}>{status.label}</span>
                  </small>
                  <h2>{issue.name}</h2>
                  <p>{blurb(issue)}</p>
                </div>
                <div className="comic-shelf__row-actions">
                  <button type="button" className="comic-shelf__read" onClick={() => void open(first!.id)}>
                    Read
                  </button>
                  {kebab}
                </div>
              </li>
            );
          }

          return (
            <li key={issue.id}>
              <button
                type="button"
                onClick={() => void open(first!.id)}
                aria-label={`Read ${issue.name}, issue ${issue.issue}. ${status.label}.`}
                aria-current={status.kind === 'reading' ? 'location' : undefined}
              >
                <div className="comic-shelf__cover">{cover}</div>
              </button>
              {/* Card view hides the title: the cover carries it. All that is
                  left underneath is where you are and the menu. */}
              <div className="comic-shelf__card-foot">
                <span className={`comic-shelf__status is-${status.kind}`}>{status.label}</span>
                {kebab}
              </div>
            </li>
          );
        })}
      </ol>

      <Menu
        anchorEl={menu?.anchor ?? null}
        open={Boolean(menu)}
        onClose={closeMenu}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { className: 'comic-shelf__menu' } }}
      >
        <MenuItem
          onClick={() => {
            if (menu) void open(menu.first.id);
            closeMenu();
          }}
        >
          <ListItemIcon><PlayArrowSharp fontSize="small" /></ListItemIcon>
          <ListItemText>Read from the start</ListItemText>
        </MenuItem>
        {READER_HOST.wiki && (
          <MenuItem
            component={Link}
            to={menu?.issue.route ?? '/wiki'}
            onClick={closeMenu}
          >
            <ListItemIcon><MenuBookSharp fontSize="small" /></ListItemIcon>
            <ListItemText>Issue guide</ListItemText>
          </MenuItem>
        )}
        {READER_HOST.ownWindow && (
          <MenuItem
            component="a"
            href={menu ? `/read/window?spread=${menu.first.id}` : '/read/window'}
            target="_blank"
            rel="noopener"
            onClick={closeMenu}
          >
            <ListItemIcon><OpenInNewSharp fontSize="small" /></ListItemIcon>
            <ListItemText>Open in a separate window</ListItemText>
          </MenuItem>
        )}
        {READER_HOST.address && (
          <MenuItem
            onClick={() => {
              if (menu) void copyIssueLink(menu.first);
              closeMenu();
            }}
          >
            <ListItemIcon><LinkSharp fontSize="small" /></ListItemIcon>
            <ListItemText>Copy link</ListItemText>
          </MenuItem>
        )}
      </Menu>

      <Snackbar
        open={!!notice}
        message={notice}
        autoHideDuration={3500}
        onClose={() => setNotice('')}
      />
      {opening && <PreparingOverlay preparing={opening} page />}
    </div>
  );
}
