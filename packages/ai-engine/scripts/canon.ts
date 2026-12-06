/**
 * The book's own guide, for a sim to read: the wiki snapshot
 * (`content/wiki/staging/published.json`) as plain text by article and
 * section. The wiki is the creator's latest word on who everyone is and where
 * everything stands, so a sim quotes it to the model instead of carrying a
 * copy that goes stale.
 *
 * The prose is his and it is private. Nothing of it is written into a script:
 * a sim reads the snapshot when it runs, on a checkout that has one, and
 * works without it on one that does not.
 */

interface Inline { text: string; href?: string; note?: string }
interface Block { type: string; level?: number; text?: string; content?: Inline[] }
interface Article { id: string; name: string; category: string; blocks: Block[] }

export interface CanonSection {
  /** The heading, with its parent in front when it has one: "Biography > The K-Crew". */
  title: string;
  text: string;
}

export interface CanonArticle {
  id: string;
  name: string;
  category: string;
  sections: CanonSection[];
}

export type Canon = Map<string, CanonArticle>;

/**
 * A paragraph as it reads: without the page citations that link into the
 * reader, the dots that sit between them, and the footnote marks.
 */
const prose = (block: Block) => (block.content ?? [])
  .filter(c => !c.href?.startsWith('/read') && !c.note && !/^\s*\u00B7\s*$/.test(c.text))
  .map(c => c.text).join('').replace(/\s+/g, ' ').trim();

/**
 * The snapshot as articles of sections. An issue guide can share its id with
 * a character (chapter 3 is named for Stitch-Up Girl), so issues are filed
 * under `issues/<id>` and everything else under its id.
 */
export function readCanon(snapshot: unknown): Canon {
  const articles: Article[] = (snapshot as { content?: { articles?: Article[] } })?.content?.articles ?? [];
  const canon: Canon = new Map();
  for (const article of articles) {
    const sections: CanonSection[] = [];
    let parent = '';
    let title = 'Introduction';
    const add = (text: string) => {
      if (!text) return;
      const last = sections[sections.length - 1];
      if (last && last.title === title) last.text += ` ${text}`;
      else sections.push({ title, text });
    };
    for (const block of article.blocks ?? []) {
      if (block.type === 'heading') {
        if ((block.level ?? 2) <= 2) { parent = block.text ?? ''; title = parent; }
        else title = parent ? `${parent} > ${block.text ?? ''}` : (block.text ?? '');
      } else if (block.type === 'paragraph' || block.type === 'list-item') {
        add(prose(block));
      }
    }
    canon.set(article.category === 'issues' ? `issues/${article.id}` : article.id, { id: article.id, name: article.name, category: article.category, sections });
  }
  return canon;
}

/**
 * The named sections of an article as one passage, cut at a sentence end
 * inside `most` characters. Undefined when the article or every section named
 * is missing.
 */
export function briefOf(canon: Canon | null, id: string, titles: readonly string[], most = 700): string | undefined {
  const article = canon?.get(id);
  if (!article) return undefined;
  const text = titles.map(t => article.sections.find(s => s.title === t)?.text).filter(Boolean).join(' ');
  if (!text) return undefined;
  if (text.length <= most) return text;
  const head = text.slice(0, most);
  const stop = Math.max(head.lastIndexOf('. '), head.lastIndexOf('! '), head.lastIndexOf('? '));
  return stop > 0 ? head.slice(0, stop + 1) : head;
}
