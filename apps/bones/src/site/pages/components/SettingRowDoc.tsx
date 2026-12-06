import { useState } from 'react';
import { Box } from '@mui/material';
import { BaseCard, SettingRow, type SettingRowControl } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

const noop = () => undefined;

function Live() {
  const [sound, setSound] = useState(true);
  const [motion, setMotion] = useState(true);
  return (
    <BaseCard padding={0} sx={{ width: '100%', overflow: 'hidden' }}>
      <SettingRow title="Sound" description="Dice, bank, bust and the click." checked={sound} onChange={() => setSound((v) => !v)} />
      <SettingRow title="Animations" description="Dice and bills move." checked={motion} onChange={() => setMotion((v) => !v)} isLast />
    </BaseCard>
  );
}

export function SettingRowDoc() {
  const entry = entryFor('setting-row', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Setting Row"
      lead="A titled setting with a description and, on the right, a Switch, a chevron or the current value, with a hairline under it until the last row. Stack them on a card for an options panel."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="SettingRow"
              controls={[
                { prop: 'title', type: 'text', value: 'Animations' },
                { prop: 'description', type: 'text', value: 'Dice and bills move.' },
                { prop: 'control', type: 'select', options: ['switch', 'chevron', 'value'], value: 'switch' },
                { prop: 'checked', type: 'boolean', value: false },
                { prop: 'value', type: 'text', value: '' },
                { prop: 'disabled', type: 'boolean', value: false },
              ]}
              render={(v) => <Box sx={{ width: '100%' }}><SettingRow title={String(v.title) || 'Setting'} description={String(v.description)} control={v.control as SettingRowControl} checked={Boolean(v.checked)} onChange={noop} value={String(v.value) || 'High'} onClick={noop} disabled={Boolean(v.disabled)} isLast /></Box>}
            />
          ),
        },
        {
          id: 'variants',
          title: 'Variants',
          content: (
            <>
              <Prose>Three controls, as in the Figma set: a Switch for a setting that applies at once, a chevron for one that opens somewhere, and the current value for one that opens a choice. Press these.</Prose>
              <Canvas label="a live panel" column><Live /></Canvas>
              <Canvas label="chevron and value" column>
                <BaseCard padding={0} sx={{ width: '100%', overflow: 'hidden' }}>
                  <SettingRow title="Privacy" description="What this site keeps, and why." control="chevron" onClick={noop} />
                  <SettingRow title="Quality" description="How the comic pages load." control="value" value="High" onClick={noop} isLast />
                </BaseCard>
              </Canvas>
              <Canvas label="disabled" column><SettingRow title="Master volume" description="Needs sound on." checked={false} onChange={noop} disabled isLast /></Canvas>
            </>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <PropsTable rows={[
              { name: 'title', type: 'string', description: 'The setting, named by its on state.', required: true },
              { name: 'description', type: 'string', description: 'What it changes, in one line.', required: true },
              { name: 'control', type: "'switch' | 'chevron' | 'value'", default: "'switch'", description: 'What ends the row. Figma: Control.' },
              { name: 'checked', type: 'boolean', default: 'false', description: 'The switch state. Controlled. Switch rows only.' },
              { name: 'onChange', type: '() => void', description: 'Called on toggle; flip your own state. Switch rows only.' },
              { name: 'value', type: 'string', description: 'The read-out at the end of a value row, e.g. High.' },
              { name: 'onClick', type: '() => void', description: 'Opens the setting. Chevron and value rows; the whole row is the target.' },
              { name: 'isLast', type: 'boolean', default: 'false', description: 'Drops the hairline under the row.' },
              { name: 'disabled', type: 'boolean', default: 'false', description: 'Appears gray and ignores input.' },
            ]} />
          ),
        },
        {
          id: 'usage',
          title: 'Usage',
          content: (
            <>
              <Guidance pairs={[
                { do: 'Stack rows on one card, isLast on the final one.', dont: "Don't put a single Setting Row in the middle of a form." },
                { do: 'Say what changes in the description, in the reader\'s words.', dont: "Don't describe the switch; describe the effect." },
                { do: 'Use a Switch for a setting that applies at once, a chevron or a value for one that opens a choice.', dont: "Don't put a setting that needs saving in a Setting Row." },
              ]} />
              <Prose>The Options tab at /play is this panel: sound and animations.</Prose>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
              'A screen reader announces the row title as the switch label, followed by the description.',
              'On a switch row the whole row toggles and the switch carries the state. On a chevron or value row the whole row opens the setting; the chevron is decorative.',
              'Disabled dims the text and the switch together.',
            ]} />
          ),
        },
      ]}
    />
  );
}
