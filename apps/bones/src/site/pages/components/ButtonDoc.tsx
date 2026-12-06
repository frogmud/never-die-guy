import ArrowIcon from '@mui/icons-material/ArrowForwardSharp';
import { Link as RouterLink } from 'react-router-dom';
import { Button, type ButtonSize, type ButtonVariant } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

const VARIANTS: ButtonVariant[] = ['contained', 'outlined', 'subtle', 'text', 'destructive'];
const SIZES: ButtonSize[] = ['default', 'small'];

export function ButtonDoc() {
  const entry = entryFor('button', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Button"
      lead="The one control for an action. Five styles rank how much a button asks for: Contained is the single primary action on a screen and it is white, not red. Red is reserved for Destructive."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="Button"
              controls={[
                { prop: 'children', label: 'Label', type: 'text', value: 'Read comic', children: true },
                { prop: 'variant', type: 'select', options: VARIANTS, value: 'contained' },
                { prop: 'size', type: 'select', options: SIZES, value: 'default' },
                { prop: 'disabled', type: 'boolean', value: false },
              ]}
              render={(v) => (
                <Button variant={v.variant as ButtonVariant} size={v.size as ButtonSize} disabled={Boolean(v.disabled)}>
                  {String(v.children) || 'Button'}
                </Button>
              )}
            />
          ),
        },
        {
          id: 'variants',
          title: 'Variants',
          content: (
            <>
              <Prose>Ten combinations, plus the disabled state, which is the same gray for every style. The Figma property for Subtle is called Ghost; the Code Connect mapping bridges the two names.</Prose>
              {SIZES.map((size) => (
                <Canvas key={size} label={`size="${size}"`}>
                  {VARIANTS.map((variant) => <Button key={variant} variant={variant} size={size}>{variant[0].toUpperCase() + variant.slice(1)}</Button>)}
                </Canvas>
              ))}
              <Canvas label="disabled">
                {VARIANTS.map((variant) => <Button key={variant} variant={variant} disabled>{variant[0].toUpperCase() + variant.slice(1)}</Button>)}
              </Canvas>
              <Canvas label="startIcon and endIcon">
                <Button variant="contained" endIcon={<ArrowIcon />}>Start run</Button>
                <Button variant="outlined" startIcon={<ArrowIcon sx={{ transform: 'rotate(180deg)' }} />}>Back</Button>
              </Canvas>
              <Canvas label="component and to, for a router link">
                <Button component={RouterLink} to="/components" variant="text">All components</Button>
              </Canvas>
              <Canvas label="href and target, for a named window">
                <Button href="https://neverdieguy.com/read" target="ndg-reader" rel="noopener" variant="outlined">Read this issue</Button>
              </Canvas>
            </>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <PropsTable rows={[
              { name: 'children', type: 'ReactNode', description: 'The label. Sentence case, a verb where it fits.', required: true },
              { name: 'variant', type: "'contained' | 'outlined' | 'subtle' | 'text' | 'destructive'", default: "'contained'", description: 'How much the button asks for, from most to least; destructive stands apart in red.' },
              { name: 'size', type: "'default' | 'small'", default: "'default'", description: 'Small sits in headers, tables and the dock.' },
              { name: 'disabled', type: 'boolean', default: 'false', description: 'Appears gray and ignores input. Prefer hiding a control that can never apply.' },
              { name: 'startIcon', type: 'ReactNode', description: 'A glyph before the label.' },
              { name: 'endIcon', type: 'ReactNode', description: 'A glyph after the label.' },
              { name: 'onClick', type: '(event: MouseEvent) => void', description: 'The action. The event comes along for callers that read modifier keys or preventDefault, such as a link that first tries to open its own window.' },
              { name: 'href', type: 'string', description: 'Renders an anchor for an external destination.' },
              { name: 'target', type: 'string', description: "The anchor's target, with href: a named window such as the reader's, or _blank." },
              { name: 'rel', type: 'string', description: 'The anchor\'s rel, with href.' },
              { name: 'component', type: 'ElementType', description: 'A routing component such as react-router Link. Required together with to.' },
              { name: 'to', type: 'string', description: 'The router destination. Only valid with component.' },
              { name: 'sx', type: 'SxProps', description: 'Escape hatch for layout only: margins, widths. Not colors.' },
            ]} />
          ),
        },
        {
          id: 'usage',
          title: 'Usage',
          content: (
            <>
              <Guidance pairs={[
                { do: 'Give a screen one Contained button and let it be the thing to do.', dont: "Don't put two Contained buttons side by side; make the second Outlined." },
                { do: 'Use Destructive for a discard, a delete, a soul offer.', dont: "Don't use Destructive for emphasis. Red means it costs something." },
                { do: 'Write the label as the action: Read comic, New match, Bank.', dont: "Don't label a button OK, Submit or Click here." },
                { do: 'Use Icon Button when there is no label.', dont: "Don't ship a Button with only an icon inside it." },
              ]} />
              <Prose>The pixel-font two-line action on the home screen is a different component, Menu Button. The table's Go, Bank and Press buttons are game chrome and live in the app, not in the package.</Prose>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
                'Renders a native button, or an anchor with href, so Enter and Space work and the focus ring is the browser\'s.',
                'Contained white on dark and Destructive white on red both clear 4.5 to 1. Text and Subtle rely on the label color, which is text.primary.',
                'A disabled button is not focusable. If the reason matters, say it near the button rather than in a tooltip.',
            ]} />
          ),
        },
      ]}
    />
  );
}
