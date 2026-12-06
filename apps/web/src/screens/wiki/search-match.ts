/**
 * The wiki's search, as a pure function over the compiled articles.
 *
 * One matcher for the sidebar's Search and the index's own field, which used
 * to disagree (W4, October 10 review: the sidebar matched aliases, category
 * and lead; the index matched name and lead only). Since November 14, 2026 it
 * also reads every section: a word in a heading or in the body finds the
 * article, and the result lands on that section's anchor.
 *
 * No dependency and no server: the index is the article text, lowercased,
 * built once on first use.
 *
 * NEVER DIE GUY
 */

import type { Article, Block } from '../../../../../content/wiki/types';
import { leadText, plainText } from '../../../../../content/wiki/text.mjs';

/** A match's words with the matched run apart, so a result can mark it. */
export type Snippet = [before: string, match: string, after: string];

export interface Section { id?: string; title?: string; text: string }

export interface SearchEntry<R> {
  result: R;
  route: string;
  name: string;
  /** Aliases, the category's label and the opening paragraph. */
  body: string;
  sections: (Section & { lower: string })[];
}

/** An article's hit: where it ranks, and the section that earned it when the name and lead did not. */
export interface ArticleHit<R> { result: R; rank: number; route: string; section?: string; snippet?: Snippet }

/** One section that carries the words. */
export interface SectionHit<R> { result: R; key: string; route: string; section?: string; snippet: Snippet }

const blockText = (block: Block): string =>
  block.type === 'heading' ? '' : block.type === 'table' ? block.rows.map(row => row.map(cell => plainText(cell)).join(' ')).join(' ') : plainText(block.content);

/** The article as its sections: the lead, then one per heading, each with its prose as one line. */
export function sectionsOf(article: Pick<Article, 'blocks'>): Section[] {
  const sections: Section[] = [{ text: '' }];
  for (const block of article.blocks) {
    if (block.type === 'heading') sections.push({ id: block.id, title: block.text, text: '' });
    else {
      const text = blockText(block);
      const last = sections[sections.length - 1];
      if (text) last.text = last.text ? `${last.text} ${text}` : text;
    }
  }
  // An opening "Introduction" or "Overview" heading is the lead: the article
  // draws it without its heading (article-structure.ts `leadId`), so it has
  // no anchor to land on and joins the lead here too.
  if (!sections[0].text && sections[1]?.title && /^(introduction|overview)$/i.test(sections[1].title)) sections.splice(0, 2, { text: sections[1].text });
  return sections.filter(section => section.title || section.text);
}

const fold = (text: string) => text.toLowerCase().replace(/\s+/g, ' ');

export function buildEntry<R>(article: Article, result: R, categoryLabel: string): SearchEntry<R> {
  return {
    result,
    route: article.route,
    name: fold(article.name),
    body: fold([...article.aliases, categoryLabel, leadText(article)].join(' ')),
    sections: sectionsOf(article).map(section => ({ ...section, lower: fold(section.text) })),
  };
}

/** How much of the sentence rides along on each side of the match. */
const SNIPPET_REACH = 56;

/** The match in its sentence: a few words either side, cut at word ends, with an ellipsis where it was cut. */
export function snippetAt(text: string, at: number, length: number): Snippet {
  const flat = text.replace(/\s+/g, ' ');
  let from = Math.max(0, at - SNIPPET_REACH);
  let to = Math.min(flat.length, at + length + SNIPPET_REACH);
  if (from > 0) { const space = flat.indexOf(' ', from); from = space >= 0 && space < at ? space + 1 : from; }
  if (to < flat.length) { const space = flat.lastIndexOf(' ', to); to = space > at + length ? space : to; }
  return [(from > 0 ? '…' : '') + flat.slice(from, at), flat.slice(at, at + length), flat.slice(at + length, to) + (to < flat.length ? '…' : '')];
}

const opening = (text: string): Snippet => {
  const flat = text.replace(/\s+/g, ' ');
  if (flat.length <= SNIPPET_REACH * 2) return [flat, '', ''];
  const cut = flat.lastIndexOf(' ', SNIPPET_REACH * 2);
  return [flat.slice(0, cut > 0 ? cut : SNIPPET_REACH * 2) + '…', '', ''];
};

const anchored = (route: string, id?: string) => id ? `${route}#${id}` : route;

/**
 * Every article that matches, best first by rank: name prefix (0), name (1),
 * alias, category or lead (2), a section's heading (3), a section's prose
 * (4). A section match carries its anchor and the words around it. Ties keep
 * the order the entries came in.
 */
export function matchArticles<R>(entries: SearchEntry<R>[], query: string): ArticleHit<R>[] {
  const q = fold(query.trim());
  if (!q) return [];
  const hits: ArticleHit<R>[] = [];
  for (const entry of entries) {
    if (entry.name.startsWith(q)) { hits.push({ result: entry.result, rank: 0, route: entry.route }); continue; }
    if (entry.name.includes(q)) { hits.push({ result: entry.result, rank: 1, route: entry.route }); continue; }
    if (entry.body.includes(q)) { hits.push({ result: entry.result, rank: 2, route: entry.route }); continue; }
    const headed = entry.sections.find(section => section.title && fold(section.title).includes(q));
    if (headed) { hits.push({ result: entry.result, rank: 3, route: anchored(entry.route, headed.id), section: headed.title, snippet: opening(headed.text) }); continue; }
    const within = entry.sections.find(section => section.lower.includes(q));
    if (within) hits.push({ result: entry.result, rank: 4, route: anchored(entry.route, within.id), section: within.title, snippet: snippetAt(within.text, within.lower.indexOf(q), q.length) });
  }
  return hits.map((hit, i) => ({ hit, i })).sort((a, b) => a.hit.rank - b.hit.rank || a.i - b.i).map(({ hit }) => hit);
}

/**
 * Every section that carries the words, in its heading or its prose, in the
 * entries' order: the "Within articles" list. The lead of an article that
 * already matches by its name, aliases or opening is left out.
 */
export function matchSections<R>(entries: SearchEntry<R>[], query: string): SectionHit<R>[] {
  const q = fold(query.trim());
  if (q.length < 2) return [];
  const hits: SectionHit<R>[] = [];
  for (const entry of entries) {
    const byName = entry.name.includes(q) || entry.body.includes(q);
    for (const section of entry.sections) {
      // The lead of an article the list above already shows adds nothing.
      if (!section.id && byName) continue;
      const at = section.lower.indexOf(q);
      const inTitle = !!section.title && fold(section.title).includes(q);
      if (at < 0 && !inTitle) continue;
      hits.push({ result: entry.result, key: `${entry.route}#${section.id ?? ''}`, route: anchored(entry.route, section.id), section: section.title, snippet: at >= 0 ? snippetAt(section.text, at, q.length) : opening(section.text) });
    }
  }
  return hits;
}
