/**
 * The empty state: the skull from the mark, one line of what is missing and,
 * where there is a way out, one button. The skull is the logo's own drawing
 * with a jaw under it (the creator's, BONES `_adhoc` 636:1391, November 21,
 * 2026), so a list with nothing in it needs no illustration of its own.
 *
 * The jaw moves once, on arrival, and then holds still: `speak` is three
 * short bites for a state with something to say, `gape` drops and hangs a
 * beat for a search that found nothing. It answers the list changing, never
 * the pointer, and the steps are whole font pixels with nothing eased between
 * them. A host that wants the bite again, for a list drawn afresh, changes
 * `replay`. Reduced motion holds it shut: the system's setting here, and a host's
 * own switch by cutting animations short (the web app's `.reduced-motion`).
 *
 * `direction` sets the skull over the words (`column`, the default) or beside
 * them (`row`), for a table, whose rows are read across: the Diepedia's index
 * turns its empty state on its side in the table view. `suggestions` sits
 * under the action: a few small link chips to go to instead.
 *
 * Maps to the BONES "Empty State" component (Jaw=Shut|Open, the two frames).
 */

import type { ReactNode } from 'react';
import { Box, Typography, SxProps, Theme } from '@mui/material';
import { keyframes } from '@mui/material/styles';
import { tokens } from '@neverdieguy/tokens';

export type JawMotion = 'speak' | 'gape' | 'still';

/** The drawing's own units: the skull is 74 by 83, the jaw 48 by 14 under it. */
const SKULL = 'M72.48 19.88H66.89V13.29H60.31V7.55H53.85V2.51H47.38V0H25.98V2.51H19.51V7.55H13.05V13.29H6.46V19.88H0V59.5H6.47V66.09H13.05V78.78H21.28V72.07H25.98V82.28L26.68 82.97H34.33V78.78H39.03V82.97H46.68L47.38 82.28V72.07H52.08V78.78H60.31V66.09H66.89V59.5H73.36V19.88H72.48ZM8.35 50.78V40.81H14.82V34.71H32.56V50.78H8.35ZM45.49 64.32H27.75V59.5H34.33V54.59H39.03V59.38H45.49V64.32ZM40.8 50.78V34.71H58.54V40.81H65.01V50.78H40.8Z';
const JAW = 'M21.87 88.12H51.49V82.97H60.68V97.3H12.68V82.97H21.87V88.12Z';
/** How far the jaw falls, in the drawing's units: about one of its pixels. */
const DROP = 5;
const VIEW = { width: 74, height: 97.3 + DROP };

const shut = { transform: 'translateY(0)' };
const open = { transform: `translateY(${DROP}px)` };
// `step-end` holds each frame until the next, so the jaw is open or shut and
// never between the two.
const speak = keyframes({ '0%': shut, '14%': open, '28%': shut, '42%': open, '56%': shut, '70%': open, '84%, 100%': shut });
const gape = keyframes({ '0%': shut, '12%': open, '80%, 100%': shut });
const JAW_ANIMATION: Record<JawMotion, string | undefined> = {
  speak: `${speak} 900ms step-end 300ms 1 both`,
  gape: `${gape} 1400ms step-end 300ms 1 both`,
  still: undefined,
};

export interface EmptyStateProps {
  /** What is missing, one line, no full stop. */
  message: ReactNode;
  /** The way to fill it, a sentence. */
  detail?: ReactNode;
  /** One button or link. */
  action?: ReactNode;
  /** A few places to go instead, under the action: small link chips. */
  suggestions?: ReactNode;
  jaw?: JawMotion;
  /** Change it to move the jaw again under the same skull: a view switched, a list redrawn. */
  replay?: number | string;
  /** The skull's width in pixels. */
  size?: number;
  /** The skull over the words, or beside them for a table. */
  direction?: 'column' | 'row';
  sx?: SxProps<Theme>;
}

export function EmptyState({ message, detail, action, suggestions, jaw = 'speak', replay = 0, size = 56, direction = 'column', sx }: EmptyStateProps) {
  const row = direction === 'row';
  return (
    <Box
      sx={[
        {
          display: 'flex',
          flexDirection: direction,
          alignItems: 'center',
          justifyContent: 'center',
          gap: row ? 3 : 2.5,
          textAlign: row ? 'left' : 'center',
          px: 2,
          py: { xs: 5, md: 7 },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Box
        component="svg"
        viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
        aria-hidden
        focusable="false"
        sx={{ display: 'block', flexShrink: 0, width: size, height: (size * VIEW.height) / VIEW.width, fill: tokens.colors.text.primary }}
      >
        <path fillRule="evenodd" d={SKULL} />
        {/* Keyed on the motion and the replay, so a state that changes under the same skull bites again. */}
        <Box component="path" key={`${jaw}:${replay}`} d={JAW} sx={{ animation: JAW_ANIMATION[jaw], '@media (prefers-reduced-motion: reduce)': { animation: 'none' } }} />
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: row ? 'flex-start' : 'center', minWidth: 0 }}>
        <Typography variant="h4" component="p" sx={{ color: tokens.colors.text.primary, overflowWrap: 'anywhere' }}>{message}</Typography>
        {detail && <Typography variant="body1" sx={{ color: tokens.colors.text.secondary, mt: 0.5, maxWidth: 360 }}>{detail}</Typography>}
        {action && <Box sx={{ mt: 2.5 }}>{action}</Box>}
        {suggestions && (
          <Box sx={{ mt: action ? 2 : 2.5, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: row ? 'flex-start' : 'center', gap: 1 }}>
            {suggestions}
          </Box>
        )}
      </Box>
    </Box>
  );
}
