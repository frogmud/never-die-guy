/**
 * The Rules tab's guide, held to the reducer it describes (November 19,
 * 2026). A line in the guide is a promise about the game, so each one here is
 * played: the example throw, what Bank and Press do, the bill's rungs, the
 * rounds. A rule that changes fails here until the words follow it.
 *
 * The battle's guide stood beside the table's until December 5, 2026 and left
 * with the battle (docs/handoff/2026-12-05-battle-retired.md).
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { JACKPOT_POINTS, ROUNDS_PER_SEAT, STAKE_LADDER, TABLE_GUIDE, TRIPS_POINTS, createTableState, tableReducer, type Dice, type RulesGuide, type TableState } from './table';

const table = (...actions: Parameters<typeof tableReducer>[1][]): TableState => actions.reduce(tableReducer, tableReducer(createTableState('guide'), { type: 'NEW_MATCH', mode: 'solo', seed: 'guide' }));

const entry = (guide: RulesGuide, topic: string, term: string): string => {
  const found = guide.topics.find((t) => t.id === topic)?.entries.find((e) => e.term === term);
  assert.ok(found, `${topic} has no entry for ${term}`);
  return found.text;
};
const action = (guide: RulesGuide, label: string) => {
  const found = guide.actions.find((a) => a.label === label);
  assert.ok(found, `no action labelled ${label}`);
  return found;
};

test('the guide opens on one throw as the example, and the example scores what its sentence says', () => {
  const [a, b, c] = TABLE_GUIDE.example.dice;
  assert.match(TABLE_GUIDE.example.text, new RegExp(`${a} · ${b} · ${c} and you have a ${c}\\.$`));
  assert.match(TABLE_GUIDE.lead, /If two match, the third sets your score\.$/);
  const rolled = table({ type: 'ROLL', dice: [...TABLE_GUIDE.example.dice] as Dice });
  assert.deepEqual([rolled.phase, rolled.roundPoints], ['decision', 5]);
});

test('each action opens with a button label, and the keys are the ones the machine answers', () => {
  assert.deepEqual(TABLE_GUIDE.actions.map((a) => [a.label, a.key]), [['Bank', 'B'], ['Press', 'R']]);
  // The sentence the label opens starts in lower case: "Bank keeps", "Press spends".
  for (const a of TABLE_GUIDE.actions) assert.match(a.text, /^[a-z]/);
});

test('the bill climbs the rungs the guide draws', () => {
  assert.deepEqual(action(TABLE_GUIDE, 'Press').ladder, STAKE_LADDER);
  assert.deepEqual([...STAKE_LADDER], [1, 2, 5, 10]);
  let s = table({ type: 'ROLL', dice: [3, 3, 2] });
  const stakes = [s.stake];
  for (const dice of [[2, 2, 3], [2, 2, 4], [2, 2, 5]] as Dice[]) { s = tableReducer(s, { type: 'PRESS', dice }); stakes.push(s.stake); }
  assert.deepEqual(stakes, [...STAKE_LADDER]);
});

test('the table: Bank keeps the money, a press that ties or misses loses it, and the rows count what the table pays', () => {
  const rolled = table({ type: 'ROLL', dice: [2, 2, 5] });
  assert.equal(tableReducer(rolled, { type: 'BANK' }).seats[0].score, 5);
  assert.match(action(TABLE_GUIDE, 'Press').text, /Tie or miss and you lose everything on the table\.$/);
  for (const dice of [[3, 3, 5], [2, 2, 4]] as Dice[]) {
    const pressed = tableReducer(rolled, { type: 'PRESS', dice });
    assert.deepEqual([pressed.phase, pressed.seats[0].score], ['roundOver', 0]);
  }
  assert.deepEqual(tableReducer(rolled, { type: 'PRESS', dice: [2, 2, 6] }).roundPoints, 6 * STAKE_LADDER[1]);
  assert.deepEqual(TABLE_GUIDE.topics.map((t) => t.title), ['Rolls & ties', 'Rounds']);
  assert.match(entry(TABLE_GUIDE, 'rolls', 'Trips'), new RegExp(`pays ${TRIPS_POINTS}\\.$`));
  assert.match(entry(TABLE_GUIDE, 'rolls', '4 · 5 · 6'), new RegExp(`^Pays ${JACKPOT_POINTS} and banks itself`));
  assert.ok(TABLE_GUIDE.topics[1].entries.some((e) => e.term === `${ROUNDS_PER_SEAT} rounds each`));
});

test('the guide names nobody the game withholds, and no line runs long', () => {
  const words = JSON.stringify(TABLE_GUIDE);
  assert.ok(!/Boo G|General/.test(words));
  assert.ok(!words.includes('\u2014'));
  // Quick to find while playing: an entry is a sentence or two, never a paragraph.
  for (const topic of TABLE_GUIDE.topics) for (const e of topic.entries) assert.ok(e.text.split(' ').length <= 26, `${topic.title}: "${e.term}" runs to ${e.text.split(' ').length} words`);
});
