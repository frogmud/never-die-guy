import { useState } from 'react';
import { Switch } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

const SIZES = ['default', 'small'] as const;

function Live({ label, size, disabled }: { label?: string; size?: 'default' | 'small'; disabled?: boolean }) {
  const [on, setOn] = useState(true);
  return <Switch checked={on} onChange={setOn} label={label} size={size} disabled={disabled} />;
}

export function SwitchDoc() {
  const entry = entryFor('switch', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Switch"
      lead="Use a switch for a setting that takes effect as soon as you change it. A red track means the setting is on."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="Switch"
              controls={[
                { prop: 'label', type: 'text', value: 'Scroll single pages' },
                { prop: 'size', type: 'select', options: SIZES, value: 'default' },
                { prop: 'checked', type: 'boolean', value: false },
                { prop: 'disabled', type: 'boolean', value: false },
              ]}
              render={(v) => <Switch checked={Boolean(v.checked)} label={String(v.label) || undefined} size={v.size as 'default' | 'small'} disabled={Boolean(v.disabled)} />}
            />
          ),
        },
        {
          id: 'variants',
          title: 'Variants',
          content: (
            <>
              <Prose>Two sizes and the disabled state. The knob is gray when off and white on red when on. Try either size below.</Prose>
              <Canvas label="size">
                <Live label="Default" />
                <Live label="Small" size="small" />
              </Canvas>
              <Canvas label="disabled">
                <Switch checked label="On, disabled" disabled />
                <Switch label="Off, disabled" disabled />
              </Canvas>
            </>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <PropsTable rows={[
              { name: 'checked', type: 'boolean', description: 'The state. The switch is controlled; keep it in your own state.' },
              { name: 'onChange', type: '(checked: boolean) => void', description: 'Called with the next state.' },
              { name: 'label', type: 'string', description: 'The setting, to the right. Sentence case, no period.' },
              { name: 'size', type: "'default' | 'small'", default: "'default'", description: 'Small sits in a dense row or a toolbar.' },
              { name: 'disabled', type: 'boolean', default: 'false', description: 'Appears gray and ignores input.' },
              { name: 'inputProps', type: 'InputHTMLAttributes', description: 'Attributes for the input, such as aria-describedby for a help line.' },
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
                { do: 'Use a switch for a setting that applies the moment it is flipped.', dont: "Don't use a switch for a choice that needs a Save button; that is a Checkbox." },
                { do: 'Label it with the on state: Sound, Reduced motion, Scroll single pages.', dont: "Don't label it with a question or with both states." },
                { do: 'Use Setting Row for a switch with a title and a description.', dont: "Don't build your own row around a switch." },
              ]} />
              <Prose>The reader's one option, Scroll single pages, is a switch. So is every line in the Options tab at /play.</Prose>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
              'Renders a checkbox input with the switch role; Space toggles it and the label is part of the target.',
              'Always pass a label, or an aria-label through inputProps when the label is drawn elsewhere.',
              'On is red on dark and off is gray on dark; both states differ in position as well as color.',
            ]} />
          ),
        },
      ]}
    />
  );
}
