import { useState } from 'react';
import { Box, Dialog, DialogContent } from '@mui/material';
import { Button, DialogHeader } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Body } from '../../docs/type';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

const noop = () => undefined;

function Live() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outlined" size="small" onClick={() => setOpen(true)}>Open a dialog</Button>
      <Dialog open={open} onClose={() => setOpen(false)}>
        <DialogHeader title="Paused" onClose={() => setOpen(false)} />
        <DialogContent><Body>The clock is stopped. Nothing moves until you come back.</Body></DialogContent>
      </Dialog>
    </>
  );
}

export function DialogHeaderDoc() {
  const entry = entryFor('dialog-header', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Dialog Header"
      lead="The title bar of a dialog, with its close. It is the one part of a dialog the package owns; the dialog itself is MUI's, styled by the theme, and BONES draws it as the Dialog set."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="DialogHeader"
              controls={[
                { prop: 'title', type: 'text', value: 'Paused' },
              ]}
              render={(v) => <Box sx={{ width: '100%' }}><DialogHeader title={String(v.title) || 'Title'} onClose={noop} /></Box>}
            />
          ),
        },
        {
          id: 'variants',
          title: 'Variants',
          content: (
            <>
              <Prose>One component, no variants. Here it is in a real dialog.</Prose>
              <Canvas label="in a dialog"><Live /></Canvas>
            </>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <PropsTable rows={[
              { name: 'title', type: 'string', description: 'What the dialog is: Paused, Soul offer, Settings.', required: true },
              { name: 'onClose', type: '() => void', description: 'Closes the dialog. The same function goes to the Dialog\'s onClose.', required: true },
            ]} />
          ),
        },
        {
          id: 'usage',
          title: 'Usage',
          content: (
            <>
              <Guidance pairs={[
                { do: 'Put it first inside an MUI Dialog and follow it with DialogContent.', dont: "Don't build a dialog without a close; Escape and the glyph should both work." },
                { do: 'Name the dialog with a noun: Paused, Options.', dont: "Don't write a question as the title; ask it in the body." },
                { do: 'Use the Dialog set in Figma to lay out the whole modal.', dont: "Don't use a dialog for a status; that is a Status Banner." },
              ]} />
              <Prose>The pause dialog and the soul offer at /play both open with this header.</Prose>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
              'Renders MUI DialogTitle, so the dialog is labeled by the title when used inside a Dialog.',
              'The close is an Icon Button named Close.',
              'Focus moves into the dialog on open and returns on close; MUI Dialog handles both.',
            ]} />
          ),
        },
      ]}
    />
  );
}
