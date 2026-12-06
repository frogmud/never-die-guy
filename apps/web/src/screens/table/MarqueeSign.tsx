/**
 * A ring of bulbs around a dark sign: the B's Hits signage from the old shop,
 * bulbs and all, with no glow. The attract screens wear it and so does the
 * shop itself.
 *
 * Every bulb is a whole circle and the bulbs blink (creator, November 20,
 * 2026): two circuits, the yellow and the white, take turns being lit, each
 * frame held for half a second and then replaced, the way a cheap arcade
 * sign runs. Nothing fades. The ring is one closed line through the bulbs'
 * centres, measured from the sign and cut into a whole, even number of steps,
 * so no bulb is clipped at an edge or doubled at the seam; each circuit is
 * that line dashed with zero-length dashes and round caps. The two dot grids
 * it replaces were masked to a band, which cut most bulbs in half.
 *
 * The bulbs stand still, all lit, when the game's Animations switch is off
 * or the site's Reduced motion is on (Root's rule ends the animation and the
 * circuits rest at full strength). The animation is set in `sx`, where
 * emotion can resolve the `keyframes`.
 *
 * NEVER DIE GUY
 */

import { useLayoutEffect, useRef, useState } from 'react';
import { Box, Typography, keyframes } from '@mui/material';
import { useGameSettings } from '../../contexts/GameSettingsContext';
import { tokens } from '../../theme';
import { type } from './type';

const BULB_A = tokens.colors.warning;
const BULB_B = '#ffffff';

/** A bulb's width, and the step from one bulb to the next (near enough: the ring divides itself evenly). */
const BULB = 8;
const PITCH = 16;
/** The bulbs' centres stand this far outside the sign's edge, so the ring reaches 12px out. */
const REACH = 8;
const SIGN_BORDER = 2;
/** The sign's own corner (`borderRadius: 3`); the ring follows it from outside. */
const SIGN_RADIUS = tokens.radius.md * 3;
/** How long a circuit stays lit, and how strong a bulb is while it waits its turn. */
const FRAME_MS = 500;
const UNLIT = 0.3;

const blink = keyframes`
  0% { opacity: 1; }
  50%, 100% { opacity: ${UNLIT}; }
`;

const marqueeSx = {
  position: 'relative',
  px: { xs: 3, sm: 5 },
  py: { xs: 2.5, sm: 3 },
  borderRadius: 3,
  bgcolor: tokens.colors.background.default,
  border: `${SIGN_BORDER}px solid ${tokens.colors.border}`,
  textAlign: 'center',
} as const;

// The ring's box is the line through the bulbs' centres; the bulbs themselves spill half their width past it.
const bulbsSx = {
  position: 'absolute',
  top: -(REACH + SIGN_BORDER),
  left: -(REACH + SIGN_BORDER),
  overflow: 'visible',
  pointerEvents: 'none',
} as const;

const blinkingSx = {
  ...bulbsSx,
  '& path': { animation: `${blink} ${FRAME_MS * 2}ms step-end infinite` },
  '& path + path': { animationDelay: `-${FRAME_MS}ms` },
} as const;

interface SignSize { width: number; height: number }

/** The sign's own laid-out size, kept current (the pixel face arriving, a narrower column), or null before there is one. */
function useSignSize(): { signRef: React.RefObject<HTMLDivElement | null>; size: SignSize | null } {
  const signRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<SignSize | null>(null);

  useLayoutEffect(() => {
    const sign = signRef.current;
    if (!sign) return;
    const measure = () => {
      // offsetWidth and offsetHeight are the sign's own layout size, border and all, unscaled by a zoom.
      const { offsetWidth: width, offsetHeight: height } = sign;
      setSize((was) => {
        if (!width || !height) return null;
        return was && was.width === width && was.height === height ? was : { width, height };
      });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(sign);
    return () => ro.disconnect();
  }, []);

  return { signRef, size };
}

/** The line through the bulbs' centres round a sign of this size, and the whole, even number of bulbs on it. */
export function ringOf({ width, height }: SignSize): { w: number; h: number; d: string; bulbs: number } {
  const w = width + REACH * 2;
  const h = height + REACH * 2;
  const r = Math.min(SIGN_RADIUS + REACH, w / 2, h / 2);
  const d = `M${r} 0H${w - r}A${r} ${r} 0 0 1 ${w} ${r}V${h - r}A${r} ${r} 0 0 1 ${w - r} ${h}H${r}A${r} ${r} 0 0 1 0 ${h - r}V${r}A${r} ${r} 0 0 1 ${r} 0Z`;
  const length = 2 * (w - 2 * r) + 2 * (h - 2 * r) + 2 * Math.PI * r;
  return { w, h, d, bulbs: Math.max(1, Math.round(length / (PITCH * 2))) * 2 };
}

/** The two circuits. `pathLength` counts the line in bulbs, so a dash every 2 is one circuit and an offset of 1 is the other. */
function Bulbs({ size, blinking }: { size: SignSize; blinking: boolean }) {
  const { w, h, d, bulbs } = ringOf(size);
  return (
    <Box component="svg" aria-hidden fill="none" strokeWidth={BULB} strokeLinecap="round" sx={blinking ? blinkingSx : bulbsSx} style={{ width: w, height: h }}>
      <path d={d} pathLength={bulbs} strokeDasharray="0 2" stroke={BULB_A} />
      <path d={d} pathLength={bulbs} strokeDasharray="0 2" strokeDashoffset={1} stroke={BULB_B} />
    </Box>
  );
}

interface MarqueeSignProps {
  title: string;
  /** The line under the title, the brand red unless `subColor` says otherwise. */
  sub?: string;
  /** The start screens ask for the bulbs' yellow: there the brand red is New game's alone. */
  subColor?: string;
  /** Small print under that. */
  caption?: string;
  /** The title is the screen's heading (the attract screens, the shop); false where something else is. */
  heading?: boolean;
  /** A tighter sign for a phone or a stage that has other things to show. */
  small?: boolean;
  /** As wide as the column it heads, bulbs and all, so the sign and the buttons under it share their edges (the start screens). */
  fill?: boolean;
}

export function MarqueeSign({ title, sub, subColor = tokens.colors.primary, caption, heading = true, small = false, fill = false }: MarqueeSignProps) {
  const { animationsEnabled } = useGameSettings();
  const { signRef, size } = useSignSize();
  return (
    // The bulbs hang 12px outside the sign, so a sign that fills its column stands that far in from each edge.
    <Box ref={signRef} sx={fill ? { ...marqueeSx, alignSelf: 'stretch', mx: '12px', mt: '12px' } : marqueeSx}>
      {size && <Bulbs size={size} blinking={animationsEnabled} />}
      <Typography component={heading ? 'h1' : 'div'} sx={{ ...(small ? type.display1 : type.hero), color: tokens.colors.text.primary, m: 0, lineHeight: 1 }}>{title}</Typography>
      {sub && <Typography component="div" sx={small ? type.display2 : type.display1} style={{ color: subColor }}>{sub}</Typography>}
      {caption && <Typography component="div" sx={{ ...type.caption, color: tokens.colors.text.disabled, mt: 1 }}>{caption}</Typography>}
    </Box>
  );
}
