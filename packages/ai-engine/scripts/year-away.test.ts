/**
 * The year away, held to the book and to the creator's premise: a year of
 * 365 days that ends the day before a Thursday, a dice game the table's own
 * reducer plays, a General who never plays and always stops it, and a model
 * that is never handed the future.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { createHash } from 'crypto';
import { ROUNDS_PER_SEAT, TABLE_RULES } from '../src/games/ceelo/table';
import { readCanon } from './canon';
import {
  FEEDS,
  HINTS,
  LEAVING_DAY,
  NO_GAME_DAYS,
  NEVER_DIE_GUY,
  PEOPLE,
  PLACES,
  PROMOTION_DAY,
  SHELVES_DAY,
  STAFF,
  THE_GENERAL,
  WEEK,
  COMES_UP,
  COMES_UP_EVERY,
  DAILY_UNTIL,
  DIRECTED,
  DIRECTED_SEED,
  HIS_OWN,
  HIS_OWN_EVERY,
  KEPT_DAYS,
  LATE_COMES_UP,
  QUIET_FROM,
  WARM_AGAIN,
  comesUpOn,
  hisOwnOn,
  keptAs,
  sceneOf,
  DICE_LINES_MOST,
  FORGETTING,
  FORWARD_REST,
  GENERAL_LINES,
  HEARD_FROM,
  HEARD_OTHERWISE,
  HOW_HE_GOES_ON,
  LEFT_ALONE,
  LOOKING_FORWARD,
  MOOD,
  MOODED,
  REST,
  SCENE_LINES,
  SCENE_LINE_MOST,
  SOUNDS_MOST,
  YEAR_DAYS,
  absenceOf,
  beforeTheBook,
  causesOf,
  dateOf,
  guideOf,
  heardOtherwiseOn,
  inTurns,
  isOutside,
  matchLines,
  moodCount,
  moodLine,
  moodYear,
  noteCarries,
  notesFor,
  pageOf,
  planMoved,
  planYear,
  plannedAs,
  playMatch,
  promptFor,
  readScene,
  replacePage,
  sceneHolds,
  speakersOf,
  spoken,
  stretchOf,
  STRETCHES,
  tallyLine,
  withoutDay,
} from './year-away';

const year = planYear('test');
const snapshot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'content', 'wiki', 'staging', 'published.json');

test('the year is 365 days and he lands the day after it, on a Thursday', () => {
  assert.equal(year.length, YEAR_DAYS);
  assert.equal(dateOf(YEAR_DAYS).weekday, 'Wednesday');
  assert.equal(dateOf(1).weekday, 'Wednesday');
  // A year on, the same date: the day after the last day is the day before the first, a year later.
  assert.deepEqual([dateOf(1).month, dateOf(1).date], [7, 24]);
  assert.deepEqual([dateOf(YEAR_DAYS).month, dateOf(YEAR_DAYS).date], [7, 23]);
  assert.equal(new Set(year.map(p => p.date.label)).size, YEAR_DAYS, 'every day has its own date');
  for (let i = 1; i < YEAR_DAYS; i++) assert.notEqual(year[i].date.weekday, year[i - 1].date.weekday);
  assert.equal(year.filter(p => p.showNight).length, 52);
  assert.ok(year.every(p => p.showNight === (p.date.weekday === 'Thursday')));
});

test('the book\'s fixed days fall where the book puts them', () => {
  assert.equal(dateOf(SHELVES_DAY).month, 6, 'the shelves are cleared in June');
  const shelves = year[SHELVES_DAY - 1];
  assert.ok(shelves.present.includes('The clerk') && /box/.test(shelves.milestone ?? ''));
  assert.ok(PROMOTION_DAY > SHELVES_DAY && PROMOTION_DAY < YEAR_DAYS, 'they are full-time before he returns');
  assert.ok(year.every(p => p.promoted === (p.date.day >= PROMOTION_DAY)));
  assert.match(year[0].milestone ?? '', /left yesterday/);
  // The last day knows nothing of the next.
  const last = year[YEAR_DAYS - 1];
  assert.ok(!last.radio && !last.general);
  assert.doesNotMatch(last.milestone ?? '', /return|land|back/i);
});

test('the same seed is the same year, and another seed is another', () => {
  assert.deepEqual(planYear('test'), year);
  assert.notDeepEqual(planYear('other').map(p => p.match.scores), year.map(p => p.match.scores));
});

test('Keith and Kevin are at every game; the General and Never Die Guy never play', () => {
  for (const plan of year) {
    assert.deepEqual(plan.present.slice(0, 2), ['Keith Man', 'Mr. Kevin']);
    for (const who of plan.match.players) {
      assert.ok(plan.present.includes(who), `${who} plays on day ${plan.date.day} without being there`);
      assert.notEqual(who, THE_GENERAL);
      assert.notEqual(who, NEVER_DIE_GUY);
    }
    assert.ok(plan.match.players.includes('Keith Man') || plan.match.players.includes('Mr. Kevin'), 'one of them is always in a seat');
    assert.ok(!plan.present.includes(THE_GENERAL) && !plan.present.includes(NEVER_DIE_GUY));
    // Outside, the staff are the street's; inside, the building's.
    const outside = isOutside(plan.place);
    for (const who of plan.present) {
      if (who === 'A construction worker' || who === 'A fireworks fan') assert.ok(outside || plan.place.door, `${who} is indoors on day ${plan.date.day}`);
      else if (who in STAFF) assert.ok(!outside, `${who} is on the street on day ${plan.date.day}`);
    }
  }
  assert.ok(year.some(p => p.present.includes('Stitch-Up Girl')) && year.some(p => !p.present.includes('Stitch-Up Girl')));
  assert.ok(year.some(p => p.match.players.includes('Stitch-Up Girl')), 'she plays when she comes');
});

test('the game stops when the General comes, and Thursdays leave early', () => {
  const stopped = year.filter(p => p.general);
  assert.ok(stopped.length > 20 && stopped.length < 80);
  assert.ok(stopped.some(p => p.general === 'walks in') && stopped.some(p => p.general === 'calls'));
  for (const plan of stopped) {
    assert.equal(plan.match.winner, null, `day ${plan.date.day} was counted with the General in the room`);
    assert.match(plan.match.stopped ?? '', /General/);
  }
  for (const plan of year.filter(p => p.showNight && !p.general && p.game)) {
    assert.equal(plan.match.winner, null);
    assert.match(plan.match.stopped ?? '', /Point Pleasant/);
  }
  for (const plan of year.filter(p => !p.showNight && !p.general && p.game)) assert.ok(plan.match.winner, `day ${plan.date.day} has no winner and no reason`);
});

test('a match is the table\'s own, and the year\'s tally is its counts', () => {
  const match = playMatch('m', ['Keith Man', 'Mr. Kevin'], ['house', 'house']);
  assert.deepEqual(playMatch('m', ['Keith Man', 'Mr. Kevin'], ['house', 'house']), match);
  assert.ok(match.rounds.length >= ROUNDS_PER_SEAT * 2);
  assert.equal(match.rounds.filter(r => r.who === 'Keith Man').reduce((n, r) => n + r.banked, 0), match.scores[0]);
  assert.equal(match.rounds.filter(r => r.who === 'Mr. Kevin').reduce((n, r) => n + r.banked, 0), match.scores[1]);
  assert.equal(match.winner, match.scores[0] > match.scores[1] ? 'Keith Man' : 'Mr. Kevin');
  assert.match(matchLines(match).at(-1)!, /^The count: /);
  const cut = playMatch('m', ['Keith Man', 'Mr. Kevin'], ['house', 'house'], { rounds: 3, why: 'The General walked in.' });
  assert.equal(cut.rounds.length, 3);
  assert.equal(cut.winner, null);
  assert.match(matchLines(cut).at(-1)!, /^No count\. The General walked in\./);

  // Bills only move on a finished game, and they move from one to the other.
  const tally: Record<string, number> = {};
  for (const plan of year) {
    if (plan.match.winner) {
      const loser = plan.match.players.find(n => n !== plan.match.winner)!;
      const margin = Math.abs(plan.match.scores[0] - plan.match.scores[1]);
      tally[plan.match.winner] = (tally[plan.match.winner] ?? 0) + margin;
      tally[loser] = (tally[loser] ?? 0) - margin;
    }
    assert.deepEqual(plan.tally, tally);
  }
  assert.equal(Object.values(tally).reduce((a, b) => a + b, 0), 0);
  // Nobody wins every day: both of them take a fair share off each other.
  const head = year.filter(p => p.match.winner && p.match.players[1] === 'Mr. Kevin');
  const keith = head.filter(p => p.match.winner === 'Keith Man').length / head.length;
  assert.ok(keith > 0.2 && keith < 0.6, `Keith wins ${Math.round(keith * 100)} in 100 against Kevin`);
});

test('he checks in on the radio, never two days running and never silent a month', () => {
  const calls = year.filter(p => p.radio);
  assert.ok(calls.length >= 17 && calls.length <= 60, `${calls.length} calls`);
  assert.ok(year[2].radio, 'the first week hears from him');
  for (let i = 1; i < YEAR_DAYS; i++) assert.ok(!(year[i].radio && year[i - 1].radio));
  assert.ok(Math.max(...year.map(p => p.silence)) <= 21);
  for (const plan of year) assert.equal(speakersOf(plan).includes(NEVER_DIE_GUY), plan.radio);
});

test('hints are few, never in the first two weeks, and say when they have come up before', () => {
  const hinted = year.filter(p => p.hint);
  assert.ok(hinted.length >= 6 && hinted.length <= 40, `${hinted.length} hints`);
  assert.ok(hinted.every(p => p.date.day > 14 && !p.general));
  const seen = new Set<string>();
  for (const plan of hinted) {
    const base = HINTS.find(h => plan.hint!.startsWith(h))!;
    assert.ok(base, plan.hint!);
    assert.equal(plan.hint!.endsWith('It is not the first time this year.'), seen.has(base));
    seen.add(base);
  }
});

test('the guide is never handed the book\'s future', () => {
  assert.equal(beforeTheBook('He is quick. After the Point Pleasant Disaster he returns without a leg. He checks with Mr. Kevin first.'), 'He is quick. He checks with Mr. Kevin first.');
  assert.equal(beforeTheBook('The receptionist handles arrivals. She asks Keith for the retrieval casket\'s paperwork.', 1), 'The receptionist handles arrivals.');
  assert.equal(beforeTheBook('Never Die Guy is a field hero who returns from fatal injuries.'), 'Never Die Guy is a field hero who returns from fatal injuries.');
  assert.equal(guideOf(null, PEOPLE['Keith Man'], 500), undefined);
  // A sentence of the guide he has since overruled is left out, and only that sentence.
  assert.equal(beforeTheBook('The General speaks sparingly, withholds information, and expects compliance. He values competence.', undefined, PEOPLE[THE_GENERAL].not), 'He values competence.');
  assert.equal(PEOPLE['Keith Man'].not, undefined);

  // On a checkout with the wiki, the real thing: nothing a scene is given names what has not happened.
  if (!fs.existsSync(snapshot)) return;
  const canon = readCanon(JSON.parse(fs.readFileSync(snapshot, 'utf8')));
  const future = /Disaster|Clausen|K-Crew|casket|escort|wreckage|gun leg|Hell Gate|suitcase|crater|anchor|without (a|an|his) (leg|eye)|\u00B7/i;
  for (const [name, entry] of [...Object.entries(PEOPLE), ...Object.entries(STAFF)]) assert.doesNotMatch(guideOf(canon, entry, 2000) ?? '', future, name);
  for (const place of PLACES) assert.doesNotMatch(guideOf(canon, place, 2000) ?? '', future, place.name);
  for (const name of ['Keith Man', 'Mr. Kevin', 'Stitch-Up Girl', NEVER_DIE_GUY, THE_GENERAL]) assert.ok((guideOf(canon, PEOPLE[name], 2000) ?? '').length > 80, `${name} has lost the guide`);
  assert.doesNotMatch(guideOf(canon, PEOPLE[THE_GENERAL], 2000) ?? '', /sparingly/i);
});

test('the prompt tells the day as planned and names who may speak', () => {
  const plain = year.find(p => p.game && !p.stepsOut && !p.general && !p.radio && !p.hint && !p.showNight && p.date.day > 20 && p.date.day < PROMOTION_DAY)!;
  const prompt = promptFor(plain, null, ['Kevin owes the receptionist a coffee.']);
  assert.ok(prompt.includes(`Day ${plain.date.day} of the year. ${plain.date.label}.`));
  assert.ok(prompt.includes(plain.place.name) && prompt.includes(plain.shift));
  for (const rule of TABLE_RULES) assert.ok(prompt.includes(rule));
  for (const line of matchLines(plain.match)) assert.ok(prompt.includes(line));
  assert.ok(prompt.includes(`under exactly these names: ${speakersOf(plain).join('; ')}.`));
  assert.ok(prompt.includes('Kevin owes the receptionist a coffee.'));
  assert.ok(prompt.includes('not yet full-time'));
  assert.ok(!prompt.includes('ON THE RADIO') && !prompt.includes('SOMETHING ODD') && !prompt.includes('THE GENERAL\n'));
  assert.doesNotMatch(prompt, /Clausen|Boo G|payroll|liability/);
  // The K-Crew is the two of them this year (the creator, November 22, 2026); the book's crew of four is not handed over.
  assert.match(prompt, /contract as a pair, under the name the K-Crew/);
  assert.match(prompt, /only ever the two of them/);

  const radio = year.find(p => p.radio && !p.general)!;
  assert.ok(promptFor(radio, null).includes('ON THE RADIO') && promptFor(radio, null).includes('Just checking in, guys.'));
  const general = year.find(p => p.general === 'walks in')!;
  assert.ok(promptFor(general, null).includes('The game stops and the dice vanish'));
  const hint = year.find(p => p.hint)!;
  assert.ok(promptFor(hint, null).includes(hint.hint!));
  assert.ok(promptFor(year[PROMOTION_DAY], null).includes('They have just been made full-time.'));
});

test('a scene keeps the lines of those who are there, and drops what this year cannot say', () => {
  const plan = year.find(p => !p.general && !p.radio && !p.hint && p.present.length === 2)!;
  const scene = readScene([
    'Keith Man: Press it.',
    'Kevin: You have a five. Bank it.',
    '**Mr. Kevin:** I am writing this down.',
    'Keith: "Fine."',
    'The General: Back to work.',
    'Never Die Guy: Just checking in, guys.',
    'Boo G: Hello.',
    'Keith Man: The gun leg would press it.',
    'Keith Man: Rent \u2014 again.',
    'Mr. Kevin: Ask Clausen.',
    'He rolls the dice.',
    'NOTE: Kevin started a ledger.',
  ].join('\n'), plan);
  assert.deepEqual(scene.lines, [
    { who: 'Keith Man', text: 'Press it.' },
    { who: 'Mr. Kevin', text: 'You have a five. Bank it.' },
    { who: 'Mr. Kevin', text: 'I am writing this down.' },
    { who: 'Keith Man', text: 'Fine.' },
  ]);
  assert.equal(scene.note, 'Kevin started a ledger.');
  assert.deepEqual(scene.struck.map(s => s.why), [
    'The General is not here today', 'Never Die Guy is not here today', 'Boo G is not here today',
    'names something this year does not have', 'a dash', 'names Clausen on a day she is not hinted at', 'not a line of dialogue',
  ]);
  // The K-Crew is theirs to say: the name the two of them contract under.
  assert.deepEqual(readScene('Keith Man: The K-Crew would press it.', plan).lines, [{ who: 'Keith Man', text: 'The K-Crew would press it.' }]);
  // Four lines is not a scene any more: it wants room.
  assert.match(sceneHolds(scene, plan) ?? '', /only 4 lines/);
  const talk = (n: number) => Array.from({ length: n }, (_, i) => ({ who: i % 2 ? 'Mr. Kevin' : 'Keith Man', text: `Line ${i}.` }));
  assert.equal(sceneHolds({ ...scene, lines: talk(SCENE_LINES.least) }, plan), null);
  assert.equal(sceneHolds({ ...scene, lines: talk(SCENE_LINES.most) }, plan), null);
  assert.match(sceneHolds({ ...scene, lines: talk(SCENE_LINES.most + 5) }, plan) ?? '', /too long/);

  // On his day the General may speak, and the game does not outlast him.
  const stopped = year.find(p => p.general === 'walks in' && !p.generalStays)!;
  const names = stopped.present;
  const after = readScene([...Array.from({ length: 8 }, (_, i) => `${names[i % 2]}: Before ${i}.`), 'The General: Gentlemen.', `${names[0]}: Three.`, `${names[1]}: Four.`, `${names[0]}: Five.`, `${names[1]}: Six.`].join('\n'), stopped);
  assert.equal(after.lines.length, 13);
  assert.match(sceneHolds(after, stopped) ?? '', /after the General/);
  // He talks now (the creator, November 22, 2026): one line of him is not him, and a scene where he goes on holds.
  const before = Array.from({ length: 10 }, (_, i) => `${names[i % 2]}: Before ${i}.`);
  assert.match(sceneHolds(readScene([...before, 'The General: Gentlemen.'].join('\n'), stopped), stopped) ?? '', /walked in and said almost nothing/);
  assert.match(sceneHolds(readScene(before.join('\n'), stopped), stopped) ?? '', /walked in and said almost nothing/);
  const going = [...before, 'The General: You two.', `${names[0]}: Sir.`, 'The General: Not you. The other two.', 'The General: Where was I.', `${names[1]}: Sir.`, 'The General: The memo. Somebody has the memo.'];
  assert.equal(sceneHolds(readScene(going.join('\n'), stopped), stopped), null);
  assert.ok(going.filter(l => l.startsWith('The General')).length <= GENERAL_LINES.most);
  const walkIn = promptFor(stopped, null);
  assert.match(walkIn, new RegExp(`Give him ${GENERAL_LINES.least} to ${GENERAL_LINES.most} lines`));
  assert.doesNotMatch(walkIn, /says very little/);
  // On the phone a room hears one side: a call he is not heard on still holds, and the game still stops.
  const called = year.find(p => p.general === 'calls')!;
  assert.equal(sceneHolds(readScene(Array.from({ length: 10 }, (_, i) => `${called.present[i % 2]}: Line ${i}.`).join('\n'), called), called), null);
  assert.match(promptFor(called, null), /two to four lines of him/);
  assert.match(sceneHolds(readScene([...before.slice(0, 8), 'The General: Hello.', ...before.slice(0, 4)].join('\n'), called), called) ?? '', /after the General/);
  // Clausen can be named on the day a hint names her.
  const hers = year.find(p => /Clausen/.test(p.hint ?? ''));
  if (hers) assert.equal(readScene(`${hers.present[0]}: Who is Clausen?`, hers).lines.length, 1);

  const page = pageOf(plan, scene);
  assert.ok(page.includes(`## Day ${plan.date.day}: ${plan.date.label}`) && page.includes('**Keith Man:** Press it.'));
});

test('every press is told, the free ones too', () => {
  // A press that shows no pair costs nothing and is thrown again. Left out, a round
  // read "Point 6, pressed 3 times. Banked 6." and the scene was told not to change it.
  let free = 0;
  for (const plan of year) {
    for (const round of plan.match.rounds) {
      assert.equal(round.throws.length, round.presses + 1, `day ${plan.date.day}, round ${round.round}, ${round.who}: ${round.throws.join(', ')} with ${round.presses} presses`);
      assert.notEqual(round.throws[0], 'No pair');
      free += round.throws.filter(t => t === 'No pair').length;
    }
  }
  assert.ok(free > 0, 'the year has no free press to tell');
  const told = year.flatMap(p => matchLines(p.match)).find(line => line.includes('then no pair'));
  assert.ok(told);
});

test('the tally a scene hears is the three who are the same people every day', () => {
  const last = year[YEAR_DAYS - 1];
  assert.ok(Object.keys(last.tally).some(name => name in STAFF), 'no member of staff played all year');
  const line = tallyLine(last);
  for (const name of Object.keys(STAFF)) assert.ok(!line.includes(name), `${name} is read out as one person's year`);
  assert.match(line, /Keith Man/);
  assert.match(line, /Mr\. Kevin/);
  assert.equal(tallyLine(year[0]).includes('Keith Man') || tallyLine(year[0]).startsWith('Nobody'), true);
});

test('a day is given the last five notes that said something', () => {
  for (const quiet of [null, undefined, '', 'Nothing new.', 'nothing new', 'Nothing new today.', ' Nothing new, really. ']) assert.equal(noteCarries(quiet), false, String(quiet));
  assert.equal(noteCarries('Keith owes the receptionist a coffee.'), true);
  assert.equal(noteCarries('Nothing newer than the forms.'), true);
  const notes = ['one', 'Nothing new.', 'two', null, 'three', 'four', 'Nothing new today.', 'five', 'six'];
  assert.deepEqual(notesFor(notes), ['two', 'three', 'four', 'five', 'six']);
  // A quiet stretch moves nothing: the note from long ago is still there.
  assert.deepEqual(notesFor(['old', ...Array(30).fill('Nothing new.')]), ['old']);
});

test('there are no weekends: every week is the same seven working days', () => {
  assert.equal(Object.keys(WEEK).length, 7);
  for (const plan of year) {
    assert.ok(plan.shift.startsWith(WEEK[plan.date.weekday]), `day ${plan.date.day}: ${plan.shift}`);
    assert.doesNotMatch(plan.shift, /weekend|day off for|closed for the day/i);
    assert.equal(plan.match.rounds.length > 0, plan.game, `day ${plan.date.day}`);
  }
  // The week comes round: a day and the day a week on are the same day's work.
  for (let i = 0; i + 7 < year.length; i++) assert.equal(year[i].shift.split(',')[0], year[i + 7].shift.split(',')[0]);
  assert.match(promptFor(year[3], null), /no weekends at HERO CORP/);
  // Seven days a week, and seven different days: "every day in here is a Tuesday" is an office's joke (the creator, November 24, 2026).
  for (const plan of [year[0], year[200], year[YEAR_DAYS - 1]]) {
    const prompt = promptFor(plan, null);
    assert.match(prompt, /the company works all seven days\. Each day of the week has its own job here/);
    assert.match(prompt, /Nobody says the days are all the same day.*Thursday is the one that is theirs/);
    assert.doesNotMatch(prompt, /same seven days as the last|week with no end to it/);
  }
  for (const plan of year.slice(0, 7)) assert.doesNotMatch(plan.shift, /last week/, `day ${plan.date.day}`);
});

test('a scene is a recording: on tape inside the walls until there is a badge', () => {
  for (const plan of year.filter(p => !p.promoted)) assert.ok(!isOutside(plan.place), `day ${plan.date.day} is recorded on the street with no badge`);
  // The street still reaches the game, at the loading bay door.
  assert.ok(year.some(p => !p.promoted && p.place.door && p.present.some(n => n === 'A fireworks fan' || n === 'A construction worker')));
  assert.ok(PLACES.some(isOutside));
  const before = promptFor(year[20], null);
  assert.match(before, /THE RECORDING/);
  assert.match(before, /on tape only inside the walls/);
  assert.match(before, /free to walk out of the building/);
  assert.match(promptFor(year[PROMOTION_DAY], null), /wear badges now/);
  const general = promptFor(year.find(p => p.general)!, null);
  assert.match(general, /He remembers nobody/);
});

test('he is forgotten as the year goes on', () => {
  assert.equal(FORGETTING.at(-1)!.until, YEAR_DAYS);
  for (let i = 1; i < FORGETTING.length; i++) assert.ok(FORGETTING[i].until > FORGETTING[i - 1].until);
  assert.match(absenceOf(1), /^He left yesterday\./);
  assert.match(absenceOf(10), /Everybody has a theory/);
  // The prompt never hands over the words to ask it in, and no two days running bring him up the same way.
  for (let day = 1; day <= YEAR_DAYS; day++) assert.doesNotMatch(absenceOf(day), /where do you think he went/i);
  const how = (day: number) => COMES_UP.find(c => absenceOf(day).includes(c));
  for (let day = 1; day < DAILY_UNTIL; day++) assert.ok(how(day) && how(day) !== how(day + 1), `day ${day}`);
  assert.equal(new Set(Array.from({ length: COMES_UP.length }, (_, i) => how(i + 1))).size, COMES_UP.length);
  assert.equal(how(DAILY_UNTIL + 1), undefined);
  assert.match(absenceOf(150), /nobody goes back to it/);
  assert.match(absenceOf(YEAR_DAYS), /Almost nobody mentions him/);
  for (const plan of year) assert.ok(promptFor(plan, null).includes(absenceOf(plan.date.day)));

  // From day 181 most days do not bring him up at all. The fourth pass told every scene of the
  // stretch to count how long he had been gone, and someone did on 77 days of 107.
  assert.equal(FORGETTING.find(f => f.until === QUIET_FROM - 1)!.until, 180);
  const stretch = Array.from({ length: 300 - QUIET_FROM + 1 }, (_, i) => QUIET_FROM + i);
  const told = stretch.filter(comesUpOn);
  assert.ok(told.length <= stretch.length / 6 && told.length >= stretch.length / 9, `he comes up on ${told.length} of ${stretch.length} days`);
  for (let day = 1; day < QUIET_FROM; day++) assert.equal(comesUpOn(day), false);
  for (let day = QUIET_FROM; day <= YEAR_DAYS; day++) {
    const line = absenceOf(day);
    if (comesUpOn(day)) {
      const way = LATE_COMES_UP.find(w => line.includes(w.how))!;
      assert.ok(way, `day ${day}`);
      // Only the day that miscounts is handed the count.
      assert.equal(/He has been gone \d+ days/.test(line), !!way.counts, `day ${day}`);
      assert.doesNotMatch(line, /Nobody brings him up today/);
    } else {
      assert.match(line, /Nobody brings him up today, and nobody says or works out how long he has been gone/, `day ${day}`);
      assert.doesNotMatch(line, /\d/, `day ${day} is handed a number to say`);
      assert.doesNotMatch(line, /have to count|get it wrong/, `day ${day}`);
    }
  }
  // Every way comes round, the count among them and no more often than the rest.
  const ways = Array.from({ length: YEAR_DAYS }, (_, i) => i + 1).filter(comesUpOn).map(day => LATE_COMES_UP.findIndex(w => absenceOf(day).includes(w.how)));
  assert.equal(new Set(ways).size, LATE_COMES_UP.length);
  assert.equal(LATE_COMES_UP.filter(w => w.counts).length, 1);
  for (let i = 1; i < ways.length; i++) assert.notEqual(ways[i], ways[i - 1]);
  // A fixed day of the week would make him a weekly ritual.
  assert.notEqual(COMES_UP_EVERY % 7, 0);
  assert.ok(new Set(told.map(day => dateOf(day).weekday)).size >= 6);
  // The standing list of what people talk about stops naming him, too.
  assert.match(promptFor(year[100], null), /each other and the man who is not here\./);
  assert.doesNotMatch(promptFor(year[QUIET_FROM - 1], null), /each other and the man who is not here/);
  // Nor is a late scene handed the days since his last call, to work out aloud.
  const lateQuiet = year.find(p => p.date.day >= QUIET_FROM && !p.radio)!;
  assert.match(promptFor(lateQuiet, null), /Never Die Guy does not call today\./);
  assert.doesNotMatch(promptFor(lateQuiet, null), /Nobody has heard from Never Die Guy in/);
  const lateRadio = year.find(p => p.date.day >= QUIET_FROM && p.radio && !p.general)!;
  assert.match(promptFor(lateRadio, null), /nobody works out how long he has been gone or when he last called/);
  assert.match(promptFor(year.find(p => p.date.day < QUIET_FROM && p.date.day > 1 && !p.radio)!, null), /Nobody has heard from Never Die Guy in \d+ days?\. He does not call today\./);
  // The first week invents what they eat and drink, twice, and the note keeps it.
  assert.deepEqual(year.filter(p => p.errand).map(p => p.date.day), [3, 6]);
  assert.match(promptFor(year[2], null), /going up to the cafeteria/);
  assert.match(year.find(p => p.date.weekday === 'Sunday')!.shift, /truck that stocks the cafeteria does not come/);
});

test('a recording may carry a few sounds, and no stage directions', () => {
  const plan = year.find(p => !p.general && !p.radio && !p.hint && p.present.length === 2)!;
  const scene = readScene([
    'Keith Man: I am going across the street.',
    '[Coins on the table.]',
    'Mr. Kevin: Get me a coffee.',
    '[Keith stands up.]',
    '[He sighs.]',
    '[The coins scrape back across the table, slowly, one at a time, all of them.]',
    '[A door.]', '[Dice.]', '[A chair.]', '[A phone, far off.]',
  ].join('\n'), plan);
  assert.deepEqual(scene.lines.filter(l => l.sound).map(l => l.text), ['[Coins on the table.]', '[A door.]', '[Dice.]', '[A chair.]']);
  assert.equal(scene.lines.filter(l => l.sound).length, SOUNDS_MOST);
  assert.equal(spoken(scene).length, 2);
  assert.deepEqual(scene.struck.map(x => x.why), ['a sound that says what someone does', 'a sound that says what someone does', 'a sound over 48 characters', `more than ${SOUNDS_MOST} sounds`]);
  assert.ok(pageOf(plan, scene).includes('_[Coins on the table.]_'));
  // A sound is not a line of talk: it does not make a short scene long enough.
  assert.match(sceneHolds(scene, plan) ?? '', /only 2 lines/);
});

test('about one day in four has no game, and they bunch', () => {
  for (const seed of ['test', 'away', 'other']) {
    const y = planYear(seed);
    const idle = y.filter(p => !p.game);
    assert.equal(idle.length, NO_GAME_DAYS, seed);
    for (const plan of idle) {
      assert.equal(plan.match.rounds.length, 0);
      assert.equal(plan.match.winner, null);
      assert.equal(plan.general, null, `day ${plan.date.day}: he has no game to stop`);
      assert.ok(plan.noGame);
      assert.match(promptFor(plan, null), /NO GAME TODAY/);
      assert.doesNotMatch(promptFor(plan, null), /THE GAME\n|Do not change a throw/);
    }
    assert.ok(y[0].game, 'the year opens on a game');
    // A run of three or more, so the fourth day's dice mean something.
    assert.ok(y.some(p => p.game && p.idle >= 3), `${seed} never goes three days without`);
    for (let i = 1; i < y.length; i++) assert.equal(y[i].idle, y[i - 1].game ? 0 : y[i - 1].idle + 1);
    const back = y.find(p => p.game && p.idle >= 3)!;
    assert.match(promptFor(back, null), new RegExp(`first game in ${back.idle} days`));
  }
});

test('the fixed scenes: Keith tries to leave, and the last day is lunch', () => {
  const leaving = year[LEAVING_DAY - 1];
  assert.equal(leaving.game, false);
  assert.equal(leaving.general, null);
  assert.equal(leaving.stepsOut, null);
  assert.match(leaving.milestone ?? '', /right to leave/);
  assert.match(promptFor(leaving, null), /He does not go/);
  const last = year[YEAR_DAYS - 1];
  assert.equal(last.game, false);
  assert.match(last.milestone ?? '', /lunch/);
  assert.match(last.milestone ?? '', /Nobody here knows that anything happens tomorrow/);
  assert.equal(last.date.weekday, year[0].date.weekday, 'fifty-two weeks and a day: the year ends on the day it began');
});

test('everyone who walks in wants something, and sometimes a word outside', () => {
  for (const plan of year) {
    assert.deepEqual(Object.keys(plan.wants), plan.present.slice(2), `day ${plan.date.day}`);
    const prompt = promptFor(plan, null);
    for (const name of plan.present.slice(2)) assert.ok(prompt.includes(`Came in wanting: ${plan.wants[name]}.`));
    if (plan.stepsOut) {
      assert.ok(plan.present.slice(2).includes(plan.stepsOut.who));
      assert.match(plan.stepsOut.takes, /^(Keith Man|Mr\. Kevin)$/);
      assert.ok(plan.stepsOut.stays.length >= 1, 'the microphone stays with someone');
      assert.ok(!plan.stepsOut.stays.includes(plan.stepsOut.who) && !plan.stepsOut.stays.includes(plan.stepsOut.takes));
      assert.equal(plan.general, null);
      assert.match(prompt, /A WORD OUTSIDE/);
    }
  }
  const words = year.filter(p => p.stepsOut).length;
  assert.ok(words >= 5 && words <= 40, `${words} words outside`);
});

test('some days the General stays, and once it is the argument he remembers', () => {
  for (const seed of ['test', 'away']) {
    const y = planYear(seed);
    const stays = y.filter(p => p.generalStays);
    assert.ok(stays.length >= 2 && stays.length <= 16, `${seed}: ${stays.length}`);
    for (const plan of stays) assert.equal(plan.general, 'walks in');
    const argument = y.filter(p => /disputed a call/.test(p.generalStays ?? ''));
    assert.equal(argument.length, 1, seed);
    assert.ok(argument[0].date.day >= 240);
    assert.match(promptFor(argument[0], null), /no idea the man was Keith Man/);
    assert.match(promptFor(stays[0], null), /Give him the scene/);
  }
  const plan = year.find(p => p.generalStays)!;
  const [a, b] = plan.present;
  const long = [...Array.from({ length: 6 }, (_, i) => `${i % 2 ? b : a}: Before ${i}.`), ...Array.from({ length: 8 }, (_, i) => (i % 2 ? `${a}: Sir ${i}.` : `The General: And another thing ${i}.`))].join('\n');
  assert.equal(sceneHolds(readScene(long, plan), plan), null);
  const quiet = [...Array.from({ length: 12 }, (_, i) => `${i % 2 ? b : a}: Before ${i}.`), 'The General: Gentlemen.'].join('\n');
  assert.match(sceneHolds(readScene(quiet, plan), plan) ?? '', /said almost nothing/);
});

test('nothing small comes round again inside a week, and the dice are not read out', () => {
  // The first written week borrowed a pen on four days of seven and came back early on three.
  const wrinkle = (i: number) => year[i].shift.slice(WEEK[year[i].date.weekday].length + 1);
  for (let i = 0; i < year.length; i++) {
    for (let back = 1; back <= REST.wrinkle && i - back >= 0; back++) {
      // The two tellings of the same event differ by the promotion, so the day it falls is let off.
      if (year[i].promoted !== year[i - back].promoted) continue;
      assert.notEqual(wrinkle(i), wrinkle(i - back), `day ${i + 1} repeats day ${i + 1 - back}`);
    }
  }
  const staffWants = year.flatMap(p => Object.entries(p.wants).filter(([name]) => name !== 'Stitch-Up Girl' && p.date.day !== SHELVES_DAY).map(([, want]) => want));
  for (let i = 0; i < staffWants.length; i++) assert.ok(!staffWants.slice(Math.max(0, i - REST.want), i).includes(staffWants[i]), staffWants[i]);
  const hers = year.flatMap(p => (p.wants['Stitch-Up Girl'] ? [p.wants['Stitch-Up Girl']] : []));
  for (let i = 0; i < hers.length; i++) assert.ok(!hers.slice(Math.max(0, i - REST.stitchWant), i).includes(hers[i]), hers[i]);

  const game = year.find(p => p.game)!;
  assert.ok(promptFor(game, null).includes(`at most ${DICE_LINES_MOST} lines`));
  assert.ok(!promptFor(year.find(p => !p.game)!, null).includes('Nobody calls every throw'));
});

test('the creator\'s rulings on who knows whom and what they take are in every prompt', () => {
  // November 22, 2026: they have not met him and feel they know him; Keith does not smoke; the food is the company's.
  for (const plan of [year[0], year[100], year[PROMOTION_DAY], year[YEAR_DAYS - 1]]) {
    const prompt = promptFor(plan, null);
    assert.match(prompt, /have never met him/);
    assert.match(prompt, /poster child/);
    assert.match(prompt, /is taken for granted/);
    assert.match(prompt, /He is a runner and does not smoke/);
    assert.match(prompt, /he coughs when he does/);
    assert.match(prompt, /sandwiches in shrink wrap/);
    assert.match(prompt, /Nobody at the game drinks on the job/);
    assert.doesNotMatch(prompt, /deli|sandwich place/i);
    // The same evening: the K-Crew is the pair's own name, they share an apartment, the show is what sells,
    // and what fills each of them up is told as direction, never in the two words he used for it.
    assert.match(prompt, /under the name the K-Crew/);
    assert.match(prompt, /It is only ever the two of them: nobody else is in it/);
    assert.match(prompt, /share an apartment in Jersey City, and the rent/);
    assert.match(prompt, /the spectacular is what sells/);
    assert.match(prompt, /What fills him up is being seen to win/);
    assert.match(prompt, /What fills him up is a thing done in its order/);
    assert.doesNotMatch(prompt, /There is no team|\bglory\b|\bcontrol\b/i);
  }
  assert.match(promptFor(year[0], null), /contract as a pair/);
  assert.match(promptFor(year[PROMOTION_DAY], null), /came up as contractors under the name the K-Crew/);
  assert.match(promptFor(year.find(p => p.general)!, null), /He talks, and at length/);
  assert.match(promptFor(year.find(p => p.present.includes('Stitch-Up Girl'))!, null), /Never Die Guy used to smoke with her/);
  // In their class for ten years, and they do not know each other (the same day).
  assert.match(promptFor(year.find(p => p.present.includes('Stitch-Up Girl'))!, null), /she does not know them[\s\S]*Playing dice together does not change it/);
  assert.match(promptFor(year.find(p => p.general)!, null), /He drinks, and he does not gamble/);
});

test('a week has something to look forward to, the daily update comes round, and her numbers get checked', () => {
  // One thing a week, from the season, and not the same thing again inside a month.
  const weeks = Array.from({ length: 53 }, (_, w) => year[w * 7]).filter(Boolean);
  for (const [w, first] of weeks.entries()) {
    for (const plan of year.slice(w * 7, w * 7 + 7)) assert.equal(plan.forward, first.forward, `day ${plan.date.day}`);
    assert.ok(Object.values(LOOKING_FORWARD).some(list => list.includes(first.forward)));
    for (let back = 1; back <= FORWARD_REST && w - back >= 0; back++) assert.notEqual(first.forward, weeks[w - back].forward, `week ${w + 1}`);
    // It is told to the scene on show night and now and then besides: told daily, it was said daily.
    for (const plan of year.slice(w * 7, w * 7 + 7)) {
      assert.equal(promptFor(plan, null).includes(`looking forward to ${first.forward}.`), plan.forwardToday, `day ${plan.date.day}`);
      if (plan.showNight) assert.ok(plan.forwardToday);
    }
  }
  for (const plan of year) assert.doesNotMatch(promptFor(plan, null), /can(?:no|')t come fast enough/i);
  const told = year.filter(p => p.forwardToday).length;
  assert.ok(told > 70 && told < 130, `${told} days`);
  // The update's standing line hands over no slogan to repeat.
  for (const plan of [year[0], year[50]]) assert.doesNotMatch(promptFor(plan, null), /by the horns/);

  // The update is a standing fact every day, and quoted on some.
  for (const plan of [year[0], year[200], year[YEAR_DAYS - 1]]) assert.match(promptFor(plan, null), /the daily update in Never Die Guy's name/);
  const quoted = year.filter(p => p.update);
  assert.ok(quoted.length > 50 && quoted.length < 140, `${quoted.length} days quote the update`);
  for (const plan of quoted.slice(0, 20)) assert.match(promptFor(plan, null), /This morning's daily update is on someone's mind/);
  assert.equal(year[YEAR_DAYS - 1].update, false);

  // Math is the dice's (the creator: "i dont come to your house and make you do math").
  for (const plan of [year[0], year[9], year[300]]) assert.match(promptFor(plan, null), /Numbers belong to the dice/);
  for (const plan of year) assert.doesNotMatch(plan.shift, /counted again|numbers disagree/);

  // Her numbers: only when she is there, and not on a day the General takes.
  const numbers = year.filter(p => p.herNumber);
  assert.ok(numbers.length >= 5, `${numbers.length} days check a number of hers`);
  for (const plan of numbers) {
    assert.ok(plan.present.includes('Stitch-Up Girl') && !plan.general);
    assert.match(promptFor(plan, null), /a reason today to question it or use it\. She stands by it and owes them no explanation/);
    // The line once suggested the question, and nine scenes of nine asked it (days 181 to 283 of the run).
    assert.doesNotMatch(promptFor(plan, null), /arithmetic|how old|was she even here/i);
  }
});

// ---------------------------------------------------------------------------
// The run's bookkeeping, as --redo relies on it
// ---------------------------------------------------------------------------

test('a day\'s file carries the plan\'s facts, and knows when the plan has moved under it', () => {
  const plan = year[11];
  const record = plannedAs(plan);
  assert.equal(record.day, 12);
  assert.deepEqual(Object.keys(record).slice(0, 3), ['day', 'date', 'place']);
  assert.deepEqual(planMoved(record, plan), [], 'a file written from this plan has nothing moved');
  assert.deepEqual(planMoved(JSON.parse(JSON.stringify(record)), plan), [], 'and not after a trip through JSON');
  assert.deepEqual(planMoved({ ...record, present: [...record.present, 'The clerk'], tally: { ...record.tally, 'Keith Man': 999 } }, plan), ['present', 'tally']);
  assert.deepEqual(planMoved(plannedAs(year[12]), plan).slice(0, 2), ['day', 'date'], 'another day is another plan');
  // A day with no game keeps no rounds, so a file from a day whose game was planned away reads as moved.
  const quiet = year.find(p => !p.game)!;
  assert.deepEqual(plannedAs(quiet).match.rounds, []);
  assert.ok(planMoved({ ...plannedAs(quiet), game: true }, quiet).includes('game'));
});

test('one page of year.md is written again where it was, once, and never guessed at', () => {
  const scene = (text: string) => ({ lines: [{ who: 'Keith Man', text }], note: null, struck: [] });
  const md = [1, 2, 3].map(d => `${pageOf(year[d - 1], scene(`Day ${d} as written.`))}\n`).join('');
  const again = pageOf(year[1], scene('Day 2 again.'));
  const out = replacePage(md, 2, again)!;
  assert.ok(out.includes('Day 2 again.') && !out.includes('Day 2 as written.'));
  assert.ok(out.includes('Day 1 as written.') && out.includes('Day 3 as written.'));
  assert.equal(out.indexOf('## Day 1:') < out.indexOf('## Day 2:') && out.indexOf('## Day 2:') < out.indexOf('## Day 3:'), true, 'the order holds');
  assert.equal(replacePage(out, 2, again), out, 'written again with the same page, the file is the same');
  assert.equal(replacePage(md, 2, again)!.match(/^## Day /gm)!.length, 3);
  // A restart by hand once left a day's page in the file twice. Written again, the day has one page.
  const doubled = `${md}${pageOf(year[1], scene('Day 2 left behind.'))}\n`;
  const once = replacePage(doubled, 2, again)!;
  assert.equal(once.match(/^## Day 2:/gm)!.length, 1);
  assert.ok(!once.includes('left behind'));
  assert.equal(once.match(/^## Day /gm)!.length, 3);
  // Day 12 is not day 1 or day 120.
  const long = [1, 12, 120].map(d => `${pageOf(year[d - 1], scene(`Day ${d}.`))}\n`).join('');
  const twelve = replacePage(long, 12, pageOf(year[11], scene('Twelve again.')))!;
  assert.ok(twelve.includes('Day 1.') && twelve.includes('Day 120.') && twelve.includes('Twelve again.') && !twelve.includes('Day 12.'));
  assert.equal(replacePage(md, 4, again), null, 'a day with no page is nobody\'s to place');
  assert.equal(replacePage('', 1, again), null);
});

test('a jsonl file loses one day\'s entries and keeps the rest as they were', () => {
  const lines = [{ day: 11, struck: ['a'] }, { day: 12, struck: ['b'] }, { day: 12, struck: ['c'] }, { day: 13, struck: ['d'] }];
  const file = `${lines.map(l => JSON.stringify(l)).join('\n')}\n`;
  const out = withoutDay(file, 12);
  assert.deepEqual(out.trim().split('\n').map(l => JSON.parse(l).day), [11, 13]);
  assert.ok(out.endsWith('\n') && !out.endsWith('\n\n'));
  assert.equal(withoutDay(file, 99), file, 'a day with no entry changes nothing');
  assert.equal(withoutDay(withoutDay(withoutDay(file, 11), 12), 13), '', 'the last entry gone leaves an empty file');
  assert.equal(withoutDay('', 12), '');
  assert.equal(withoutDay('not json\n{"day":12}\n', 12), 'not json\n', 'a line that is not JSON is left alone');
});

// ---------------------------------------------------------------------------
// The mood ledger: a layer over the plan
// ---------------------------------------------------------------------------

/** The year that is being written, by its own seed: the ledger's numbers are read off this one. */
const away = planYear('away');
const chatbase = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'chatbase', 'year', 'days.json');

test('the mood ledger moves nothing in the plan: every fact, the written days and the year\'s counts stand', () => {
  // Every fact of every day but the ledger's own, as it was before the ledger was built. A change
  // to the planner that is meant to move the plan changes this line on purpose; the ledger never may.
  const bare = away.map(plan => { const { mood: _mood, ...rest } = plannedAs(plan); return rest; });
  // Moved on purpose on November 24, 2026, from day 181 on: the first warm day became one day,
  // Clausen's second message is known by its number, and sixteen days carry a direction.
  assert.equal(createHash('sha256').update(JSON.stringify(bare)).digest('hex'), '77aff691cd1895ddbb7fa6752b78415e8f263fe740825b1b6b0919a7daba0386');
  // Days 1 to 180 are written and are not being written again. Their facts are what they were
  // before that change, to the letter: this is the old line's own hash of them.
  const firstHalf = bare.slice(0, QUIET_FROM - 1).map(({ direction, ...rest }) => { assert.equal(direction, null); return rest; });
  assert.equal(createHash('sha256').update(JSON.stringify(firstHalf)).digest('hex'), 'a55b206a4a6ca00345a0878bfdfe741d0ad57de05da2e1cc207be5b77e6f5434');

  // The written days read as moved on the fields that were added after them, and on nothing else.
  // On a checkout with the chatbase, that is: the plan's own hashes above hold without it.
  if (fs.existsSync(chatbase)) {
    const file = JSON.parse(fs.readFileSync(chatbase, 'utf8')) as { seed: string; days: (ReturnType<typeof plannedAs>)[] };
    assert.equal(file.seed, 'away');
    assert.ok(file.days.length >= 21);
    for (const record of file.days) {
      const added = [...('forwardToday' in record ? [] : ['forwardToday']), ...('mood' in record ? [] : ['mood'])];
      assert.deepEqual(planMoved(record, away[record.day - 1]), added, `day ${record.day}`);
    }
    for (const record of file.days.slice(0, 21)) assert.ok(planMoved(record, away[record.day - 1]).every(k => k === 'forwardToday' || k === 'mood'));
  }

  // The counts the free plan prints for the year, as they stood before the ledger.
  const count = (t: (p: typeof away[number]) => boolean) => away.filter(t).length;
  assert.deepEqual(
    [count(p => !!p.match.winner), count(p => !!p.general), count(p => p.showNight && p.game && !p.general), count(p => !p.game), count(p => !!p.generalStays), count(p => !!p.stepsOut), count(p => p.radio), count(p => p.present.includes('Stitch-Up Girl')), count(p => !!p.hint)],
    [189, 51, 34, 91, 12, 26, 28, 129, 19],
  );
  const last = away[YEAR_DAYS - 1].tally;
  assert.deepEqual([last['Mr. Kevin'], last['Stitch-Up Girl'], last['Keith Man'], last['The clerk'], last['The security guard']], [680, 2, -428, 127, -195]);

  // And it is a function of the plan alone: laid over the same days again, it reads the same.
  assert.deepEqual(moodYear('away', away), away.map(p => p.mood));
  assert.notDeepEqual(moodYear('another', away), away.map(p => p.mood), 'its dice are its own');
});

test('each of the two is measured against his own ordinary, so a day in four has something to tell', () => {
  for (const who of MOODED) {
    const c = moodCount(away, who);
    assert.ok(c.toTell >= YEAR_DAYS / 6 && c.toTell <= YEAR_DAYS / 3, `${who}: ${c.toTell} days to tell`);
    assert.ok(c.starved > 0 && c.overfed > 0, `${who} is both starved and overfed in the year`);
    assert.ok(c.short > 30 && c.short < 80, `${who}: ${c.short} short nights`);
    assert.equal(STRETCHES.map(s => moodCount(away.filter(p => stretchOf(p) === s), who).days).reduce((a, b) => a + b, 0), YEAR_DAYS);
  }
  for (const [i, plan] of away.entries()) {
    for (const who of MOODED) {
      const m = plan.mood[who];
      assert.ok(Math.abs(m.level) <= MOOD.most);
      assert.equal(m.state, m.level <= -MOOD.at ? 'starved' : m.level >= MOOD.at ? 'overfed' : null);
      for (const kind of m.fed) assert.ok(FEEDS[who][kind], `${kind} is a feed of ${who}'s`);
      // Sleep is a gate with a one-day lag: after a short night a good day does not lift him.
      // What still moves him up is time, one step back toward nothing.
      if (m.short && i > 0) assert.ok(m.level <= Math.max(away[i - 1].mood[who].level, Math.min(0, away[i - 1].mood[who].level + 1)), `day ${plan.date.day}, ${who}`);
    }
    // A late show is the night before, and it is both of them: they share the truck and the apartment.
    if (plan.mood['Keith Man'].short === 'show') {
      assert.ok(away[i - 1].showNight);
      assert.equal(plan.mood['Mr. Kevin'].short, 'show');
      assert.notEqual(stretchOf(away[i - 1]), 'Autumn');
      assert.notEqual(stretchOf(away[i - 1]), 'Winter');
    }
  }
  // What costs him never waits behind a win. The morning after a late show, a watched win with the
  // General walking in leaves Keith exactly where the walk-in alone would: the win waits, the cost lands.
  const at = away.findIndex((p, i) => p.showNight && stretchOf(p).startsWith('Summer') && i > 30 && i + 1 < YEAR_DAYS);
  const next = away[at + 1];
  const walkedIn = { ...next, game: true, general: 'walks in' as const, generalStays: null, present: ['Keith Man', 'Mr. Kevin', 'The clerk'] };
  const both = { ...walkedIn, match: { ...next.match, players: ['Keith Man', 'Mr. Kevin'] as [string, string], winner: 'Keith Man' } };
  const costOnly = { ...walkedIn, match: { ...next.match, winner: null } };
  const after = (day: typeof both | typeof costOnly) => moodYear('away', [...away.slice(0, at + 1), day])[at + 1]['Keith Man'];
  assert.deepEqual(after(both).fed.sort(), ['seenWin', 'walkIn']);
  assert.deepEqual(after(costOnly).fed, ['walkIn']);
  assert.equal(after(both).short, 'show');
  assert.equal(after(both).level, after(costOnly).level);
  // Every summer show runs late.
  for (const [i, plan] of away.entries()) if (plan.showNight && stretchOf(plan).startsWith('Summer') && i + 1 < YEAR_DAYS) assert.equal(away[i + 1].mood['Keith Man'].short, 'show');
  // His ordinary feeds nothing: Keith losing to Kevin with nobody there, Kevin winning a game that reached its count.
  const plain = away.find(p => p.present.length === 2 && p.match.winner === 'Mr. Kevin' && !p.showNight && p.date.day !== PROMOTION_DAY)!;
  assert.deepEqual(plain.mood['Keith Man'].fed, []);
  assert.ok(plain.mood['Mr. Kevin'].fed.every(kind => kind === 'kept' || kind === 'clean'));
});

test('no scene is told a mood: the prompt does not read the ledger, and its causes carry no score', () => {
  for (const plan of [away[1], away[109], away[351], away[YEAR_DAYS - 1]]) {
    const other = { ...plan, mood: away[(plan.date.day + 40) % YEAR_DAYS].mood };
    assert.equal(promptFor(plan, null), promptFor(other, null));
    assert.doesNotMatch(promptFor(plan, null), /starved|overfed|\bmood\b|short night/i);
  }
  let told = 0;
  for (const plan of away) {
    for (const who of MOODED) {
      const causes = causesOf(away, plan.date.day, who);
      const m = plan.mood[who];
      assert.equal(causes.length > 0, !!m.short || !!m.state, `day ${plan.date.day}, ${who}`);
      for (const line of causes) {
        told++;
        // Causes, and never a score, a state or a feeling.
        assert.doesNotMatch(line, /starved|overfed|\bmood\b|tired|glory|control|[+-]\d|level/i, line);
      }
    }
    assert.match(moodLine(plan), /^Keith [+-]?\d.* \| Kevin [+-]?\d/);
  }
  assert.ok(told > 150);
});

// ---------------------------------------------------------------------------
// The read of the fourth pass (November 24, 2026): what a scene is told from day 181
// ---------------------------------------------------------------------------

test('the first warm day is one day, and Clausen\'s second message is known by its number', () => {
  for (const days of [year, away]) {
    const first = days.filter(p => /first warm day/i.test(p.season));
    assert.equal(first.length, 1, `${first.length} first warm days`);
    const again = days.filter(p => WARM_AGAIN.includes(p.season));
    assert.ok(again.length >= 5, `${again.length} warm days after it`);
    assert.ok(again.every(p => p.date.day > first[0].date.day));
    assert.equal(new Set(again.map(p => p.season)).size, WARM_AGAIN.length);
    // Each one is still spring's, on the day the dice picked the line.
    for (const plan of [...first, ...again]) assert.ok(plan.date.month >= 3 && plan.date.month <= 5, `day ${plan.date.day}`);
  }
  // A reader's page sets the scene with the weather: no two days of the year are both the first.
  assert.equal(away.filter(p => pageOf(p, { lines: [], note: null, struck: [] }).includes('The first warm day')).length, 1);

  const calls = away.filter(p => p.hint?.startsWith(HINTS[2]));
  assert.ok(calls.length >= 2);
  assert.equal(calls[0].hint, HINTS[2]);
  for (const plan of calls.slice(1)) {
    assert.match(plan.hint!, /The number on the message pad is the same as last time/);
    assert.match(plan.hint!, /nobody says he or she/);
    assert.ok(plan.hint!.endsWith('It is not the first time this year.'));
    // The days up to 180 stand as written: her second message is after them.
    assert.ok(plan.date.day >= QUIET_FROM, `day ${plan.date.day}`);
  }
});

test('a directed day is told one thing more, in the year it was written for and with the room it needs', () => {
  const days = Object.keys(DIRECTED).map(Number);
  assert.ok(days.length >= 10);
  for (const day of days) {
    const plan = away[day - 1];
    const directed = DIRECTED[day];
    // The plan already has who the direction needs: none is dropped in the year it was written for.
    for (const name of directed.needs ?? []) assert.ok(plan.present.includes(name), `day ${day} needs ${name}`);
    if (directed.radio) assert.ok(plan.radio, `day ${day} needs the radio`);
    assert.equal(plan.direction, directed.tells);
    assert.ok(promptFor(plan, null).includes(`Today, in particular: ${directed.tells}`));
    assert.equal(plannedAs(plan).direction, directed.tells);
    // It is the talk's: no dash, no name the year does not have, and nothing the reader's page prints.
    assert.doesNotMatch(directed.tells, /[\u2014\u2013]|--|Clausen|\bNDG\b/);
    assert.ok(!pageOf(plan, { lines: [], note: null, struck: [] }).includes(directed.tells));
    assert.ok(day >= QUIET_FROM, 'the days before 181 stand as written');
  }
  // A kept day is not written again, so it is told nothing.
  for (const day of KEPT_DAYS) {
    assert.equal(DIRECTED[day], undefined, `day ${day} is kept`);
    assert.equal(away[day - 1].direction, null);
  }
  assert.equal(away.filter(p => p.direction).length, days.length);
  // In any other year no day has one: they name what this year's scenes said.
  assert.notEqual(DIRECTED_SEED, 'test');
  assert.ok(year.every(p => p.direction === null));
  for (const plan of year) assert.doesNotMatch(promptFor(plan, null), /Today, in particular/);
  // The message for Stitch is paid off with her in the room, and the days between leave it alone.
  assert.match(DIRECTED[281].tells, /Nothing you can send/);
  assert.match(DIRECTED[287].tells, /he asked if you were around/);
  assert.ok(away[286].present.includes('Stitch-Up Girl'));
});

test('Kevin wants something of his own every fifth day, late, on a day with nothing else asked of it', () => {
  for (const days of [year, away]) {
    const wanting = days.filter(p => hisOwnOn(p));
    assert.ok(wanting.length >= 20 && wanting.length <= 37, `${wanting.length} days`);
    for (const plan of wanting) {
      const day = plan.date.day;
      assert.ok(day >= QUIET_FROM && day % HIS_OWN_EVERY === 0 && !comesUpOn(day) && !plan.direction && !plan.generalStays && !plan.milestone, `day ${day}`);
      assert.ok(HIS_OWN.includes(hisOwnOn(plan)!));
      assert.ok(promptFor(plan, null).includes(`Today Mr. Kevin wants something for himself, and it is not the count or the forms: ${hisOwnOn(plan)}.`));
    }
    for (const plan of days.filter(p => !hisOwnOn(p))) assert.doesNotMatch(promptFor(plan, null), /wants something for himself/);
    // Each comes round, and never the same one twice running.
    assert.equal(new Set(wanting.map(p => hisOwnOn(p))).size, HIS_OWN.length);
    for (let i = 1; i < wanting.length; i++) assert.notEqual(hisOwnOn(wanting[i]), hisOwnOn(wanting[i - 1]));
  }
  // Direction, in this file's words: never the two words the creator used for what fills them.
  for (const want of HIS_OWN) assert.doesNotMatch(want, /\bglory\b|\bcontrol\b|[\u2014\u2013]/i);
  assert.equal(hisOwnOn(away[YEAR_DAYS - 1]), null, 'the last day is lunch');
});

test('how to write it: contractions, an old subject needs a reason, and a joke changes what somebody does', () => {
  for (const plan of [year[0], year[200], away[285], year[YEAR_DAYS - 1]]) {
    const prompt = promptFor(plan, null, ['Keith still has not moved the box.']);
    assert.match(prompt, /Everybody talks in contractions/);
    assert.match(prompt, /An old subject comes up only when one person has a reason to bring it up today/);
    assert.match(prompt, /A running joke is never said again the way it was said/);
    assert.match(prompt, /said in passing, as a thing already settled/);
    // The notes are what is true, and no longer a list of things to talk about.
    assert.match(prompt, /THE LAST FEW DAYS \(what is true now, so today does not contradict it; most of it is left alone today\)/);
    assert.ok(prompt.includes('- Keith still has not moved the box.'));
  }
});

test('a reader\'s page does not print the direction of the day Keith tries to leave', () => {
  const scene = { lines: [{ who: 'Keith Man', text: 'I am going across the street.' }], note: null, struck: [] };
  const leaving = pageOf(year[LEAVING_DAY - 1], scene);
  assert.doesNotMatch(leaving, /Give it the room to get past the joke|right to leave/);
  assert.ok(leaving.includes('**Keith Man:** I am going across the street.'));
  // The book's fixed days are still set out above the scene.
  assert.ok(pageOf(year[0], scene).includes(`_${year[0].milestone}_`));
  assert.ok(pageOf(year[SHELVES_DAY - 1], scene).includes(`_${year[SHELVES_DAY - 1].milestone}_`));
  assert.ok(pageOf(year[YEAR_DAYS - 1], scene).includes(`_${year[YEAR_DAYS - 1].milestone}_`));
});

test('a kept day stands as written under today\'s plan, and its page comes back from its file', () => {
  const plan = away[253];
  const written = { ...plannedAs(plan), season: 'The first warm day, and every window is open.', lines: [{ who: '', text: '[Dice on the front desk.]', sound: true as const }, { who: 'Keith Man', text: 'He talks like a guy selling trucks.' }], note: 'The receiving hand has started eating lunch at the front desk.', model: 'claude-opus-5-5' };
  // The weather's line was reworded under it, and nothing else.
  assert.deepEqual(planMoved(written, plan), ['season']);
  const kept = keptAs(written, plan);
  assert.deepEqual(planMoved(kept, plan), []);
  assert.equal(kept.kept, true);
  assert.deepEqual(kept.lines, written.lines);
  assert.equal(kept.note, written.note);
  assert.equal(kept.model, written.model);
  const page = pageOf(plan, sceneOf(kept));
  assert.ok(page.includes('**Keith Man:** He talks like a guy selling trucks.') && page.includes('_[Dice on the front desk.]_'));
  assert.deepEqual(keptAs(kept, plan), kept, 'kept twice is kept once');
});

test('a line over the cap is kept as two or three, split where its sentences end', () => {
  const plan = year.find(p => p.general === 'walks in' && !p.generalStays)!;
  const [a, b] = plan.present;
  // Day 192 of the run, struck whole when it was written: 248 characters, four sentences.
  const corridor = 'It said a corridor is only secure if somebody stands in it. I was standing in corridors before either of you could stand. In the desert we had no corridors, we had sand, and the sand was secure because nobody wanted it. You understand?';
  assert.ok(corridor.length > SCENE_LINE_MOST);
  const { turns, over } = inTurns(corridor);
  assert.equal(turns.length, 2);
  assert.deepEqual(over, []);
  for (const turn of turns) assert.ok(turn.length <= SCENE_LINE_MOST, turn);
  assert.equal(turns.join(' '), corridor, 'every word, in order');
  // A line under the cap is one line, as it was.
  assert.deepEqual(inTurns('Press it.'), { turns: ['Press it.'], over: [] });

  // One sentence over the cap cannot be broken: it is struck alone, and its neighbours stay, apart.
  const runOn = `Did I say close it, I said who left it, ${'and another thing, '.repeat(9)}and the sandwiches.`;
  assert.ok(runOn.length > SCENE_LINE_MOST);
  assert.deepEqual(inTurns(`Who is this? ${runOn} Never mind.`), { turns: ['Who is this?', 'Never mind.'], over: [runOn] });
  assert.deepEqual(inTurns(runOn), { turns: [], over: [runOn] });

  // In a scene: both lines are his, the cap holds, and only the run-on is in the struck log.
  const before = Array.from({ length: 10 }, (_, i) => `${i % 2 ? b : a}: Before ${i}.`);
  const scene = readScene([...before, `The General: ${corridor}`, `The General: Who is this? ${runOn} Never mind.`].join('\n'), plan);
  assert.deepEqual(scene.lines.slice(10), [...turns, 'Who is this?', 'Never mind.'].map(text => ({ who: 'The General', text })));
  assert.deepEqual(scene.struck, [{ line: `The General: ${runOn}`, why: `over ${SCENE_LINE_MOST} characters` }]);
  // The two tries at day 284 were turned away for this: one line of him left after the strike.
  assert.equal(sceneHolds(readScene([...before, 'The General: You, Kirk.', `The General: ${corridor}`].join('\n'), plan), plan), null);

  // The rules are read on the line as it was said: a dash in its last sentence strikes all of it.
  const dashed = readScene(`${a}: ${corridor} Or - never mind.`, plan);
  assert.deepEqual(dashed.lines, []);
  assert.deepEqual(dashed.struck.map(st => st.why), ['a dash']);
  // And a name this year does not have, wherever it falls.
  assert.deepEqual(readScene(`${a}: ${corridor} Ask Boo G.`, plan).struck.map(st => st.why), ['names something this year does not have']);
});

test('the General is told how to go on wherever he is, and the update and her number hand over no words', () => {
  const walksIn = year.find(p => p.general === 'walks in' && !p.generalStays)!;
  const stays = year.find(p => p.generalStays)!;
  const calls = year.find(p => p.general === 'calls')!;
  for (const plan of [walksIn, stays, calls]) assert.ok(promptFor(plan, null).includes(HOW_HE_GOES_ON), plan.general!);
  assert.ok(!promptFor(year.find(p => !p.general)!, null).includes(HOW_HE_GOES_ON));
  assert.match(HOW_HE_GOES_ON, /short sentences.*another line of his own/);
  // What he is given to do, and no device for doing it: told to let a word set him off, he echoed one on every line.
  assert.match(HOW_HE_GOES_ON, /because he wanted something\. Let him remember one thing in inconvenient detail and forget something the person in front of him needs/);
  assert.doesNotMatch(HOW_HE_GOES_ON, /set him off/);

  // The update: what somebody did because of it. "Means it" was said as "I liked it" on ten days of twenty-seven.
  const staffed = year.find(p => p.update && p.present.length > 2)!;
  const alone = year.find(p => p.update && p.present.length === 2)!;
  assert.match(promptFor(staffed, null), new RegExp(`${staffed.present[staffed.present.length - 1]} quotes it\\. Let us hear what the speaker did because of it this morning, or what they want somebody here to do now\\.`));
  assert.match(promptFor(alone, null), /One of the two quotes it, not kindly, and nobody settles whether it was really him\./);
  for (const plan of [staffed, alone]) {
    assert.doesNotMatch(promptFor(plan, null), /means it/);
    assert.match(promptFor(plan, null), /obody settles whether it was really him/);
  }
});

test('the last stretch: somebody hears it another way every third day, and the clerk\'s offer is left alone for a while', () => {
  // By the day's number, never before day 288, and never on a day asked for something else.
  for (const plan of away) {
    const told = promptFor(plan, null).includes(HEARD_OTHERWISE);
    assert.equal(told, heardOtherwiseOn(plan), `day ${plan.date.day}`);
    if (told) assert.ok(plan.date.day >= HEARD_FROM && plan.date.day % 3 === 0 && !plan.direction && !plan.milestone && !hisOwnOn(plan), `day ${plan.date.day}`);
  }
  const heard = away.filter(heardOtherwiseOn).length;
  assert.ok(heard >= 15 && heard <= 26, `${heard} days`);
  assert.doesNotMatch(HEARD_OTHERWISE, /Kenneth|in charge|boardwalk/, 'how, and none of the words it was read from');

  // The offer: told to the year it was made in, while day 285's note is still handed on, and to no other year.
  const [row] = LEFT_ALONE;
  for (const plan of away) assert.equal(promptFor(plan, null).includes(row.tells), plan.date.day >= row.from && plan.date.day <= row.to, `day ${plan.date.day}`);
  for (const plan of year) assert.ok(!promptFor(plan, null).includes(row.tells));
  // It is the prompt's: a day's file does not carry it, so the plan's hash above did not move for it.
  assert.ok(!('leftAlone' in plannedAs(away[row.from - 1])));
});
