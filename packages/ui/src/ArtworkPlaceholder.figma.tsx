/**
 * Code Connect mapping: BONES "Artwork Placeholder" (node 397:1330) <-> @neverdieguy/ui ArtworkPlaceholder.
 * Ratio -> ratio; the three text layers are the eyebrow, label and note. `fill`
 * has no Figma counterpart: it is how the box covers a reader page in code.
 * Parsed by the Code Connect CLI.
 */
import figma from '@figma/code-connect';
import { ArtworkPlaceholder } from './ArtworkPlaceholder';

figma.connect(
  ArtworkPlaceholder,
  'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=397-1330',
  {
    props: {
      ratio: figma.enum('Ratio', {
        '4:3': '4 / 3',
        '1:1': '1 / 1',
        '3:4': '3 / 4',
      }),
      eyebrow: figma.textContent('Eyebrow'),
      label: figma.textContent('Label'),
      note: figma.textContent('Note'),
    },
    example: ({ ratio, eyebrow, label, note }) => (
      <ArtworkPlaceholder ratio={ratio} eyebrow={eyebrow} label={label} note={note} />
    ),
  },
);
