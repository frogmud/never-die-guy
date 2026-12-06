#!/usr/bin/env npx tsx
/**
 * The year away, as a command: the 365 days Never Die Guy is gone, written
 * one scene a day, in order, and picked up again wherever the last run stopped.
 *
 * Usage:
 *   tsx scripts/year-away-sim.ts                  the plan: free, no key, nothing written
 *   tsx scripts/year-away-sim.ts --use-claude     writes the next days into logs/year-<seed>/
 *   tsx scripts/year-away-sim.ts --extract        rebuilds chatbase/year/ from that run
 *   tsx scripts/year-away-sim.ts --redo=D         writes day D again, in place, and nothing else
 *   tsx scripts/year-away-sim.ts --reread         the next day from a reply the run turned away, read again: free, no key
 *   tsx scripts/year-away-sim.ts --mood           the year's mood ledger: free, a line a day, and the counts by season
 *   tsx scripts/year-away-sim.ts --told=D         what a scene would be told of day D's mood, were it told: no prompt is
 *
 * Options:
 *   --days=N      How many days to show or write (default 7)
 *   --from=D      The first day to show (the plan only; a run always takes the next unwritten day)
 *   --seed=X      The year's seed, which names its run (default "away"). One seed is one year.
 *   --run=X       The run's folder under logs/ (default year-<seed>): a scratch copy of a run, or a second run of one seed
 *   --model=X     The model (default: CLAUDE_MODEL, or the package script's CANON_MODEL)
 *   --effort=X    low (default), medium, high, xhigh or max
 *
 * The year is planned from the seed before anything is written (`year-away.ts`):
 * the dates, the places, who is there, every dice game. A run only asks for
 * the talk. `logs/year-*` is the source of truth and is gitignored;
 * `chatbase/year/` is derived from it by `--extract`. Nothing here is on the
 * site: where a day is shown, and whether, is the creator's.
 *
 * A day that read wrong is written again with `--redo=D`: the same plan, the
 * notes of the days before it, one call. Its file, its page in `year.md` and
 * its struck lines are replaced; what it replaced goes to `redone.jsonl`. The
 * days after it were written with its old note and stand as they are.
 *
 * A run stops at a day whose two replies did not hold, and keeps both in
 * `rejected.jsonl`. When the reading has changed since (a long line is split
 * now where it was struck), `--reread` reads those replies again in the order
 * they came and keeps the first that holds, as a run would have.
 *
 * A stretch that read wrong is written again by deleting its day files and
 * running: a run starts at the first day with no file. A day inside that
 * stretch whose file is left in place is kept: the run does not write it
 * again, puts its page back in `year.md` where it falls, hands its note on to
 * the days after it and marks the file `kept`.
 */

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { apiUsage, askClaude, claude, thinksByDefault, usageLines } from './claude';
import { readCanon, type Canon } from './canon';
import { MOODED, PROMOTION_DAY, REGULARS, SHELVES_DAY, STRETCHES, YEAR_DAYS, causesOf, comesUpOn, hisOwnOn, keptAs, matchLines, moodCount, moodLine, noteCarries, notesFor, pageOf, planMoved, planYear, plannedAs, promptFor, readScene, replacePage, sceneHolds, sceneOf, stretchOf, withoutDay, type DayPlan, type Scene, type WrittenDay } from './year-away';

const here = path.dirname(fileURLToPath(import.meta.url));
const LOGS = path.join(here, '..', 'logs');
const CHATBASE = path.join(here, '..', 'chatbase', 'year');
const SNAPSHOT = path.join(here, '..', '..', '..', 'content', 'wiki', 'staging', 'published.json');

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(`--${name}`);
const value = (name: string) => args.find(a => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=');

const seed = value('seed') ?? 'away';
const days = Number(value('days') ?? 7);
if (value('model')) claude.model = value('model')!;
if (value('effort')) claude.effort = value('effort')!;

const runName = value('run') ?? `year-${seed}`;
const runDir = path.join(LOGS, runName);
const dayFile = (day: number) => path.join(runDir, 'days', `day-${String(day).padStart(3, '0')}.json`);
const runFile = (name: string) => path.join(runDir, name);
const shown = (file: string) => path.relative(process.cwd(), file);

function written(): WrittenDay[] {
  const out: WrittenDay[] = [];
  for (let day = 1; day <= YEAR_DAYS && fs.existsSync(dayFile(day)); day++) out.push(JSON.parse(fs.readFileSync(dayFile(day), 'utf8')));
  return out;
}

function loadCanon(): Canon | null {
  return fs.existsSync(SNAPSHOT) ? readCanon(JSON.parse(fs.readFileSync(SNAPSHOT, 'utf8'))) : null;
}

function keyOrLeave(): string {
  const apiKey = process.env.ANTHROPIC_API_KEY || '';
  if (!apiKey) {
    console.error('Writing a day needs ANTHROPIC_API_KEY. Without it, read the plan: leave --use-claude and --redo off.');
    process.exit(1);
  }
  return apiKey;
}

/** One day's talk, asked for and checked: twice, then given up on. What did not hold goes to `rejected.jsonl`. */
async function askForDay(plan: DayPlan, canon: Canon | null, notes: readonly string[], apiKey: string): Promise<{ kept: { scene: Scene; model: string } | null; why: string }> {
  const prompt = promptFor(plan, canon, notes);
  let why = 'no reply';
  for (let attempt = 0; attempt < 2; attempt++) {
    // Room for twenty-four lines and the note.
    const reply = await askClaude(prompt, 1800, apiKey);
    if (!reply) continue;
    const scene = readScene(reply.text, plan);
    why = sceneHolds(scene, plan) ?? '';
    if (!why) return { kept: { scene, model: reply.model }, why };
    fs.appendFileSync(runFile('rejected.jsonl'), `${JSON.stringify({ day: plan.date.day, why, reply: reply.text })}\n`);
  }
  return { kept: null, why };
}

const recordOf = (plan: DayPlan, kept: { scene: Scene; model: string }): WrittenDay => ({ ...plannedAs(plan), lines: kept.scene.lines, note: kept.scene.note, model: kept.model });

/** A day that held, put down: its file, its page at the end of `year.md`, and what was struck from it. */
function putDown(plan: DayPlan, kept: { scene: Scene; model: string }): void {
  const day = plan.date.day;
  fs.writeFileSync(dayFile(day), `${JSON.stringify(recordOf(plan, kept), null, 2)}\n`);
  fs.appendFileSync(runFile('year.md'), `${pageOf(plan, kept.scene)}\n`);
  if (kept.scene.struck.length) fs.appendFileSync(runFile('struck.jsonl'), `${JSON.stringify({ day, struck: kept.scene.struck })}\n`);
}

function saveRun(writtenNow: number, lastRun: Record<string, unknown>): void {
  fs.writeFileSync(runFile('run.json'), `${JSON.stringify({ seed, written: writtenNow, of: YEAR_DAYS, model: claude.model, effort: thinksByDefault(claude.model) ? claude.effort : null, lastRun: { ...lastRun, ...apiUsage } }, null, 2)}\n`);
}

// ---------------------------------------------------------------------------
// The plan
// ---------------------------------------------------------------------------

/** The ledger's counts: the year, then its five stretches in the order they are lived. */
function moodCounts(year: DayPlan[]): string[] {
  const short = (who: string) => (who === 'Keith Man' ? 'Keith' : 'Kevin');
  const row = (label: string, days: DayPlan[]) => `  ${label.padEnd(24)}${String(days.length).padStart(3)} days  ${MOODED.map(who => {
    const c = moodCount(days, who);
    return `${short(who)}: starved ${String(c.starved).padStart(2)}, overfed ${String(c.overfed).padStart(2)}, short night ${String(c.short).padStart(2)} (${c.second} the second running), something to tell ${String(c.toTell).padStart(3)}`;
  }).join('  |  ')}`;
  const last = year[YEAR_DAYS - 1].mood;
  return [
    `Mood, against each one's own ordinary (a ledger over the plan; no scene is told it):`,
    row('The year', year),
    ...STRETCHES.map(stretch => row(stretch, year.filter(p => stretchOf(p) === stretch))),
    `  The last day leaves ${MOODED.map(who => `${short(who)} ${last[who].state ?? 'in his ordinary'}${last[who].short ? ', after a short night' : ''}`).join(' and ')}.`,
  ];
}

/** The year of mood, a line a day. */
function showMood(): void {
  const year = planYear(seed);
  for (const line of moodCounts(year)) console.log(line);
  let stretch = '';
  for (const plan of year) {
    if (stretchOf(plan) !== stretch) { stretch = stretchOf(plan); console.log(''); console.log(stretch); }
    const what = plan.general ? `the General ${plan.general}${plan.generalStays ? ' and stays' : ''}` : !plan.game ? `no game${plan.idle > 0 ? `, ${plan.idle + 1} running` : ''}` : plan.match.winner ? `${plan.match.winner === 'Keith Man' ? 'Keith' : plan.match.winner === 'Mr. Kevin' ? 'Kevin' : plan.match.winner} takes it` : 'cut short for the show';
    console.log(`${String(plan.date.day).padStart(3)} ${plan.date.weekday.slice(0, 3)} ${String(plan.date.month).padStart(2)}/${String(plan.date.date).padStart(2, '0')}  ${what.padEnd(31)} ${moodLine(plan)}`);
  }
}

/** What a scene would be told of one day's mood. Nothing reads this but a person. */
function showTold(day: number): void {
  const year = planYear(seed);
  const plan = year[day - 1];
  if (!plan) { console.error(`--told wants a day from 1 to ${YEAR_DAYS}.`); process.exit(1); }
  console.log(`Day ${day}: ${plan.date.label}. ${plan.place.name}.`);
  console.log(`  The ledger: ${moodLine(plan)}`);
  const told = MOODED.flatMap(who => causesOf(year, day, who));
  console.log(told.length ? '  A scene would be told:' : '  A scene would be told nothing: both are in their ordinary.');
  for (const line of [...new Set(told)]) console.log(`    ${line}`);
}

function showPlan(): void {
  const year = planYear(seed);
  const done = written().length;
  const from = Number(value('from') ?? Math.min(done + 1, YEAR_DAYS));
  const count = (test: (p: DayPlan) => boolean) => year.filter(test).length;
  console.log(`The year away, seed "${seed}": ${done} of ${YEAR_DAYS} days written.`);
  console.log(`In the year: ${count(p => !!p.match.winner)} games played to the count, ${count(p => !!p.general)} stopped by the General, ${count(p => p.showNight && p.game && !p.general)} cut short for the Thursday show, ${count(p => !p.game)} days with no game.`);
  console.log(`The General stays for the scene ${count(p => !!p.generalStays)} times. Someone is taken outside for a word ${count(p => !!p.stepsOut)} times.`);
  console.log(`Never Die Guy checks in ${count(p => p.radio)} times. Stitch-Up Girl is at ${count(p => p.present.includes('Stitch-Up Girl'))} games, other staff at ${count(p => p.present.length > 2 && p.present.some(n => n !== 'Stitch-Up Girl' && n !== 'Keith Man' && n !== 'Mr. Kevin'))}. ${count(p => !!p.hint)} days carry a hint.`);
  console.log(`The shelves are cleared on day ${SHELVES_DAY} (${year[SHELVES_DAY - 1].date.label}); the promotion is day ${PROMOTION_DAY} (${year[PROMOTION_DAY - 1].date.label}).`);
  const signed = (v: number) => `${v >= 0 ? '+' : ''}${v}`;
  const last = Object.entries(year[YEAR_DAYS - 1].tally).sort((a, b) => b[1] - a[1]);
  const isRegular = (name: string) => (REGULARS as readonly string[]).includes(name);
  console.log(`At the end of it: ${last.filter(([name]) => isRegular(name)).map(([name, v]) => `${name} ${signed(v)}`).join(', ')}.`);
  // A role is a different person each time it sits down, so this is a seat's year and nobody's own.
  console.log(`By seat, among the staff: ${last.filter(([name]) => !isRegular(name)).map(([name, v]) => `${name} ${signed(v)}`).join(', ')}.`);
  for (const line of moodCounts(year)) console.log(line);
  for (const plan of year.slice(from - 1, from - 1 + days)) {
    console.log('');
    console.log(`Day ${plan.date.day}: ${plan.date.label}. ${plan.place.name}. ${plan.season}`);
    console.log(`  ${plan.shift}`);
    if (plan.milestone) console.log(`  ${plan.milestone}`);
    console.log(`  In the room: ${plan.present.join(', ')}.`);
    for (const name of Object.keys(plan.wants)) console.log(`    ${name} wants ${plan.wants[name]}.`);
    if (plan.stepsOut) console.log(`  ${plan.stepsOut.who} takes ${plan.stepsOut.takes} outside for a word.`);
    if (plan.game) for (const line of matchLines(plan.match)) console.log(`    ${line}`);
    else console.log(`  No game${plan.idle > 0 ? `, ${plan.idle + 1} days running` : ''}. ${plan.noGame}`);
    if (plan.radio) console.log(`  Never Die Guy checks in, after ${plan.silence} days of nothing.`);
    if (plan.general) console.log(`  The General ${plan.general}${plan.generalStays ? ` and stays. ${plan.generalStays}` : ''}.`);
    if (plan.hint) console.log(`  A hint: ${plan.hint}`);
    if (comesUpOn(plan.date.day)) console.log('  He comes up today, once.');
    if (plan.direction) console.log(`  Told in particular: ${plan.direction}`);
    if (hisOwnOn(plan)) console.log(`  Kevin wants, for himself: ${hisOwnOn(plan)}.`);
    console.log(`  Mood: ${moodLine(plan)}`);
  }
  console.log('');
  console.log('To write the next days: add --use-claude. To read the year of mood, a line a day: --mood.');
}

// ---------------------------------------------------------------------------
// A run
// ---------------------------------------------------------------------------

async function run(): Promise<void> {
  const apiKey = keyOrLeave();
  const year = planYear(seed);
  const canon = loadCanon();
  const before = written();
  if (before.length >= YEAR_DAYS) { console.log(`All ${YEAR_DAYS} days of "${runName}" are written.`); return; }
  fs.mkdirSync(path.join(runDir, 'days'), { recursive: true });
  const hasPage = (day: number) => fs.existsSync(runFile('year.md')) && new RegExp(`^## Day ${day}: `, 'm').test(fs.readFileSync(runFile('year.md'), 'utf8'));
  // A kept day that stands right after the last day written counts as written, and a run that
  // began after it left it without a page (day 188 of the fifth pass). So a run begins at the
  // first day of the tail that has no page, and takes it as the kept day it is.
  let first = before.length + 1;
  while (first > 1 && !hasPage(first - 1)) first--;
  // What tomorrow should remember: the last few notes that said something.
  let notes = notesFor(before.slice(0, first - 1).map(d => d.note));
  const last = Math.min(YEAR_DAYS, Math.max(first, before.length + 1) + days - 1);
  console.log(`The year away, run "${runName}": writing days ${first} to ${last} with ${claude.model}. ${canon ? 'Reading the book\'s guide from the wiki snapshot.' : 'No wiki snapshot here: the scenes go without the book\'s guide.'}`);

  let wrote = 0;
  let stood = 0;
  for (let day = first; day <= last; day++) {
    const plan = year[day - 1];
    // A file past the first gap is a day kept from an earlier pass: it stands as written, its
    // page goes back where it falls, and its note is what the next day remembers.
    if (fs.existsSync(dayFile(day))) {
      const record = JSON.parse(fs.readFileSync(dayFile(day), 'utf8')) as WrittenDay;
      const moved = planMoved(record, plan);
      if (moved.length) console.log(`\nDay ${day} is kept as written; under it the plan's ${moved.join(', ')} moved, and the file now carries today's.`);
      fs.writeFileSync(dayFile(day), `${JSON.stringify(keptAs(record, plan), null, 2)}\n`);
      if (!hasPage(day)) fs.appendFileSync(runFile('year.md'), `${pageOf(plan, sceneOf(record))}\n`);
      notes = notesFor([...notes, record.note]);
      stood++;
      process.stdout.write('k');
      continue;
    }
    // Twice, then stop: a year with a hole in it cannot be read in order.
    const { kept, why } = await askForDay(plan, canon, notes, apiKey);
    if (!kept) {
      console.error(`\nDay ${day} did not hold (${why}). Stopped here; run again to try it afresh. The replies are in ${shown(runFile('rejected.jsonl'))}.`);
      break;
    }
    putDown(plan, kept);
    notes = notesFor([...notes, kept.scene.note]);
    wrote++;
    process.stdout.write('.');
  }

  const done = written().length;
  saveRun(done, { days: wrote, kept: stood });
  console.log('');
  console.log(`Wrote ${wrote} days${stood ? ` and left ${stood} standing as kept` : ''}. ${done} of ${YEAR_DAYS} are done.`);
  for (const line of usageLines()) console.log(line);
  console.log('');
  console.log(`Read ${shown(runFile('year.md'))}`);
}

// ---------------------------------------------------------------------------
// A reply the run turned away, read again
// ---------------------------------------------------------------------------

/**
 * The next unwritten day, from the replies `rejected.jsonl` holds for it:
 * each is read as a reply is read today, in the order it came, and the first
 * that holds is the day. No call is made. A row does not say which model
 * wrote it, so the day carries the model the run was last written with.
 */
function reread(): void {
  const before = written();
  if (before.length >= YEAR_DAYS) { console.log(`All ${YEAR_DAYS} days of "${runName}" are written.`); return; }
  const day = before.length + 1;
  const plan = planYear(seed)[day - 1];
  const file = runFile('rejected.jsonl');
  const replies = (fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line) as { day: number | string; why: string; reply: string }) : []).filter(row => Number(row.day) === day);
  if (replies.length === 0) {
    console.error(`${shown(file)} holds no reply for day ${day}, the next to write. A run writes it: use --use-claude.`);
    process.exit(1);
  }
  const ran = fs.existsSync(runFile('run.json')) ? (JSON.parse(fs.readFileSync(runFile('run.json'), 'utf8')) as { model?: string }).model : undefined;
  for (const [i, row] of replies.entries()) {
    const scene = readScene(row.reply, plan);
    const why = sceneHolds(scene, plan);
    if (why) { console.log(`Day ${day}, reply ${i + 1} of ${replies.length}: still does not hold (${why}). It was turned away for: ${row.why}.`); continue; }
    putDown(plan, { scene, model: ran ?? claude.model });
    saveRun(written().length, { days: 1, reread: day });
    console.log(`Day ${day}, reply ${i + 1} of ${replies.length}: holds now (it was turned away for: ${row.why}), and is the day. ${written().length} of ${YEAR_DAYS} are done.`);
    console.log(`Read ${shown(runFile('year.md'))}`);
    return;
  }
  console.error(`No saved reply for day ${day} holds. Nothing changed; a run writes it afresh: use --use-claude.`);
  process.exit(1);
}

// ---------------------------------------------------------------------------
// A day again
// ---------------------------------------------------------------------------

/**
 * One written day, written again in place: the same plan, the notes of the
 * days before it, one call. Nothing is touched until the new scene holds.
 */
async function redo(day: number): Promise<void> {
  if (!Number.isInteger(day) || day < 1 || day > YEAR_DAYS) {
    console.error(`--redo wants a day from 1 to ${YEAR_DAYS}.`);
    process.exit(1);
  }
  const before = written();
  if (day > before.length) {
    console.error(`Day ${day} of "${runName}" is not written yet (${before.length} of ${YEAR_DAYS} are). A run writes the next day: use --use-claude, without --redo.`);
    process.exit(1);
  }
  const yearFile = runFile('year.md');
  const hasPage = () => fs.existsSync(yearFile) && new RegExp(`^## Day ${day}: `, 'm').test(fs.readFileSync(yearFile, 'utf8'));
  if (!hasPage()) {
    console.error(`${shown(yearFile)} has no page for day ${day}, so the day cannot be put back where it was. Nothing changed.`);
    process.exit(1);
  }
  const apiKey = keyOrLeave();
  const plan = planYear(seed)[day - 1];
  const old = before[day - 1];
  const moved = planMoved(old, plan);
  if (moved.length) console.error(`Day ${day} was written from another plan: ${moved.join(', ')} moved since. Today's plan is what gets written.`);
  const notes = notesFor(before.slice(0, day - 1).map(d => d.note));
  const canon = loadCanon();
  console.log(`The year away, run "${runName}": writing day ${day} again with ${claude.model}. ${canon ? 'Reading the book\'s guide from the wiki snapshot.' : 'No wiki snapshot here: the scene goes without the book\'s guide.'}`);

  const { kept, why } = await askForDay(plan, canon, notes, apiKey);
  if (!kept) {
    console.error(`Day ${day} did not hold (${why}). Nothing changed; the day stands as it was. The replies are in ${shown(runFile('rejected.jsonl'))}.`);
    process.exit(1);
  }
  // The call took a while, and a run may have gone on in the same folder meanwhile: read the
  // file again now, so its newer pages are kept and only this day's is replaced.
  const page = replacePage(fs.existsSync(yearFile) ? fs.readFileSync(yearFile, 'utf8') : '', day, pageOf(plan, kept.scene));
  if (!page) {
    console.error(`${shown(yearFile)} lost its page for day ${day} while the scene was written. Nothing changed; the reply is kept in ${shown(runFile('rejected.jsonl'))}.`);
    fs.appendFileSync(runFile('rejected.jsonl'), `${JSON.stringify({ day, why: 'the page was gone when the scene came back', reply: kept.scene.lines.map(l => (l.sound ? l.text : `${l.who}: ${l.text}`)).join('\n') })}\n`);
    process.exit(1);
  }
  const now = written().length;
  fs.appendFileSync(runFile('redone.jsonl'), `${JSON.stringify({ day, at: new Date().toISOString(), was: old })}\n`);
  fs.writeFileSync(dayFile(day), `${JSON.stringify(recordOf(plan, kept), null, 2)}\n`);
  fs.writeFileSync(yearFile, page);
  const struckFile = runFile('struck.jsonl');
  if (fs.existsSync(struckFile) || kept.scene.struck.length) {
    const rest = fs.existsSync(struckFile) ? withoutDay(fs.readFileSync(struckFile, 'utf8'), day) : '';
    fs.writeFileSync(struckFile, kept.scene.struck.length ? `${rest}${JSON.stringify({ day, struck: kept.scene.struck })}\n` : rest);
  }
  saveRun(now, { days: 1, redo: day });

  console.log(`Wrote day ${day} again. ${now} of ${YEAR_DAYS} are done; what it replaced is in ${shown(runFile('redone.jsonl'))}.`);
  if (day < now && (noteCarries(old.note) || noteCarries(kept.scene.note))) {
    console.log(`Days ${day + 1} to ${now} were written with day ${day}'s old note and stand as they are.`);
  }
  for (const line of usageLines()) console.log(line);
  console.log('');
  console.log(`Read ${shown(yearFile)}`);
}

// ---------------------------------------------------------------------------
// The extraction
// ---------------------------------------------------------------------------

function extract(): void {
  const all = written();
  if (all.length === 0) {
    // The chatbase is rebuilt from the logs. With none here it would be rebuilt empty.
    console.error(`No days under logs/${runName}: nothing extracted, and chatbase/year/ is left as it is.`);
    process.exit(1);
  }
  fs.mkdirSync(CHATBASE, { recursive: true });
  fs.writeFileSync(path.join(CHATBASE, 'days.json'), `${JSON.stringify({
    what: 'The year Never Die Guy was away, a scene a day. The days, the places and every dice game were decided by the sim; the talk was written by a model. None of it is on the site.',
    seed,
    written: all.length,
    of: YEAR_DAYS,
    models: [...new Set(all.map(d => d.model))].sort(),
    days: all,
  }, null, 2)}\n`);
  console.log(`${all.length} of ${YEAR_DAYS} days extracted to chatbase/year/days.json.`);
}

if (flag('mood')) showMood();
else if (value('told') !== undefined) showTold(Number(value('told')));
else if (flag('extract')) extract();
else if (flag('reread')) reread();
else if (value('redo') !== undefined) await redo(Number(value('redo')));
else if (flag('use-claude')) await run();
else showPlan();
