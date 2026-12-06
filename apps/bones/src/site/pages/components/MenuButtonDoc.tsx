import { Link as RouterLink } from 'react-router-dom';
import { MenuButton, type MenuButtonColor, type MenuButtonVariant } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

const COLORS: MenuButtonColor[] = ['red', 'yellow', 'neutral', 'blue'];
const FACES: MenuButtonVariant[] = ['display', 'menu'];

export function MenuButtonDoc() {
  const entry = entryFor('menu-button', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Menu Button"
      lead="The big two-line action. In the pixel face it is game chrome, for the moments between matches; in the sans face it is the site's front door, the Read the comic and Play the game buttons on the home page. It never appears on the company site or in the wiki."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="MenuButton"
              controls={[
                { prop: 'title', type: 'text', value: 'Play' },
                { prop: 'subtitle', type: 'text', value: 'Against the house' },
                { prop: 'color', type: 'select', options: COLORS, value: 'red' },
                { prop: 'variant', type: 'select', options: FACES, value: 'display' },
                { prop: 'disabled', type: 'boolean', value: false },
              ]}
              render={(v) => <MenuButton title={String(v.title) || 'Play'} subtitle={String(v.subtitle) || undefined} color={v.color as MenuButtonColor} variant={v.variant as MenuButtonVariant} disabled={Boolean(v.disabled)} />}
            />
          ),
        },
        {
          id: 'variants',
          title: 'Variants',
          content: (
            <>
              <Prose>Two faces, four colors and the disabled state, as in the Figma set (Face, Color, State). Red is the main action, yellow a risk, neutral the quiet third option, blue the table's Go.</Prose>
              <Canvas label="color">
                <MenuButton title="Play" subtitle="Against the house" color="red" />
                <MenuButton title="Press" subtitle="Beat your roll" color="yellow" />
                <MenuButton title="Rules" subtitle="Five lines" color="neutral" />
                <MenuButton title="Go" color="blue" />
              </Canvas>
              <Canvas label="face: menu (the site's sans)">
                <MenuButton title="Read the comic" subtitle="Volume 1. Free to read." color="red" variant="menu" />
                <MenuButton title="Play the game" subtitle="A dice game from HERO CORP." color="neutral" variant="menu" />
              </Canvas>
              <Canvas label="disabled">
                <MenuButton title="Continue" subtitle="Nothing to continue" color="neutral" disabled />
              </Canvas>
              <Canvas label="component and to, for a door to a page">
                <MenuButton title="All components" subtitle="The whole library." color="neutral" variant="menu" component={RouterLink} to="/components" />
              </Canvas>
            </>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <PropsTable rows={[
              { name: 'title', type: 'string', description: 'The large line, one or two words in the pixel face.', required: true },
              { name: 'subtitle', type: 'string', description: 'The small line under it: a cost, a place, a state.' },
              { name: 'color', type: "'red' | 'yellow' | 'neutral' | 'blue'", default: "'red'", description: 'Red for the main action, yellow for a risk, neutral for the rest, blue for Go on the table.' },
              { name: 'variant', type: "'display' | 'menu'", default: "'display'", description: "The face. Display is the game's pixel title; menu is the site's sans, for the home page. Figma: Face (Pixel, Sans)." },
              { name: 'disabled', type: 'boolean', default: 'false', description: 'Appears gray and ignores input.' },
              { name: 'onClick', type: '() => void', description: 'The action. A link keeps it too, for a sound or a count.' },
              { name: 'href', type: 'string', description: 'Renders a link. A door to a page is a link, so it opens in a new tab and reads as one.' },
              { name: 'component', type: 'ElementType', description: 'A routing component such as react-router Link. Required together with to.' },
              { name: 'to', type: 'string', description: 'The router destination. Only valid with component.' },
              { name: 'sx', type: 'SxProps', description: 'Layout only, usually a width.' },
            ]} />
          ),
        },
        {
          id: 'usage',
          title: 'Usage',
          content: (
            <>
              <Guidance pairs={[
                { do: 'Stack two or three at the same width as the home screen does.', dont: "Don't put a Menu Button in a form, a dialog or a table." },
                { do: 'Make the subtitle the consequence: what it costs, where it goes.', dont: "Don't repeat the title in the subtitle." },
                { do: 'Use a Button for anything outside the game flow.', dont: "Don't set the pixel face below 20px; the subtitle is its floor." },
              ]} />
              <Prose>The attract screen's Play the house and Pass and play, and the match-over card's New match, are Menu Buttons.</Prose>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
              'Renders a native button for an action, and a link with href, or with component and to, for a door to a page; the title and the subtitle are both read, in that order.',
              'The pixel face is legible at its sizes here but is not a body face; keep the subtitle short.',
              'Yellow carries dark text and red and blue carry white, each clearing 4.5 to 1.',
            ]} />
          ),
        },
      ]}
    />
  );
}
