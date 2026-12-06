/**
 * Code Connect mappings for two pieces of the wiki article in ComicWiki.tsx.
 *
 * - "Infobox" (node 440:1637) <-> ArticleInfobox. Its `Status` variant (Hidden,
 *   Shown) is the reader's own toggle, state inside the component rather than a
 *   prop, so it is not mapped. The rows come from the article's frontmatter.
 * - "Cite Mark" (node 361:1192), by `Kind`. Page <-> SpreadCite: `[1]` once the
 *   article numbers its references, `[79–80]` as drawn when it does not. Note is
 *   the note mark, which InlineContent writes inline for a note, not a component
 *   of its own, so that mapping names no component and shows the markup.
 *
 * Excluded from the app's tsc build (see tsconfig.json); parsed by the Code
 * Connect CLI via figma.config.json.
 */
import figma from '@figma/code-connect';
import { ArticleInfobox, SpreadCite } from './ComicWiki';

figma.connect(ArticleInfobox, 'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=440-1637', {
  example: () => <ArticleInfobox article={article} portrait={portrait} caption={caption} />,
});

figma.connect(SpreadCite, 'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=361-1192', {
  variant: { Kind: 'Page' },
  example: () => <SpreadCite to="/read?spread=v1-079" text="79–80" />,
});

// With no component to name, the URL comes first, as a literal.
figma.connect('https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=361-1192', {
  variant: { Kind: 'Note' },
  example: () => (
    <sup className="note-mark">
      <a href="#note-a" data-note="a" aria-label="Note a">[a]</a>
    </sup>
  ),
});
