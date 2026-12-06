/**
 * Random play against the table's reducer, checking what must hold on every
 * state.
 *
 * The named tests beside this file each play one scripted hand. This one
 * plays hundreds of seeded matches through random legal moves (and random
 * illegal ones), and after every action checks the invariants the screens
 * rely on: no NaN anywhere, a purse that never falls, a stake on the ladder,
 * a board the log adds up to, an action the rules refuse leaving the state
 * object untouched, the same seed and script giving the same game twice. A
 * bug that only shows on the hand nobody scripted fails here first (the
 * second October 10, 2026 review).
 *
 * Every run is seeded, so a failure names its seed and the step it broke on;
 * paste them into `replay` at the bottom to see the whole game.
 *
 * Until December 5, 2026 the second half of this file played the battle the
 * same way. It left with the battle
 * (docs/handoff/2026-12-05-battle-retired.md).
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { createSeededRng } from '../../core/seeded-rng';
import {
  STAKE_LADDER,
  createTableState,
  dieRoles,
  housePolicy,
  outcomeLabel,
  tableReducer,
  type Dice,
  type TableAction,
  type TableState,
} from './table';
import { TABLE_POLICIES, anyTableAction, chance, tableLegal, tableMove, type TablePolicy } from './table-script';
import { evaluateRoll } from './dice';

// ---------------------------------------------------------------------------
// Shared checks
// ---------------------------------------------------------------------------

/** Every number reachable in `value` is finite; the path to the first that is not. */
function badNumber(value: unknown, path = 'state'): string | null {
  if (typeof value === 'number') return Number.isFinite(value) ? null : `${path} is ${value}`;
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) { const bad = badNumber(value[i], `${path}[${i}]`); if (bad) return bad; }
    return null;
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) { const bad = badNumber(v, `${path}.${k}`); if (bad) return bad; }
  }
  return null;
}

/** Words a template with a hole in it leaves behind. */
const HOLES = /\b(undefined|NaN|null|object Object)\b/;

const isCount = (n: number) => Number.isInteger(n) && n >= 0;

// ---------------------------------------------------------------------------
// The table
// ---------------------------------------------------------------------------

function checkTable(state: TableState, where: string) {
  const bad = badNumber(state);
  assert.equal(bad, null, `${where}: ${bad}`);
  assert.ok(['attract', 'turn', 'decision', 'roundOver', 'matchOver', 'break'].includes(state.phase), `${where}: phase ${state.phase}`);
  assert.equal(state.beat !== null, state.phase === 'break', `${where}: beat ${state.beat} in phase ${state.phase}`);
  for (const seat of state.seats) {
    assert.ok(isCount(seat.score), `${where}: score ${seat.score}`);
    assert.ok(seat.name.length > 0, `${where}: a seat with no name`);
  }
  assert.ok(isCount(state.wallet), `${where}: wallet ${state.wallet}`);
  assert.ok(isCount(state.highScore), `${where}: high score ${state.highScore}`);
  assert.ok(STAKE_LADDER.includes(state.stake), `${where}: stake ${state.stake} is off the ladder`);
  assert.ok(isCount(state.roundPoints) && isCount(state.pressCount) && isCount(state.rollNumber), `${where}: a count went negative or fractional`);
  assert.ok(state.round >= 1 && state.roundsPerSeat >= 1, `${where}: round ${state.round}`);
  if (state.suddenDeath) assert.ok(state.round > state.roundsPerSeat, `${where}: sudden death in round ${state.round} of ${state.roundsPerSeat}`);
  if (state.phase === 'decision') {
    assert.ok(state.held && (state.held.type === 'trips' || state.held.type === 'point'), `${where}: a decision holding ${state.held?.type}`);
    assert.ok(state.roundPoints > 0, `${where}: a decision over ${state.roundPoints} points`);
  }
  if (state.phase === 'matchOver') assert.ok(state.winner === 0 || state.winner === 1, `${where}: the count ended on ${state.winner}`);
  if (state.phase === 'turn' || state.phase === 'decision') assert.equal(state.winner, null, `${where}: a winner mid-match`);
  // Every point on the board was logged for the seat that scored it.
  for (const seat of [0, 1] as const) {
    const logged = state.log.filter((row) => row.seat === seat).reduce((n, row) => n + row.points, 0);
    assert.equal(logged, state.seats[seat].score, `${where}: seat ${seat} shows ${state.seats[seat].score} but the log adds to ${logged}`);
  }
  assert.ok(state.log.length <= 2 * state.round, `${where}: ${state.log.length} rounds logged by round ${state.round}`);
  for (const row of state.log) {
    assert.ok(isCount(row.points) && STAKE_LADDER.includes(row.stake), `${where}: a log row with ${row.points} points at stake ${row.stake}`);
    if (row.event === 'bust') assert.equal(row.points, 0, `${where}: a bust that paid ${row.points}`);
  }
  // The house's choice exists on every state, even the ones it never decides on.
  assert.ok(['PRESS', 'BANK'].includes(housePolicy(state)), `${where}: the house policy returned nothing`);
}

interface TableRun { final: TableState; steps: number; matches: number; offers: number }

function playTable(seed: string, policy: TablePolicy, limit = 600, soloOnly = false): TableRun {
  const rng = createSeededRng(`fuzz:${seed}`);
  const dealt = createSeededRng(seed);
  let state = createTableState(seed, { wallet: rng.rollIndex('fuzz', 30) });
  let prev = state;
  let matches = 0;
  let offers = 0;
  checkTable(state, `${seed} before play`);
  for (let step = 0; step < limit; step++) {
    const where = `${seed} (${policy}) step ${step}`;
    // An action the rules refuse must leave the state object itself untouched.
    if (chance(rng, 0.3)) {
      const stray = anyTableAction(rng);
      if (!tableLegal(state, stray)) assert.equal(tableReducer(state, stray), state, `${where}: ${stray.type} in ${state.phase}/${state.beat} changed the state`);
    }
    const action = state.phase === 'matchOver'
      ? (matches < 2 ? { type: 'REMATCH' } as TableAction : null)
      : state.phase === 'break' && state.beat === 'ad'
        ? { type: 'NEW_MATCH', mode: state.mode, seed: `${seed}-m${matches}`, names: [state.seats[0].name, state.seats[1].name] } as TableAction
        : tableMove(state, rng, policy, dealt, soloOnly);
    if (!action) return { final: state, steps: step, matches, offers };
    assert.ok(tableLegal(state, action), `${where}: the script chose ${action.type} in ${state.phase}`);
    const next = tableReducer(state, action);
    assert.notEqual(next, state, `${where}: ${action.type} in ${state.phase} did nothing`);
    checkTable(next, where);
    if (action.type === 'NEW_MATCH') matches++;
    if (next.phase === 'break' && next.beat === 'offer' && !(prev.phase === 'break' && prev.beat === 'offer')) offers++;
    // What a step may not do.
    assert.ok(next.wallet >= state.wallet, `${where}: the purse went from ${state.wallet} to ${next.wallet}`);
    assert.ok(next.highScore >= state.highScore, `${where}: the high score fell`);
    if (action.type !== 'NEW_MATCH' && action.type !== 'ATTRACT') {
      assert.ok(next.rollNumber >= state.rollNumber, `${where}: the roll number went back`);
      assert.ok(next.log.length >= state.log.length, `${where}: the log shrank`);
    }
    if (next.phase === 'matchOver' && state.phase !== 'matchOver') {
      const winner = next.winner as 0 | 1;
      const deposit = next.seats[winner].isHouse ? 0 : next.seats[winner].score;
      assert.equal(next.wallet, state.wallet + deposit, `${where}: the count paid ${next.wallet - state.wallet}, not ${deposit}`);
      assert.ok(next.seats[winner].score > next.seats[winner === 0 ? 1 : 0].score, `${where}: the winner is behind`);
    }
    prev = state;
    state = next;
  }
  return { final: state, steps: limit, matches, offers };
}

test('fuzz: the table holds its invariants through random play, every policy', () => {
  const policies = TABLE_POLICIES;
  let finished = 0;
  let offers = 0;
  for (let i = 0; i < 400; i++) {
    const run = playTable(`table-${i}`, policies[i % policies.length]);
    if (run.final.phase === 'matchOver') finished++;
    offers += run.offers;
    // A match that is still going at the step limit is in sudden death (tie after tie), nothing else.
    if (run.steps >= 600) assert.ok(run.final.suddenDeath, `table-${i} ran out of steps outside sudden death, in ${run.final.phase}`);
  }
  assert.ok(finished >= 390, `${finished} of 400 scripts reached the count`);
  assert.ok(offers > 0, 'no script ever reached the company\'s offer (press to the top and bust)');
});

test('fuzz: the table plays the same game twice from one seed', () => {
  for (let i = 0; i < 40; i++) {
    const a = playTable(`replay-${i}`, 'random');
    const b = playTable(`replay-${i}`, 'random');
    assert.deepEqual(b.final, a.final, `replay-${i} differed on the second run`);
  }
});

test('fuzz: every dice triple has one label and one set of roles', () => {
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let c = 1; c <= 6; c++) {
    const d = [a, b, c] as Dice;
    const label = outcomeLabel(d);
    assert.ok(label.length > 0 && !HOLES.test(label), `${d.join('-')} labels as ${label}`);
    const roles = dieRoles(d);
    const outcome = evaluateRoll({ dice: d, rollNumber: 0, timestamp: 0 });
    if (outcome.type === 'point') {
      assert.equal(roles.filter((r) => r === 'point').length, 1, `${d.join('-')}: ${roles.join(',')}`);
      assert.equal(roles.filter((r) => r === 'pair').length, 2, `${d.join('-')}: ${roles.join(',')}`);
    } else {
      assert.ok(roles.every((r) => r === outcome.type), `${d.join('-')}: ${roles.join(',')} for ${outcome.type}`);
    }
  }
});

/**
 * To replay a failing seed by hand: `replay('table-17', 'presser')` prints
 * every step. Kept out of the suite; call it from a scratch script.
 */
export function replay(seed: string, policy: TablePolicy): string[] {
  const rng = createSeededRng(`fuzz:${seed}`);
  const dealt = createSeededRng(seed);
  let state = createTableState(seed, { wallet: rng.rollIndex('fuzz', 30) });
  const lines: string[] = [];
  for (let step = 0; step < 600; step++) {
    const action = state.phase === 'matchOver' || state.phase === 'break' ? null : tableMove(state, rng, policy, dealt, false);
    if (!action) break;
    state = tableReducer(state, action);
    lines.push(`${step} ${action.type} -> ${state.phase} ${state.seats[0].score} to ${state.seats[1].score} at ${state.stake}`);
  }
  return lines;
}
