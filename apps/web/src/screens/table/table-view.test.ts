/**
 * The table's headline and feed after a 4-5-6, driven through the engine's
 * reducer: an opening one pays 10 and reads as it always did, a pressed one
 * prints what the engine paid at the raised bill (cloud task 29).
 *
 * NEVER DIE GUY
 */
import test from 'node:test';
import assert from 'node:assert/strict';

// The engine's source, not its build: CI runs the web tests before the engine is built.
import { createTableState, tableReducer, type Dice, type TableAction, type TableState } from '../../../../../packages/ai-engine/src/games/ceelo/table.ts';
import { headline, nextLabel, roundEntry, roundsLeft } from './table-view.ts';

function play(actions: TableAction[], mode: 'solo' | 'pass' = 'solo'): TableState {
  const start = tableReducer(createTableState('view'), { type: 'NEW_MATCH', mode, seed: 'view' });
  return actions.reduce(tableReducer, start);
}

const roll = (dice: Dice): TableAction => ({ type: 'ROLL', dice });
const press = (dice: Dice): TableAction => ({ type: 'PRESS', dice });
const NEXT: TableAction = { type: 'NEXT_SEAT' };

test('an opening 4-5-6 pays 10 and reads as it always did', () => {
  const state = play([roll([6, 4, 5])]);
  assert.equal(state.roundPoints, 10);
  assert.deepEqual(headline(state), { title: '4-5-6. You bank 10.', sub: 'The bones did it on their own.' });
  const entry = roundEntry(state);
  assert.equal(entry?.text, 'You roll 4-5-6, +10');
  assert.equal(entry?.detail, 'Round 1 · You 10');
  assert.equal(entry?.tone, 'gold');
});

test('a 4-5-6 pressed over the first score pays 10 in 2s and says the bills went up', () => {
  const state = play([roll([2, 2, 3]), press([4, 5, 6])]);
  assert.equal(state.stake, 2);
  assert.equal(state.roundPoints, 20);
  assert.deepEqual(headline(state), { title: 'Pressed to 4-5-6. You bank 20.', sub: 'Bills are 2s. The bones did the rest.' });
  const entry = roundEntry(state);
  assert.equal(entry?.text, 'You press to 4-5-6, +20');
  assert.equal(entry?.detail, 'Round 1 · 1 press · You 20');
});

test('a 4-5-6 pressed a rung higher pays 10 in 5s', () => {
  const state = play([roll([2, 2, 3]), press([4, 4, 5]), press([4, 5, 6])]);
  assert.equal(state.stake, 5);
  assert.equal(state.roundPoints, 50);
  assert.deepEqual(headline(state), { title: 'Pressed to 4-5-6. You bank 50.', sub: 'Bills are 5s. The bones did the rest.' });
  assert.equal(roundEntry(state)?.text, 'You press to 4-5-6, +50');
  assert.equal(roundEntry(state)?.detail, 'Round 1 · 2 presses · You 50');
});

test('at the top of the ladder a pressed 4-5-6 stays at 10s', () => {
  const state = play([roll([2, 2, 1]), press([2, 2, 3]), press([2, 2, 4]), press([2, 2, 5]), press([4, 5, 6])]);
  assert.equal(state.stake, 10);
  assert.equal(state.roundPoints, 100);
  assert.deepEqual(headline(state), { title: 'Pressed to 4-5-6. You bank 100.', sub: 'Bills are 10s. The bones did the rest.' });
  assert.equal(roundEntry(state)?.text, 'You press to 4-5-6, +100');
});

test('a free reroll on a press still counts the 4-5-6 after it as pressed', () => {
  const state = play([roll([2, 2, 3]), press([1, 3, 5]), press([4, 5, 6])]);
  assert.equal(state.roundPoints, 20);
  assert.equal(headline(state).title, 'Pressed to 4-5-6. You bank 20.');
  assert.equal(roundEntry(state)?.detail, 'Round 1 · 2 presses · You 20');
});

test('the house and a named player take the verb for a third person', () => {
  const house = play([roll([1, 2, 3]), NEXT, roll([3, 3, 1]), press([4, 5, 6])]);
  assert.equal(house.seats[house.active].isHouse, true);
  assert.deepEqual(headline(house), { title: 'Pressed to 4-5-6. House banks 20.', sub: 'Bills are 2s. The bones did the rest.' });
  assert.equal(roundEntry(house)?.text, 'House presses to 4-5-6, +20');

  const opening = play([roll([1, 2, 3]), NEXT, roll([5, 6, 4])]);
  assert.equal(headline(opening).title, '4-5-6. House banks 10.');
  assert.equal(roundEntry(opening)?.text, 'House rolls 4-5-6, +10');

  const named = play([roll([2, 2, 3]), press([4, 5, 6])], 'pass');
  assert.equal(headline(named).title, 'Pressed to 4-5-6. Player 1 banks 20.');
  assert.equal(roundEntry(named)?.text, 'Player 1 presses to 4-5-6, +20');
});

test('banks and busts read as before', () => {
  const banked = play([roll([2, 2, 3]), press([4, 4, 5]), { type: 'BANK' }]);
  assert.deepEqual(headline(banked), { title: 'You bank 10.', sub: 'After 1 press.' });
  assert.equal(roundEntry(banked)?.text, 'You bank +10');

  const bust = play([roll([2, 2, 3]), press([1, 2, 3])]);
  assert.deepEqual(headline(bust), { title: 'You bust.', sub: 'Pressed and lost it all.' });
  assert.equal(roundEntry(bust)?.text, 'You bust');
});

// Rounds left counts the round being played, for both seats (TS2, October 17, 2026).
test('rounds left reads 5 for both seats in round 1', () => {
  const first = play([], 'pass');
  assert.equal(first.round, 1);
  assert.equal(first.active, 0);
  assert.equal(roundsLeft(first), 5);
  const second = play([roll([1, 2, 3]), NEXT], 'pass');
  assert.equal(second.active, 1);
  assert.equal(roundsLeft(second), 5);
});

test('rounds left reads 1 for both seats in round 5, never 0', () => {
  // Four rounds of nothing from both seats, then the fifth.
  const bustBoth: TableAction[] = [roll([1, 2, 3]), NEXT, roll([1, 2, 3]), NEXT];
  const fifthFirst = play([...bustBoth, ...bustBoth, ...bustBoth, ...bustBoth], 'pass');
  assert.equal(fifthFirst.round, 5);
  assert.equal(fifthFirst.active, 0);
  assert.equal(roundsLeft(fifthFirst), 1);
  const fifthSecond = play([...bustBoth, ...bustBoth, ...bustBoth, ...bustBoth, roll([1, 2, 3]), NEXT], 'pass');
  assert.equal(fifthSecond.round, 5);
  assert.equal(fifthSecond.active, 1);
  assert.equal(roundsLeft(fifthSecond), 1);
  // The middle of the match counts down one per round.
  const third = play([...bustBoth, ...bustBoth], 'pass');
  assert.equal(third.round, 3);
  assert.equal(roundsLeft(third), 3);
});

// G8 of the October 17 review: the doubling is right only because this line is
// reached at stake 1 on a ladder of 1, 2, 5, 10; the engine's nextStake cannot be
// imported here at runtime (see the module's import note), so the test holds the fact.
test('the first score names the next rung of the ladder', () => {
  const state = play([roll([2, 2, 3])]);
  assert.equal(state.stake, 1);
  assert.equal(state.phase, 'decision');
  assert.match(headline(state).sub ?? '', /the bills become 2s\./);
});

test('Next after a level last round reads Sudden death, not Result (G5)', () => {
  const base = play([]);
  const level: TableState = { ...base, phase: 'roundOver', active: 1, round: base.roundsPerSeat, seats: [{ ...base.seats[0], score: 9 }, { ...base.seats[1], score: 9 }] };
  assert.equal(nextLabel(level), 'Sudden death');
  const ahead: TableState = { ...level, seats: [{ ...base.seats[0], score: 9 }, { ...base.seats[1], score: 12 }] };
  assert.equal(nextLabel(ahead), 'Result');
  const midMatch: TableState = { ...level, round: 2 };
  assert.equal(nextLabel(midMatch), 'Next');
});
