/**
 * A drawing at thumb size, on the white ground it was drawn on. Decorative
 * by default: in a row the name beside it says what it is, so the picture
 * takes an empty alt unless a caller passes `labelled`.
 */

import { Box } from '@mui/material';
import { tokens } from '@neverdieguy/tokens';
import type { Drawing } from '../art';

export function Thumb({ drawing, size = 40, labelled }: { drawing: Drawing; size?: number; labelled?: boolean }) {
  return (
    <Box
      component="img"
      src={drawing.src}
      alt={labelled ? drawing.alt : ''}
      width={size}
      height={size}
      loading="lazy"
      sx={{ display: 'block', width: size, height: size, flexShrink: 0, objectFit: 'cover', bgcolor: '#ffffff', borderRadius: `${tokens.radius.md}px` }}
    />
  );
}
