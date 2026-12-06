/**
 * The dice table: the arcade game on neverdieguy.com.
 *
 * Cee-lo rules with one decision. After a scoring roll the shooter banks the
 * points or presses, and a press that fails to beat the roll it replaces pays
 * nothing. Two seats, five rounds each, highest total wins.
 *
 * Pure. The reducer never rolls: `nextDice` rolls with the seeded RNG and the
 * caller passes the dice in the action, so React StrictMode double-dispatch
 * cannot advance the RNG twice and tests can hand in fixed dice.
 *
 * This file must not import `./index`, which drags in the NPC definitions.
 * The standalone download build pulls only this module and `./dice`.
 */

import type { SeededRng } from '../../core/seeded-rng';
import { compareOutcomes, evaluateRoll, rollDice } from './dice';
import type { CeeloOutcome, DieValue } from './types';

export type TableMode = 'solo' | 'pass';
export type TablePhase = 'attract' | 'turn' | 'decision' | 'roundOver' | 'matchOver' | 'break';
/**
 * What a break is for. The break is the machine's phase for everything that
 * happens between beats of play: the ad between matches, the company's offer
 * after a bust at the top of the ladder. One phase, one beat field, so the
 * screen has one stage switch and one key map for all of it.
 */
export type TableBeat = 'ad' | 'offer';
export type SeatIndex = 0 | 1;
export type TableEvent = 'nothing' | 'score' | 'improve' | 'bust' | 'win' | 'bank';
export type Dice = [DieValue, DieValue, DieValue];

export interface Seat {
  name: string;
  isHouse: boolean;
  score: number;
}

export interface RoundLog {
  round: number;
  seat: SeatIndex;
  points: number;
  event: TableEvent;
  presses: number;
  /** The bill the round was played for when it ended. */
  stake: number;
}

export interface TableState {
  mode: TableMode;
  seats: [Seat, Seat];
  active: SeatIndex;
  round: number;
  roundsPerSeat: number;
  suddenDeath: boolean;
  phase: TablePhase;
  /** Set while `phase` is `break`. */
  beat: TableBeat | null;
  seed: string;
  rollNumber: number;
  dice: Dice | null;
  /** The outcome a press has to beat. */
  held: CeeloOutcome | null;
  roundPoints: number;
  /** Presses taken this round, stood or not. */
  pressCount: number;
  /** Presses that beat the roll they replaced. Sets the bill on the table. */
  stake: number;
  lastEvent: TableEvent | null;
  winner: SeatIndex | 'tie' | null;
  /** Best human total this session. Lives in memory only. */
  highScore: number;
  /**
   * The session purse, in bills. A won count pays the winner's stack into it
   * (`depositFor`); nothing spends it here. The screen mirrors it to the
   * session and hands it back through the carry.
   */
  wallet: number;
  /** The company has made its offer this match; it asks once. */
  offered: boolean;
  /** The offer was signed. Flavour the over card reads; no rule hangs on it. */
  contract: boolean;
  log: RoundLog[];
}

export type TableAction =
  | { type: 'NEW_MATCH'; mode: TableMode; names?: [string, string?]; seed: string; houseName?: string }
  | { type: 'ROLL'; dice: Dice }
  | { type: 'PRESS'; dice: Dice }
  | { type: 'BANK' }
  | { type: 'NEXT_SEAT' }
  /** From the count to the ad break; the next match starts with NEW_MATCH. */
  | { type: 'REMATCH' }
  /** Answer the offer, either way; play goes on. */
  | { type: 'OFFER'; signed: boolean }
  | { type: 'ATTRACT' };

export const ROUNDS_PER_SEAT = 5;
export const JACKPOT_POINTS = 10;
export const TRIPS_POINTS = 8;
/**
 * The stake ladder. Every successful press raises the bill on the table:
 * the round pays its points times the stake for the number of presses that
 * stood. Ones, then twos, then fives, then tens. This is the tuning knob for
 * how much a press is worth; the ladder is capped at its last rung.
 */
export const STAKE_LADDER: readonly number[] = [1, 2, 5, 10];
export const HOUSE_NAME = 'House';
export const DEFAULT_PLAYER_NAME = 'You';

/**
 * The instruction card, verbatim. Four lines and no more, and the press
 * first: it is the first thing a new player asks (creator, September 30, 2026).
 */
export const TABLE_RULES: readonly string[] = [
  'After you score, Bank or Press. Bank keeps the money. Press rolls again to beat your score: each press that beats it raises the bills, 1, 2, 5, then 10 each. A press that doesn\'t beat it loses everything on the table.',
  'Roll three dice. 4-5-6 pays 10 and banks itself, times the raised bills on a press. 1-2-3 ends the round with nothing.',
  'Trips pay 8. A pair plus one pays the odd die, 1 to 6. No pair: roll again, free on a press too.',
  'Five rounds each, most money wins. Tie: one sudden-death round.',
];

/**
 * The rules as the Rules tab shows them during a hand (the creator, November
 * 19, 2026): a block that is always there, one throw as the example and a line
 * for each button with its own label first, then rows to open for the rest.
 * `TABLE_RULES` above stays the card Help quotes. Every number in a guide is
 * read from the constants the reducer plays by, and `guide.test.ts` holds the
 * words to them.
 */
export interface GuideAction {
  /** The button's own word, as the machine labels it. */
  label: string;
  /** The key that does the same, where there is one. */
  key?: string;
  /** The sentence the label opens. */
  text: string;
  /** The bill's rungs, drawn under the action that climbs them. */
  ladder?: readonly number[];
  /** A quiet line under the action. */
  note?: string;
}

export interface GuideEntry {
  term: string;
  text: string;
}

export interface GuideTopic {
  id: string;
  title: string;
  entries: readonly GuideEntry[];
}

export interface RulesGuide {
  /** What a throw is and how it scores. */
  lead: string;
  /** One throw, and the sentence that reads it. */
  example: { dice: readonly [number, number, number]; text: string };
  actions: readonly GuideAction[];
  /** The rest, a row each, closed until asked for. */
  topics: readonly GuideTopic[];
}

export const TABLE_GUIDE: RulesGuide = {
  lead: 'Roll three dice. If two match, the third sets your score.',
  example: { dice: [2, 2, 5], text: 'Roll 2 · 2 · 5 and you have a 5.' },
  actions: [
    { label: 'Bank', key: 'B', text: 'keeps the money on the table and ends your round.' },
    { label: 'Press', key: 'R', text: 'rolls again. Beat your score and the bills go up. Tie or miss and you lose everything on the table.', ladder: STAKE_LADDER },
  ],
  topics: [
    {
      id: 'rolls',
      title: 'Rolls & ties',
      entries: [
        { term: 'No pair', text: 'Roll again. On a press too, at no cost.' },
        { term: 'Trips', text: `Three of a kind pays ${TRIPS_POINTS}.` },
        { term: '4 · 5 · 6', text: `Pays ${JACKPOT_POINTS} and banks itself. On a press, ${JACKPOT_POINTS} times the raised bill.` },
        { term: '1 · 2 · 3', text: 'Ends the round with nothing.' },
        { term: 'Level at the end', text: 'Sudden death: one more round each until somebody leads.' },
      ],
    },
    {
      id: 'rounds',
      title: 'Rounds',
      entries: [
        { term: `${ROUNDS_PER_SEAT} rounds each`, text: 'You and the other seat take turns. Most money wins.' },
        { term: 'The bills', text: `Every press that beats your score raises them: ${STAKE_LADDER.join(', ')}. A round pays its score times the bill.` },
      ],
    },
  ],
};

/**
 * What outlives a match: the session's running totals. A new match and the
 * attract screen rebuild every other field from scratch, so a field added here
 * (a wallet, owned powerups) survives both by construction instead of being
 * re-threaded through each case by hand.
 */
export type TableCarry = Pick<TableState, 'highScore' | 'wallet'>;

export function carryOf(state: TableState): TableCarry {
  return { highScore: state.highScore, wallet: state.wallet };
}

export function createTableState(seed = 'table', carry: Partial<TableCarry> = {}): TableState {
  return {
    mode: 'solo',
    seats: [
      { name: DEFAULT_PLAYER_NAME, isHouse: false, score: 0 },
      { name: HOUSE_NAME, isHouse: true, score: 0 },
    ],
    active: 0,
    round: 1,
    roundsPerSeat: ROUNDS_PER_SEAT,
    suddenDeath: false,
    phase: 'attract',
    beat: null,
    seed,
    rollNumber: 0,
    dice: null,
    held: null,
    roundPoints: 0,
    pressCount: 0,
    stake: 1,
    lastEvent: null,
    winner: null,
    highScore: 0,
    wallet: 0,
    offered: false,
    contract: false,
    log: [],
    ...carry,
  };
}

/** Points a scoring outcome is worth. Only trips and points reach a decision. */
export function pointsFor(outcome: CeeloOutcome): number {
  switch (outcome.type) {
    case 'instant_win':
      return JACKPOT_POINTS;
    case 'trips':
      return TRIPS_POINTS;
    case 'point':
      return outcome.value;
    default:
      return 0;
  }
}

/** The bill on the table after this many presses have stood. */
export function stakeFor(stoodPresses: number): number {
  return STAKE_LADDER[Math.min(stoodPresses, STAKE_LADDER.length - 1)];
}

/** The next rung up from the current bill, capped at the top of the ladder. */
export function nextStake(stake: number): number {
  const index = STAKE_LADDER.indexOf(stake);
  return STAKE_LADDER[Math.min(index < 0 ? 0 : index + 1, STAKE_LADDER.length - 1)];
}

/** Roll the next three dice for the active seat. Advances the RNG; call once per action. */
export function nextDice(rng: SeededRng, state: TableState): Dice {
  return rollDice(rng, state.rollNumber, `seat${state.active}`).dice;
}

export function isFinalRound(state: TableState): boolean {
  return state.suddenDeath || state.round >= state.roundsPerSeat;
}

export function opponentOf(seat: SeatIndex): SeatIndex {
  return seat === 0 ? 1 : 0;
}

/**
 * What the house does at a decision. Exported so the UI dispatches house turns
 * through the same reducer with the same dice helper.
 */
export function housePolicy(state: TableState): 'PRESS' | 'BANK' {
  const held = state.held;
  if (!held) return 'BANK';
  const house = state.seats[state.active];
  const rival = state.seats[opponentOf(state.active)];
  const banked = house.score + state.roundPoints;
  // Banking a certain loss is never right, trips included: a press keeps some chance (October 10, 2026).
  const bankingLoses = isFinalRound(state) && banked < rival.score;
  if (bankingLoses) return 'PRESS';
  // Second to throw in the final round, the rival's total is settled: take a won match.
  const bankingWins = isFinalRound(state) && state.active === 1 && banked > rival.score;
  if (bankingWins) return 'BANK';
  if (held.type !== 'point') return 'BANK';
  return held.value <= 3 ? 'PRESS' : 'BANK';
}

function outcomeOf(dice: Dice, rollNumber: number): CeeloOutcome {
  return evaluateRoll({ dice, rollNumber, timestamp: 0 });
}

/** The ladder's ending: a human seat busts while holding the top bill, and the company asks once a match. */
function offerDue(state: TableState, event: TableEvent): boolean {
  return event === 'bust' && !state.seats[state.active].isHouse && state.stake >= STAKE_LADDER[STAKE_LADDER.length - 1] && !state.offered;
}

function endRound(state: TableState, points: number, event: TableEvent): TableState {
  const seats: [Seat, Seat] = [{ ...state.seats[0] }, { ...state.seats[1] }];
  seats[state.active].score += points;
  const offer = offerDue(state, event);
  return {
    ...state,
    seats,
    phase: offer ? 'break' : 'roundOver',
    beat: offer ? 'offer' : null,
    offered: state.offered || offer,
    roundPoints: points,
    lastEvent: event,
    log: [
      ...state.log,
      { round: state.round, seat: state.active, points, event, presses: state.pressCount, stake: state.stake },
    ],
  };
}

function freshTurn(state: TableState, active: SeatIndex, round: number): TableState {
  return {
    ...state,
    active,
    round,
    phase: 'turn',
    dice: null,
    held: null,
    roundPoints: 0,
    pressCount: 0,
    stake: 1,
    lastEvent: null,
  };
}

/**
 * What the count pays into the purse: the winner's whole stack when a person
 * won it, nothing when the house did. The margin over the loser is the other
 * reading; change it here and nowhere else.
 */
export function depositFor(state: TableState, winner: SeatIndex): number {
  const seat = state.seats[winner];
  return seat.isHouse ? 0 : seat.score;
}

function settleMatch(state: TableState): TableState {
  const [a, b] = state.seats;
  const winner: SeatIndex | 'tie' = a.score === b.score ? 'tie' : a.score > b.score ? 0 : 1;
  if (winner === 'tie') {
    return freshTurn({ ...state, suddenDeath: true }, 0, state.round + 1);
  }
  const humanBest = Math.max(...state.seats.filter((s) => !s.isHouse).map((s) => s.score));
  return {
    ...state,
    phase: 'matchOver',
    winner,
    highScore: Math.max(state.highScore, humanBest),
    wallet: state.wallet + depositFor(state, winner),
  };
}

export function tableReducer(state: TableState, action: TableAction): TableState {
  switch (action.type) {
    case 'NEW_MATCH': {
      const [first, second] = action.names ?? [];
      const seats: [Seat, Seat] =
        action.mode === 'solo'
          ? [
              { name: first || DEFAULT_PLAYER_NAME, isHouse: false, score: 0 },
              { name: action.houseName || HOUSE_NAME, isHouse: true, score: 0 },
            ]
          : [
              { name: first || 'Player 1', isHouse: false, score: 0 },
              { name: second || 'Player 2', isHouse: false, score: 0 },
            ];
      return freshTurn(
        {
          ...createTableState(action.seed, carryOf(state)),
          mode: action.mode,
          seats,
        },
        0,
        1,
      );
    }

    case 'ATTRACT':
      return createTableState(state.seed, carryOf(state));

    case 'ROLL': {
      if (state.phase !== 'turn') return state;
      const outcome = outcomeOf(action.dice, state.rollNumber);
      const rolled = { ...state, dice: action.dice, rollNumber: state.rollNumber + 1 };
      switch (outcome.type) {
        case 'no_point':
          return { ...rolled, lastEvent: 'nothing' };
        case 'instant_loss':
          return endRound(rolled, 0, 'bust');
        case 'instant_win':
          return endRound(rolled, JACKPOT_POINTS, 'win');
        default:
          return {
            ...rolled,
            phase: 'decision',
            held: outcome,
            roundPoints: pointsFor(outcome) * stakeFor(0),
            stake: stakeFor(0),
            lastEvent: 'score',
          };
      }
    }

    case 'BANK': {
      if (state.phase !== 'decision') return state;
      return endRound(state, state.roundPoints, 'bank');
    }

    case 'PRESS': {
      if (state.phase !== 'decision' || !state.held) return state;
      const outcome = outcomeOf(action.dice, state.rollNumber);
      const rolled = {
        ...state,
        dice: action.dice,
        rollNumber: state.rollNumber + 1,
        pressCount: state.pressCount + 1,
      };
      switch (outcome.type) {
        case 'no_point':
          return { ...rolled, lastEvent: 'nothing' };
        case 'instant_loss':
          return endRound(rolled, 0, 'bust');
        case 'instant_win': {
          // A 4-5-6 beats any held roll, so it climbs the ladder like any press that stands.
          const stake = nextStake(state.stake);
          return endRound({ ...rolled, stake }, JACKPOT_POINTS * stake, 'win');
        }
        default:
          if (compareOutcomes(outcome, state.held) === 1) {
            const stake = nextStake(state.stake);
            return { ...rolled, held: outcome, stake, roundPoints: pointsFor(outcome) * stake, lastEvent: 'improve' };
          }
          return endRound(rolled, 0, 'bust');
      }
    }

    case 'NEXT_SEAT': {
      if (state.phase !== 'roundOver') return state;
      if (state.active === 0) return freshTurn(state, 1, state.round);
      if (isFinalRound(state)) return settleMatch(state);
      return freshTurn(state, 0, state.round + 1);
    }

    case 'REMATCH':
      if (state.phase !== 'matchOver') return state;
      return { ...state, phase: 'break', beat: 'ad' };

    case 'OFFER':
      if (state.phase !== 'break' || state.beat !== 'offer') return state;
      return { ...state, phase: 'roundOver', beat: null, contract: state.contract || action.signed };

    default:
      return state;
  }
}

/**
 * What each die is doing in a roll, in the dice's own order, so the screen
 * can colour them without re-deriving a rule. The engine's outcome names,
 * with a pair plus one split: `point` is the odd die that scores, `pair` the
 * two beside it. All three share the role on 4-5-6, 1-2-3, trips and no pair.
 */
export type DieRole = 'point' | 'pair' | 'trips' | 'instant_win' | 'instant_loss' | 'no_point';

export function dieRoles(dice: Dice): [DieRole, DieRole, DieRole] {
  const outcome = evaluateRoll({ dice, rollNumber: 0, timestamp: 0 });
  if (outcome.type === 'point') {
    const role = (die: DieValue): DieRole => (die === outcome.value ? 'point' : 'pair');
    return [role(dice[0]), role(dice[1]), role(dice[2])];
  }
  return [outcome.type, outcome.type, outcome.type];
}

/** Short label for a roll, for feeds and captions. */
export function outcomeLabel(dice: Dice): string {
  const outcome = evaluateRoll({ dice, rollNumber: 0, timestamp: 0 });
  switch (outcome.type) {
    case 'instant_win':
      return '4-5-6';
    case 'instant_loss':
      return '1-2-3';
    case 'trips':
      return `Trips ${outcome.value}`;
    case 'point':
      return `Point ${outcome.value}`;
    default:
      return 'No pair';
  }
}
