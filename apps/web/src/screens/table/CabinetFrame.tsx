/**
 * The cabinet's frame: what a game stands in at /play. A stage, measured,
 * beside the right panel on a desk; on a phone the stage runs the full width
 * with the bar and its one button under it, and the panel waits behind that
 * button. It was the dice table's own until December 5, 2026, when the
 * brawler took the stage (cloud task 80, the creator's Play route
 * requirements: "keep the cabinet the player knows"). The table stands in it
 * exactly as it stood before: the boxes, their order and their styles are the
 * ones TableScreen.tsx drew.
 *
 * The frame draws no control of its own. A game hands it the stage's
 * contents, the bar, the panel and whatever opens over the cabinet, and says
 * how the stage holds what it is given.
 *
 * No router and no timers, so the standalone build uses it as it is.
 *
 * NEVER DIE GUY
 */

import type { ReactNode, Ref } from 'react';
import { Box } from '@mui/material';
import { tokens } from '../../theme';
import { STAGE_WIDTH } from './ActionButton';

/** The right panel's width on a desk. */
export const SIDEBAR_WIDTH = 320;

interface CabinetFrameProps {
  /** The phone's layout: the bar under the stage, and the panel behind its button. */
  phone: boolean;
  /** A thin strip over the stage (the table's progress through a match). */
  strip?: ReactNode;
  /** The stage's own box, for whoever fits its contents to it (useFitZoom, the brawler's screen). */
  stageRef?: Ref<HTMLDivElement>;
  /** Where the stage holds its contents: from the top, or centred. */
  align: 'top' | 'centre';
  /** Whether the stage scrolls when its contents are taller than it. */
  scroll: boolean;
  /**
   * The stage to its edges, with no gutter and no cap on its width: for a game
   * that lays its own screen out inside the box it is given (the brawler on a
   * phone, where the picture runs to the glass and the thumbs' controls stand
   * around it).
   */
  bleed?: boolean;
  /** The stage's contents. */
  children: ReactNode;
  /** The phone's bar under the stage, with the one button in it (HistoryLine). */
  bar?: ReactNode;
  /** The right panel on a desk; on a phone, the menu that stands in its place. */
  panel: ReactNode;
  /** What opens over the cabinet: the pause, a dialog. */
  over?: ReactNode;
}

export function CabinetFrame({ phone, strip, stageRef, align, scroll, bleed = false, children, bar, panel, over }: CabinetFrameProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        height: '100%',
        minHeight: 0,
        maxHeight: '100%',
        bgcolor: tokens.colors.background.default,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Center: the strip and the stage */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: 0, position: 'relative', overflow: 'hidden' }}>
        {strip}

        <Box
          sx={{
            flex: 1,
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'center',
            minHeight: 0,
            position: 'relative',
            overflow: 'hidden',
            // The phone's gutter sits inside the scroll box.
            p: bleed ? 0 : { xs: 0, sm: 3 },
          }}
        >
          {/* One frame, one height, whatever the beat. The frame fills the play
              area and caps at the stage size, so a short viewport gets a
              shorter frame rather than a scrollbar; only the machine itself
              scrolls when it does not fit. The machine fills it from the top;
              the other states sit centred inside the same box. */}
          <Box
            ref={stageRef}
            sx={{
              width: '100%',
              maxWidth: bleed ? 'none' : { xs: 'none', sm: STAGE_WIDTH },
              height: '100%',
              minHeight: 0,
              p: bleed ? 0 : { xs: 2, sm: 0 },
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: align === 'top' ? 'flex-start' : 'center',
              // Zoomed to fit on a desktop; scrolls only past the zoom floor, or on a phone.
              // An ad or a start screen taller than a short stage scrolls as well, and centres itself while it fits (`AdBreak`, `StartScreen`).
              overflowY: scroll ? 'auto' : 'hidden',
              overflowX: 'hidden',
              scrollbarWidth: { xs: 'none', sm: 'thin' },
            }}
          >
            {children}
          </Box>
        </Box>

        {/* Mobile: the bar under the stage on every beat, with the one button
            in it. */}
        {phone && bar}
      </Box>

      {/* Right: the panel beside the stage, or on a phone the menu behind the
          bar's button. */}
      {panel}

      {over}
    </Box>
  );
}
