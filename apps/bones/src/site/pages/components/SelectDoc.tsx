import { useState } from 'react';
import { Box } from '@mui/material';
import { Select, type SelectOption } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

const OPTIONS: SelectOption[] = [
  { value: 'travelers', label: 'Characters' },
  { value: 'places', label: 'Places' },
  { value: 'events', label: 'Events' },
];

function Live({ error, helperText }: { error?: boolean; helperText?: string }) {
  const [choice, setChoice] = useState('travelers');
  return <Box sx={{ width: 220 }}><Select value={choice} onChange={setChoice} options={OPTIONS} error={error} helperText={helperText} /></Box>;
}

export function SelectDoc() {
  const entry = entryFor('select', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Select"
      lead="One choice from a short fixed list. A field with a chevron that opens a Menu of the options; the chosen label sits in the field."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="Select"
              controls={[
                { prop: 'placeholder', type: 'text', value: 'Sort by' },
                { prop: 'error', type: 'boolean', value: false },
                { prop: 'disabled', type: 'boolean', value: false },
              ]}
              render={(v) => <Box sx={{ width: 220 }}><Select options={OPTIONS} placeholder={String(v.placeholder) || undefined} error={Boolean(v.error)} disabled={Boolean(v.disabled)} /></Box>}
            />
          ),
        },
        {
          id: 'variants',
          title: 'Variants',
          content: (
            <>
              <Prose>Default, focus, error and disabled, the four Figma states. Open one; the list is the Menu component.</Prose>
              <Canvas label="live"><Live /></Canvas>
              <Canvas label="error, with a help line"><Live error helperText="Choose a category." /></Canvas>
              <Canvas label="placeholder, nothing chosen yet"><Box sx={{ width: 220 }}><Select options={OPTIONS} placeholder="Sort by" /></Box></Canvas>
              <Canvas label="disabled"><Box sx={{ width: 220 }}><Select options={OPTIONS} value="places" disabled /></Box></Canvas>
            </>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <PropsTable rows={[
              { name: 'options', type: '{ value: string; label: string }[]', description: 'The list. Labels in sentence case, values stable.', required: true },
              { name: 'value', type: 'string', description: 'The chosen value. Controlled.' },
              { name: 'onChange', type: '(value: string) => void', description: 'Called with the chosen value.' },
              { name: 'placeholder', type: 'string', description: 'Shown in the field while nothing is chosen.' },
              { name: 'error', type: 'boolean', default: 'false', description: 'Red border and help line.' },
              { name: 'helperText', type: 'string', description: 'A line under the field: a hint, or the error.' },
              { name: 'disabled', type: 'boolean', default: 'false', description: 'Appears gray and ignores input.' },
              { name: 'labelId', type: 'string', description: 'The id of the visible label that names the field, so a screen reader says what it is for.' },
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
                { do: 'Use it for three to about ten fixed options: a sort order, a category.', dont: "Don't use it for two options; that is a Switch or a pair of Tabs." },
                { do: 'Use Autocomplete when the list is long enough to search.', dont: "Don't put fifty options in a Select." },
                { do: 'Choose a sensible default so the field is rarely empty.', dont: "Don't leave the placeholder as the only label; put a label near the field." },
              ]} />
              <Prose>The shop's sort order and the wiki's browse category are Selects.</Prose>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
              'Renders MUI Select: the field has the combobox role, the open list is a listbox, and arrow keys move through it.',
              'There is no label prop; put a visible label before the field, or wrap the field in a labeled element.',
              'The error state sets aria-invalid and the help line is linked by aria-describedby.',
            ]} />
          ),
        },
      ]}
    />
  );
}
