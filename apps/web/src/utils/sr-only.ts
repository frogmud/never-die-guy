/**
 * Text for screen readers only: out of the layout, one pixel, clipped. The
 * reader's `.book-sr-only` rule, for components styled with sx. Pixel strings
 * on purpose: sx reads a bare 1 as 100%.
 *
 * NEVER DIE GUY
 */
export const srOnly = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
} as const;
