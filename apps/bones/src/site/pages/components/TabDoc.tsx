import { useState } from 'react';
import { Box } from '@mui/material';
import { Tab } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

const TABS = ['Game', 'Rules', 'Options'];

function Live() {
  const [active, setActive] = useState('Game');
  return (
    <Box role="tablist" sx={{ display: 'flex' }}>
      {TABS.map((label) => <Tab key={label} label={label} active={active === label} onClick={() => setActive(label)} />)}
    </Box>
  );
}

export function TabDoc() {
  const entry = entryFor('tab', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Tabs"
      lead="The export is Tab: one tab in a row of them. The active tab carries the primary underline and bright text; the rest sit in the secondary color. Compose a row yourself, so the bar can be any width."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="Tab"
              controls={[
                { prop: 'label', type: 'text', value: 'Rules' },
                { prop: 'active', type: 'boolean', value: false },
                { prop: 'disabled', type: 'boolean', value: false },
              ]}
              render={(v) => <Tab label={String(v.label) || 'Tab'} active={Boolean(v.active)} disabled={Boolean(v.disabled)} />}
            />
          ),
        },
        {
          id: 'variants',
          title: 'Variants',
          content: (
            <>
              <Prose>Active, inactive, hover and disabled, the four Figma states. A row is a flex box with the tablist role; press these.</Prose>
              <Canvas label="a live row" column>
                <Live />
              </Canvas>
              <Canvas label="disabled">
                <Tab label="Game" active />
                <Tab label="Rules" />
                <Tab label="Bag" disabled />
              </Canvas>
            </>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <PropsTable rows={[
              { name: 'label', type: 'string', description: 'One word where possible. Sentence case.', required: true },
              { name: 'active', type: 'boolean', default: 'false', description: 'The selected tab: underline and bright text.' },
              { name: 'disabled', type: 'boolean', default: 'false', description: 'Appears gray and ignores input.' },
              { name: 'onClick', type: '() => void', description: 'Select this tab.' },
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
                { do: 'Use tabs for views of the same thing: Game, Rules, Options.', dont: "Don't use tabs as navigation between pages; that is the nav rail or a Link." },
                { do: 'Keep to two to five tabs, one word each.', dont: "Don't put a count or an icon in a tab label." },
                { do: 'Show the active tab on load; there is always one.', dont: "Don't render a row with no active tab." },
              ]} />
              <Prose>The side panel at /play is three of these over the feed. The wiki's browse page uses the same row for its categories.</Prose>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
              'Renders a button with the tab role and aria-selected; give the row the tablist role and the panel aria-labelledby the active tab.',
              'Arrow-key movement between tabs is the row\'s job; wire it in the composing component when the row is the main control on a screen.',
              'The active state is shown by the underline and the text weight together, not by color alone.',
            ]} />
          ),
        },
      ]}
    />
  );
}
