import type { Article, Block, Inline, Spread, WikiContent } from '../../../../../../content/wiki/types';
import { isInstalled, stepEntry } from '../../../utils/installed';

/** One cited spread, numbered in order of first use, with every place it is used. */
export interface Reference {
  n: number;
  href: string;
  spreadId: string;
  pages: string;
  issue?: number;
  issueName?: string;
  /** How many times the article cites it; each use gets a backlink letter. */
  uses: number;
}

const spreadIdOf = (href: string) => href.replace(/^\/read\?spread=/, '');

/** The page numbers a spread prints as, "79–80" for a landscape spread and "37" for a page. */
export const pageLabel = (spread: Spread) => spread.pages === 2 ? `${spread.page}–${spread.page + 1}` : `${spread.page}`;
/** The same with its word, for a placeholder or a caption: "Pages 79–80", "Page 37". */
export const pagesLabel = (spread: Spread) => `${spread.pages === 2 ? 'Pages' : 'Page'} ${pageLabel(spread)}`;

/** Every reader citation in the article, in reading order, deduplicated. */
export function collectReferences(article: Article, content: WikiContent): Reference[] {
  const seen = new Map<string, Reference>();
  const issues = content.articles.filter(a => a.category === 'issues');
  const spreads = new Map<string, Spread>(content.spreads.map(s => [s.id, s]));
  const add = (href: string, pages: string) => {
    const ref = seen.get(href);
    if (ref) { ref.uses++; return; }
    const spread = spreads.get(spreadIdOf(href));
    const issue = spread && issues.find(i => i.issue === spread.issue);
    seen.set(href, { n: seen.size + 1, href, spreadId: spreadIdOf(href), pages, issue: spread?.issue, issueName: issue?.name, uses: 1 });
  };
  const walk = (nodes: Inline[]) => nodes.forEach(node => { if (node.href?.startsWith('/read?spread=')) add(node.href, node.text.trim()); });
  for (const block of article.blocks as Block[]) {
    if (block.type === 'table') block.rows.forEach(row => row.forEach(walk));
    else if (block.type !== 'heading') walk(block.content);
  }
  for (const panel of article.gallery) if (panel.cite) add(`/read?spread=${panel.id}`, panel.cite);
  return [...seen.values()];
}

/** The letter a backlink carries: a, b, c ... for the second, third, fourth use. */
export const useLetter = (i: number) => String.fromCharCode(97 + i);

/**
 * The author as a reference list writes it. The covers credit "STORY + ART
 * K.M. PRENDERGAST", the creator's pen name; a citation inverts it and spaces
 * the initials, as APA and Chicago do for an abbreviated given name.
 */
export const AUTHOR_CITATION = 'Prendergast, K. M.';

export interface SourceEntry {
  kind: 'comic' | 'hero-corp' | 'external';
  title: string;
  /** Where the entry links: the reader, the company site, or elsewhere. */
  url: string;
  site?: string;
  detail?: string;
}

/**
 * The page a chapter opens on: its cover (`v1-c8-cover`, reader-matter.ts),
 * since December 6, 2026, when each chapter is read on its own from its cover.
 */
export const chapterCoverId = (issue: number) => `v1-c${issue}-cover`;

/**
 * The works an article cites: one entry per issue its references fall in,
 * each opening the reader at that issue's cover, so a source never lands the
 * reader somewhere in the middle of the book. Off-site pages are not
 * sources in this sense; they go under External links, as an encyclopedia
 * would file an official site.
 */
export function collectSources(references: Reference[], content: WikiContent): SourceEntry[] {
  const issues = [...new Set(references.map(r => r.issue).filter((n): n is number => typeof n === 'number'))].sort((a, b) => a - b);
  const guides = content.articles.filter(a => a.category === 'issues');
  return issues.map(n => {
    const opening = content.spreads.filter(s => s.issue === n).sort((a, b) => a.order - b.order)[0];
    const guide = guides.find(g => g.issue === n);
    const name = guide?.name ?? references.find(r => r.issue === n)?.issueName ?? `Issue ${n}`;
    return { kind: 'comic', title: name, detail: `NEVER DIE GUY, Volume 1, Issue ${n}, digital edition (2026)`, url: opening ? `/read?spread=${chapterCoverId(n)}` : (references.find(r => r.issue === n)?.href ?? '/read') };
  });
}

/** Links off the site: the company's public pages first, then anything else. */
export function collectExternalLinks(article: Article): SourceEntry[] {
  return (article.sources ?? []).map(source => ({ kind: source.kind, title: source.title, url: source.url, site: source.site }));
}

/**
 * Comic links from the wiki open the reader in its own window, so reading a
 * page never takes the article away. Every such link targets the same named
 * window: the first click opens it, later clicks turn its page.
 */
export const READER_WINDOW = 'ndg-reader';
export const readerWindowHref = (href: string) => href.replace(/^\/read\?/, '/read/window?');

/**
 * A phone has no second window worth opening: a named window there is another
 * tab, with the tab switcher as the only way back to the article. So on a
 * phone every comic link from an article opens the full-screen reader in the
 * same tab (November 12, 2026), carrying `FROM_ARTICLE` in its history entry
 * so the reader's arrow, like the Back gesture, returns to the article at the
 * sentence it left. The width is the reader's own `handheld`.
 */
export const HANDHELD_QUERY = '(max-width: 768px)';
/**
 * Installed, the same at every width: the window has no tabs and no bar, so a
 * second window would be a browser's, with chrome, over the app (November 23,
 * 2026 review; CLAUDE.md: installed, a spread opens in /read/window).
 */
export const readsInTab = () => isInstalled() || window.matchMedia(HANDHELD_QUERY).matches;
export const FROM_ARTICLE = { fromArticle: true } as const;
export const cameFromArticle = (state: unknown) => !!state && typeof state === 'object' && (state as { fromArticle?: unknown }).fromArticle === true;

/**
 * The citation sheet has a history entry of its own (November 14, 2026), so
 * the Back gesture closes the sheet and leaves the article where it was;
 * until then Back left the article with the sheet still up. The entry is the
 * article's own, same address and same router key (so the scroll memory files
 * it under the article), one step further on, with a mark. A link out of the
 * sheet replaces the entry, so Back from the reader lands on the article
 * itself and no press is spent on a closed sheet.
 */
export function sheetEntry(state: unknown): Record<string, unknown> {
  return { ...stepEntry(state), citeSheet: true };
}
export const isSheetEntry = (state: unknown) => !!state && typeof state === 'object' && (state as { citeSheet?: unknown }).citeSheet === true;
