/**
 * Code Connect mapping: BONES "Stat Card" (set 395:29) <-> @neverdieguy/ui StatCard.
 *
 * Content=Number + Text is a value over a sentence-case label; Content=Number is the
 * bare value, which in code is a StatCard without a label. The Figma text layers
 * are named by their sample content, so the examples carry static copy.
 *
 * Excluded from the package tsc build (see tsconfig.json); parsed by the Code Connect CLI
 * via figma.config.json. See docs/ds/reconciliation.md.
 */
import figma from '@figma/code-connect';
import { StatCard } from './StatCard';

figma.connect(
  StatCard,
  'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=395-29',
  {
    variant: { Content: 'Number + Text' },
    example: () => <StatCard value="3" label="Heroes" />,
  },
);

figma.connect(
  StatCard,
  'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=395-29',
  {
    variant: { Content: 'Number' },
    example: () => <StatCard value="142" />,
  },
);
