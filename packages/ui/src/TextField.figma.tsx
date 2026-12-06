/**
 * Code Connect mapping: BONES "Text Field" (node 10:17) <-> @neverdieguy/ui TextField.
 * State=Error -> error; Size=Small|Medium -> size (a 40px or a 56px field, added in
 * BONES on September 30, 2026); label / placeholder / helper text read from the design.
 * Parsed by the Code Connect CLI.
 */
import figma from '@figma/code-connect';
import { TextField } from './TextField';

figma.connect(
  TextField,
  'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=10-17',
  {
    props: {
      error: figma.enum('State', {
        Error: true,
        Default: false,
        Focus: false,
      }),
      size: figma.enum('Size', {
        Small: 'small',
        Medium: 'medium',
      }),
    },
    example: ({ error, size }) => (
      <TextField label="Label" placeholder="Enter value…" error={error} size={size} />
    ),
  },
);
