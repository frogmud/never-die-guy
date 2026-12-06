import { useState } from 'react';
import { Box } from '@mui/material';
import { Textarea } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

function Live() {
  const [text, setText] = useState('The badge takes it. Everyone collects.');
  return <Box sx={{ width: '100%', maxWidth: 420 }}><Textarea value={text} onChange={setText} rows={3} /></Box>;
}

export function TextareaDoc() {
  const entry = entryFor('textarea', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Textarea"
      lead="Several lines of text. The same field as Text Field, grown to a height in rows, with the same help line and error state."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="Textarea"
              controls={[
                { prop: 'placeholder', type: 'text', value: 'Say something to the table' },
                { prop: 'helperText', type: 'text', value: '' },
                { prop: 'error', type: 'boolean', value: false },
                { prop: 'disabled', type: 'boolean', value: false },
              ]}
              render={(v) => <Box sx={{ width: '100%', maxWidth: 420 }}><Textarea placeholder={String(v.placeholder) || undefined} helperText={String(v.helperText) || undefined} error={Boolean(v.error)} disabled={Boolean(v.disabled)} rows={3} /></Box>}
            />
          ),
        },
        {
          id: 'variants',
          title: 'Variants',
          content: (
            <>
              <Prose>Default, focus and error, plus disabled. Rows set the resting height; the field grows with the text.</Prose>
              <Canvas label="live, three rows" column><Live /></Canvas>
              <Canvas label="error" column><Box sx={{ maxWidth: 420 }}><Textarea value="" rows={2} error helperText="Write at least one line." /></Box></Canvas>
              <Canvas label="disabled" column><Box sx={{ maxWidth: 420 }}><Textarea value="Closed for the season." rows={2} disabled /></Box></Canvas>
            </>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <PropsTable rows={[
              { name: 'value', type: 'string', description: 'The text. Controlled.' },
              { name: 'onChange', type: '(value: string) => void', description: 'Called with the next text.' },
              { name: 'rows', type: 'number', default: '4', description: 'The resting height in lines.' },
              { name: 'placeholder', type: 'string', description: 'An example, shown while empty.' },
              { name: 'helperText', type: 'string', description: 'A line under the field: a hint, or the error.' },
              { name: 'error', type: 'boolean', default: 'false', description: 'Red border and help line.' },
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
                { do: 'Use it when the answer is a sentence or more.', dont: "Don't use it for a name, a seed or a number." },
                { do: 'Set rows to the length you expect, two for a note, five for a message.', dont: "Don't set one row; that is a Text Field." },
                { do: 'Put a label before the field.', dont: "Don't rely on the placeholder; it goes when typing starts." },
              ]} />
              <Prose>There is no textarea in the game today; the component exists for the company site's forms and for whatever comes next.</Prose>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
              'Renders a native textarea inside MUI TextField, so it takes a label from a visible label element or an aria-label around it.',
              'The help line is linked by aria-describedby; error sets aria-invalid.',
              'Height grows with content, so nothing is hidden behind a scroll bar.',
            ]} />
          ),
        },
      ]}
    />
  );
}
