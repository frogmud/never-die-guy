/**
 * Code Connect mapping: BONES "Section Header" (node 323:1456) <-> @neverdieguy/ui SectionHeader.
 * Subtitle=Show -> subtitle text, Action=Button -> a Text Button in the action slot.
 * The icon slot is left to code. Parsed by the Code Connect CLI.
 */
import figma from '@figma/code-connect';
import { SectionHeader } from './SectionHeader';
import { Button } from './Button';

figma.connect(
  SectionHeader,
  'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=323-1456',
  {
    props: {
      title: figma.textContent('Title'),
      subtitle: figma.enum('Subtitle', {
        Show: figma.textContent('Subtitle'),
        Hide: undefined,
      }),
      action: figma.enum('Action', {
        Button: <Button variant="text" size="small">View all</Button>,
        None: undefined,
      }),
    },
    example: ({ title, subtitle, action }) => (
      <SectionHeader title={title} subtitle={subtitle} action={action} />
    ),
  },
);
