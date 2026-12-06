/**
 * The table's words for each beat: the headline over the felt (which the
 * screen-reader status reads too) and the feed's line when a round ends
 * (which the phone's history line shows). Nothing here adds a rule; every
 * number is the one the engine returned, never worked out again here.
 *
 * A 4-5-6 on a press pays 10 times the next bill (the engine's `instant_win`
 * case, since September 30, 2026), so its lines print the round's points and
 * say the bills went up; an opening 4-5-6 reads as it always did.
 *
 * NEVER DIE GUY
 */

// Type-only imports: this module is tested under node before the engine is
// built, so it must not load the package at runtime.
// Types only: this module runs under node in test:web before the engine's dist
// exists (CI builds the engine after it), so no runtime import of the package.
import type { TableState } from '@ndg/ai-engine/ceelo-table';
import type { TableFeedEntry } from './TableSidebar';

/** "You", "House", or the named player. Sentence case, as the engine stores it. */
export function who(state: TableState): string {
  return state.seats[state.active].name;
}

/** Verb agreement for the headline: "You bank", "House banks". */
function verb(state: TableState, base: string): string {
  return state.seats[state.active].name === 'You' ? base : `${base}s`;
}

function heldText(state: TableState): string {
  const held = state.held;
  if (held?.type === 'trips') return `trips ${held.value}`;
  if (held?.type === 'point') return `point ${held.value}`;
  return '';
}

function capital(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Headline and subline for the surface, one pair per beat. */
export function headline(state: TableState): { title: string; sub: string } {
  const seat = state.seats[state.active];
  switch (state.phase) {
    case 'turn':
      if (state.lastEvent === 'nothing') return { title: 'No pair.', sub: 'Roll again. Nothing is lost yet.' };
      return seat.isHouse
        ? { title: 'The house rolls.', sub: 'Watch the bones.' }
        : { title: `${who(state)} to roll.`, sub: 'Three dice. Find a pair or better.' };
    case 'decision': {
      const held = heldText(state);
      if (state.lastEvent === 'nothing') return { title: 'No pair. Free reroll.', sub: `${capital(held)} still stands. Bank it or press again.` };
      if (state.lastEvent === 'improve') return { title: `Pressed to ${held}. Bills are ${state.stake}s.`, sub: `Bank ${state.roundPoints}, or press again to raise them.` };
      return { title: `${capital(held)} on the table.`, sub: `Bank ${state.roundPoints}, or press. Beat ${held} and the bills become ${state.stake * 2}s.` };
    }
    case 'roundOver': {
      const name = who(state);
      if (state.lastEvent === 'win') {
        return state.pressCount
          ? { title: `Pressed to 4-5-6. ${name} ${verb(state, 'bank')} ${state.roundPoints}.`, sub: `Bills are ${state.stake}s. The bones did the rest.` }
          : { title: `4-5-6. ${name} ${verb(state, 'bank')} ${state.roundPoints}.`, sub: 'The bones did it on their own.' };
      }
      if (state.lastEvent === 'bank') return { title: `${name} ${verb(state, 'bank')} ${state.roundPoints}.`, sub: state.pressCount ? `After ${state.pressCount} press${state.pressCount === 1 ? '' : 'es'}.` : 'Took the sure thing.' };
      return { title: `${name} ${verb(state, 'bust')}.`, sub: state.pressCount ? 'Pressed and lost it all.' : 'Nothing this round.' };
    }
    default:
      return { title: '', sub: '' };
  }
}

/**
 * Rounds left for the seat that is up, counting the one it is playing: 5 in
 * round 1 and 1 in round 5, for either seat. Until October 17, 2026 the
 * sidebar counted the current round for seat 0 only, so Player 2 read
 * "0 rounds left" while playing their fifth (TS2 in the logic review).
 * Sudden death is the sidebar's own word; this never goes below 0.
 */
export function roundsLeft(state: TableState): number {
  return Math.max(0, state.roundsPerSeat - state.round + 1);
}

/** The feed's line for the round the engine just logged, or null before the first. */
export function roundEntry(state: TableState): TableFeedEntry | null {
  const last = state.log[state.log.length - 1];
  if (!last) return null;
  const seat = state.seats[last.seat];
  const you = seat.name === 'You';
  const id = `round-${state.seed}-${state.log.length}`;
  const presses = last.presses ? ` · ${last.presses} press${last.presses === 1 ? '' : 'es'}` : '';
  const detail = `Round ${last.round}${presses} · ${seat.name} ${seat.score}`;
  if (last.event === 'bust') return { id, text: `${seat.name} bust${you ? '' : 's'}`, detail, tone: 'bad' };
  if (last.event === 'win') {
    const text = last.presses
      ? `${seat.name} press${you ? '' : 'es'} to 4-5-6, +${last.points}`
      : `${seat.name} roll${you ? '' : 's'} 4-5-6, +${last.points}`;
    return { id, text, detail, tone: 'gold' };
  }
  return { id, text: `${seat.name} bank${you ? '' : 's'} +${last.points}`, detail, tone: 'good' };
}

/** The label of the button that ends a round: who rolls next, or where the match goes. */
export function nextLabel(state: TableState): string {
  const lastRound = state.suddenDeath || state.round >= state.roundsPerSeat;
  // Level after the last round, the match goes to sudden death, not the count (G5).
  if (state.active === 1 && lastRound) return state.seats[0].score === state.seats[1].score ? 'Sudden death' : 'Result';
  const next = state.seats[state.active === 0 ? 1 : 0];
  if (next.isHouse) return 'House rolls';
  return state.mode === 'pass' ? `Pass to ${next.name}` : 'Next';
}
