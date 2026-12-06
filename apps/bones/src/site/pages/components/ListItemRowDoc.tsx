import { Box } from '@mui/material';
import StarIcon from '@mui/icons-material/StarSharp';
import { Button, DataBadge, ListItemRow } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { EQUIPMENT } from '../../art';
import { Thumb } from '../../docs/Thumb';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

const noop = () => undefined;

export function ListItemRowDoc() {
  const entry = entryFor('list-item-row', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="List Item Row"
      lead="One row of a list: a thumb or icon, a name, a line of meta, and a trailing value or control. Stack them for a shop list, a bag, an inventory."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="ListItemRow"
              controls={[
                { prop: 'primary', type: 'text', value: 'Retrieval casket' },
                { prop: 'secondary', type: 'text', value: 'Heavy. Worth one more press.' },
              ]}
              render={(v) => <Box sx={{ width: '100%' }}><ListItemRow primary={String(v.primary) || 'Item'} secondary={String(v.secondary) || undefined} icon={<Thumb drawing={EQUIPMENT.casket} />} action={<DataBadge label="epic" rarity="epic" size="sm" />} /></Box>}
            />
          ),
        },
        {
          id: 'variants',
          title: 'Variants',
          content: (
            <>
              <Prose>One row, composed: a thumb or an icon, a second line, a trailing node, and a click. The thumbs here are the wiki's drawings of the things the rows name.</Prose>
              <Canvas label="a short list" column>
                <ListItemRow icon={<Thumb drawing={EQUIPMENT.casket} />} primary="Retrieval casket" secondary="Heavy. Worth one more press." action={<DataBadge label="epic" rarity="epic" size="sm" />} />
                <ListItemRow icon={<StarIcon />} primary="Work boots" secondary="Boots the cat takes his name from them." action={<DataBadge label="rare" rarity="rare" size="sm" />} />
                <ListItemRow icon={<Thumb drawing={EQUIPMENT.cigarettes} />} primary="Cigarettes" action={<DataBadge label="common" rarity="common" size="sm" />} />
              </Canvas>
              <Canvas label="clickable, with a trailing button" column>
                <ListItemRow icon={<Thumb drawing={EQUIPMENT.suitcase} />} primary="Suitcase" secondary="Opens with the retrieved key." onClick={noop} action={<Button variant="outlined" size="small">Buy</Button>} />
              </Canvas>
            </>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <PropsTable rows={[
              { name: 'primary', type: 'string', description: 'The name.', required: true },
              { name: 'secondary', type: 'string', description: 'One line of meta under it.' },
              { name: 'icon', type: 'ReactNode', description: 'A glyph or a thumb on the left.' },
              { name: 'action', type: 'ReactNode', description: 'A value, a badge or a small control on the right.' },
              { name: 'onClick', type: '() => void', description: 'Makes the row a target, with a hover fill.' },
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
                { do: 'Use it when every row has the same shape: name, meta, value.', dont: "Don't use it for tabular data with several columns; that is Data Table." },
                { do: 'Keep the secondary line to one sentence.', dont: "Don't wrap a paragraph into the row." },
                { do: 'Put one thing on the right: a price, a badge, one button.', dont: "Don't stack two controls in the action slot." },
              ]} />
              <Prose>Use it for a list of named things with one number or action each: a settings list, a roster, a shelf of items.</Prose>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
              'Renders a div, and onClick does not make it focusable; when the row is a target, put the real control in the action slot as well.',
              'The primary and secondary lines are plain text, read in order.',
              'The icon is decorative; the primary line carries the name.',
            ]} />
          ),
        },
      ]}
    />
  );
}
