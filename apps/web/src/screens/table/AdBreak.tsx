/**
 * The interstitial between matches. HERO CORP owns it, and since September
 * 26 the ad answers the moment: what just happened on the machine picks which
 * ad runs, and the player's numbers sit in the small print. The first button
 * is focused on arrival and there is no dwell timer. The screen picks the ad
 * (`pickAdFor`) and hands it in, so its keyboard Continue waits for the same
 * ad the button does.
 *
 * No ad carries a coupon: a coupon was for the battle's store, and both left
 * the repository on December 5, 2026, with the two doors this screen showed
 * before that store.
 *
 * NEVER DIE GUY
 */

import { Box } from '@mui/material';
import { ActionButton } from './TableMachine';
import { NEXT_COLOR, NEXT_INK } from './palette';
import { figuresLine, type AdFigures, type AdMoment, type HeroCorpAd } from '../../data/hero-corp-ads';
import { HeroCorpAdCard, type AdArt } from '../../components/HeroCorpAdCard';
import { marked, type Mascot } from './mascots';

// Centred in the stage when it fits; where it does not (a short phone), the
// stage scrolls it from its top, which auto margins allow and centring by
// the parent would cut off.
const wrapSx = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 3,
  width: '100%',
  my: 'auto',
} as const;

interface AdBreakProps {
  ad: HeroCorpAd;
  moment: AdMoment;
  figures?: AdFigures;
  /** The ad's picture, on a machine that carries pictures (none does today); without one the ad is type alone. */
  art?: AdArt;
  mascot?: Mascot;
  line?: string;
  onContinue: () => void;
}

export function AdBreak({ ad, moment, figures, art, mascot, line, onContinue }: AdBreakProps) {
  const small = figures ? figuresLine(moment, figures) : '';
  return (
    <Box sx={wrapSx}>
      <HeroCorpAdCard ad={ad} art={art} titleAs="h1" figures={small || undefined} presenter={mascot ? { name: marked(mascot), title: mascot.title, line } : undefined} />
      {/* The button that moves on is green (`palette.ts`). */}
      <Box sx={{ width: '100%', maxWidth: 420, display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: { xs: 1.5, sm: 2 } }}>
        <ActionButton label="Continue" color={NEXT_COLOR} textColor={NEXT_INK} onClick={() => onContinue()} focusOnMount />
      </Box>
    </Box>
  );
}
