import { useEffect } from 'react';

/**
 * Every page's title, in one place: the words in the browser's tab and the
 * first thing a screen reader says after a page change. The words are the
 * creator's (September 30, 2026: listed in cloud task 20's PR to change).
 * A page reads `<its title> · NEVER DIE GUY` (the middle dot since October 4,
 * 2026, as the reader and HERO CORP have it); the home page is the name
 * alone. The reader keeps its own, `NEVER DIE GUY · Volume 1` (ComicReader).
 * An article is its name and a Diepedia category its label, from the wiki.
 */
export const SITE_TITLE = 'NEVER DIE GUY';

export const PAGE_TITLES = {
  /** /play: the brawler's own name, as its page has it. A first cut, the creator's to change (cloud task 80). */
  play: 'K-Crew through JC',
  table: 'The dice table',
  shelf: 'Comic',
  diepedia: 'Diepedia',
  saved: 'Saved',
  help: 'Help',
  settings: 'Settings',
  about: 'About',
  credits: 'Credits',
  making: 'Making Never Die Guy',
  terms: 'Terms',
  privacy: 'Privacy',
  download: 'Download',
  notFound: 'Page not found',
} as const;

/** The whole title for a page; no page is the home page. */
export const pageTitle = (page?: string | null) => (page ? `${page} · ${SITE_TITLE}` : SITE_TITLE);

/** Sets the document title while the page is up. */
export function usePageTitle(page?: string | null) {
  useEffect(() => {
    document.title = pageTitle(page);
  }, [page]);
}
