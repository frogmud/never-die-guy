/**
 * The search index behind the sidebar's Search row.
 *
 * Built from the same compiled wiki content the wiki itself renders
 * (`virtual:ndg-wiki`), so a result can never point at an article that no
 * longer exists. The previous index read the retired game-wiki item list, which
 * meant every hit led to the not-found page.
 *
 * Loaded on demand by the sidebar. The sidebar is in the main bundle and the
 * wiki content is not, so a static import here would pull every article into
 * the initial download for a panel most visits never open.
 *
 * NEVER DIE GUY
 */

import content from 'virtual:ndg-wiki';
import { groups, listName } from './comic/groups';
import { articleArt } from './comic/wiki-art';
import { buildEntry, matchArticles, matchSections, type SectionHit, type Snippet } from './search-match';

export interface WikiSearchResult {
  /** category/id - unique per article, unlike the id on its own. */
  key: string;
  name: string;
  /** The article, or the section of it that matched (`/wiki/...#heading`). */
  route: string;
  /** Display label, not the raw category slug. */
  category: string;
  thumbnail?: string;
  /** The heading the match sits under, when the name and lead did not match. */
  section?: string;
  snippet?: Snippet;
}

/**
 * Aliases, the opening paragraph and, since November 14, 2026, every heading
 * and section are searchable. Searching an article by a name it is called in
 * the comic should find it, and so should a word three sections down.
 */
const entries = content.articles.map((a) => buildEntry(a, {
  key: `${a.category}/${a.id}`,
  name: listName(a),
  route: a.route,
  category: groups[a.category] || a.category,
  thumbnail: articleArt(a.category, a.id)?.thumbnail,
} satisfies WikiSearchResult, groups[a.category] || a.category))
  .sort((a, b) => a.name.localeCompare(b.name));

/**
 * Every match, best first: name prefix, then name substring, then alias,
 * category or lead, then a heading, then the body. Callers slice for display
 * but can still report a true total.
 */
export function searchWiki(query: string): WikiSearchResult[] {
  return matchArticles(entries, query).map((hit) => ({ ...hit.result, route: hit.route, section: hit.section, snippet: hit.snippet }));
}

/** The article routes a query matches, for the index to filter its own list by. */
export function matchingRoutes(query: string): Set<string> {
  return new Set(matchArticles(entries, query).map((hit) => hit.result.route));
}

export type WikiSectionHit = SectionHit<WikiSearchResult>;

/** Every section that carries the words: the index's "Within articles" list. */
export function searchSections(query: string): WikiSectionHit[] {
  return matchSections(entries, query);
}

/**
 * What the Search popover offers before a word is typed (November 21, 2026):
 * the six characters the book follows, each with its picture: Never Die Guy
 * first, then the rest by name. Empty on a build whose wiki is empty.
 */
export function suggestedArticles(limit = 6): WikiSearchResult[] {
  return entries
    .map((entry) => entry.result)
    .filter((result) => result.route.startsWith('/wiki/travelers/'))
    .sort((a, b) => Number(b.route.endsWith('/never-die-guy')) - Number(a.route.endsWith('/never-die-guy')))
    .slice(0, limit);
}

/** One article at random, for Surprise me; undefined while the wiki is empty. */
export function randomArticleRoute(): string | undefined {
  if (!entries.length) return undefined;
  return entries[Math.floor(Math.random() * entries.length)]!.result.route;
}
