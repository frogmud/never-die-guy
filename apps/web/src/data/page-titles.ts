import { useEffect } from 'react';
import { SITE_TITLE } from './title-rule';

/**
 * Every page's title, in one place: the words in the browser's tab and the
 * first thing a screen reader says after a page change. By the creator's word
 * of December 6, 2026 no title carries a separator (a middle dot, a bar, a
 * dash) or the site's name tacked on after one, as each did from October 4,
 * 2026: a title is a short plain phrase that leads with the page's own word
 * and names the place in running text. The home page is the name alone, an
 * article is `<its name> in the Diepedia`, and a Diepedia category its label
 * the same way. The rule itself is `title-rule.ts`, and `page-titles.test.ts`
 * holds the words to it.
 */
export { SITE_TITLE };

export const PAGE_TITLES = {
  /** /play: the brawler's own name, as its page has it and as the cabinet's heading reads it. A first cut, the creator's to change (cloud task 80). */
  play: 'K-Crew through JC',
  table: 'The dice table at Never Die Guy',
  shelf: 'Read the Never Die Guy comic',
  reader: 'Never Die Guy Volume 1',
  diepedia: 'Diepedia, the Never Die Guy wiki',
  saved: 'Saved Diepedia articles',
  help: 'Help with Never Die Guy',
  settings: 'Settings for Never Die Guy',
  about: 'About Never Die Guy',
  credits: 'Credits for Never Die Guy',
  making: 'Making Never Die Guy',
  terms: 'Terms for Never Die Guy',
  privacy: 'Privacy at Never Die Guy',
  download: 'Download Never Die Guy',
  notFound: 'Page not found',
} as const;

/** The title of an article or of a Diepedia category: its name, and where it is. */
export const inDiepedia = (name: string) => `${name} in the Diepedia`;

/** The whole title for a page; no page is the home page. */
export const pageTitle = (page?: string | null) => page || SITE_TITLE;

/** Sets the document title while the page is up. */
export function usePageTitle(page?: string | null) {
  useEffect(() => {
    document.title = pageTitle(page);
  }, [page]);
}
