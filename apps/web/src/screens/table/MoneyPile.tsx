/**
 * HERO CORP dollars. The stakes, made visible: one bill per point.
 *
 * The pile on the table holds what is riding on the next roll. Each seat has
 * a stack of what it has banked. A bust sweeps the pile off the table. All of
 * it is derived from engine state; no bill is ever counted by the game.
 *
 * Every bill carries a face slot in the middle. Today it is the company
 * skull; the slot takes any square artwork, so character portraits can go on
 * the money the way HERO CORP would print them. See BILL_FACES.
 *
 * Bills settle with a small CSS drop keyed by their index, so a new bill
 * animates once and the rest hold still. No timers. The drop and the sweep
 * are set in `sx`, never the `style` prop, where emotion cannot resolve a
 * `keyframes` and the browser drops the animation (for a while neither ever
 * ran). With animations off a bill lands at once and a swept pile goes at once.
 *
 * Nothing answers the pointer: a hover or a focus changes no bill (the pile
 * used to fan out, cloud task 37 took it off with the creator's decision 2).
 * The tooltip still names what the pile holds.
 *
 * NEVER DIE GUY
 */

import { memo, useState } from 'react';
import { Box, Typography, keyframes } from '@mui/material';
import { LateTooltip } from '../../components/LateTooltip';
import skullDome from '../../assets/ndg-skull-dome.svg';
import { type } from './type';
import { MONEY, PAPER } from './palette';

/**
 * Art slots for the faces on the money, by denomination. A face is any square
 * image URL imported from src/assets (so it bundles), or undefined for the
 * skull. HERO CORP prints whoever it owns.
 */
export const BILL_FACES: Record<number, string | undefined> = {
  1: undefined,
  10: undefined,
};

// The bills' colours are with the machines' other colours (`palette.ts`), which loads without a component.
export { MONEY, PAPER };

const BILL_W = 96;
const BILL_H = 42;


const drop = keyframes`
  0% { transform: translate(var(--x), calc(var(--y) - 40px)) rotate(var(--r)) scale(1.06); opacity: 0; }
  60% { opacity: 1; }
  100% { transform: translate(var(--x), var(--y)) rotate(var(--r)) scale(1); opacity: 1; }
`;

// A bill thrown onto a stack (drawn for the battle, creator, November 19,
// 2026; nothing on the site passes `thrown` since the battle left): a
// few held frames in from the mat, turning as it comes, no fade and no
// scale. Each frame holds until the next (`step-end`); the first is off, so
// a bill waiting its turn is not on the mat yet.
const thrown = keyframes`
  0% { transform: translate(calc(var(--x) - 84px), calc(var(--y) - 22px)) rotate(calc(var(--r) - 50deg)); opacity: 0; }
  1% { transform: translate(calc(var(--x) - 84px), calc(var(--y) - 22px)) rotate(calc(var(--r) - 50deg)); opacity: 1; }
  25% { transform: translate(calc(var(--x) - 52px), calc(var(--y) - 34px)) rotate(calc(var(--r) - 30deg)); }
  50% { transform: translate(calc(var(--x) - 24px), calc(var(--y) - 26px)) rotate(calc(var(--r) - 14deg)); }
  75% { transform: translate(calc(var(--x) - 6px), calc(var(--y) - 8px)) rotate(calc(var(--r) - 4deg)); }
  100% { transform: translate(var(--x), var(--y)) rotate(var(--r)); }
`;

const sweep = keyframes`
  0% { transform: translate(var(--x), var(--y)) rotate(var(--r)); opacity: 1; }
  100% { transform: translate(calc(var(--x) + 160px), calc(var(--y) + 60px)) rotate(calc(var(--r) + 35deg)); opacity: 0; }
`;

/** Deterministic jitter so a pile looks tossed but never reshuffles. */
function jitter(index: number, spread: number) {
  const r = ((index * 37) % 9) - 4;
  const x = (((index * 53) % 11) - 5) * (spread / 5);
  const y = -index * 2.2;
  return { r, x, y };
}

function Bill({ index, denomination, face, spread, animate, fresh, swept, toss }: {
  index: number;
  denomination: number;
  face?: string;
  spread: number;
  /** The animations switch. */
  animate: boolean;
  /** New on the pile this render. */
  fresh: boolean;
  swept: boolean;
  /** Arrives thrown, in held frames, where the table's bill drops. */
  toss: boolean;
}) {
  const { r, x, y } = jitter(index, spread);
  // Whether this bill drops is decided once, when it lands. The pile counts it
  // as settled on its next render, which often comes a frame later (the feed,
  // the dice settling), and a drop taken away there would never be seen.
  const [drops] = useState(() => animate && fresh);
  const motion = swept ? (animate ? 'sweep' : 'gone') : drops && animate ? 'drop' : 'still';
  const style = {
    '--x': `${x}px`,
    '--y': `${y}px`,
    '--r': `${r}deg`,
    transform: `translate(${x}px, ${y}px) rotate(${r}deg)`,
    animationDelay: motion === 'sweep' ? `${index * 18}ms` : motion === 'drop' ? `${Math.min(index, 12) * (toss ? 70 : 40)}ms` : undefined,
    opacity: motion === 'gone' ? 0 : undefined,
    zIndex: index,
  } as React.CSSProperties;

  return (
    <Box
      aria-hidden
      className="money-bill"
      sx={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        ml: `${-BILL_W / 2}px`,
        mt: `${-BILL_H / 2}px`,
        width: BILL_W,
        height: BILL_H,
        borderRadius: '5px',
        background: `linear-gradient(180deg, ${PAPER[denomination]?.[0] ?? MONEY.paper} 0%, ${PAPER[denomination]?.[1] ?? MONEY.paperDark} 100%)`,
        boxShadow: '0 1px 0 rgba(0,0,0,0.5), 0 3px 8px rgba(0,0,0,0.45)',
        border: `1px solid ${MONEY.ink}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        willChange: 'transform',
        // The drop fills backwards only: once it lands the bill's own
        // transform takes over, the same place.
        animation: motion === 'sweep'
          ? `${sweep} 420ms ease-in both`
          : motion === 'drop'
            ? toss ? `${thrown} 280ms step-end backwards` : `${drop} 260ms cubic-bezier(0.34, 1.4, 0.64, 1) backwards`
            : 'none',
      }}
      style={style}
    >
      {/* Inner border */}
      <Box sx={{ position: 'absolute', inset: 3, borderRadius: '3px', border: `1px solid ${MONEY.highlight}66` }} />
      {/* Corner denominations */}
      {(['left', 'right'] as const).map((corner) => (
        <Typography
          key={corner}
          sx={{ ...type.mono, fontSize: '0.6rem', position: 'absolute', top: 3, [corner]: 6, color: MONEY.ink, fontWeight: 500, lineHeight: 1 }}
        >
          {denomination}
        </Typography>
      ))}
      {/* Face slot */}
      <Box
        sx={{
          width: 26,
          height: 26,
          borderRadius: '50%',
          bgcolor: `${MONEY.highlight}33`,
          border: `1px solid ${MONEY.ink}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        <Box
          component="img"
          src={face ?? skullDome}
          alt=""
          sx={{ width: face ? '100%' : 14, height: face ? '100%' : 16, objectFit: 'cover', opacity: face ? 1 : 0.7, filter: face ? 'none' : `drop-shadow(0 0 0 ${MONEY.ink})` }}
        />
      </Box>
    </Box>
  );
}

export interface MoneyPileProps {
  /** The bills on the pile, one denomination each, in order. */
  bills: number[];
  /** Bills already on the pile before this render; only new ones drop (`settledBills` for a stack that makes change). */
  settled: number;
  /** Sweep the whole pile off the table. */
  swept?: boolean;
  /** Horizontal scatter in px. */
  spread?: number;
  animate: boolean;
  height?: number;
  /** Draws the bills smaller, for a column narrower than a bill. */
  scale?: number;
  /** What the pile says when hovered or focused. */
  title?: string;
  /** New bills are thrown on in a few held frames, with no fade. The battle's stacks asked for it; nothing on the site does now. */
  thrown?: boolean;
}

const MAX_BILLS = 40;

function MoneyPileInner({ bills: all, settled, swept = false, spread = 24, animate, height = 96, scale = 1, title, thrown: toss = false }: MoneyPileProps) {
  const bills = all.slice(0, MAX_BILLS);
  const pile = (
    <Box
      tabIndex={title ? 0 : undefined}
      role={title ? 'img' : undefined}
      aria-label={title}
      sx={{
        position: 'relative',
        width: '100%',
        height,
        borderRadius: 2,
        transform: scale === 1 ? undefined : `scale(${scale})`,
        transformOrigin: 'center',
      }}
    >
      {bills.map((denomination, index) => (
        <Bill
          key={`${index}-${denomination}`}
          index={index}
          denomination={denomination}
          face={BILL_FACES[denomination]}
          spread={spread}
          animate={animate}
          fresh={index >= settled}
          swept={swept}
          toss={toss}
        />
      ))}
    </Box>
  );
  if (!title) return pile;
  return (
    // The Tooltip and Popper arrive after the machine's first paint (11 kB gzipped the route no longer waits on);
    // until then the pile is itself, already named by its label.
    <LateTooltip title={title} placement="top" arrow enterDelay={150}>
      {pile}
    </LateTooltip>
  );
}

export const MoneyPile = memo(MoneyPileInner);
