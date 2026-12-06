/**
 * The Advertising section's preview: one of HERO CORP's ads, and More
 * advertising under it to see the next.
 *
 * The pieces are different heights (since November 19, 2026 an ad is a
 * poster, a bill, a counter ad, a billboard or the notice; at the column's
 * width they run from about 270 to 420 px tall) and the preview is the last
 * thing on the page, so swapping one for the next moved everything around
 * it: a taller piece pushed the button down and off the foot of a short
 * window, and a shorter one at the page's end took the page out from under
 * the scroll, which the browser clamped, so the whole page jumped (the
 * creator, the same day: keep the scroll in place). The slot is as tall as
 * the tallest piece at the width it has: every ad is laid out in the same
 * grid cell, hidden, and the one showing is centred over them. The page is
 * the same height whichever ad shows, the button never moves, nothing
 * scrolls, and a change of width or text size re-measures by itself. The
 * hidden copies are out of the accessibility tree and inert; the live region
 * is the cell that shows, the same element through every swap.
 *
 * NEVER DIE GUY
 */

import { useState } from 'react';
import { Box } from '@mui/material';
import { Button } from '@neverdieguy/ui';
import { HeroCorpAdCard } from '../../components/HeroCorpAdCard';
import { HERO_CORP_ADS } from '../../data/hero-corp-ads';

/** The one cell every piece shares. */
const CELL = { gridArea: '1 / 1 / 2 / 2' } as const;

export function AdPreview() {
  const [adIndex, setAdIndex] = useState(0);
  return (
    <>
      <Box data-ad-slot sx={{ display: 'grid', alignItems: 'center' }}>
        <Box aria-live="polite" aria-atomic="true" sx={CELL}>
          <HeroCorpAdCard ad={HERO_CORP_ADS[adIndex]} />
        </Box>
        {/* Every piece, stacked in the one cell and hidden: the slot's height is the tallest of them. */}
        <Box data-ad-sizers aria-hidden inert sx={{ ...CELL, display: 'grid', visibility: 'hidden' }}>
          {HERO_CORP_ADS.map((ad) => (
            <Box key={ad.id} data-ad-sizer={ad.id} sx={CELL}>
              <HeroCorpAdCard ad={ad} />
            </Box>
          ))}
        </Box>
      </Box>
      <Box sx={{ mt: 2 }}>
        <Button variant="outlined" size="small" onClick={() => setAdIndex((index) => (index + 1) % HERO_CORP_ADS.length)}>More advertising</Button>
      </Box>
    </>
  );
}
