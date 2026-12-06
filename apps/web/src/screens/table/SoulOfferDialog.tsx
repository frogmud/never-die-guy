/**
 * Where the stake ladder ends. Lose a pile of tens and the machine's owner
 * makes an offer. The company asks; nothing is explained; either answer
 * continues the game. The offer is flavour, not a rule, and it says nothing
 * the comic or the wiki have not already said about HERO CORP: it employs
 * people, it bills them, and it takes what it is owed.
 *
 * Copy is in the company voice, like the ads. Review with the ads.
 *
 * NEVER DIE GUY
 */

import { useEffect, useId, useRef } from 'react';
import { Box, Dialog, DialogContent } from '@mui/material';
import { HeroCorpAdCard } from '../../components/HeroCorpAdCard';
import { SOUL_OFFER } from '../../data/hero-corp-ads';
import { tokens } from '../../theme';
import { ActionButton, BUTTON_COLORS } from './TableMachine';
import { marked, type Mascot } from './mascots';

// The offer's words are with the company's other ads.
export { SOUL_OFFER };

interface SoulOfferDialogProps {
  open: boolean;
  mascot?: Mascot;
  line?: string;
  onSign: () => void;
  onDecline: () => void;
}

export function SoulOfferDialog({ open, mascot, line, onSign, onDecline }: SoulOfferDialogProps) {
  const first = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (open) first.current?.querySelector('button')?.focus();
  }, [open]);

  return (
    <Dialog
      open={open}
      onClose={onDecline}
      aria-labelledby={titleId}
      PaperProps={{
        sx: {
          bgcolor: tokens.colors.background.default,
          border: `2px solid ${tokens.colors.primary}`,
          borderRadius: 3,
          maxWidth: 600,
          width: 'calc(100% - 32px)',
          m: 2,
        },
      }}
    >
      <DialogContent ref={first} sx={{ p: 3, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2.5 }}>
        <HeroCorpAdCard ad={SOUL_OFFER} titleAs="h2" titleId={titleId} presenter={mascot ? { name: marked(mascot), title: mascot.title, line } : undefined} />
        <Box sx={{ display: 'flex', gap: 2, width: '100%', maxWidth: 420 }}>
          <ActionButton label="Sign here" color={BUTTON_COLORS.press} onClick={onSign} />
          <ActionButton label="No thanks" color={tokens.colors.background.elevated} onClick={onDecline} />
        </Box>
      </DialogContent>
    </Dialog>
  );
}
