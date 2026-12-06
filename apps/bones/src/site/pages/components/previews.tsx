/**
 * One live preview per export, keyed by the registry slug. The overview
 * renders these in its cards; a component with its own page reuses them.
 */

import { useState, type ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import StarIcon from '@mui/icons-material/StarSharp';
import { tokens } from '@neverdieguy/tokens';
import { EQUIPMENT } from '../../art';
import { Thumb } from '../../docs/Thumb';
import {
  ArtworkPlaceholder,
  Autocomplete,
  BaseCard,
  Button,
  CardHeader,
  Checkbox,
  Chip,
  CircleIcon,
  DataBadge,
  DataTable,
  EmptyState,
  DialogHeader,
  Drawer,
  IconButton,
  LinearProgress,
  Link,
  ListItemRow,
  Menu,
  MenuButton,
  MenuItem,
  PageHeader,
  SectionHeader,
  Select,
  SettingRow,
  StatCard,
  StatusBanner,
  Switch,
  Tab,
  TextField,
  Textarea,
} from '@neverdieguy/ui';

const noop = () => undefined;

function SwitchPreview() {
  const [on, setOn] = useState(true);
  return <Switch checked={on} onChange={setOn} label="Scroll single pages" />;
}

function CheckboxPreview() {
  const [checked, setChecked] = useState(true);
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column' }}>
      <Checkbox checked={checked} onChange={setChecked} label="I have read the waiver" />
      <Checkbox indeterminate label="Some" />
    </Box>
  );
}

function TextFieldPreview() {
  const [text, setText] = useState('Never Die Guy');
  return <TextField label="Player 1" value={text} onChange={setText} />;
}

function TextareaPreview() {
  const [text, setText] = useState('The badge takes it.');
  return <Textarea value={text} onChange={setText} rows={2} />;
}

function SelectPreview() {
  const [choice, setChoice] = useState('travelers');
  return (
    <Box sx={{ width: 200 }}>
      <Select value={choice} onChange={setChoice} options={[{ value: 'travelers', label: 'Characters' }, { value: 'places', label: 'Places' }, { value: 'events', label: 'Events' }]} />
    </Box>
  );
}

function AutocompletePreview() {
  const [value, setValue] = useState<string | null>(null);
  return (
    <Box sx={{ width: 220 }}>
      <Autocomplete options={['Never Die Guy', 'Stitch-Up Girl', 'Keith Man', 'Mr. Kevin', 'Clausen']} value={value} onChange={setValue} placeholder="Find a character" />
    </Box>
  );
}

function SettingRowPreview() {
  const [on, setOn] = useState(true);
  return (
    <Box sx={{ width: '100%' }}>
      <SettingRow title="Animations" description="Dice and bills move." checked={on} onChange={() => setOn((v) => !v)} isLast />
    </Box>
  );
}

function DrawerPreview() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outlined" size="small" onClick={() => setOpen(true)}>Open the drawer</Button>
      <Drawer open={open} onClose={() => setOpen(false)} title="Game feed" anchor="right" width={320}>
        <Box sx={{ p: 2 }}>
          <Typography variant="body2" sx={{ color: tokens.colors.text.secondary }}>Four five six. Everyone collects.</Typography>
        </Box>
      </Drawer>
    </>
  );
}

export const PREVIEWS: Record<string, ReactNode> = {
  button: (
    <>
      <Button variant="contained">Contained</Button>
      <Button variant="outlined">Outlined</Button>
      <Button variant="destructive">Destructive</Button>
    </>
  ),
  'menu-button': <Box sx={{ width: 240 }}><MenuButton title="Play" subtitle="Against the house" color="red" /></Box>,
  'icon-button': (
    <>
      <IconButton size="small" aria-label="Favorite, small"><StarIcon fontSize="small" /></IconButton>
      <IconButton aria-label="Favorite"><StarIcon /></IconButton>
    </>
  ),
  chip: (
    <>
      <Chip label="Characters" variant="outline" />
      <Chip label="Primary" variant="solid" color="primary" />
      <Chip label="Warning" variant="outline" color="warning" />
    </>
  ),
  'text-field': <TextFieldPreview />,
  textarea: <TextareaPreview />,
  select: <SelectPreview />,
  autocomplete: <AutocompletePreview />,
  checkbox: <CheckboxPreview />,
  switch: <SwitchPreview />,
  'base-card': (
    <>
      <BaseCard surface="paper"><Typography variant="body2">Paper</Typography></BaseCard>
      <BaseCard surface="elevated" hover><Typography variant="body2">Elevated</Typography></BaseCard>
    </>
  ),
  'card-header': (
    <Box sx={{ width: '100%' }}>
      <CardHeader title="Keep reading" count={4} action="external" actionTooltip="Open the wiki" onActionClick={noop} />
    </Box>
  ),
  'section-header': (
    <Box sx={{ width: '100%' }}>
      <SectionHeader title="Keep reading" subtitle="Return to the person who keeps trying to stop the delivery." />
    </Box>
  ),
  'page-header': (
    <Box sx={{ width: '100%' }}>
      <PageHeader title="Diepedia" breadcrumbs={[{ label: 'Wiki', onClick: noop }, { label: 'Characters' }]} action={<Button variant="outlined" size="small">Read comic</Button>} />
    </Box>
  ),
  'dialog-header': (
    <Box sx={{ width: '100%' }}>
      <DialogHeader title="Paused" onClose={noop} />
    </Box>
  ),
  drawer: <DrawerPreview />,
  tab: (
    <>
      <Tab label="Game" active />
      <Tab label="Rules" />
      <Tab label="Options" />
    </>
  ),
  menu: (
    <Menu>
      <MenuItem label="Characters" selected />
      <MenuItem label="Places" />
      <MenuItem label="Events" disabled />
    </Menu>
  ),
  link: <Link href="https://neverdieguy.com">neverdieguy.com</Link>,
  'list-item-row': (
    <Box sx={{ width: '100%' }}>
      <ListItemRow icon={<Thumb drawing={EQUIPMENT.casket} />} primary="Retrieval casket" secondary="Heavy. Worth one more press." action={<DataBadge label="epic" rarity="epic" size="sm" />} />
    </Box>
  ),
  'setting-row': <SettingRowPreview />,
  'data-badge': (
    <>
      {(['common', 'rare', 'legendary', 'unique'] as const).map((r) => <DataBadge key={r} label={r} rarity={r} />)}
    </>
  ),
  'stat-card': (
    <>
      <StatCard label="Crew" value={3} />
      <StatCard label="Session best" value="12" icon={<StarIcon />} />
    </>
  ),
  'data-table': (
    <Box sx={{ width: '100%' }}>
      <DataTable
        columns={[{ key: 'name', label: 'Name' }, { key: 'rarity', label: 'Rarity' }, { key: 'gold', label: 'Gold', align: 'right' }]}
        rows={[
          { name: 'Retrieval casket', rarity: <DataBadge label="epic" rarity="epic" />, gold: 12 },
          { name: 'Work boots', rarity: <DataBadge label="rare" rarity="rare" />, gold: 5 },
        ]}
      />
    </Box>
  ),
  'empty-state': (
    <Box sx={{ width: '100%' }}>
      <EmptyState message="Nothing saved yet" sx={{ py: 2 }} />
    </Box>
  ),
  'linear-progress': (
    <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <LinearProgress value={60} color="primary" />
      <LinearProgress value={90} color="success" />
    </Box>
  ),
  'status-banner': (
    <Box sx={{ width: '100%' }}>
      <StatusBanner variant="warning">Contains Volume 1 spoilers.</StatusBanner>
    </Box>
  ),
  'artwork-placeholder': (
    <Box sx={{ width: 200 }}>
      <ArtworkPlaceholder eyebrow="Page 17" label="Keith's top hat" />
    </Box>
  ),
  'circle-icon': (
    <>
      <CircleIcon icon={<StarIcon />} />
      <CircleIcon icon={<StarIcon />} color={tokens.colors.primary} />
    </>
  ),
};
