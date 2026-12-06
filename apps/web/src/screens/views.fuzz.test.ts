/**
 * The screen's pure words on every state a random game reaches.
 *
 * The engine's fuzz test (`packages/ai-engine/.../fuzz.test.ts`) plays
 * thousands of seeded games and checks the reducers. This one plays the same
 * way and runs every pure view helper the table calls on each state: its
 * headline and its feed line. Each must answer without throwing and without a
 * hole in its sentence (`undefined`, `NaN`, `null`). A helper that reads a
 * field the reducer leaves empty on some beat fails here on the first seed
 * that reaches it (the second October 10, 2026 review).
 *
 * The battle's half, its piece cards, lane names and faces, the cast's
 * moments and lines and the bills, went when the battle left Play on December
 * 5, 2026. Those helpers keep their own tests until their files are deleted.
 *
 * Pure and type-only on the engine's package, like the helpers themselves:
 * the engine is imported from its source, so this runs under node before
 * anything is built, as CI runs `test:web`.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { createSeededRng, type SeededRng } from '../../../../packages/ai-engine/src/core/seeded-rng.ts';
import {
  createTableState,
  housePolicy,
  nextDice as nextTableDice,
  tableReducer,
  type TableAction,
  type TableState,
} from '../../../../packages/ai-engine/src/games/ceelo/table.ts';
import { headline as tableHeadline, roundEntry } from './table/table-view.ts';

/** Words a template with a hole in it leaves behind. */
const HOLES = /\b(undefined|NaN|null|object Object)\b/;
const whole = (text: string, where: string) => assert.ok(!HOLES.test(text), `${where}: "${text}"`);

const chance = (rng: SeededRng, p: number) => rng.random('fuzz') < p;

// ---------------------------------------------------------------------------
// The table's words
// ---------------------------------------------------------------------------

function tableMove(state: TableState, rng: SeededRng, dealt: SeededRng, matches: number): TableAction | null {
  switch (state.phase) {
    case 'attract': return { type: 'NEW_MATCH', mode: chance(rng, 0.6) ? 'solo' : 'pass', seed: `${state.seed}-${matches}`, names: chance(rng, 0.5) ? ['Ada', 'Bo'] : undefined };
    case 'turn': return { type: 'ROLL', dice: nextTableDice(dealt, state) };
    case 'decision': {
      const press: TableAction = { type: 'PRESS', dice: nextTableDice(dealt, state) };
      if (state.seats[state.active].isHouse) return housePolicy(state) === 'PRESS' ? press : { type: 'BANK' };
      return chance(rng, 0.5) ? press : { type: 'BANK' };
    }
    case 'roundOver': return { type: 'NEXT_SEAT' };
    case 'matchOver': return matches < 2 ? { type: 'REMATCH' } : null;
    case 'break': return state.beat === 'offer' ? { type: 'OFFER', signed: chance(rng, 0.5) } : { type: 'NEW_MATCH', mode: state.mode, seed: `${state.seed}-${matches}`, names: [state.seats[0].name, state.seats[1].name] };
  }
}

function checkTableWords(state: TableState, where: string) {
  const { title, sub } = tableHeadline(state);
  whole(title, `${where} title`);
  whole(sub, `${where} sub`);
  if (state.phase === 'turn' || state.phase === 'decision' || state.phase === 'roundOver') {
    assert.ok(title.length > 0, `${where}: no headline on ${state.phase}`);
    assert.ok(/[.!?]$/.test(title), `${where}: the headline "${title}" has no full stop`);
  }
  if (state.phase === 'decision' && state.held && state.held.type !== 'no_point') {
    const held = state.held.type === 'trips' ? `trips ${state.held.value}` : state.held.type === 'point' ? `point ${state.held.value}` : '';
    assert.ok(title.toLowerCase().includes(held) || /Free reroll/.test(title), `${where}: the decision's headline "${title}" does not name the ${held} held`);
  }
  if (state.phase === 'roundOver' && state.lastEvent === 'bank') assert.ok(title.includes(String(state.roundPoints)), `${where}: "${title}" does not say the ${state.roundPoints} banked`);
  const entry = roundEntry(state);
  assert.equal(entry === null, state.log.length === 0, `${where}: a round line with ${state.log.length} rounds logged`);
  if (entry) {
    whole(entry.text, `${where} feed`);
    const detail = entry.detail ?? '';
    whole(detail, `${where} feed detail`);
    const last = state.log[state.log.length - 1];
    assert.ok(detail.includes(`Round ${last.round}`), `${where}: "${detail}" names no round`);
    assert.ok(entry.text.startsWith(state.seats[last.seat].name), `${where}: "${entry.text}" does not open with the seat's name`);
    if (last.event !== 'bust') assert.ok(entry.text.includes(`+${last.points}`), `${where}: "${entry.text}" misses +${last.points}`);
    assert.equal(entry.id, `round-${state.seed}-${state.log.length}`, `${where}: the feed id changed shape`);
  }
}

test('the table\'s headline and feed line answer on every state of a random game', () => {
  let states = 0;
  for (let i = 0; i < 300; i++) {
    const seed = `words-table-${i}`;
    const rng = createSeededRng(`fuzz:${seed}`);
    const dealt = createSeededRng(seed);
    let state = createTableState(seed, { wallet: rng.rollIndex('fuzz', 20) });
    let matches = 0;
    checkTableWords(state, `${seed} before play`);
    for (let step = 0; step < 400; step++) {
      const action = tableMove(state, rng, dealt, matches);
      if (!action) break;
      if (action.type === 'NEW_MATCH') matches++;
      state = tableReducer(state, action);
      checkTableWords(state, `${seed} step ${step} (${action.type} to ${state.phase})`);
      states++;
    }
  }
  assert.ok(states > 20000, `only ${states} states were checked`);
});
