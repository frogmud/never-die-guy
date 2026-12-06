import { useState } from 'react';
import { Checkbox } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

function Live({ label }: { label: string }) {
  const [checked, setChecked] = useState(true);
  return <Checkbox checked={checked} onChange={setChecked} label={label} />;
}

export function CheckboxDoc() {
  const entry = entryFor('checkbox', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Checkbox"
      lead="A choice that is collected and then submitted, or one row selected out of many. Where a Switch acts at once, a checkbox waits."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="Checkbox"
              controls={[
                { prop: 'label', type: 'text', value: 'I have read the waiver' },
                { prop: 'checked', type: 'boolean', value: false },
                { prop: 'indeterminate', type: 'boolean', value: false },
                { prop: 'disabled', type: 'boolean', value: false },
              ]}
              render={(v) => <Checkbox checked={Boolean(v.checked)} indeterminate={Boolean(v.indeterminate)} disabled={Boolean(v.disabled)} label={String(v.label) || undefined} />}
            />
          ),
        },
        {
          id: 'variants',
          title: 'Variants',
          content: (
            <>
              <Prose>Unchecked, checked, indeterminate and disabled, matching the four Figma states. Indeterminate is for the checkbox at the head of a list where some rows are selected.</Prose>
              <Canvas label="states" column>
                <Live label="Checked, live" />
                <Checkbox label="Unchecked" />
                <Checkbox indeterminate label="Some rows selected" />
                <Checkbox checked disabled label="Checked, disabled" />
                <Checkbox disabled label="Disabled" />
              </Canvas>
            </>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <PropsTable rows={[
              { name: 'checked', type: 'boolean', description: 'The state. Controlled; keep it in your own state.' },
              { name: 'indeterminate', type: 'boolean', default: 'false', description: 'The mixed state, for a head-of-list checkbox.' },
              { name: 'onChange', type: '(checked: boolean) => void', description: 'Called with the next state.' },
              { name: 'label', type: 'string', description: 'The choice, to the right. Sentence case.' },
              { name: 'disabled', type: 'boolean', default: 'false', description: 'Appears gray and ignores input.' },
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
                { do: 'Use a checkbox in a form, or as the selection column of a Data Table.', dont: "Don't use a checkbox for a setting that applies at once; that is a Switch." },
                { do: 'Write the label as the thing being agreed to or selected.', dont: "Don't start the label with a verb like Enable." },
                { do: 'Use indeterminate only on the checkbox that stands for the whole list.', dont: "Don't leave a single checkbox indeterminate; it has nothing to be partly of." },
              ]} />
              <Prose>Data Table's selection column is this checkbox, one per row and one in the header.</Prose>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
              'Renders a checkbox input; Space toggles it and the label is part of the target.',
              'Indeterminate sets aria-checked to mixed on the input, so the partial selection is announced.',
              'The checked mark is the brand red on dark; the box outline gives the unchecked state without color.',
            ]} />
          ),
        },
      ]}
    />
  );
}
