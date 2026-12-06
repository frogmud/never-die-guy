/**
 * Code Connect mapping: BONES "Empty State" (node 639:718) <-> @neverdieguy/ui EmptyState.
 * Message -> message; Detail (with Detail text) -> detail; Action -> action, drawn in
 * Figma as an Outlined Small Button; Suggestions -> suggestions, drawn as Try and three
 * Chips (the Diepedia's are link chips); Direction -> direction (Column, Row). Jaw is the
 * two frames of the motion, not a prop:
 * in code `jaw` names the motion (speak, gape, still). Parsed by the Code Connect CLI.
 */
import figma from '@figma/code-connect';
import { Button } from './Button';
import { Chip } from './Chip';
import { EmptyState } from './EmptyState';

figma.connect(
  EmptyState,
  'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=639-718',
  {
    props: {
      message: figma.string('Message'),
      detail: figma.boolean('Detail', {
        true: figma.string('Detail text'),
        false: undefined,
      }),
      action: figma.boolean('Action', {
        true: <Button variant="outlined" size="small">Browse the Diepedia</Button>,
        false: undefined,
      }),
      suggestions: figma.boolean('Suggestions', {
        true: (
          <>
            <Chip label="Never Die Guy" />
            <Chip label="HERO CORP" />
            <Chip label="Throw Bones" />
          </>
        ),
        false: undefined,
      }),
      direction: figma.enum('Direction', {
        Column: 'column',
        Row: 'row',
      }),
    },
    example: ({ message, detail, action, suggestions, direction }) => (
      <EmptyState message={message} detail={detail} action={action} suggestions={suggestions} direction={direction} />
    ),
  },
);
