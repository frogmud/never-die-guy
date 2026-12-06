import { useState } from 'react';
import { Menu, MenuItem } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

const ITEMS = ['Characters', 'Places', 'Events', 'Items'];

function Live() {
  const [selected, setSelected] = useState('Characters');
  return (
    <Menu>
      {ITEMS.map((label) => <MenuItem key={label} label={label} selected={selected === label} onClick={() => setSelected(label)} />)}
    </Menu>
  );
}

export function MenuDoc() {
  const entry = entryFor('menu', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Menu"
      lead="A panel of Menu Items, one of them selected. Select and Autocomplete open one; on its own it is a list of choices in a popover or a side column."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="MenuItem"
              controls={[
                { prop: 'label', type: 'text', value: 'Characters' },
                { prop: 'selected', type: 'boolean', value: false },
                { prop: 'disabled', type: 'boolean', value: false },
              ]}
              render={(v) => <Menu><MenuItem label={String(v.label) || 'Item'} selected={Boolean(v.selected)} disabled={Boolean(v.disabled)} /><MenuItem label="Places" /></Menu>}
            />
          ),
        },
        {
          id: 'variants',
          title: 'Variants',
          content: (
            <>
              <Prose>Menu Item has default, hover, selected and disabled, the Figma states; Menu is the panel around them. Press these.</Prose>
              <Canvas label="live"><Live /></Canvas>
              <Canvas label="disabled item">
                <Menu><MenuItem label="Characters" selected /><MenuItem label="Places" /><MenuItem label="Print shop" disabled /></Menu>
              </Canvas>
            </>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <>
              <Prose>Menu takes children and sx. Menu Item:</Prose>
              <PropsTable rows={[
                { name: 'label', type: 'string', description: 'The choice, in sentence case.', required: true },
                { name: 'selected', type: 'boolean', default: 'false', description: 'The current choice: elevated fill and bright text.' },
                { name: 'disabled', type: 'boolean', default: 'false', description: 'Appears gray and ignores input.' },
                { name: 'onClick', type: '() => void', description: 'Choose this item.' },
                { name: 'sx', type: 'SxProps', description: 'Layout only.' },
              ]} />
            </>
          ),
        },
        {
          id: 'usage',
          title: 'Usage',
          content: (
            <>
              <Guidance pairs={[
                { do: 'Use it for one choice among a few, with the current one selected.', dont: "Don't use a Menu for navigation between pages; that is the nav rail." },
                { do: 'Keep labels to a word or two.', dont: "Don't put icons or counts in items unless every item has one." },
                { do: 'Let Select or Autocomplete open it for you in a form.', dont: "Don't build a dropdown by hand around a Menu." },
              ]} />
              <Prose>The Diepedia's category column on desktop is a Menu that stays open.</Prose>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
              'Menu has the menu role and each item the menuitem role, so the list is announced as a menu.',
              'Items are buttons: Enter and Space choose, and a disabled item is not focusable.',
              'The selected state is shown by fill and text weight, not color alone.',
            ]} />
          ),
        },
      ]}
    />
  );
}
