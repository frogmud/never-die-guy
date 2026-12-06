import type { Block, Inline } from '../../../../../../content/wiki/types';
import { plainText } from '../../../../../../content/wiki/text.mjs';

/**
 * A picture table (November 18, 2026): a table whose first column is headed
 * `Picture` and holds a spread citation in each row. The article draws the
 * row's picture from its own gallery row for that spread, the crop the ledger
 * selected, beside what the other cells say, so a picture and its description
 * read as one row. In the source it is a plain Markdown table:
 *
 *   | Picture | Hero | Power | What it does |
 *   | [095][s095] | [Never Die Guy](...) | Great strength | Holds up ... |
 *
 * A row whose spread has no picture in this article shows the placeholder.
 *
 * A row can show another article instead (November 18, 2026, the K-Crew's
 * members and HERO CORP's facilities): a wiki link in the Picture cell draws
 * that article's own picture, a traveler's headshot or a subject's lead, and
 * the picture is a link to the article.
 *
 *   | Picture | Facility | Function |
 *   | [Recovery lab](../places/recovery-lab.md) | [Recovery lab](...) | Stitch's workspace ... |
 */
type Table = Extract<Block, { type: 'table' }>;
export type PictureRow = { spread?: string; cite?: Inline; subject?: string; cells: Inline[][] };

const spreadOf = (node: Inline) =>
  node.href?.startsWith('/read?spread=') ? node.href.slice('/read?spread='.length).split(/[&#]/)[0] : undefined;

const subjectOf = (node: Inline) => node.href?.startsWith('/wiki/') ? node.href.split('#')[0] : undefined;

export function isPictureTable(block: Block): boolean {
  return block.type === 'table' && block.rows.length > 1 && block.rows[0].length > 1 &&
    plainText(block.rows[0][0]).trim().toLowerCase() === 'picture';
}

/** The body rows: the spread the first cell cites and its citation, or the article it links, and the cells after it. */
export function pictureRows(block: Table): PictureRow[] {
  return block.rows.slice(1).map(([first = [], ...cells]) => {
    const cite = first.find(spreadOf);
    if (cite) return { spread: spreadOf(cite), cite, cells };
    const link = first.find(subjectOf);
    return { spread: undefined, cite: undefined, ...(link ? { subject: subjectOf(link) } : {}), cells };
  });
}

/** Every spread a picture table in these blocks draws, in reading order. */
export function picturedSpreads(blocks: Block[]): string[] {
  const spreads = blocks.flatMap(block => block.type === 'table' && isPictureTable(block) ? pictureRows(block).flatMap(row => row.spread ? [row.spread] : []) : []);
  return [...new Set(spreads)];
}
