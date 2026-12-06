/**
 * Code Connect mapping: BONES "Dialog Header" (node 324:1448) <-> @neverdieguy/ui DialogHeader.
 * One shape: the Title text layer and a close handler. Parsed by the Code Connect CLI.
 */
import figma from '@figma/code-connect';
import { DialogHeader } from './DialogHeader';

figma.connect(
  DialogHeader,
  'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=324-1448',
  {
    props: {
      title: figma.textContent('Title'),
    },
    example: ({ title }) => <DialogHeader title={title} onClose={() => {}} />,
  },
);
