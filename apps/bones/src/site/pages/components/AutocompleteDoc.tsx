import { useState } from 'react';
import { Box } from '@mui/material';
import { Autocomplete } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

const CAST = ['Never Die Guy', 'Stitch-Up Girl', 'Keith Man', 'Mr. Kevin', 'The General', 'Clausen', 'Boots', 'Body Count'];

function Live() {
  const [value, setValue] = useState<string | null>(null);
  return <Box sx={{ width: 260 }}><Autocomplete options={CAST} value={value} onChange={setValue} placeholder="Find a character" /></Box>;
}

export function AutocompleteDoc() {
  const entry = entryFor('autocomplete', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Autocomplete"
      lead="A field that suggests as you type. For a list too long to scan in a Select: a cast, a place list, an item catalog. The suggestions are a Menu under the field."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="Autocomplete"
              controls={[
                { prop: 'placeholder', type: 'text', value: 'Find a character' },
                { prop: 'disabled', type: 'boolean', value: false },
              ]}
              render={(v) => <Box sx={{ width: 260 }}><Autocomplete options={CAST} placeholder={String(v.placeholder) || undefined} disabled={Boolean(v.disabled)} /></Box>}
            />
          ),
        },
        {
          id: 'variants',
          title: 'Variants',
          content: (
            <>
              <Prose>Default and open, the two Figma states. Type a letter; the list narrows.</Prose>
              <Canvas label="live"><Live /></Canvas>
              <Canvas label="disabled"><Box sx={{ width: 260 }}><Autocomplete options={CAST} value="Clausen" disabled /></Box></Canvas>
            </>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <PropsTable rows={[
              { name: 'options', type: 'string[]', description: 'The full list. Matching is by substring, case-insensitive.', required: true },
              { name: 'value', type: 'string | null', description: 'The chosen option, or null. Controlled.' },
              { name: 'onChange', type: '(value: string | null) => void', description: 'Called with the choice, or null when cleared.' },
              { name: 'placeholder', type: 'string', description: 'What to type, shown while empty.' },
              { name: 'disabled', type: 'boolean', default: 'false', description: 'Appears gray and ignores input.' },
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
                { do: 'Use it for a list of more than about ten known values.', dont: "Don't use it for free text; a value must come from the list." },
                { do: 'Make the placeholder the verb: Find a character.', dont: "Don't write Search here." },
                { do: 'Use Select for a short fixed list.', dont: "Don't make a reader type to choose between three things." },
              ]} />
              <Prose>The site search in this header is a plain filter, not this component; the wiki's Diepedia table has the same box over its rows.</Prose>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
              'Renders MUI Autocomplete: the input has the combobox role, the list is a listbox, arrow keys move and Enter chooses.',
              'Give the field a visible label or an aria-label around it; the placeholder is not a name.',
              'The chosen value can be cleared with the clear control, which carries its own label.',
            ]} />
          ),
        },
      ]}
    />
  );
}
