import { useState } from 'react';
import { TextField, type TextFieldProps } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

const SIZES: NonNullable<TextFieldProps['size']>[] = ['small', 'medium'];

function Live() {
  const [name, setName] = useState('Never Die Guy');
  return <TextField label="Player 1" value={name} onChange={setName} helperText="Shown on the match-over card." />;
}

export function TextFieldDoc() {
  const entry = entryFor('text-field', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Text Field"
      lead="One line of text with a label above it, a help line under it and an error state. The label stays put; nothing floats."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="TextField"
              controls={[
                { prop: 'label', type: 'text', value: 'Player 1' },
                { prop: 'placeholder', type: 'text', value: 'Your name' },
                { prop: 'helperText', type: 'text', value: '' },
                { prop: 'error', type: 'boolean', value: false },
                { prop: 'disabled', type: 'boolean', value: false },
                { prop: 'size', type: 'select', options: SIZES, value: 'small' },
              ]}
              render={(v) => <TextField label={String(v.label) || undefined} placeholder={String(v.placeholder) || undefined} helperText={String(v.helperText) || undefined} error={Boolean(v.error)} disabled={Boolean(v.disabled)} size={v.size as TextFieldProps['size']} />}
            />
          ),
        },
        {
          id: 'variants',
          title: 'Variants',
          content: (
            <>
              <Prose>Default, focus and error, the three Figma states, plus disabled. Focus is drawn by the browser and the theme; error turns the border and the help line red.</Prose>
              <Canvas label="live, with a help line" column>
                <Live />
              </Canvas>
              <Canvas label="error" column>
                <TextField label="Seed" value="not-a-seed" error helperText="A seed is eight characters." />
              </Canvas>
              <Canvas label="disabled" column>
                <TextField label="Player 2" value="The house" disabled />
              </Canvas>
              <Prose>Small is the default. Medium has the Textarea's padding, so a form that holds both lines up, as the contact form on Help does.</Prose>
              <Canvas label='size="medium"' column>
                <TextField size="medium" label="Subject" placeholder="A page, an article, a match" />
              </Canvas>
            </>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <PropsTable rows={[
              { name: 'value', type: 'string', description: 'The text. Controlled; keep it in your own state.' },
              { name: 'onChange', type: '(value: string) => void', description: 'Called with the next text.' },
              { name: 'label', type: 'string', description: 'What the field is for, above it. Sentence case.' },
              { name: 'placeholder', type: 'string', description: 'An example value, shown while empty. Not a label.' },
              { name: 'helperText', type: 'string', description: 'A line under the field: a hint, or the error when error is set.' },
              { name: 'error', type: 'boolean', default: 'false', description: 'Red border and help line.' },
              { name: 'disabled', type: 'boolean', default: 'false', description: 'Appears gray and ignores input.' },
              { name: 'type', type: 'string', default: "'text'", description: 'The input type: text, number, password.' },
              { name: 'size', type: "'small' | 'medium'", default: "'small'", description: "Medium has the Textarea's padding, for a form that holds one." },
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
                { do: 'Give every field a label, even a search box.', dont: "Don't use the placeholder as the label; it disappears when typing starts." },
                { do: 'Say what is wrong in the help line when error is set.', dont: "Don't turn a field red with no message." },
                { do: 'Use Textarea for more than one line and Select for a fixed list.', dont: "Don't ask for a choice from a fixed list in a text field." },
              ]} />
              <Prose>The pass-and-play name fields at /play are Text Fields; the seed is the one with an error state.</Prose>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
              'The label is a real label bound to the input, so clicking it focuses the field and a screen reader reads it.',
              'The help line is linked to the input by aria-describedby, and the error state sets aria-invalid.',
              'Focus shows a visible ring from the theme; do not remove it with sx.',
            ]} />
          ),
        },
      ]}
    />
  );
}
