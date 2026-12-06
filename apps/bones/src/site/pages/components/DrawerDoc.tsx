import { useState } from 'react';
import { Box } from '@mui/material';
import { Button, Drawer } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Body } from '../../docs/type';
import { Guidance } from '../../docs/Guidance';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

function Live({ anchor, title }: { anchor: 'left' | 'right'; title: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outlined" size="small" onClick={() => setOpen(true)}>Open from the {anchor}</Button>
      <Drawer open={open} onClose={() => setOpen(false)} title={title} anchor={anchor} width={320}>
        <Box sx={{ p: 2 }}><Body>Four five six. Everyone collects.</Body></Box>
      </Drawer>
    </>
  );
}

export function DrawerDoc() {
  const entry = entryFor('drawer', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Drawer"
      lead="A side panel that slides over the page, with a title and a close. On a phone the table's feed lives in one."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <>
              <Prose>The drawer is a controlled overlay, so the example is a button that opens it rather than a set of controls.</Prose>
              <Canvas label="anchor"><Live anchor="right" title="Game feed" /><Live anchor="left" title="Menu" /></Canvas>
            </>
          ),
        },
        {
          id: 'variants',
          title: 'Variants',
          content: (
            <Prose>Default and empty, the Figma states, are about what the drawer holds: the empty state is your own content, a line of copy where the list would be. The anchor is left or right and the width is yours.</Prose>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <PropsTable rows={[
              { name: 'open', type: 'boolean', description: 'Whether the drawer is shown. Controlled.', required: true },
              { name: 'onClose', type: '() => void', description: 'Called on the close glyph, Escape and a click outside. Without it there is no close glyph.' },
              { name: 'title', type: 'string', description: 'The heading at the top.' },
              { name: 'children', type: 'ReactNode', description: 'The panel\'s content. Pad it yourself.' },
              { name: 'anchor', type: "'left' | 'right'", default: "'right'", description: 'The edge it slides from.' },
              { name: 'width', type: 'number', default: '360', description: 'The panel width in pixels.' },
            ]} />
          ),
        },
        {
          id: 'usage',
          title: 'Usage',
          content: (
            <>
              <Guidance pairs={[
                { do: 'Use it for a panel the reader opens and closes: a feed, a bag, a menu on a phone.', dont: "Don't use it for a decision; that is a dialog." },
                { do: 'Always pass onClose.', dont: "Don't trap the reader in a drawer with no close." },
                { do: 'Keep the width under 400 so the page stays visible beside it.', dont: "Don't make a drawer the whole screen; that is a page." },
              ]} />
              <Prose>On desktop the table's feed is a fixed side panel, not a drawer; the drawer is its phone form.</Prose>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
              'Renders MUI Drawer: a modal with a scrim, focus held inside while open and returned on close.',
              'Escape closes it when onClose is given. The close glyph is an Icon Button named Close.',
              'The title renders as an h2 inside the panel; focus lands on the panel when it opens, and the close is the first control.',
            ]} />
          ),
        },
      ]}
    />
  );
}
