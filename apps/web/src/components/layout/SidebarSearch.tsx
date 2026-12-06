/**
 * The sidebar's search, loaded after the first paint.
 *
 * The desktop popover (Popover, InputBase, TextareaAutosize) and the phone
 * drawer's field were in the first download for a button most visits never
 * press. The sidebar keeps the button, the pill around the phone's field and
 * the state; these are the pieces MUI draws, imported when the browser is
 * idle after the first paint, or at once on a hover, focus or press of Search
 * if that comes first.
 *
 * NEVER DIE GUY
 */

import { useRef } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, ButtonBase, Chip, InputBase, Paper, Popover, Typography } from '@mui/material';
import SearchIcon from '@mui/icons-material/SearchSharp';
import HistorySharp from '@mui/icons-material/HistorySharp';
import CasinoSharp from '@mui/icons-material/CasinoSharp';
import { Button } from '@neverdieguy/ui';
import { tokens } from '../../theme';
import { wikiChipSx } from '../../screens/wiki/chip-style';
import type { WikiSearchResult } from '../../screens/wiki/search-index';

interface SearchPopoverProps {
  anchor: HTMLElement | null;
  value: string;
  results: WikiSearchResult[];
  onChange: (value: string) => void;
  /** Enter: the words go to the wiki's own browser. */
  onSubmit: () => void;
  onClose: () => void;
  /** The last few searches, newest first (`recent-searches.ts`). */
  recents?: string[];
  /** A recent search pressed: it goes back in the field. */
  onPickRecent?: (query: string) => void;
  onClearRecents?: () => void;
  /** What the popover offers before a word is typed: the main characters. */
  suggestions?: WikiSearchResult[];
  /** Surprise me: one article at random. Absent while the wiki is empty. */
  onSurprise?: () => void;
  /** A result opened: the words that found it count as a search. */
  onOpenResult?: () => void;
}

const captionSx = { color: tokens.colors.text.secondary, fontSize: '0.7rem', letterSpacing: '0.04em', display: 'block' } as const;

/**
 * The desktop's Search: results above the field, anchored to the rail's
 * button. Opened empty it offers the recent searches, the main characters
 * as chips and Surprise me (creator, November 21, 2026), so the
 * panel has somewhere to go before a word is typed.
 */
export function SearchPopover({ anchor, value, results, onChange, onSubmit, onClose, recents = [], onPickRecent, onClearRecents, suggestions = [], onSurprise, onOpenResult }: SearchPopoverProps) {
  const empty = value.trim().length < 2;
  const openResult = () => { onOpenResult?.(); onClose(); };
  // A recent search goes back in the field, and so does the focus: its own
  // button leaves the panel as the results take its place.
  const field = useRef<HTMLInputElement>(null);
  const pickRecent = (query: string) => { onPickRecent?.(query); field.current?.focus(); };
  return (
    <Popover
      open={Boolean(anchor)}
      anchorEl={anchor}
      onClose={onClose}
      anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      slotProps={{ paper: { role: 'dialog', 'aria-label': 'Search the wiki' } }}
      sx={{ ml: 1, mb: 1 }}
    >
      <Paper sx={{ p: 1.5, bgcolor: tokens.colors.background.paper, width: 340 }}>
        {empty && recents.length > 0 && (
          <Box sx={{ mb: 1.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', mb: 0.5 }}>
              <Typography variant="caption" component="h2" sx={{ ...captionSx, m: 0 }}>Recent</Typography>
              <ButtonBase
                onClick={onClearRecents}
                sx={{ ...captionSx, px: 0.5, borderRadius: 0.5, '&:hover': { color: tokens.colors.text.primary, textDecoration: 'underline', textUnderlineOffset: '3px' } }}
              >
                Clear
              </ButtonBase>
            </Box>
            <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
              {recents.map((query) => (
                <li key={query}>
                  <ButtonBase
                    onClick={() => pickRecent(query)}
                    sx={{ display: 'flex', alignItems: 'center', gap: 1.25, width: '100%', justifyContent: 'flex-start', px: 1, py: 0.75, borderRadius: 1, color: tokens.colors.text.primary, fontSize: '0.8rem', textAlign: 'left', '&:hover': { bgcolor: tokens.colors.background.elevated } }}
                  >
                    <HistorySharp aria-hidden sx={{ fontSize: '1rem', color: tokens.colors.text.secondary }} />
                    <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{query}</Box>
                  </ButtonBase>
                </li>
              ))}
            </Box>
          </Box>
        )}
        {empty && suggestions.length > 0 && (
          <Box sx={{ mb: 1.5 }}>
            <Typography variant="caption" component="h2" sx={{ ...captionSx, m: 0, mb: 1 }}>Characters</Typography>
            {/* The index's chips, as its empty state offers them (creator, November 21, 2026). */}
            <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {suggestions.map((article) => (
                <li key={article.key}>
                  <Chip component={RouterLink} to={article.route} onClick={onClose} clickable label={article.name} sx={wikiChipSx} />
                </li>
              ))}
            </Box>
            {onSurprise && (
              <Button variant="outlined" size="small" startIcon={<CasinoSharp />} onClick={onSurprise} sx={{ width: '100%', mt: 1 }}>
                Surprise me
              </Button>
            )}
          </Box>
        )}
        {/* Results appear above the input */}
        {results.length > 0 && (
          <Box sx={{ mb: 1.5 }}>
            <Typography variant="caption" sx={{ color: tokens.colors.text.disabled, mb: 1, display: 'block' }}>
              {results.length} result{results.length !== 1 ? 's' : ''}
            </Typography>
            {/* Links, so a result is reachable by Tab as well as by pointer. */}
            {results.slice(0, 5).map((result) => (
              <Box
                key={result.key}
                component={RouterLink}
                to={result.route}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  p: 1,
                  borderRadius: 1,
                  cursor: 'pointer',
                  color: 'inherit',
                  textDecoration: 'none',
                  '&:hover': { bgcolor: tokens.colors.background.elevated },
                }}
                onClick={openResult}
              >
                <Box
                  sx={{
                    width: 32,
                    height: 32,
                    flexShrink: 0,
                    borderRadius: 0.5,
                    bgcolor: tokens.colors.background.elevated,
                  }}
                >
                  {result.thumbnail && (
                    <Box
                      component="img"
                      src={result.thumbnail}
                      alt=""
                      sx={{ width: '100%', height: '100%', borderRadius: 0.5, objectFit: 'contain' }}
                      onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                  )}
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 500, fontSize: '0.8rem' }} noWrap>
                    {result.name}
                  </Typography>
                  <Typography variant="caption" sx={{ color: tokens.colors.text.disabled, fontSize: '0.7rem' }}>
                    {result.section ? `${result.category} · In ${result.section}` : result.category}
                  </Typography>
                </Box>
              </Box>
            ))}
            <Box
              sx={{
                pt: 1,
                mt: 1,
                borderTop: `1px solid ${tokens.colors.border}`,
                textAlign: 'center',
              }}
            >
              {/* White words on a red underline: the brand red at 13px
                  is 3.8 to 1 on the panel. Hover turns the line white. */}
              <Typography
                variant="caption"
                component={RouterLink}
                to={`/wiki?q=${encodeURIComponent(value.trim())}`}
                sx={{
                  color: tokens.colors.text.primary,
                  cursor: 'pointer',
                  textDecoration: 'underline',
                  textDecorationColor: tokens.colors.primary,
                  textUnderlineOffset: '3px',
                  '&:hover': { textDecorationColor: 'currentColor' },
                }}
                onClick={openResult}
              >
                View all results
              </Typography>
            </Box>
          </Box>
        )}
        {value.length > 1 && results.length === 0 && (
          <Typography variant="body2" sx={{ color: tokens.colors.text.secondary, textAlign: 'center', py: 1, mb: 1 }}>
            No results found
          </Typography>
        )}
        {/* Search input at bottom */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            backgroundColor: tokens.colors.background.elevated,
            borderRadius: 1,
            px: 1.5,
            py: 0.75,
          }}
        >
          <InputBase
            inputRef={field}
            autoFocus
            placeholder="Search characters, places, issues"
            inputProps={{ 'aria-label': 'Search the wiki' }}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                onSubmit();
              }
            }}
            sx={{
              flex: 1,
              color: tokens.colors.text.primary,
              // 16px on a phone so iOS does not zoom on focus.
              fontSize: { xs: '1rem', md: '0.875rem' },
              '& input::placeholder': {
                color: tokens.colors.text.disabled,
                opacity: 1,
              },
            }}
          />
          <SearchIcon sx={{ color: tokens.colors.text.disabled, fontSize: '1.25rem' }} />
        </Box>
      </Paper>
    </Popover>
  );
}

/** The phone drawer's field, inside the sidebar's pill. 16px so iOS does not zoom. */
export function SearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <InputBase
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder="Search the wiki"
      inputProps={{ 'aria-label': 'Search the wiki', enterKeyHint: 'search', autoComplete: 'off' }}
      sx={{ flex: 1, fontSize: '1rem', color: tokens.colors.text.primary }}
    />
  );
}
