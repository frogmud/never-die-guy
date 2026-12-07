/**
 * The rule every title in the browser's tab keeps, apart from the words
 * (`page-titles.ts`) so a test can read it without loading React: the route
 * tests set the environment the app is built for before anything of React's
 * is imported, and a module that imports it first gets the wrong build.
 */

/** The site's name, and the home page's whole title. */
export const SITE_TITLE = 'NEVER DIE GUY';

/**
 * What no title may carry: a mark that only separates (a middle dot, a
 * bullet, a bar, an en or an em dash, each by its number so this file holds
 * none). A hyphen inside a word is fine; one with a space on either side is a
 * separator.
 */
export const TITLE_SEPARATOR = /[\u00b7\u2022|\u2013\u2014]|\s-\s/;

/**
 * Whether a document's title is a page's own: the name alone on the home page,
 * and anywhere else words of the page's own with no separator among them. The
 * route tests ask it of every address.
 */
export const ownTitle = (title: string, home: boolean): boolean =>
  home ? title === SITE_TITLE : title.trim() !== '' && title !== SITE_TITLE && !TITLE_SEPARATOR.test(title);
