/**
 * Three d6 on the machine, each drawn as its number's shape (a dot, a bar, a
 * triangle, a square, a pentagon, a hexagon), the battle's shapes (creator,
 * September 30, 2026) and one drawing, `DieShape`, so a player learns them
 * once. Colour is what each die is doing in the roll, from the engine's own
 * evaluation (`dieRoles`), in the colours first set for the battle on November 19, 2026:
 * the point yellow and its pair grey, 4-5-6 yellow, 1-2-3 the brand red,
 * trips all white, no pair grey. It is never the only
 * cue: the headline and the machine's status line say the result, and the row
 * reads its numbers out.
 *
 * A roll is obviously a roll: each die drops in from above, tumbles through
 * three ghost faces and lands on its value with a bounce. The ghosts are
 * neutral; the role's colour arrives with the face the die lands on. The
 * values are final the moment they render; the tumble is CSS on top, keyed by
 * roll number so it plays once. `onSettled` fires from the last die's
 * animationend, or straight away when animations are off, and it only ever
 * gates the house's next step.
 *
 * The animations are set in `sx`, never the `style` prop: emotion turns a
 * `keyframes` into its name and inserts the rule only inside its own styles.
 * In React's style prop the value is invalid and the browser drops it, which
 * is how the tumble went missing for a while and the house moved on its
 * watchdog alone.
 *
 * The dice are touchable. `onTap` is the machine's to interpret. They do not
 * lift under the pointer (quiet interaction states, #237).
 *
 * NEVER DIE GUY
 */

import { memo, useEffect } from 'react';
import { Box, keyframes } from '@mui/material';
import { dieRoles, type Dice } from '@ndg/ai-engine/ceelo-table';
import { tokens } from '../../theme';
import { ghosts } from './ghosts';
import { DieShape } from './DieShape';
import { DIE_LOOK, QUIET_LOOK as QUIET } from './palette';
import { EMPTY_RING, TABLE_DIE, dieStroke } from './die-shape';

export const DICE_ANIMATION_MS = 560;
const STAGGER_MS = 70;

const tumble = keyframes`
  0% { transform: translateY(-64px) rotate(-260deg) scale(0.85); }
  55% { transform: translateY(6px) rotate(-30deg) scale(1.04); }
  72% { transform: translateY(-8px) rotate(8deg) scale(1); }
  86% { transform: translateY(2px) rotate(-3deg) scale(1); }
  100% { transform: translateY(0) rotate(0deg) scale(1); }
`;

// Which face is showing during the tumble: three ghosts, then the value.
const face0 = keyframes`0%, 24% { opacity: 1; } 25%, 100% { opacity: 0; }`;
const face1 = keyframes`0%, 24% { opacity: 0; } 25%, 49% { opacity: 1; } 50%, 100% { opacity: 0; }`;
const face2 = keyframes`0%, 49% { opacity: 0; } 50%, 71% { opacity: 1; } 72%, 100% { opacity: 0; }`;
const faceFinal = keyframes`0%, 71% { opacity: 0; } 72%, 100% { opacity: 1; }`;
const GHOST_FACES = [face0, face1, face2];

const flick = keyframes`
  0% { transform: rotate(0deg); }
  30% { transform: rotate(-14deg) translateY(-3px); }
  65% { transform: rotate(10deg); }
  100% { transform: rotate(0deg); }
`;

// The looks and the outline's width live with the colours and the geometry
// (`palette.ts`, `die-shape.ts`), which load without a component; the Rules
// card and the panel still take them from here.
export { DIE_LOOK, dieStroke };
export type { DieLook } from './palette';

const rowSx = {
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  gap: { xs: 2, sm: 3 },
  height: { xs: 88, sm: 104 },
  flexShrink: 0,
} as const;

const dieSx = {
  position: 'relative',
  willChange: 'transform',
  filter: 'drop-shadow(0 3px 4px rgba(0,0,0,0.45))',
} as const;

const faceSx = {
  position: 'absolute',
  inset: 0,
  pointerEvents: 'none',
} as const;

/** Where a die will land before the first roll: a dashed ring. */
function EmptyDie({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden style={{ display: 'block' }}>
      <circle {...EMPTY_RING} fill="none" stroke={tokens.colors.text.primary} />
    </svg>
  );
}

interface DiceRowProps {
  dice: Dice | null;
  /** Changes on every roll so the tumble restarts. */
  rollKey: number;
  /** Changes on a tap that is not a roll; plays a small flick. */
  nudgeKey?: number;
  animate: boolean;
  size?: number;
  interactive?: boolean;
  /** Draw the dice as sprites, in square cells about this many px wide, as the battle's reticle did first. */
  pixel?: number;
  onSettled?: () => void;
  onTap?: () => void;
}

function DiceRowInner({ dice, rollKey, nudgeKey = 0, animate, size = TABLE_DIE.size, interactive = false, pixel, onSettled, onTap }: DiceRowProps) {
  // Animations off: nothing fires animationend, so settle right away.
  useEffect(() => {
    if (!animate && dice && onSettled) onSettled();
  }, [animate, dice, rollKey, onSettled]);

  const faces: (number | null)[] = dice ?? [null, null, null];
  const roles = dice ? dieRoles(dice) : null;
  const stroke = dieStroke(size);

  return (
    <Box
      sx={{
        ...rowSx,
        cursor: interactive ? 'pointer' : 'default',
        borderRadius: 2,
      }}
      role={interactive ? 'button' : 'img'}
      tabIndex={interactive ? 0 : undefined}
      aria-label={dice ? `Dice ${dice.join(', ')}` : 'Dice'}
      onClick={interactive ? onTap : undefined}
      // A button answers Space as it answers Enter, and the machine's own
      // keys leave both to the focused control (useGameKeys), so without this
      // Space on the focused dice did nothing (November 21, 2026 review, A1).
      onKeyDown={interactive ? (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onTap?.(); } } : undefined}
    >
      {faces.map((value, index) => {
        const rolling = !!value && animate;
        const look = roles ? DIE_LOOK[roles[index]] : QUIET;
        const timing = `${DICE_ANIMATION_MS}ms linear ${index * STAGGER_MS}ms both`;
        return (
          <Box
            key={`${rollKey}-${index}`}
            className="table-die"
            sx={{
              ...dieSx,
              animation: rolling ? `${tumble} ${DICE_ANIMATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1) ${index * STAGGER_MS}ms both` : 'none',
            }}
            style={{ opacity: value ? 1 : 0.25 }}
            onAnimationEnd={index === 2 && rolling ? (event) => { if (event.target === event.currentTarget) onSettled?.(); } : undefined}
          >
            <Box
              key={nudgeKey}
              sx={{
                position: 'relative',
                width: size,
                height: size,
                animation: nudgeKey > 0 && animate ? `${flick} 240ms ease-out ${index * 40}ms` : 'none',
              }}
            >
              {!value && <EmptyDie size={size} />}
              {rolling && ghosts(value, index, rollKey).map((ghost, g) => (
                <Box key={g} sx={{ ...faceSx, opacity: 0, animation: `${GHOST_FACES[g]} ${timing}` }}>
                  <DieShape value={ghost} size={size} stroke={stroke} pixel={pixel} {...QUIET} />
                </Box>
              ))}
              {value && (
                <Box sx={{ ...faceSx, animation: rolling ? `${faceFinal} ${timing}` : 'none' }}>
                  <DieShape value={value} size={size} stroke={stroke} pixel={pixel} {...look} />
                </Box>
              )}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

export const DiceRow = memo(DiceRowInner);
