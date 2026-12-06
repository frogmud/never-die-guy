/**
 * The machine: the stack of floating cards in the middle of the stage. It
 * wears the cabinet first drawn for the battle (creator, November 19, 2026:
 * the two should read as one game, on the battle's latest look; the battle
 * left the repository on December 5, 2026): one quiet line with the round,
 * the surface with the rail (the headline, centred) over the mat, and the HUD
 * card with the one decision. The mat was the battle's first: dark, rings running
 * out from the dice, the score leading it on one board, the bills the only
 * green. Yellow scores, the brand red costs, green moves on (`palette.ts`).
 * The dice sit on the mat where the battle's reticle did, with the bills
 * riding on the roll under them and each seat's stack at its side.
 *
 * All of it is derived from engine state; none of it adds a rule, and the
 * words are the ones the table always said (`table-view.ts`).
 *
 * Nothing here waits. Buttons are there by phase, results render the tick
 * they happen, and the only timing hook is the dice row's animationend.
 *
 * Type follows ./type.ts: pixel at Display 2 and up, the UI face for words, mono
 * for numbers, sentence case throughout.
 *
 * NEVER DIE GUY
 */

import { useEffect, useId, useRef } from 'react';
import { Box, Paper, Typography } from '@mui/material';
import { pointsFor, type TableState } from '@ndg/ai-engine/ceelo-table';
import { tokens } from '../../theme';
import { CardSection } from '../../components/CardSection';
import { srOnly } from '../../utils/sr-only';
import { DiceRow } from './DiceRow';
import { TABLE_DIE } from './die-shape';
import { MoneyPile } from './MoneyPile';
import { billsFor, stakeBills, settledBills } from './bills';
import { type } from './type';
import { useFocusHome } from './useFocusHome';
import { headline, nextLabel } from './table-view';
import { COST_COLOR, NEXT_COLOR, NEXT_INK, SCORE_COLOR } from './palette';
import { ActionButton, BUTTON_COLORS, STAGE_WIDTH } from './ActionButton';
import { MatRings, matSx } from './mat';
import { ScoreBoard } from './ScoreBoard';
import { HudStatus } from './HudStatus';

// The button and the stage's width are the cabinet's (ActionButton.tsx); the table's own files still ask here.
export { ActionButton, BUTTON_COLORS, STAGE_WIDTH };

/** The one number under the bills, and what it counts. */
function focal(state: TableState): { value: string; label: string; color: string } {
  switch (state.phase) {
    case 'turn':
      return { value: String(state.round), label: state.suddenDeath ? 'Sudden death' : `Round of ${state.roundsPerSeat}`, color: tokens.colors.text.primary };
    case 'decision':
      return { value: String(state.roundPoints), label: state.stake > 1 ? `On the table, in ${state.stake}s` : 'On the table', color: SCORE_COLOR };
    case 'roundOver':
      // The bust's red is the brand red, the 1-2-3 dice's own: the brand red is the only red.
      if (state.lastEvent === 'bust') return { value: '0', label: 'Bust', color: COST_COLOR };
      return { value: `+${state.roundPoints}`, label: state.lastEvent === 'win' ? '4-5-6' : 'Banked', color: SCORE_COLOR };
    default:
      return { value: '', label: '', color: tokens.colors.text.primary };
  }
}

/** The mat's sizes by tier, as the battle's had them: a desktop, a phone. Decorative space gives first, never the controls. */
interface TableMatSizes { pad: number; top: number; gap: number; score: number; figure: number; pile: number; stack: number; spread: number; scale: number }
const TABLE_MAT: Record<'desktop' | 'phone', TableMatSizes> = {
  desktop: { pad: 20, top: 16, gap: 14, score: 72, figure: 64, pile: 96, stack: 84, spread: 40, scale: 1 },
  phone: { pad: 12, top: 12, gap: 8, score: 48, figure: 40, pile: 64, stack: 60, spread: 22, scale: 0.72 },
};

/** The dice are sprites, as they were on the battle's reticle: square cells about this many px wide. */
const DICE_PIXEL = TABLE_DIE.pixel;

/** Who the round just paid, for the board: the seat that banked, and how much. Nothing on a bust. */
function tookOf(state: TableState): { who: 'you' | 'them'; bills: number } | null {
  if (state.phase !== 'roundOver' || state.lastEvent === 'bust' || state.roundPoints <= 0) return null;
  return { who: state.active === 0 ? 'you' : 'them', bills: state.roundPoints };
}

interface TableMatProps {
  state: TableState;
  animate: boolean;
  small: boolean;
  humanActive: boolean;
  nudgeKey: number;
  onSettled: () => void;
  onDiceTap: () => void;
}

/**
 * The mat between the seats. The score leads it on the board; the dice sit
 * under that, where the rings run out from; what is riding on the roll is a
 * pile of HERO CORP dollars under the dice with the one number that matters
 * this beat, and what each seat has banked stacks at its side. Every row has
 * a hard height, so a bill landing or a roll never moves anything.
 */
function TableMat({ state, animate, small, humanActive, nudgeKey, onSettled, onDiceTap }: TableMatProps) {
  const sizes = TABLE_MAT[small ? 'phone' : 'desktop'];
  const circle = focal(state);
  // A bust at the top of the ladder opens the company's offer instead of the
  // settle, and the bills sweep behind the dialog as they would on the mat
  // (TS5, October 17, 2026).
  const bust = (state.phase === 'roundOver' || state.beat === 'offer') && state.lastEvent === 'bust';
  // On a bust the engine has already zeroed the round, but the held roll and
  // the stake are still there, so the bills that were on the table can be
  // swept off at the size they were.
  const tablePoints = state.phase === 'decision' ? pointsFor(state.held ?? { type: 'no_point', roll: { dice: [1, 1, 1], rollNumber: 0, timestamp: 0 } }) : bust && state.held ? pointsFor(state.held) : 0;
  const tableBills = stakeBills(tablePoints, state.stake);
  const onTable = tableBills.length * state.stake;
  const seatBills = state.seats.map((seat) => billsFor(seat.score));

  // Remember what was already on each pile, so only new bills drop.
  const seen = useRef<{ table: number; seats: number[][] }>({ table: 0, seats: [[], []] });
  const settledTable = Math.min(seen.current.table, tableBills.length);
  // The seats make change (two 2s become a 5), so a count that holds can still
  // land a new bill: keep the bills both stacks share and drop the rest, as the
  // battle's stacks did (settledBills, task 35).
  const settledSeats = seatBills.map((bills, i) => settledBills(seen.current.seats[i] ?? [], bills));
  useEffect(() => {
    seen.current = { table: bust ? 0 : tableBills.length, seats: seatBills };
  });
  const tableTitle = state.phase === 'decision'
    ? `${onTable} on the table: ${tableBills.length} ${state.stake === 1 ? 'one' : `${state.stake}`}${tableBills.length === 1 ? '' : 's'}. Press to raise the bill.`
    : bust ? 'Swept. Nothing kept this round.' : 'Nothing on the table yet.';
  const banked = (i: number) => state.log.filter((row) => row.seat === i && row.event !== 'bust').length;

  const stack = (i: 0 | 1) => {
    const seat = state.seats[i];
    const rounds = banked(i);
    return (
      <Box sx={{ gridRow: 3, gridColumn: i === 0 ? 1 : 3, minWidth: 0, textAlign: 'center' }}>
        <MoneyPile
          bills={seatBills[i]}
          settled={settledSeats[i]}
          spread={4}
          animate={animate}
          height={sizes.stack}
          scale={sizes.scale}
          title={`${seat.name}: ${seat.score} banked over ${rounds} round${rounds === 1 ? '' : 's'}`}
        />
        {/* Whose stack, and whose roll: the seat that is up is white. */}
        <Typography sx={{ ...type.caption, mt: 0.5, height: '1.4em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} style={{ color: i === state.active ? tokens.colors.text.primary : tokens.colors.text.secondary }}>
          {seat.name} {seat.score}
        </Typography>
      </Box>
    );
  };

  return (
    <Box
      sx={{
        ...matSx,
        mt: `${sizes.top}px`,
        p: `${sizes.pad}px`,
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 0.9fr) minmax(0, 2fr) minmax(0, 0.9fr)',
        gridTemplateRows: 'auto auto auto',
        alignItems: 'end',
        gap: `${sizes.gap}px`,
        '& > *': { position: 'relative' },
      }}
    >
      {/* The rings run out from the dice. */}
      <MatRings at="50% 39%" small={small} />
      <ScoreBoard you={state.seats[0].name} them={state.seats[1].name} bank={state.seats[0].score} house={state.seats[1].score} took={tookOf(state)} sizes={sizes} />
      <Box sx={{ gridRow: 2, gridColumn: '1 / -1', minWidth: 0 }}>
        <DiceRow
          dice={state.dice}
          rollKey={state.rollNumber}
          nudgeKey={nudgeKey}
          animate={animate}
          pixel={DICE_PIXEL}
          interactive={humanActive && (state.phase === 'turn' || state.phase === 'decision')}
          onSettled={onSettled}
          onTap={onDiceTap}
        />
      </Box>
      {stack(0)}
      {/* The pile on the table, and the one number that matters this beat. */}
      <Box sx={{ gridRow: 3, gridColumn: 2, minWidth: 0, textAlign: 'center' }}>
        <MoneyPile bills={tableBills} settled={settledTable} swept={bust} spread={sizes.spread} animate={animate} height={sizes.pile} scale={small ? 0.8 : 1} title={tableTitle} />
        <Typography sx={{ ...(small ? type.display1 : type.hero), height: '1em' }} style={{ color: circle.color }}>{circle.value}</Typography>
        <Typography sx={{ ...type.caption, color: tokens.colors.text.secondary, height: '1.4em', whiteSpace: 'nowrap' }}>{circle.label}</Typography>
      </Box>
      {stack(1)}
    </Box>
  );
}

interface TableMachineProps {
  state: TableState;
  animate: boolean;
  /** A phone: the mat's smaller tier, and no quiet line or key hint. */
  small?: boolean;
  humanActive: boolean;
  /** Bumps when the dice are tapped outside a roll, for the flick. */
  nudgeKey: number;
  onRoll: () => void;
  onBank: () => void;
  onPress: () => void;
  onNext: () => void;
  onSettled: () => void;
  onDiceTap: () => void;
}

const lineSx = { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } as const;

export function TableMachine({ state, animate, small = false, humanActive, nudgeKey, onRoll, onBank, onPress, onNext, onSettled, onDiceTap }: TableMachineProps) {
  const seat = state.seats[state.active];
  const instance = `${state.round}:${state.active}:${state.rollNumber}:${state.phase}:${state.pressCount}`;
  const line = headline(state);
  const roundLabel = state.suddenDeath ? 'sudden death' : `round ${state.round} of ${state.roundsPerSeat}`;
  const home = useFocusHome<HTMLDivElement>(instance);
  const titleId = useId();
  const buttonHeight = small ? 56 : undefined;
  const waiting = !humanActive && (state.phase === 'turn' || state.phase === 'decision');

  return (
    <Box
      ref={home}
      tabIndex={-1}
      role="region"
      aria-labelledby={titleId}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'flex-start',
        width: '100%',
        gap: small ? 1 : 1.25,
        position: 'relative',
        '&:focus': { outline: 'none' },
      }}
    >
      {/* For screen readers: the page's heading while a match runs, and the
          headline read out as it changes. Both out of the layout. */}
      <Box component="h1" id={titleId} sx={srOnly}>Dice table</Box>
      <Box role="status" sx={srOnly}>{`${line.title} ${line.sub}`}</Box>

      {/* One quiet line, as the battle had: the table and the round at the
          left, and in pass and play whose dice they are at the right. Not on
          a phone: the progress strip marks the rounds, and the mat's caption
          the seat that is up. */}
      {!small && (
        <Box sx={{ width: '100%', maxWidth: STAGE_WIDTH, height: 20, px: 0.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
          <Typography sx={{ ...type.caption, color: tokens.colors.text.secondary, whiteSpace: 'nowrap' }}>
            {`Dice table · ${roundLabel}`}
          </Typography>
          <Typography sx={{ ...type.caption, color: tokens.colors.text.secondary, ...lineSx }}>
            {state.mode === 'pass' ? seat.name : ''}
          </Typography>
        </Box>
      )}

      {/* The surface: the rail over the mat. One quiet border, as the battle had. */}
      <Paper sx={{ width: '100%', maxWidth: STAGE_WIDTH, backgroundColor: tokens.colors.background.paper, border: `2px solid ${tokens.colors.border}`, position: 'relative', overflow: 'hidden', borderRadius: 3, p: { xs: 1.5, sm: 3 } }}>
        <Typography component="p" sx={{ ...type.display1, ...lineSx, textAlign: 'center', color: tokens.colors.text.primary, height: '1.1em', m: 0 }}>
          {line.title}
        </Typography>
        <Typography component="p" sx={{ mt: 0.75, ...type.body2, ...lineSx, textAlign: 'center', color: tokens.colors.text.secondary, height: '1.45em', m: 0 }}>
          {line.sub}
        </Typography>
        <TableMat state={state} animate={animate} small={small} humanActive={humanActive} nudgeKey={nudgeKey} onSettled={onSettled} onDiceTap={onDiceTap} />
      </Paper>

      {/* HUD: the one decision. */}
      <CardSection padding={2} sx={{ width: '100%', maxWidth: STAGE_WIDTH, mx: 'auto', borderRadius: 3, overflow: 'hidden', p: { xs: 1.5, sm: 2 } }}>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'stretch', gap: { xs: 1, sm: 2 }, height: 56, flexWrap: 'nowrap' }}>
          {/* The house at the dice: the row says so, as the battle's did for the other side. Never a dimmed button. */}
          {waiting && <HudStatus text={state.phase === 'turn' ? 'Their roll' : 'Their call'} animate={animate} />}
          {state.phase === 'turn' && humanActive && (
            <ActionButton label="Roll" color={NEXT_COLOR} textColor={NEXT_INK} onClick={onRoll} instance={instance} height={buttonHeight} />
          )}
          {state.phase === 'decision' && humanActive && (
            <>
              <ActionButton
                label={`Bank ${state.roundPoints}`}
                color={BUTTON_COLORS.bank}
                textColor={tokens.colors.background.default}
                onClick={onBank}
                instance={instance}
                height={buttonHeight}
              />
              <ActionButton label="Press" color={BUTTON_COLORS.press} onClick={onPress} instance={instance} height={buttonHeight} />
            </>
          )}
          {state.phase === 'roundOver' && (
            <ActionButton label={nextLabel(state)} color={NEXT_COLOR} textColor={NEXT_INK} onClick={onNext} focusOnMount instance={instance} height={buttonHeight} />
          )}
        </Box>

        {!small && (
          <Typography sx={{ mt: 1.5, textAlign: 'center', ...type.caption, ...lineSx, color: tokens.colors.text.disabled, height: '1.4em' }}>
            {state.phase === 'turn' && humanActive
              ? 'Tap the dice or press Space to roll. Esc to pause.'
              : state.phase === 'decision' && humanActive
                ? 'B to bank, R to press. Esc to pause.'
                : waiting
                  ? 'The house is rolling. Esc to pause.'
                  : 'Space to continue. Esc to pause.'}
          </Typography>
        )}
      </CardSection>
    </Box>
  );
}
