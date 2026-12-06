/**
 * Code Connect mapping: BONES "Button" (node 6:10) <-> @neverdieguy/ui Button.
 * Style -> variant, Size -> size, State=Disabled -> disabled, the `Text` property -> the
 * label. The Start/End icon booleans are left to the code `startIcon`/`endIcon` slots (not
 * mapped: the icon is whatever the screen passes). Parsed by the Code Connect CLI.
 */
import figma from '@figma/code-connect';
import { Button } from './Button';

figma.connect(
  Button,
  'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=6-10',
  {
    props: {
      variant: figma.enum('Style', {
        Contained: 'contained',
        Outlined: 'outlined',
        // The Figma property value is "Ghost"; the code variant is still named
        // `subtle`. Mapping the two is what keeps publish working - an enum key
        // that does not exist in Figma fails the whole batch, not just this one.
        Ghost: 'subtle',
        Text: 'text',
        Destructive: 'destructive',
      }),
      size: figma.enum('Size', {
        Default: 'default',
        Small: 'small',
      }),
      disabled: figma.enum('State', {
        Disabled: true,
        Default: false,
        Hover: false,
      }),
      label: figma.string('Text'),
    },
    example: ({ variant, size, disabled, label }) => (
      <Button variant={variant} size={size} disabled={disabled}>
        {label}
      </Button>
    ),
  },
);
