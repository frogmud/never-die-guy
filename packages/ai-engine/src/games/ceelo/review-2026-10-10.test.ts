/**
 * QA cases from the October 10, 2026 logic review (`docs/handoff/2026-10-10-logic-review.md`).
 *
 * Each `todo` test reproduces a finding and asserts the behaviour the review
 * recommends. Node reports a todo test's failure without failing the run, so
 * the suite stays green until a fix lands; when one does, drop the `todo`
 * option on its test so the case guards the fix from then on.
 *
 * The table's finding (T1) is what is left here. The review's B findings were
 * the battle's, and their cases left with it on December 5, 2026
 * (docs/handoff/2026-12-05-battle-retired.md).
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { evaluateRoll } from './dice';
import { createTableState, housePolicy, tableReducer, type Dice, type TableState } from './table';

// T1, fixed October 10, 2026: `housePolicy` asks whether banking loses the match before it banks trips.
test('the house presses trips in the final round when banking would still lose', () => {
  let s: TableState = tableReducer(createTableState('t'), { type: 'NEW_MATCH', mode: 'solo', seed: 't' });
  // Final round, the house second to throw, 20 behind: banking trips (8) loses for certain.
  s = {
    ...s,
    round: s.roundsPerSeat,
    active: 1,
    phase: 'decision',
    seats: [{ ...s.seats[0], score: 30 }, { ...s.seats[1], score: 10 }],
    held: { type: 'trips', value: 2, roll: { dice: [2, 2, 2], timestamp: 0, rollNumber: 0 } },
    roundPoints: 8,
  };
  assert.equal(housePolicy(s), 'PRESS');
});

test('the house still banks trips when banking does not lose the match', () => {
  let s: TableState = tableReducer(createTableState('t2'), { type: 'NEW_MATCH', mode: 'solo', seed: 't2' });
  s = {
    ...s,
    round: 2,
    active: 1,
    phase: 'decision',
    held: { type: 'trips', value: 2, roll: { dice: [2, 2, 2], timestamp: 0, rollNumber: 0 } },
    roundPoints: 8,
  };
  assert.equal(housePolicy(s), 'BANK');
  const dice: Dice = [2, 2, 2];
  assert.equal(evaluateRoll({ dice, rollNumber: 0, timestamp: 0 }).type, 'trips');
});
