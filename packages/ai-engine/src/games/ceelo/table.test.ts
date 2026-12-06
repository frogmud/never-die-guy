import test from 'node:test';
import assert from 'node:assert/strict';

import { createSeededRng } from '../../core/seeded-rng';
import {
  JACKPOT_POINTS,
  ROUNDS_PER_SEAT,
  TABLE_RULES,
  TRIPS_POINTS,
  carryOf,
  createTableState,
  depositFor,
  dieRoles,
  housePolicy,
  nextDice,
  nextStake,
  outcomeLabel,
  stakeFor,
  tableReducer,
  type Dice,
  type TableState,
} from './table';

const P1_TO_5: Dice = [2, 2, 5]; // point 5
const P2: Dice = [3, 3, 2]; // point 2
const P4: Dice = [1, 1, 4]; // point 4
const P6: Dice = [5, 5, 6]; // point 6
const TRIPS: Dice = [4, 4, 4];
const JACKPOT: Dice = [6, 4, 5];
const BUST: Dice = [3, 1, 2];
const NOTHING: Dice = [1, 4, 6];

function start(mode: 'solo' | 'pass' = 'solo'): TableState {
  return tableReducer(createTableState('t'), { type: 'NEW_MATCH', mode, seed: 't' });
}

function run(state: TableState, ...actions: Parameters<typeof tableReducer>[1][]): TableState {
  return actions.reduce(tableReducer, state);
}

test('the card is four lines and opens with the press', () => {
  assert.equal(TABLE_RULES.length, 4);
  assert.match(TABLE_RULES[0], /^After you score, Bank or Press\./);
});

test('a new match starts on seat 0 in the turn phase with clean scores', () => {
  const s = start();
  assert.equal(s.phase, 'turn');
  assert.equal(s.active, 0);
  assert.equal(s.round, 1);
  assert.deepEqual(s.seats.map((x) => x.score), [0, 0]);
  assert.equal(s.seats[1].isHouse, true);
});

test('the house seat can carry a dealer name and stays the house', () => {
  const s = tableReducer(createTableState(), { type: 'NEW_MATCH', mode: 'solo', seed: 'x', houseName: 'Mr. Bones' });
  assert.deepEqual(s.seats.map((x) => [x.name, x.isHouse]), [['You', false], ['Mr. Bones', true]]);
});

test('pass-and-play seats two humans with the given names', () => {
  const s = tableReducer(createTableState(), { type: 'NEW_MATCH', mode: 'pass', names: ['KEV', 'KEITH'], seed: 'x' });
  assert.deepEqual(s.seats.map((x) => [x.name, x.isHouse]), [['KEV', false], ['KEITH', false]]);
});

test('4-5-6 banks ten and ends the round on its own', () => {
  const s = run(start(), { type: 'ROLL', dice: JACKPOT });
  assert.equal(s.phase, 'roundOver');
  assert.equal(s.lastEvent, 'win');
  assert.equal(s.seats[0].score, JACKPOT_POINTS);
});

test('1-2-3 ends the round with nothing', () => {
  const s = run(start(), { type: 'ROLL', dice: BUST });
  assert.equal(s.phase, 'roundOver');
  assert.equal(s.lastEvent, 'bust');
  assert.equal(s.seats[0].score, 0);
});

test('no pair stays in the turn and asks for another roll', () => {
  const s = run(start(), { type: 'ROLL', dice: NOTHING });
  assert.equal(s.phase, 'turn');
  assert.equal(s.lastEvent, 'nothing');
  assert.equal(s.rollNumber, 1);
});

test('a point moves to the decision holding its value', () => {
  const s = run(start(), { type: 'ROLL', dice: P2 });
  assert.equal(s.phase, 'decision');
  assert.equal(s.roundPoints, 2);
  assert.equal(s.held?.type, 'point');
});

test('trips are worth eight', () => {
  const s = run(start(), { type: 'ROLL', dice: TRIPS }, { type: 'BANK' });
  assert.equal(s.seats[0].score, TRIPS_POINTS);
});

test('bank keeps the points', () => {
  const s = run(start(), { type: 'ROLL', dice: P2 }, { type: 'BANK' });
  assert.equal(s.phase, 'roundOver');
  assert.equal(s.lastEvent, 'bank');
  assert.equal(s.seats[0].score, 2);
});

test('a press that improves keeps the decision open and raises the bill', () => {
  const s = run(start(), { type: 'ROLL', dice: P2 }, { type: 'PRESS', dice: P1_TO_5 });
  assert.equal(s.phase, 'decision');
  assert.equal(s.lastEvent, 'improve');
  assert.equal(s.stake, 2);
  assert.equal(s.roundPoints, 10);
  assert.equal(s.pressCount, 1);
});

test('the stake climbs the ladder with each press that stands, and caps', () => {
  assert.deepEqual([0, 1, 2, 3, 9].map(stakeFor), [1, 2, 5, 10, 10]);
  assert.equal(nextStake(1), 2);
  assert.equal(nextStake(5), 10);
  assert.equal(nextStake(10), 10);
  let s = run(start(), { type: 'ROLL', dice: P2 });
  assert.equal(s.stake, 1);
  s = run(s, { type: 'PRESS', dice: P4 });
  assert.equal(s.stake, 2);
  assert.equal(s.roundPoints, 8);
  s = run(s, { type: 'PRESS', dice: P1_TO_5 });
  assert.equal(s.stake, 5);
  assert.equal(s.roundPoints, 25);
  s = run(s, { type: 'PRESS', dice: P6 });
  assert.equal(s.stake, 10);
  assert.equal(s.roundPoints, 60);
  const banked = run(s, { type: 'BANK' });
  assert.equal(banked.seats[0].score, 60);
  assert.equal(banked.log[0].stake, 10);
});

test('a no-pair press does not raise the bill, and a new round starts at ones', () => {
  let s = run(start(), { type: 'ROLL', dice: P4 }, { type: 'PRESS', dice: NOTHING });
  assert.equal(s.stake, 1);
  assert.equal(s.roundPoints, 4);
  s = run(s, { type: 'PRESS', dice: P6 }, { type: 'BANK' }, { type: 'NEXT_SEAT' });
  assert.equal(s.stake, 1);
  assert.equal(s.roundPoints, 0);
});

test('a press to a lower point busts the round', () => {
  const s = run(start(), { type: 'ROLL', dice: P1_TO_5 }, { type: 'PRESS', dice: P2 });
  assert.equal(s.phase, 'roundOver');
  assert.equal(s.lastEvent, 'bust');
  assert.equal(s.seats[0].score, 0);
});

test('a press to an equal point busts the round', () => {
  const s = run(start(), { type: 'ROLL', dice: P4 }, { type: 'PRESS', dice: [2, 2, 4] });
  assert.equal(s.lastEvent, 'bust');
  assert.equal(s.seats[0].score, 0);
});

test('a press from a point to trips improves', () => {
  const s = run(start(), { type: 'ROLL', dice: P6 }, { type: 'PRESS', dice: TRIPS });
  assert.equal(s.lastEvent, 'improve');
  assert.equal(s.roundPoints, TRIPS_POINTS * 2);
});

test('no pair on a press is a free reroll that keeps the held roll', () => {
  const s = run(start(), { type: 'ROLL', dice: P4 }, { type: 'PRESS', dice: NOTHING });
  assert.equal(s.phase, 'decision');
  assert.equal(s.lastEvent, 'nothing');
  assert.equal(s.roundPoints, 4);
  assert.equal(s.held?.type, 'point');
});

test('4-5-6 on a press banks ten at the next bill; 1-2-3 on a press busts', () => {
  const win = run(start(), { type: 'ROLL', dice: P2 }, { type: 'PRESS', dice: JACKPOT });
  assert.equal(win.seats[0].score, JACKPOT_POINTS * 2);
  assert.equal(win.lastEvent, 'win');
  assert.equal(win.log[0].stake, 2);
  const lose = run(start(), { type: 'ROLL', dice: P2 }, { type: 'PRESS', dice: BUST });
  assert.equal(lose.seats[0].score, 0);
  assert.equal(lose.lastEvent, 'bust');
});

test('4-5-6 on a press at the top bill pays ten times ten', () => {
  const s = run(
    start(),
    { type: 'ROLL', dice: P2 },
    { type: 'PRESS', dice: P4 },
    { type: 'PRESS', dice: P1_TO_5 },
    { type: 'PRESS', dice: P6 },
    { type: 'PRESS', dice: JACKPOT },
  );
  assert.equal(s.seats[0].score, JACKPOT_POINTS * 10);
  assert.equal(s.log[0].stake, 10);
});

test('actions out of phase are ignored', () => {
  const s = start();
  assert.equal(tableReducer(s, { type: 'BANK' }), s);
  assert.equal(tableReducer(s, { type: 'PRESS', dice: P2 }), s);
  assert.equal(tableReducer(s, { type: 'NEXT_SEAT' }), s);
});

test('seats alternate and the round advances after seat 1', () => {
  let s = run(start(), { type: 'ROLL', dice: P2 }, { type: 'BANK' }, { type: 'NEXT_SEAT' });
  assert.equal(s.active, 1);
  assert.equal(s.round, 1);
  assert.equal(s.phase, 'turn');
  assert.equal(s.dice, null);
  s = run(s, { type: 'ROLL', dice: P4 }, { type: 'BANK' }, { type: 'NEXT_SEAT' });
  assert.equal(s.active, 0);
  assert.equal(s.round, 2);
});

function playRounds(state: TableState, seat0: Dice, seat1: Dice, rounds: number): TableState {
  let s = state;
  for (let i = 0; i < rounds; i++) {
    s = run(s, { type: 'ROLL', dice: seat0 }, { type: 'BANK' }, { type: 'NEXT_SEAT' });
    s = run(s, { type: 'ROLL', dice: seat1 }, { type: 'BANK' }, { type: 'NEXT_SEAT' });
  }
  return s;
}

test('the match ends after five rounds each with the higher total winning', () => {
  const s = playRounds(start(), P6, P2, ROUNDS_PER_SEAT);
  assert.equal(s.phase, 'matchOver');
  assert.equal(s.winner, 0);
  assert.deepEqual(s.seats.map((x) => x.score), [30, 10]);
  assert.equal(s.log.length, ROUNDS_PER_SEAT * 2);
});

test('a tie after five rounds goes to sudden death until someone leads', () => {
  let s = playRounds(start(), P4, P4, ROUNDS_PER_SEAT);
  assert.equal(s.phase, 'turn');
  assert.equal(s.suddenDeath, true);
  assert.equal(s.round, ROUNDS_PER_SEAT + 1);
  s = playRounds(s, P4, P4, 1);
  assert.equal(s.phase, 'turn');
  s = playRounds(s, P6, P2, 1);
  assert.equal(s.phase, 'matchOver');
  assert.equal(s.winner, 0);
});

test('the session high score is the best human total and never falls', () => {
  let s = playRounds(start(), P6, P2, ROUNDS_PER_SEAT);
  assert.equal(s.highScore, 30);
  s = tableReducer(s, { type: 'NEW_MATCH', mode: 'solo', seed: 'again' });
  assert.equal(s.highScore, 30);
  s = playRounds(s, P2, P6, ROUNDS_PER_SEAT);
  assert.equal(s.winner, 1);
  assert.equal(s.highScore, 30);
  const back = tableReducer(s, { type: 'ATTRACT' });
  assert.equal(back.phase, 'attract');
  assert.equal(back.highScore, 30);
});

test('the carry is what outlives a match', () => {
  const fresh = createTableState('c', { highScore: 12 });
  assert.equal(fresh.phase, 'attract');
  assert.equal(fresh.highScore, 12);
  assert.deepEqual(carryOf(fresh), { highScore: 12, wallet: 0 });
  const played = playRounds(tableReducer(fresh, { type: 'NEW_MATCH', mode: 'solo', seed: 'c' }), P2, P6, ROUNDS_PER_SEAT);
  assert.equal(played.highScore, 12);
});

test('the house banks trips and high points, presses low points', () => {
  const house = run(start(), { type: 'ROLL', dice: P2 }, { type: 'BANK' }, { type: 'NEXT_SEAT' });
  assert.equal(housePolicy(run(house, { type: 'ROLL', dice: TRIPS })), 'BANK');
  assert.equal(housePolicy(run(house, { type: 'ROLL', dice: P6 })), 'BANK');
  assert.equal(housePolicy(run(house, { type: 'ROLL', dice: P4 })), 'BANK');
  assert.equal(housePolicy(run(house, { type: 'ROLL', dice: P2 })), 'PRESS');
});

test('in the final round the house presses when banking would still lose', () => {
  let s = playRounds(start(), P6, P2, ROUNDS_PER_SEAT - 1);
  s = run(s, { type: 'ROLL', dice: P6 }, { type: 'BANK' }, { type: 'NEXT_SEAT' });
  // Human 30, house 8 + a point 6 = 14. Banking loses, so press.
  assert.equal(housePolicy(run(s, { type: 'ROLL', dice: P6 })), 'PRESS');
});

test('in the final round the house banks when banking already wins', () => {
  let s = playRounds(start(), P2, P6, ROUNDS_PER_SEAT - 1);
  s = run(s, { type: 'ROLL', dice: P2 }, { type: 'BANK' }, { type: 'NEXT_SEAT' });
  // Human 10, house 24 + a point 2 = 26. A low point, but banking takes the match.
  assert.equal(housePolicy(run(s, { type: 'ROLL', dice: P2 })), 'BANK');
});

test('nextDice is deterministic for a seed and advances with the roll number', () => {
  const a = createSeededRng('same');
  const b = createSeededRng('same');
  const s = start();
  const first = nextDice(a, s);
  assert.deepEqual(first, nextDice(b, s));
  const later = nextDice(a, { ...s, rollNumber: 1 });
  assert.notDeepEqual(first, later);
  for (const d of [...first, ...later]) assert.ok(d >= 1 && d <= 6);
});

test('outcomeLabel names every outcome', () => {
  assert.equal(outcomeLabel(JACKPOT), '4-5-6');
  assert.equal(outcomeLabel(BUST), '1-2-3');
  assert.equal(outcomeLabel(TRIPS), 'Trips 4');
  assert.equal(outcomeLabel(P4), 'Point 4');
  assert.equal(outcomeLabel(NOTHING), 'No pair');
});

test('dieRoles lights the odd die of a pair plus one and gives the rest of a roll one role', () => {
  assert.deepEqual(dieRoles([2, 2, 5]), ['pair', 'pair', 'point']);
  assert.deepEqual(dieRoles([3, 1, 3]), ['pair', 'point', 'pair']);
  assert.deepEqual(dieRoles([6, 5, 5]), ['point', 'pair', 'pair']);
  assert.deepEqual(dieRoles(JACKPOT), ['instant_win', 'instant_win', 'instant_win']);
  assert.deepEqual(dieRoles(BUST), ['instant_loss', 'instant_loss', 'instant_loss']);
  assert.deepEqual(dieRoles(TRIPS), ['trips', 'trips', 'trips']);
  assert.deepEqual(dieRoles(NOTHING), ['no_point', 'no_point', 'no_point']);
});

test('dieRoles agrees with the scoring on every roll of three dice', () => {
  const faces = [1, 2, 3, 4, 5, 6] as const;
  for (const a of faces) for (const b of faces) for (const c of faces) {
    const dice: Dice = [a, b, c];
    const roles = dieRoles(dice);
    const label = outcomeLabel(dice);
    const points = roles.filter((role) => role === 'point');
    if (label.startsWith('Point')) {
      assert.equal(points.length, 1, `${dice}`);
      assert.equal(`Point ${dice[roles.indexOf('point')]}`, label);
      assert.equal(roles.filter((role) => role === 'pair').length, 2, `${dice}`);
    } else {
      assert.equal(points.length, 0, `${dice}`);
      assert.equal(new Set(roles).size, 1, `${dice}`);
    }
  }
});

test('the count goes to the ad break, and a new match or the attract screen leaves it', () => {
  const over = playRounds(start(), P6, P2, ROUNDS_PER_SEAT);
  assert.equal(over.phase, 'matchOver');
  const fresh = start();
  assert.equal(tableReducer(fresh, { type: 'REMATCH' }), fresh);
  const ad = tableReducer(over, { type: 'REMATCH' });
  assert.equal(ad.phase, 'break');
  assert.equal(ad.beat, 'ad');
  assert.equal(ad.winner, over.winner);
  const again = tableReducer(ad, { type: 'NEW_MATCH', mode: 'solo', seed: 'again' });
  assert.equal(again.phase, 'turn');
  assert.equal(again.beat, null);
  assert.equal(again.highScore, over.highScore);
  assert.equal(tableReducer(ad, { type: 'ATTRACT' }).phase, 'attract');
});

test('a human bust at the top of the ladder opens the offer once a match; either answer plays on', () => {
  // Three stood presses put the bill at 10; the fourth press busts.
  const climb = run(start(), { type: 'ROLL', dice: P2 }, { type: 'PRESS', dice: P4 }, { type: 'PRESS', dice: P1_TO_5 }, { type: 'PRESS', dice: P6 });
  assert.equal(climb.stake, 10);
  const bust = tableReducer(climb, { type: 'PRESS', dice: BUST });
  assert.equal(bust.phase, 'break');
  assert.equal(bust.beat, 'offer');
  assert.equal(bust.offered, true);
  assert.equal(bust.log[bust.log.length - 1].event, 'bust');
  assert.equal(tableReducer(bust, { type: 'NEXT_SEAT' }), bust);
  const signed = tableReducer(bust, { type: 'OFFER', signed: true });
  assert.equal(signed.phase, 'roundOver');
  assert.equal(signed.beat, null);
  assert.equal(signed.contract, true);
  const declined = tableReducer(bust, { type: 'OFFER', signed: false });
  assert.equal(declined.phase, 'roundOver');
  assert.equal(declined.contract, false);
  // The same bust later in the match is just a bust.
  const later = run(tableReducer(declined, { type: 'NEXT_SEAT' }), { type: 'ROLL', dice: P4 }, { type: 'BANK' }, { type: 'NEXT_SEAT' },
    { type: 'ROLL', dice: P2 }, { type: 'PRESS', dice: P4 }, { type: 'PRESS', dice: P1_TO_5 }, { type: 'PRESS', dice: P6 }, { type: 'PRESS', dice: BUST });
  assert.equal(later.phase, 'roundOver');
  assert.equal(later.log[later.log.length - 1].event, 'bust');
  // The house never gets an offer.
  const house = run(start(), { type: 'ROLL', dice: P4 }, { type: 'BANK' }, { type: 'NEXT_SEAT' },
    { type: 'ROLL', dice: P2 }, { type: 'PRESS', dice: P4 }, { type: 'PRESS', dice: P1_TO_5 }, { type: 'PRESS', dice: P6 }, { type: 'PRESS', dice: BUST });
  assert.equal(house.phase, 'roundOver');
});

test('a won count pays the winner\'s stack into the wallet; the house pays nothing; the wallet carries', () => {
  const won = playRounds(start(), P6, P2, ROUNDS_PER_SEAT);
  assert.equal(won.winner, 0);
  assert.equal(depositFor(won, 0), 30);
  assert.equal(won.wallet, 30);
  const next = tableReducer(won, { type: 'NEW_MATCH', mode: 'solo', seed: 'again' });
  assert.equal(next.wallet, 30);
  const lost = playRounds(next, P2, P6, ROUNDS_PER_SEAT);
  assert.equal(lost.winner, 1);
  assert.equal(depositFor(lost, 1), 0);
  assert.equal(lost.wallet, 30);
  assert.equal(tableReducer(lost, { type: 'ATTRACT' }).wallet, 30);
  assert.equal(createTableState('w', { wallet: 7 }).wallet, 7);
  // Pass and play: the winning person's stack, whichever seat.
  const pass = playRounds(start('pass'), P2, P6, ROUNDS_PER_SEAT);
  assert.equal(pass.winner, 1);
  assert.equal(pass.wallet, 30);
});
