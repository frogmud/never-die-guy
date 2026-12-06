import type { Article, Block, Inline } from '../../../../../../content/wiki/types';
import { plainText } from '../../../../../../content/wiki/text.mjs';

export type Heading = Extract<Block, { type: 'heading' }>;

/**
 * The element id a location's hash names, decoded; a hash that is not valid
 * percent-encoding (`#%E0%A4%A`, a link mangled on the way) is read as it is
 * written, where decodeURIComponent throws and took the article's arrival
 * effect with it (November 21, 2026 review, W4).
 */
export function hashTargetId(hash: string): string {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  try { return decodeURIComponent(raw); } catch { return raw; }
}

/** Link-only end matter is navigation, including its otherwise empty heading. */
export function articleNavigation(block: Block): Inline[] | null {
  if (block.type !== 'paragraph') return null;
  const links = block.content.filter(node => node.href);
  return links.length > 0 && block.content.every(node =>
    node.href?.startsWith('/wiki') || (!node.href && /^[\s·.]*$/.test(node.text))
  ) ? links : null;
}

/**
 * A Keep reading line of the form "[Article](href): why to go there". The
 * article leads the card row and the sentence becomes the section's subhead,
 * speaking for the whole set. Anything else in the section stays prose.
 */
function keepReadingEntry(block: Block): { link: Inline; blurb: string } | null {
  if (block.type !== 'paragraph') return null;
  const [link, ...rest] = block.content;
  if (!link?.href?.startsWith('/wiki') || rest.some(node => node.href)) return null;
  const tail = plainText(rest);
  // The colon is the signal; "[Browse characters]." is a plain link.
  const blurb = /^\s*:/.test(tail) ? tail.replace(/^\s*:\s*/, '').trim() : '';
  return blurb ? { link, blurb } : null;
}

export function articleStructure(article: Article) {
  const passages: { heading?: Heading; blocks: Block[]; panels: Article['gallery'] }[] = [];
  // The Keep reading section is end matter: its links render as article cards
  // in the footer, so it is lifted out of the passages whole. Its heading
  // still lists in the contents, pointing at the footer section.
  let keepReading: { heading: Heading; blocks: Block[] } | undefined;
  for (const block of article.blocks) {
    if (block.type === 'heading') {
      if (block.level === 2 && /^keep reading$/i.test(block.text)) {
        keepReading = { heading: block, blocks: [] };
        continue;
      }
      keepReading = undefined;
      passages.push({ heading: block, blocks: [], panels: [] });
    } else if (keepReading) keepReading.blocks.push(block);
    else if (!articleNavigation(block)) {
      if (!passages.length) passages.push({ blocks: [], panels: [] });
      passages[passages.length - 1].blocks.push(block);
    }
  }
  const entries = (keepReading?.blocks ?? []).map(keepReadingEntry);
  const leads = entries.flatMap(entry => entry ? [entry] : []);
  const notes = (keepReading?.blocks ?? []).filter((block, i) => !entries[i] && !articleNavigation(block));
  // Retain a parent heading if a child passage has content. Omit end-matter
  // headings whose only content moved to the footer.
  const visible = passages.filter((passage, index) => {
    if (passage.blocks.length) return true;
    const next = passages[index + 1];
    return passage.heading && next?.heading && next.heading.level > passage.heading.level;
  });
  const first = visible[0];
  const leadId = first?.heading && /^(introduction|overview)$/i.test(first.heading.text)
    ? first.heading.id : undefined;
  const gallery: Article['gallery'] = [];
  for (const panel of article.gallery) {
    const passage = panel.section && visible.find(p => p.heading?.id === panel.section);
    if (passage) passage.panels.push(panel);
    else gallery.push(panel);
  }
  const related = [
    ...leads.map(entry => entry.link),
    ...article.blocks.flatMap(block => articleNavigation(block) || []),
  ].filter(link => link.href !== '/wiki');
  return {
    passages: visible,
    leadId,
    headings: visible.flatMap(p => p.heading && p.heading.id !== leadId ? [p.heading] : []),
    gallery,
    /** Every end-matter link, in source order, first mention wins. */
    related: Array.from(new Map(related.map(link => [link.href!, link])).values()),
    /** The subhead under Keep reading: why to go on, where the source says. */
    lede: leads.map(entry => entry.blurb).join(' ') || undefined,
    /** Keep reading prose that is not a link list, such as "In the comic: ...". */
    notes,
    /** The footer section's heading, when the article has one worth listing. */
    keepReading: keepReading && (related.length || notes.length) ? keepReading.heading : undefined,
  };
}

/**
 * The section being read: the last one whose top has passed the line under
 * the header. Above the first of them the reader is in the lead, and nothing
 * is marked. At the foot of the page the last section is the one, since a
 * short closing section can never climb to the line. `tops` is in document
 * order.
 */
export function activeSection(tops: { id: string; top: number }[], line: number, atEnd = false): string | undefined {
  if (atEnd && tops.length) return tops[tops.length - 1].id;
  let active: string | undefined;
  for (const { id, top } of tops) if (top <= line) active = id;
  return active;
}
