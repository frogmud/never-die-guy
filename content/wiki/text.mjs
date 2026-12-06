/**
 * Plain text from a run of inline nodes, for the places that show an article
 * as one line: list descriptions, the search index, link previews, gallery
 * captions. Footnote marks and reader citations belong to the article, not to
 * a summary of it, so they are dropped rather than joined.
 *
 * Plain JS with a declaration file beside it, because scripts/wiki/content.mjs
 * runs under bare node as well as under Vite.
 */

/** @param {readonly { text: string; note?: string; href?: string }[]} nodes */
export function plainText(nodes) {
  return nodes
    .filter((n) => !n.note && !n.href?.startsWith('/read?spread='))
    .map((n) => n.text)
    .join('')
    .replace(/(\s*·\s*)+$/, '')
    .trim();
}

/** The article's opening paragraph as one line, or an empty string. */
export function leadText(article) {
  const block = article.blocks.find((b) => b.type === 'paragraph');
  return block && block.type === 'paragraph' ? plainText(block.content) : '';
}

/** The no-break space the glue writes; a named constant so no source carries the raw character. */
export const NO_BREAK = '\u00a0';

const isMark = (n) => !!n.note || !!n.href?.startsWith('/read?spread=');
/** The separator the adapter puts between two citations, ` · ` or a comma. */
const isGap = (n, prev, next) => !n.href && !n.note && /^\s*[·,]\s*$/.test(n.text) && isMark(prev) && isMark(next);

/**
 * Replace the last `count` runs of ordinary spaces in `text` with the
 * no-break space. Returns the new text and how many runs were replaced.
 */
function glueLast(text, count) {
  const runs = [...text.matchAll(/ +/g)];
  const take = runs.slice(Math.max(0, runs.length - count));
  let out = text;
  for (const m of take.reverse()) out = out.slice(0, m.index) + NO_BREAK + out.slice(m.index + m[0].length);
  return [out, take.length];
}

/**
 * Widow control for a run of inline nodes. A paragraph never ends on a
 * citation or note mark with one word beside it: the two words before every
 * mark are tied to it with no-break spaces, so the least that can wrap onto
 * the last line is two words and the mark. A paragraph with no mark keeps
 * its last two words together the same way. Marks keep their own text; a
 * link counts as prose and can be glued through. Pure: the input is left
 * alone and the render calls this, so the snapshots and the summaries stay
 * plain text.
 *
 * @param {readonly { text: string; note?: string; href?: string; style?: string }[]} nodes
 */
export function glueMarks(nodes) {
  const out = nodes.map((n) => ({ ...n }));
  const skip = (i) => isMark(out[i]) || isGap(out[i], out[i - 1], out[i + 1]);
  // Walk back from `from` (exclusive) replacing `count` space runs. Marks
  // on the way are passed over for a mark's own glue and end the tail's.
  const glueBefore = (from, count, through) => {
    let left = count;
    for (let j = from - 1; j >= 0 && left > 0; j--) {
      if (skip(j)) { if (through) continue; break; }
      const [text, done] = glueLast(out[j].text, left);
      out[j].text = text;
      left -= done;
    }
  };
  for (let i = 0; i < out.length; i++) {
    // A run of marks glues once, before its first mark. A mark after a space
    // needs that space and one more tied; a mark tight to its word, one.
    if (skip(i) && !(i > 0 && skip(i - 1))) glueBefore(i, i > 0 && / $/.test(out[i - 1].text) ? 2 : 1, true);
  }
  const last = out.length - 1;
  if (last >= 0 && !skip(last)) glueBefore(last + 1, 1, false);
  return out;
}

/** The last two words of a plain string tied together, for a caption before its mark. */
export function glueTail(text) {
  return glueLast(text.trimEnd(), 1)[0];
}
