/**
 * Code Connect mapping: BONES "Status Banner" (node 323:909) <-> @neverdieguy/ui StatusBanner.
 * Variant -> variant. The message is the Figma text layer; the icon is chosen by
 * the variant in code, so the Figma icon is not mapped. Parsed by the Code Connect CLI.
 */
import figma from '@figma/code-connect';
import { StatusBanner } from './StatusBanner';

figma.connect(
  StatusBanner,
  'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=323-909',
  {
    props: {
      variant: figma.enum('Variant', {
        Warning: 'warning',
        Success: 'success',
        Info: 'info',
      }),
      message: figma.textContent('Message'),
    },
    example: ({ variant, message }) => <StatusBanner variant={variant}>{message}</StatusBanner>,
  },
);
