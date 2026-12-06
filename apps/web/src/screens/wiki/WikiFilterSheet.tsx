/**
 * The phone's search and filter sheet for the Diepedia index, and the two
 * controls it shares with the desktop header so the surfaces cannot drift:
 * the pill search field and the letter button.
 *
 * A phone has no room for the inline field and the sort (creator,
 * September 25), so the magnifying glass opens this bottom sheet instead. It
 * holds the field and the sort, and closes on a count button.
 * It writes the same state the desktop controls write; it never owns any.
 * The field is 16px so iOS does not zoom the viewport on focus, and it does
 * not focus itself: the sheet is the letter picker too, and a keyboard would
 * cover it.
 *
 * NEVER DIE GUY
 */

import { useState, type ReactNode } from 'react';
import { Box, Chip, Drawer, IconButton, InputBase, ListItemIcon, ListItemText, Menu, MenuItem, Paper, Typography } from '@mui/material';
import SearchIcon from '@mui/icons-material/SearchSharp';
import CloseSharpIcon from '@mui/icons-material/CloseSharp';
import ArrowDownIcon from '@mui/icons-material/ArrowDropDownSharp';
import CheckIcon from '@mui/icons-material/CheckSharp';
import { Button } from '@neverdieguy/ui';
import { tokens } from '../../theme';
import { type } from '../../styles/type';
import { wikiChipSx } from './chip-style';
import { SORT_OPTIONS, sameSort, sortKeyOf, sortLabel, type Sort, type SortKey } from './wiki-sort';

export { wikiChipSx };

/**
 * The sort as a dropdown chip: the order's name and a solid arrow, no
 * "Sort" prefix (creator, September 26, 2026). The cross appears once the
 * reader has left the tab's default and puts it back; the menu writes the
 * same state the table's column headers write.
 */
export function WikiSortChip({
  sort,
  fallback,
  onChange,
  onClear,
}: {
  sort: Sort;
  /** The tab's own order, what the cross restores. */
  fallback: Sort;
  onChange: (key: SortKey) => void;
  onClear: () => void;
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const chosen = !sameSort(sort, fallback);
  const current = sortKeyOf(sort);
  return (
    <>
      <Chip
        clickable
        onClick={(e) => setAnchor(e.currentTarget)}
        onDelete={chosen ? onClear : undefined}
        deleteIcon={<CloseSharpIcon aria-label="Clear sort" />}
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        label={
          <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
            <Box component="span">{sortLabel(sort)}</Box>
            {!chosen && <ArrowDownIcon sx={{ fontSize: 18, color: tokens.colors.text.secondary, mr: -0.75 }} />}
          </Box>
        }
        sx={wikiChipSx}
      />
      <Menu
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        slotProps={{ paper: { sx: { mt: 0.5, minWidth: 180, bgcolor: tokens.colors.background.paper, border: `1px solid ${tokens.colors.border}` } } }}
      >
        {SORT_OPTIONS.map((o) => (
          <MenuItem key={o.value} selected={o.value === current} onClick={() => { onChange(o.value); setAnchor(null); }} sx={{ ...type.body2 }}>
            <ListItemText primary={o.label} />
            {o.value === current && (
              <ListItemIcon sx={{ minWidth: 0, ml: 1.5, color: tokens.colors.text.primary }}>
                <CheckIcon sx={{ fontSize: 18 }} />
              </ListItemIcon>
            )}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

export function WikiSearchField({
  value,
  onChange,
  width,
  large = false,
}: {
  value: string;
  onChange: (value: string) => void;
  width?: number | string;
  /** The sheet's size: full width and 16px type. */
  large?: boolean;
}) {
  return (
    <Paper
      sx={{
        display: 'flex',
        alignItems: 'center',
        px: 1.5,
        py: large ? 1 : 0.5,
        bgcolor: 'transparent',
        border: `1px solid ${tokens.colors.border}`,
        borderRadius: '20px',
      }}
    >
      <InputBase
        placeholder="Search"
        inputProps={{ 'aria-label': 'Search Diepedia' }}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        sx={{
          flex: 1,
          color: tokens.colors.text.primary,
          fontSize: large ? '1rem' : '0.875rem',
          width,
          '& input::placeholder': { color: tokens.colors.text.disabled },
        }}
      />
      <SearchIcon sx={{ color: tokens.colors.text.disabled, fontSize: large ? 20 : 18 }} />
    </Paper>
  );
}

interface WikiFilterSheetProps {
  open: boolean;
  onClose: () => void;
  query: string;
  onQueryChange: (value: string) => void;
  /** The sort control, the same one the desktop header shows, at the sheet's size. */
  sort: ReactNode;
  /** Articles the current filters leave, for the button. */
  count: number;
  onClear: () => void;
}

/** The sheet's Sort label; the sort field passed in names itself by it. */
export const SORT_LABEL_ID = 'wiki-sort-label';

export function WikiFilterSheet({ open, onClose, query, onQueryChange, sort, count, onClear }: WikiFilterSheetProps) {
  const active = !!query.trim();
  return (
    <Drawer
      anchor="bottom"
      open={open}
      onClose={onClose}
      PaperProps={{
        'aria-labelledby': 'wiki-filter-title',
        sx: {
          bgcolor: tokens.colors.background.paper,
          borderTop: `1px solid ${tokens.colors.border}`,
          borderRadius: '20px 20px 0 0',
          maxHeight: '85dvh',
          px: 2.5,
          pt: 1.5,
          pb: 'max(16px, env(safe-area-inset-bottom))',
        },
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
        <Typography id="wiki-filter-title" component="h2" sx={{ ...type.subheading, m: 0 }}>
          Search and filter
        </Typography>
        <IconButton onClick={onClose} aria-label="Close" sx={{ color: tokens.colors.text.primary, mr: -1 }}>
          <CloseSharpIcon />
        </IconButton>
      </Box>
      <WikiSearchField value={query} onChange={onQueryChange} large />
      <Box sx={{ mt: 2.5 }}>
        <Typography id={SORT_LABEL_ID} component="label" sx={{ ...type.label, color: tokens.colors.text.secondary, mb: 1, display: 'block' }}>Sort</Typography>
        {sort}
      </Box>
      {/* Phone targets (creator, September 25): the count button is a full
          56px row at 17px, and Clear is a 48px row, both a thumb's height. */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mt: 3 }}>
        <Button variant="contained" sx={{ width: '100%', minHeight: 56, fontSize: '1.0625rem', borderRadius: '12px' }} onClick={onClose}>
          {count === 1 ? 'Show 1 article' : `Show ${count} articles`}
        </Button>
        {active && (
          <Button variant="text" sx={{ width: '100%', minHeight: 48, fontSize: '1rem' }} onClick={onClear}>
            Clear
          </Button>
        )}
      </Box>
    </Drawer>
  );
}
