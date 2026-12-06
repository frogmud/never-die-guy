/**
 * Code Connect mapping: BONES "Circle Icon" (node 324:1474) <-> @neverdieguy/ui CircleIcon.
 * Size -> size preset, Color -> color (the disc tints itself at 12%). The icon
 * inside is a code slot. Parsed by the Code Connect CLI.
 */
import figma from '@figma/code-connect';
import { CircleIcon } from './CircleIcon';
import { tokens } from '@neverdieguy/tokens';

figma.connect(
  CircleIcon,
  'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=324-1474',
  {
    props: {
      size: figma.enum('Size', {
        Sm: 'sm',
        Md: 'md',
        Lg: 'lg',
        Xl: 'xl',
      }),
      color: figma.enum('Color', {
        Neutral: tokens.colors.text.secondary,
        Primary: tokens.colors.primary,
      }),
    },
    example: ({ size, color }) => <CircleIcon icon={<span />} size={size} color={color} />,
  },
);
