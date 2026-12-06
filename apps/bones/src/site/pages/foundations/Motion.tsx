/**
 * Durations and easings, with a demo that runs them.
 */

import { useState } from 'react';
import { Box, Typography } from '@mui/material';
import { tokens } from '@neverdieguy/tokens';
import { BaseCard, Button, Chip } from '@neverdieguy/ui';
import { DocPage, Prose } from '../../docs/DocPage';
import { Guidance } from '../../docs/Guidance';

const mono = { fontFamily: tokens.fonts.mono, fontSize: '0.8125rem', color: tokens.colors.text.secondary } as const;

// Motion is for reactions and reveals: what happens, never what the pointer
// does. A hover, focus, press, selected or open state changes at once.
const DURATION_USE: Record<string, string> = {
  fast: 'An image fading in as it loads, a feed line arriving.',
  normal: 'The felt taking the color of the beat, the mat ringing the zone a card changed. Never a hover, focus or open state: those change at once.',
  slow: 'The dice landing, a reveal that covers a page.',
};

const EASING_USE: Record<string, string> = {
  smooth: 'The default for anything that moves on screen as a result.',
  organic: 'A small overshoot for a thing that arrives: a badge, a bill on the pile.',
  bouncy: 'The dice, and only the dice.',
};

function Demo() {
  const [away, setAway] = useState(false);
  return (
    <BaseCard sx={{ mb: 3 }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mb: 2 }}>
        {Object.entries(tokens.motion.easing).map(([k, v]) => (
          <Box key={k} sx={{ display: 'grid', gridTemplateColumns: '80px 1fr', alignItems: 'center', gap: 2 }}>
            <Typography sx={mono}>{k}</Typography>
            <Box sx={{ position: 'relative', height: 24 }}>
              <Box aria-hidden sx={{ position: 'absolute', inset: '11px 0', height: 2, bgcolor: tokens.colors.border }} />
              <Box
                aria-hidden
                sx={{
                  position: 'absolute',
                  top: 0,
                  left: away ? 'calc(100% - 24px)' : 0,
                  width: 24,
                  height: 24,
                  borderRadius: `${tokens.radius.sm}px`,
                  bgcolor: tokens.colors.info,
                  transition: `left ${tokens.motion.duration.slow}ms ${v}`,
                  '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
                }}
              />
            </Box>
          </Box>
        ))}
      </Box>
      <Button variant="outlined" size="small" onClick={() => setAway((a) => !a)}>Play</Button>
    </BaseCard>
  );
}

export function Motion() {
  return (
    <DocPage
      eyebrow="Foundations"
      title="Motion"
      lead="Three durations and three easings. Motion confirms that something happened; it never delays what happens next. The game keeps no timers in play, and the one animation that gates anything is the dice landing."
      meta={<Chip label="tokens.motion" variant="outline" />}
      sections={[
        {
          id: 'duration',
          title: 'Duration',
          content: (
            <Box sx={{ display: 'flex', flexDirection: 'column', mb: 2 }}>
              {Object.entries(tokens.motion.duration).map(([k, v]) => (
                <Box key={k} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '100px 80px 1fr' }, gap: 1.5, py: 1.5, borderBottom: `1px solid ${tokens.colors.border}` }}>
                  <Typography sx={mono}>{k}</Typography>
                  <Typography sx={mono}>{v}ms</Typography>
                  <Typography variant="body2" sx={{ color: tokens.colors.text.secondary }}>{DURATION_USE[k]}</Typography>
                </Box>
              ))}
            </Box>
          ),
        },
        {
          id: 'easing',
          title: 'Easing',
          content: (
            <>
              <Prose>Press Play to run all three at the slow duration.</Prose>
              <Demo />
              <Box sx={{ display: 'flex', flexDirection: 'column', mb: 2 }}>
                {Object.entries(tokens.motion.easing).map(([k, v]) => (
                  <Box key={k} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '100px 1fr 1fr' }, gap: 1.5, py: 1.5, borderBottom: `1px solid ${tokens.colors.border}` }}>
                    <Typography sx={mono}>{k}</Typography>
                    <Typography sx={{ ...mono, overflowWrap: 'anywhere' }}>{v}</Typography>
                    <Typography variant="body2" sx={{ color: tokens.colors.text.secondary }}>{EASING_USE[k]}</Typography>
                  </Box>
                ))}
              </Box>
            </>
          ),
        },
        {
          id: 'usage',
          title: 'Usage',
          content: (
            <Guidance pairs={[
              { do: 'Change a hover, focus or selected state at once: a color, a fill, an underline.', dont: "Don't lift, nudge, scale or slide a control on hover, or fade it into its new color." },
              { do: 'Animate a result the tick it happens and let the animation catch up.', dont: "Don't hold a result behind a timer so the animation can finish first." },
              { do: 'Respect prefers-reduced-motion: drop the transition, keep the state change.', dont: "Don't ship a screen that needs the animation to be understood." },
              { do: 'Use CSS keyframes and transitions.', dont: "Don't drive motion from JavaScript timers." },
            ]} />
          ),
        },
      ]}
    />
  );
}
