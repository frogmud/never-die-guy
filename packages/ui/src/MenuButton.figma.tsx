/**
 * Code Connect mapping: BONES "Menu Button" (node 32:25) <-> @neverdieguy/ui MenuButton.
 * Color -> color; State=Disabled -> disabled; the `Button` layer -> title and, when
 * `Subtitle?` is on, the `Subtitle` layer -> subtitle. One example per Face: Pixel is the
 * game's action, a button with onClick; Sans is the home page's door to a page, a link
 * (`href`, or `component` and `to` through a router; September 30, 2026). Parsed by the
 * Code Connect CLI.
 */
import figma from '@figma/code-connect';
import { MenuButton } from './MenuButton';

const URL = 'https://www.figma.com/design/IfJ0MKBk5pGKNDnPp0d5sv?node-id=32-25';

const props = {
  color: figma.enum('Color', {
    Red: 'red',
    Yellow: 'yellow',
    Neutral: 'neutral',
    Blue: 'blue',
  }),
  disabled: figma.enum('State', {
    Disabled: true,
    Default: false,
  }),
  title: figma.textContent('Button'),
  subtitle: figma.boolean('Subtitle?', {
    true: figma.textContent('Subtitle'),
    false: undefined,
  }),
};

figma.connect(MenuButton, URL, {
  variant: { Face: 'Pixel' },
  props,
  example: ({ color, disabled, title, subtitle }) => (
    <MenuButton title={title} subtitle={subtitle} color={color} disabled={disabled} onClick={() => {}} />
  ),
});

figma.connect(MenuButton, URL, {
  variant: { Face: 'Sans' },
  props,
  example: ({ color, disabled, title, subtitle }) => (
    <MenuButton title={title} subtitle={subtitle} color={color} disabled={disabled} variant="menu" href="/read" />
  ),
});
