/**
 * Scripted play at the dice table: the policies that choose a legal move for
 * every phase, the rule for which moves are legal, and a move drawn at random
 * to throw at the reducer when it should refuse.
 *
 * `fuzz.test.ts` plays these to check the reducer against its invariants. They
 * are a module of their own so that anything else that needs seeded matches
 * played, such as a transcript for a port of the rules to replay, plays the
 * same ones.
 *
 * The script draws from its own stream (`fuzz`), so the dice the reducer is
 * dealt from the seeded stream are left alone.
 */
import type { SeededRng } from '../../core/seeded-rng';
import { housePolicy, nextDice, type Dice, type TableAction, type TableState } from './table';
import type { DieValue } from './types';

export const die = (rng: SeededRng) => rng.randomInt(1, 6, 'fuzz') as DieValue;
export const dice = (rng: SeededRng): Dice => [die(rng), die(rng), die(rng)];
export const pick = <T,>(rng: SeededRng, items: readonly T[]): T => items[rng.rollIndex('fuzz', items.length)];
export const chance = (rng: SeededRng, p: number) => rng.random('fuzz') < p;

export type TablePolicy = 'random' | 'banker' | 'presser' | 'house';
export const TABLE_POLICIES: readonly TablePolicy[] = ['random', 'banker', 'presser', 'house'];

/** A legal action for the phase, under the policy; null when the match is over for this script. */
export function tableMove(state: TableState, rng: SeededRng, policy: TablePolicy, dealt: SeededRng, soloOnly: boolean): TableAction | null {
  const seat = state.seats[state.active];
  switch (state.phase) {
    case 'attract':
      return { type: 'NEW_MATCH', mode: soloOnly || chance(rng, 0.7) ? 'solo' : 'pass', seed: `fuzz-${rng.rollIndex('fuzz', 1e9)}`, names: chance(rng, 0.5) ? ['Ada', 'Bo'] : undefined };
    case 'turn':
      return { type: 'ROLL', dice: nextDice(dealt, state) };
    case 'decision': {
      const press: TableAction = { type: 'PRESS', dice: nextDice(dealt, state) };
      if (seat.isHouse || policy === 'house') return housePolicy(state) === 'PRESS' ? press : { type: 'BANK' };
      if (policy === 'banker') return { type: 'BANK' };
      if (policy === 'presser') return state.pressCount < 6 ? press : { type: 'BANK' };
      return chance(rng, 0.5) ? press : { type: 'BANK' };
    }
    case 'roundOver':
      return { type: 'NEXT_SEAT' };
    case 'matchOver':
      return null;
    case 'break':
      return state.beat === 'offer' ? { type: 'OFFER', signed: chance(rng, 0.5) } : null;
  }
}

/** Whether the reducer should take `action` on `state`, by the rules as written. */
export function tableLegal(state: TableState, action: TableAction): boolean {
  switch (action.type) {
    case 'NEW_MATCH':
    case 'ATTRACT': return true;
    case 'ROLL': return state.phase === 'turn';
    case 'BANK': return state.phase === 'decision';
    case 'PRESS': return state.phase === 'decision' && state.held !== null;
    case 'NEXT_SEAT': return state.phase === 'roundOver';
    case 'REMATCH': return state.phase === 'matchOver';
    case 'OFFER': return state.phase === 'break' && state.beat === 'offer';
  }
}

/** Any action at all, for the illegal-move check. */
export function anyTableAction(rng: SeededRng): TableAction {
  const types: TableAction['type'][] = ['ROLL', 'BANK', 'PRESS', 'NEXT_SEAT', 'REMATCH', 'OFFER'];
  const type = pick(rng, types);
  switch (type) {
    case 'ROLL':
    case 'PRESS': return { type, dice: dice(rng) };
    case 'OFFER': return { type, signed: chance(rng, 0.5) };
    default: return { type } as TableAction;
  }
}
