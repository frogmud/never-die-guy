import CloseIcon from '@mui/icons-material/CloseSharp';
import MenuIcon from '@mui/icons-material/MenuSharp';
import PauseIcon from '@mui/icons-material/PauseSharp';
import { IconButton } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

const SIZES = ['small', 'medium', 'large'] as const;

export function IconButtonDoc() {
  const entry = entryFor('icon-button', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Icon Button"
      lead="A square control for one glyph: close, pause, menu. It has no visible label, so the accessible label is required and the glyph must be one everybody knows."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="IconButton"
              controls={[
                { prop: 'aria-label', type: 'text', value: 'Close' },
                { prop: 'size', type: 'select', options: SIZES, value: 'medium' },
                { prop: 'disabled', type: 'boolean', value: false },
              ]}
              render={(v) => <IconButton aria-label={String(v['aria-label']) || 'Close'} size={v.size as 'small' | 'medium' | 'large'} disabled={Boolean(v.disabled)}><CloseIcon /></IconButton>}
            />
          ),
        },
        {
          id: 'variants',
          title: 'Variants',
          content: (
            <>
              <Prose>Three sizes and the disabled state. Hover is a quiet fill from the theme; there is no filled or outlined style, because the glyph is the whole button.</Prose>
              <Canvas label="size">
                {SIZES.map((size) => <IconButton key={size} aria-label={`Menu, ${size}`} size={size}><MenuIcon /></IconButton>)}
              </Canvas>
              <Canvas label="disabled">
                <IconButton aria-label="Pause" disabled><PauseIcon /></IconButton>
              </Canvas>
            </>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <PropsTable rows={[
              { name: 'children', type: 'ReactNode', description: 'The glyph, an MUI icon element.', required: true },
              { name: 'aria-label', type: 'string', description: 'What the button does, as a verb: Close, Pause, Open navigation.', required: true },
              { name: 'size', type: "'small' | 'medium' | 'large'", default: "'medium'", description: 'Small in a table row or a dock; large on a phone toolbar.' },
              { name: 'disabled', type: 'boolean', default: 'false', description: 'Appears gray and ignores input.' },
              { name: 'onClick', type: '() => void', description: 'The action.' },
              { name: 'sx', type: 'SxProps', description: 'Layout only.' },
            ]} />
          ),
        },
        {
          id: 'usage',
          title: 'Usage',
          content: (
            <>
              <Guidance pairs={[
                { do: 'Use it for the glyphs everyone reads: close, back, menu, pause, search.', dont: "Don't put an unfamiliar icon in it and hope. If it needs a word, use a Button." },
                { do: 'Keep it in chrome: a dialog corner, a toolbar, a nav rail.', dont: "Don't make an Icon Button the main action on a screen." },
                { do: 'Use the sharp MUI icons in the game and the rounded set on the sites.', dont: "Don't mix icon sets in one row." },
              ]} />
              <Prose>The reader's toolbar and the pause control at /play are Icon Buttons. The navigation toggle in this site's header is one too.</Prose>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
              'aria-label is a required prop, so the button cannot ship without a name.',
              'Renders a native button, so Enter and Space work and the focus ring is the browser\'s.',
              'Keep the target at least 40px on touch screens; small is for the pointer only.',
            ]} />
          ),
        },
      ]}
    />
  );
}
