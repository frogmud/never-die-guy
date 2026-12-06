/**
 * Code Connect mapping: BONES "Wiki Article Card" (node 440:1658) <-> the app's
 * WikiArticleCard. `Chip` Show or Hide is the code's `showCategory`; an issue
 * guide keeps its chip either way, since the chip then carries the issue number.
 * The art, the name and the chip's label come from the article. Excluded from the
 * app's tsc build (see tsconfig.json); parsed by the Code Connect CLI via
 * figma.config.json.
 */
import figma from '@figma/code-connect';
import { WikiArticleCard } from './WikiArticleCard';

figma.connect(WikiArticleCard, 'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=440-1658', {
  props: {
    showCategory: figma.enum('Chip', {
      Show: true,
      Hide: false,
    }),
  },
  example: ({ showCategory }) => (
    <WikiArticleCard article={article} portrait={portrait} showCategory={showCategory} />
  ),
});
