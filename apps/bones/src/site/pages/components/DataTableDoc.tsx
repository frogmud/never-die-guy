import { Box } from '@mui/material';
import { DataBadge, DataTable } from '@neverdieguy/ui';
import { AccessibilityList, Canvas, DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';
import { Playground } from '../../docs/Playground';
import { PropsTable } from '../../docs/PropsTable';
import { COMPONENTS } from '../../nav';
import { ComponentMeta, entryFor } from './ComponentMeta';

const COLUMNS = [
  { key: 'name', label: 'Name' },
  { key: 'rarity', label: 'Rarity' },
  { key: 'gold', label: 'Gold', align: 'right' as const },
];
const ROWS = [
  { name: 'Retrieval casket', rarity: <DataBadge label="epic" rarity="epic" />, gold: 12 },
  { name: 'Work boots', rarity: <DataBadge label="rare" rarity="rare" />, gold: 5 },
  { name: 'Cigarettes', rarity: <DataBadge label="common" rarity="common" />, gold: 1 },
];

export function DataTableDoc() {
  const entry = entryFor('data-table', COMPONENTS);
  return (
    <DocPage
      eyebrow={entry.group}
      title="Data Table"
      lead="Columns and rows, with a loading state and an empty state. Cells take any node, so a rarity is a Data Badge and a value is set right. The props tables on this site are Data Tables."
      meta={<ComponentMeta entry={entry} />}
      sections={[
        {
          id: 'example',
          title: 'Example',
          content: (
            <Playground
              component="DataTable"
              controls={[
                { prop: 'loading', type: 'boolean', value: false },
                { prop: 'emptyMessage', type: 'text', value: '' },
              ]}
              render={(v) => <Box sx={{ width: '100%' }}><DataTable columns={COLUMNS} rows={v.emptyMessage ? [] : ROWS} loading={Boolean(v.loading)} emptyMessage={String(v.emptyMessage) || undefined} /></Box>}
            />
          ),
        },
        {
          id: 'variants',
          title: 'Variants',
          content: (
            <>
              <Prose>Default, empty and loading, the three Figma states. The Figma set also draws a toolbar, a selection column and a footer; those are composed around the table in the app, not props of it.</Prose>
              <Canvas label="rows" column><DataTable columns={COLUMNS} rows={ROWS} /></Canvas>
              <Canvas label="empty" column><DataTable columns={COLUMNS} rows={[]} emptyMessage="Nothing in the bag yet." /></Canvas>
              <Canvas label="loading" column><DataTable columns={COLUMNS} rows={[]} loading /></Canvas>
            </>
          ),
        },
        {
          id: 'props',
          title: 'Props',
          content: (
            <PropsTable rows={[
              { name: 'columns', type: "{ key: string; label: string; align?: 'left' | 'right' | 'center' }[]", description: 'The header. Align numbers right.', required: true },
              { name: 'rows', type: 'Record<string, ReactNode>[]', description: 'One object per row, keyed by column. Any node per cell.', required: true },
              { name: 'loading', type: 'boolean', default: 'false', description: 'Shows a spinner in place of the rows.' },
              { name: 'emptyMessage', type: 'string', default: "'No items match your filters.'", description: 'The line of the Empty State shown when rows is empty.' },
              { name: 'emptyAction', type: 'ReactNode', description: 'One button or link under the empty message: the way out.' },
              { name: 'emptySuggestions', type: 'ReactNode', description: 'A few places to go instead, under the action: small link chips. The Empty State lies on its side here, the skull beside the words, since a table reads across.' },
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
                { do: 'Use it when rows share several columns a reader will compare.', dont: "Don't use it for a list with one value per row; that is List Item Row." },
                { do: 'Format values before passing them: 1,204 gold, a badge for a rarity.', dont: "Don't pass raw objects and hope; a cell is a node." },
                { do: 'Wrap a wide table in a box that scrolls sideways.', dont: "Don't let a table push the page wider than the screen." },
              ]} />
              <Prose>Sorting is not built in yet; sort the rows before passing them. The Diepedia table in the wiki is this component under a search box and category tabs.</Prose>
            </>
          ),
        },
        {
          id: 'accessibility',
          title: 'Accessibility',
          content: (
            <AccessibilityList items={[
              'Renders a real table with a header row, so a screen reader reads column names with each cell.',
              'The loading and empty states render under the header in place of the rows, so the column names still read.',
              'Give a scrolling wrapper a region role and a label, as the props tables here do.',
            ]} />
          ),
        },
      ]}
    />
  );
}
