import { useState } from 'react';
import { Popover } from '@mui/material';
import BookmarksOutlined from '@mui/icons-material/BookmarksOutlined';
import BookmarkSharp from '@mui/icons-material/BookmarkSharp';
import type { ReaderIssue, Spread } from '../../../../../../content/wiki/types';
import { ReaderArtwork } from './ReaderArtwork';
import { isMatter, matterPages, type ReaderPage } from './reader-matter';
import { pageLabel } from './reader-state';

/**
 * Quick nav inside the reader: jump to an issue, a spread, or a bookmark.
 *
 * A popover anchored to the contents button, not a dialog. Browsing the book
 * as an object now happens on the shelf at `/read`; this only has to move you
 * somewhere while you are already reading, so it stays the size of a menu.
 *
 * Colour comes from the book's own `--book-*` variables rather than the design
 * system, and this panel does NOT follow the reading theme. It floats over the
 * app, which is dark, so a light or paper reading surface would put a pale
 * sheet on a dark page. The theme belongs to the artwork, not to the menus.
 */

export type LibraryView = 'contents' | 'spreads' | 'bookmarks';

const LIBRARY_TABS: { value: LibraryView; label: string }[] = [
  { value: 'contents', label: 'Issues' },
  { value: 'spreads', label: 'Pages' },
  { value: 'bookmarks', label: 'Saved' },
];

export function ReaderLibrary({
  view,
  setView,
  close,
  anchorEl,
  issues,
  spreads,
  pages,
  images,
  active,
  bookmarks,
  go,
  goSaved,
  goToIssue,
}: {
  view: LibraryView | null;
  setView: (view: LibraryView) => void;
  close: () => void;
  anchorEl: HTMLElement | null;
  issues: ReaderIssue[];
  /** The drawn book. What the issue list and the Spreads grid are made of. */
  spreads: Spread[];
  /** The whole reading sequence, front and back matter included. */
  pages: ReaderPage[];
  images: Map<string, string | undefined>;
  active: string;
  bookmarks: string[];
  go: (id: string) => void;
  /** A bookmark opens on the page it was made on. */
  goSaved: (id: string) => void;
  goToIssue: (id: string) => Promise<void>;
}) {
  const [query, setQuery] = useState('');
  const queryText = query.trim().toLowerCase();
  const issueName = (number: number) =>
    issues.find((issue) => issue.issue === number)?.name || `Issue ${number}`;
  const match = (page: ReaderPage) =>
    (isMatter(page)
      ? page.label
      : `${pageLabel(page)} ${page.page} ${page.page + page.pages - 1} issue ${page.issue} ${issueName(page.issue)}`)
      .toLowerCase()
      .includes(queryText);
  // Saved reads the whole sequence, because a bookmark can sit on the contents
  // page or on an ad. The Spreads grid stays the drawn book alone.
  const filtered = (view === 'bookmarks' ? pages : spreads).filter(
    (page) => (view !== 'bookmarks' || bookmarks.includes(page.id)) && match(page)
  );
  // The book is read a chapter at a time (December 6, 2026): the leaves listed
  // are the open chapter's, and each chapter opens on its cover.
  const chapter = pages.find((page) => page.id === active)?.issue;
  const matter = matterPages(pages).filter((page) => page.issue === chapter && (!queryText || match(page)));
  const front = matter.filter((page) => page.place === 'front');
  const back = matter.filter((page) => page.place === 'back');

  function choose(id: string) {
    if (view === 'bookmarks') goSaved(id); else go(id);
    close();
  }

  function chooseIssue(id: string) {
    close();
    void goToIssue(id);
  }

  return (
    <Popover
      open={view !== null && Boolean(anchorEl)}
      anchorEl={anchorEl}
      onClose={close}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      transformOrigin={{ vertical: 'top', horizontal: 'left' }}
      slotProps={{ paper: { className: 'book-library' } }}
    >
      <div className="book-library__tools">
        <div className="book-library__tabs" role="tablist" aria-label="Browse the book">
          {LIBRARY_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={view === tab.value}
              onClick={() => setView(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <input
          type="search"
          aria-label="Find an issue or page"
          placeholder="Find"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="book-library__body">
        {view === 'contents' ? (
          <>
          {front.length > 0 && (
            <ul className="book-contents book-contents--matter">
              {front.map((page) => (
                <li key={page.id}>
                  <button type="button" onClick={() => choose(page.id)} aria-current={page.id === active ? 'location' : undefined}>
                    <span className="book-contents__name"><strong>{page.label}</strong>{page.draft && <small>Placeholder</small>}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <ol className="book-contents">
            {issues
              .filter(
                (issue) =>
                  !queryText ||
                  `${issue.issue} ${issue.name}`.toLowerCase().includes(queryText) ||
                  spreads.some((s) => s.issue === issue.issue && String(s.order) === queryText)
              )
              .map((issue) => {
                const issueSpreads = spreads.filter((s) => s.issue === issue.issue);
                const first = issueSpreads[0];
                if (!first) return null;
                const last = issueSpreads[issueSpreads.length - 1];
                const opening = pages.find((page) => page.issue === issue.issue) ?? first;
                const isCurrent = issue.issue === chapter;
                return (
                  <li key={issue.id}>
                    <button
                      type="button"
                      onClick={() => chooseIssue(opening.id)}
                      aria-current={isCurrent ? 'location' : undefined}
                    >
                      <span className="book-contents__number">
                        {String(issue.issue).padStart(2, '0')}
                      </span>
                      <span className="book-contents__name">
                        <strong>{issue.name}</strong>
                        <small>
                          Pages {first.page}–{last.page + last.pages - 1}
                        </small>
                      </span>
                      {isCurrent && <span className="book-current-label">Reading</span>}
                    </button>
                  </li>
                );
              })}
          </ol>
          {back.length > 0 && (
            <ul className="book-contents book-contents--matter">
              {back.map((page) => (
                <li key={page.id}>
                  <button type="button" onClick={() => choose(page.id)} aria-current={page.id === active ? 'location' : undefined}>
                    <span className="book-contents__name"><strong>{page.label}</strong>{page.draft && <small>Placeholder</small>}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          </>
        ) : (
          <div className="book-spread-grid">
            {filtered.map((page) => (
              <button
                type="button"
                key={page.id}
                className="book-spread-card"
                onClick={() => choose(page.id)}
                aria-label={isMatter(page) ? `Open ${page.label}` : `Open pages ${pageLabel(page)}, ${issueName(page.issue)}`}
                aria-current={page.id === active ? 'page' : undefined}
              >
                <div className="book-spread-card__art">
                  <ReaderArtwork spread={page} src={images.get(page.id)} label={isMatter(page) ? page.label : undefined} compact />
                </div>
                <span>
                  <strong>{isMatter(page) ? page.label : pageLabel(page)}</strong>
                  {bookmarks.includes(page.id) && <BookmarkSharp fontSize="small" />}
                </span>
              </button>
            ))}
          </div>
        )}

        {view === 'bookmarks' && !bookmarks.length && (
          <div className="book-library__empty">
            <BookmarksOutlined />
            <p>Bookmark a spread while reading to find it here.</p>
          </div>
        )}
        {queryText &&
          !(view === 'contents'
            ? issues.some((issue) =>
                `${issue.issue} ${issue.name}`.toLowerCase().includes(queryText)
              ) || spreads.some((s) => String(s.order) === queryText) || matter.length
            : filtered.length) && (
            <p className="book-library__empty">No matching issues or spreads.</p>
          )}
      </div>
    </Popover>
  );
}
