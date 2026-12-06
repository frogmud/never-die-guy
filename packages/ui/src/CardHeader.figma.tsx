/**
 * Code Connect mapping: BONES "Card Header" (node 324:909) <-> @neverdieguy/ui CardHeader.
 * Title is the text layer; Count=Show maps to a count prop; Action=External maps
 * to action="external". The children slot and tooltips are left to code.
 * Parsed by the Code Connect CLI.
 */
import figma from '@figma/code-connect';
import { CardHeader } from './CardHeader';

figma.connect(
  CardHeader,
  'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=324-909',
  {
    props: {
      count: figma.enum('Count', {
        Show: 14,
        Hide: undefined,
      }),
      action: figma.enum('Action', {
        External: 'external',
        None: undefined,
      }),
    },
    example: ({ count, action }) => <CardHeader title="Games" count={count} action={action} />,
  },
);
