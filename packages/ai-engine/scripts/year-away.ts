/**
 * The year away: 365 days at HERO CORP in Jersey City while Never Die Guy is
 * gone on his retrieval mission, one short scene a day.
 *
 * The premise is the creator's (November 22, 2026). It is the year Keith Man
 * and Mr. Kevin are contractors working toward full-time. With the company's
 * model hero away, the workers slack off and gamble: the two of them start a
 * dice game, Stitch-Up Girl turns up for it sometimes, other staff wander
 * in, and the game stops the moment the General walks in or calls. Never Die
 * Guy comes through on the radio to check in. Nobody has seen him and nobody
 * can confirm he is alive. Now and then something hints that Hell exists.
 *
 * This file is the part with no network and no files. Everything that
 * happens on a day is decided here from the seed: the date, the place, who
 * is there, the match (played by the dice table's own reducer), who
 * interrupts it. The model is asked only for the talk around those facts.
 * The wiki is the canon, read through `canon.ts` when the sim runs.
 *
 * What the book fixes about this year, and the sim holds to:
 * - Never Die Guy is away the whole year and lands the day after it ends.
 *   His landing is a Thursday: Keith and Kevin are late to their show for it.
 * - Keith and Kevin have never worked with him. They are contractors until
 *   shortly before he returns; the gold K chains and the life insurance come
 *   with the promotion. Keith has both legs and Kevin both eyes.
 * - There is no recovery bill and no disaster yet, and the Dying Saucer
 *   stands. Clausen has not come to New Jersey.
 * - In June the shelves are cleared, and a clerk keeps the box of Never Die
 *   Guy's things under his desk.
 *
 * His rulings of the same evening (`docs/handoff/2026-11-22-year-rulings.md`
 * has his words): the K-Crew is the name Keith and Kevin contract under, and
 * this year it is only ever the two of them, so the crew of four the General
 * makes of it is still the book's and not yet; the two share an apartment;
 * glory is what fills Keith up and control what fills Kevin, and each can
 * have too much; and the General talks, at length.
 *
 * Mood is a ledger laid over the plan (`moodYear`): for Keith and for Kevin,
 * each day, whether last night was short and whether he is starved or overfed
 * on his own thing. It reads the plan and moves nothing in it, its dice have
 * their own keys, and no prompt is told any of it yet.
 *
 * The read of the fourth pass (November 24, 2026; `docs/handoff/
 * 2026-11-24-year-amended.md`) changed what a scene is told from day 181 on:
 * most days nobody brings him up at all, an old subject needs someone with a
 * reason to raise it today, Kevin wants things of his own, and a handful of
 * days carry a direction (`DIRECTED`) that leads into the scenes kept from
 * that pass or pays off what they set up.
 */

import { createSeededRng, type SeededRng } from '../src/core/seeded-rng';
import { TABLE_RULES, outcomeLabel, tableReducer, createTableState, type SeatIndex, type TableState } from '../src/games/ceelo/table';
import { tableMove, type TablePolicy } from '../src/games/ceelo/table-script';
import { briefOf, type Canon } from './canon';

// ---------------------------------------------------------------------------
// The calendar
// ---------------------------------------------------------------------------

export const YEAR_DAYS = 365;

/**
 * The day he lands, the day after the year ends. The book makes it a Thursday.
 * The date is an assumption of this file's, chosen for the Thursday fireworks
 * of a shore town in summer and for June being a few weeks back: move it here
 * if the book says otherwise, and every date in the year moves with it.
 */
export const RETURN = { month: 7, day: 24 } as const;
/** The shelves are cleared in June, by the book. Which day in June is this file's. */
const SHELVES = { month: 6, day: 10 } as const;
/** The promotion comes before he returns, by the book. Two weeks before is this file's. */
const PROMOTION = { month: 7, day: 10 } as const;

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const THURSDAY = 4;

const ordinal = (month: number, day: number) => MONTH_DAYS.slice(0, month - 1).reduce((a, b) => a + b, 0) + day - 1;

export interface DayDate {
  /** 1 to 365. */
  day: number;
  month: number;
  date: number;
  weekday: string;
  /** 1 to 53, counted from the first day. */
  week: number;
  /** "Tuesday, December 13". */
  label: string;
}

export function dateOf(day: number): DayDate {
  const back = YEAR_DAYS + 1 - day;
  let left = ((ordinal(RETURN.month, RETURN.day) - back) % YEAR_DAYS + YEAR_DAYS) % YEAR_DAYS;
  let month = 0;
  while (left >= MONTH_DAYS[month]) { left -= MONTH_DAYS[month]; month++; }
  const weekday = WEEKDAYS[((THURSDAY - back) % 7 + 7) % 7];
  return { day, month: month + 1, date: left + 1, weekday, week: Math.floor((day - 1) / 7) + 1, label: `${weekday}, ${MONTHS[month]} ${left + 1}` };
}

/** The day of the year a date falls on. */
export function dayOn(at: { month: number; day: number }): number {
  for (let day = 1; day <= YEAR_DAYS; day++) {
    const d = dateOf(day);
    if (d.month === at.month && d.date === at.day) return day;
  }
  throw new Error('No such date.');
}

export const SHELVES_DAY = dayOn(SHELVES);
export const PROMOTION_DAY = dayOn(PROMOTION);

/** The one line of weather that can only be true once a year. */
const FIRST_WARM = 'The first warm day, and every window is open.';
/**
 * What it reads as when the dice pick it again. The fourth pass set "the first
 * warm day" over nineteen scenes of one spring. The first pick keeps the line;
 * the rest take these in turn, so the same draw still falls on the same day.
 */
export const WARM_AGAIN: readonly string[] = [
  'Warm, and the windows are open again.',
  'Warm, with a wind through the open windows that moves whatever is left loose.',
  'Warm enough that the street comes in through the windows.',
];

const SEASONS: Record<'winter' | 'spring' | 'summer' | 'autumn', readonly string[]> = {
  winter: ['Cold, and dark by five.', 'Sleet on the skyway glass.', 'The radiators are knocking again.'],
  spring: ['Rain since morning.', FIRST_WARM, 'Wind off the water.'],
  summer: ['Hot, and the air conditioning is losing.', 'A long bright evening.', 'Thunder somewhere over the river.'],
  autumn: ['Clear and cold enough for a coat.', 'Leaves in the loading bay.', 'Grey all day.'],
};
/**
 * What the two of them have to look forward to in a given week, by the time
 * of year (the creator, November 22, 2026: "Thursday can't come fast enough"
 * is lame; what are they excited about that week?). One a week, and none
 * comes round again inside a month.
 */
export const LOOKING_FORWARD: Record<keyof typeof SEASONS, readonly string[]> = {
  winter: [
    'the cold: smoke hangs low over the water on a still night and the colours hold twice as long',
    'the show nearest the holidays, which draws the only crowd of the winter',
    'a Thursday so cold that nobody will come, when they can try whatever they like',
    'the boardwalk with nobody on it, and the one place there that stays open',
    'the radiator in the truck, which works, unlike any in the building',
    'snow, if it comes: they have never fired over snow',
  ],
  spring: [
    'the first Thursday warm enough to work without gloves',
    'the boardwalk opening its shutters one stall at a time',
    'the days getting longer, so there is still light to set up by',
    'the first crowd of the year that came on purpose',
    'eating outside, on the loading dock, before the summer makes it a bad idea',
    'a new shell that came in over the winter and has not been lit yet',
  ],
  summer: [
    'the late dark: the show cannot start until nine, so there is a whole evening on the boardwalk first',
    'the crowd, which in high summer is the biggest they ever play to',
    'a new shell they have been saving for a clear night',
    'the drive down with the windows open',
    'whatever the boardwalk is frying, which is not from the cafeteria',
    'the water: Keith has said he will run the beach before the show, and Kevin will watch the truck',
  ],
  autumn: [
    'the summer people being gone, so the ones who come in October came for the show',
    'the first night cold enough for a jacket on the beach',
    'the dark coming early, which means an early show and an early night',
    'the off-season prices on the boardwalk',
    'a clear cold sky, which is the best one there is to fire into',
    'the last warm Thursday, whichever one it turns out to be',
  ],
};
/** How many weeks before the same thing is looked forward to again. */
export const FORWARD_REST = 4;
/** How often it comes up on a day that is not show night. */
export const FORWARD_TODAY = 0.15;

/**
 * The daily update. Never Die Guy can be live on the radio, and there is also
 * a message in his name every morning, and nobody can tell which of it is him
 * and which is the company (the creator, November 22, 2026). How often a
 * scene has someone quoting the morning's.
 */
export const UPDATE = { withStaff: 0.4, without: 0.15 };
/** How often, when Stitch-Up Girl is there, somebody checks one of her numbers. She throws them out, as the first run found. */
export const HER_NUMBER = 0.2;

const seasonOf = (month: number) => (month === 12 || month <= 2 ? 'winter' : month <= 5 ? 'spring' : month <= 8 ? 'summer' : 'autumn');

// ---------------------------------------------------------------------------
// The people and the places
// ---------------------------------------------------------------------------

export type Regular = 'Keith Man' | 'Mr. Kevin' | 'Stitch-Up Girl';
export const REGULARS: readonly Regular[] = ['Keith Man', 'Mr. Kevin', 'Stitch-Up Girl'];
export const NEVER_DIE_GUY = 'Never Die Guy';
export const THE_GENERAL = 'The General';

interface Way { policy: TablePolicy; weight: number }
/** Carried away more often than not. */
const RECKLESS: readonly Way[] = [{ policy: 'presser', weight: 3 }, { policy: 'random', weight: 4 }, { policy: 'house', weight: 3 }];
/** By the numbers, and sometimes too careful. */
const CAREFUL: readonly Way[] = [{ policy: 'house', weight: 7 }, { policy: 'banker', weight: 3 }];
/** Knows the game, and likes the press. */
const SHARP: readonly Way[] = [{ policy: 'house', weight: 8 }, { policy: 'presser', weight: 2 }];
const ANYHOW: readonly Way[] = [{ policy: 'random', weight: 1 }];

interface Person {
  /** The article in the wiki snapshot, when the book's guide has something timeless to say. */
  article?: string;
  /** The sections of it a scene needs. */
  sections: readonly string[];
  /** Take only this many sentences from the top: a staff article opens with the job and goes on to chapter 1. */
  sentences?: number;
  /** A sentence of the guide the creator has since overruled, left out until the wiki says otherwise. */
  not?: RegExp;
  /** Who they are this year, in this file's words, from the book and the creator's premise. */
  thisYear: (promoted: boolean) => string;
  /**
   * How they play, for the engine: the table's scripted players, weighted. A
   * mix, so nobody wins or loses every day of the year.
   */
  plays?: readonly Way[];
}

/**
 * What fills each of them up, and that each can have too much of it (the
 * creator, November 22, 2026: "Keith is pumped by glory. Kevin is pumped by
 * control. That's a solid cynical take, for them to be able to overindulge").
 * The sentences are this file's. They are direction: nobody in a scene says
 * glory or control.
 */
const FILLS: Record<'Keith Man' | 'Mr. Kevin', string> = {
  'Keith Man': 'What fills him up is being seen to win: a crowd, the credit, somebody who watched. He can have too much of it, and then he believes all of it.',
  'Mr. Kevin': 'What fills him up is a thing done in its order: the count kept, a plan that held. He can have too much of it, and then he runs the room and stops seeing who is in it.',
};

/**
 * The General speaks, and not sparingly (the creator, the same day: "earlier
 * scripts had him staring a lot. I have him rambling more now"). That he
 * still expects to be obeyed, and still tells nobody what they need, is the
 * guide's sentence kept beside the ruling; the wording is this file's.
 */
const HE_TALKS = 'He talks, and at length: he rambles, loses the thread and picks up another, and expects to be obeyed all the same. For all the talk, he tells nobody what they need to know.';
/** How many lines he has on a day he walks in and does not stay, and the most anyone else has once he has started. */
export const GENERAL_LINES = { least: 2, most: 5, answers: 3 } as const;
/**
 * How he goes on, told on every day he walks in, stays or calls (the read of
 * days 181 to 283, November 24, 2026). Told only to ramble, he rambled in one
 * line of two hundred characters and more, and a line that long was struck:
 * five of the seven lines lost since day 181 were his, and day 284 was turned
 * away twice for it.
 *
 * Its last two sentences are the creator's, the same day, after the read of
 * days 284 to 365. They were first "Let a word in the last thought set him
 * off on the next", and on all twelve of his days he said the last line's
 * word again at the head of the next ("Receiving. I received a medal once."):
 * one device, where the man of day 251 wants something and remembers the
 * wrong part of it. Days 300, 308 and 355 were written again under this.
 */
export const HOW_HE_GOES_ON = 'He speaks in short sentences. When he goes on, give him another line of his own. He came downstairs or picked up the phone because he wanted something. Let him remember one thing in inconvenient detail and forget something the person in front of him needs him to know.';

/**
 * Where the two of them stand outside the building (the creator, the same
 * day): young, in need of the money, sharing an apartment as they did in the
 * older issues, with their own places still ahead of them in the story. And
 * why the company wants them: there are few heroes, the two come as a pair,
 * and the spectacular sells. The K-Crew is the name they contract under, his
 * proposal of the same evening: theirs, and their marketing.
 */
const AT_HOME = 'Keith Man and Mr. Kevin are young and need the money, and with powers like theirs this is the work there is. They share an apartment in Jersey City, and the rent. It is not news to anyone, and most days it does not come up.';
const WHY_THEM = 'There are not many heroes. Keith and Kevin have powers worth paying for and they work as a pair, which makes them easy to contract. The Thursday show is the spectacle, and the spectacular is what sells.';
const theirName = (promoted: boolean) => `${promoted ? 'Keith Man and Mr. Kevin came up as contractors under the name the K-Crew, and still work under it' : 'Keith Man and Mr. Kevin contract as a pair, under the name the K-Crew'}. It is their own name and their own marketing, and it is on their paperwork. It is only ever the two of them: nobody else is in it. In the building people call them Keith and Kevin, and most days nobody says the name.`;

const contractor = (promoted: boolean) => (promoted
  ? 'Newly full-time: the gold K chain is days old, and so is the life insurance.'
  : 'A contractor, working toward full-time and not there yet. No life insurance: contractors survive or they do not. A contractor is free to walk out of the building whenever he likes, and he does not: full-time is the chance of his life, and the life insurance sounds like a very big deal.');

export const PEOPLE: Record<string, Person> = {
  'Keith Man': {
    article: 'keith-man',
    sections: ['Personality', 'Personal life'],
    thisYear: promoted => `${contractor(promoted)} He starts the dice game with Kevin most days, and he has both his legs. He is a runner and does not smoke. He has never met Never Die Guy, and feels he knows him anyway. ${FILLS['Keith Man']}`,
    plays: RECKLESS,
  },
  'Mr. Kevin': {
    article: 'mr-kevin',
    sections: ['Personality', 'Personal life'],
    thisYear: promoted => `${contractor(promoted)} He keeps the count and the paperwork straight, and he has both his eyes, the scope eye among them. He drinks from a styrofoam cup with a straw. He has smoked, a handful of times a year and only when Stitch is smoking, and he coughs when he does. He has never met Never Die Guy, and feels he knows him anyway. ${FILLS['Mr. Kevin']}`,
    plays: CAREFUL,
  },
  'Stitch-Up Girl': {
    article: 'stitch-up-girl',
    sections: ['Personality', 'Personal life'],
    // Her medical clearance is the book's, chapter 5 (the guide of December 4, 2026).
    not: /medical clearance/i,
    thisYear: () => 'An established hero with her own lab, senior to everyone at the game. She loves gambling and turns up for it when the lab allows. She has worked with Never Die Guy for years and trusts him. She has been around Keith and Kevin for years, the way someone is in your class for ten years: she has had to speak to them, she would know them through a closed door, and she does not know them. She has something basic about one of them wrong and has never been corrected. Playing dice together does not change it. She is easy with them and not curious about them, and they do not ask her anything real either. Nobody has made the three of them work together or eat lunch together yet. She throws out numbers and dates as if she had them written down, and nobody has ever seen where. The company keeps her supplied: she is never without something it provides, nobody asks what, and she eats her food cold. She smokes, and Never Die Guy used to smoke with her. She drinks too, which is the least of it.',
    plays: SHARP,
  },
  [NEVER_DIE_GUY]: {
    article: 'never-die-guy',
    sections: ['Introduction', 'Personality'],
    thisYear: () => 'The face of HERO CORP, the hero on its posters and in its ads. Away on a retrieval mission. Nobody here has seen him since he left, nobody knows how long it will be, and nobody can confirm he is alive. He is only ever a voice on the radio, checking in. He cannot say where he is or what he is carrying, and the line is bad. He knows Stitch and the General. Keith and Kevin are only voices to him, as he is to them.',
  },
  [THE_GENERAL]: {
    article: 'the-general',
    sections: ['Personality', 'Appearance'],
    // The guide had him speaking sparingly until December 4, 2026. He does not (the creator, November 22, 2026).
    // Keith's rescue and the repair costs are the book's: the guide's second sentence is its future.
    not: /sparingly|rescue|repair costs/i,
    thisYear: () => `President of HERO CORP. He does not play. When he walks in or calls, the game stops and the dice disappear. He remembers nobody: not a name, not a face, not whether he has met them before, and he does not pretend to. Never Die Guy is the one person he half remembers. He drinks, and he does not gamble. ${HE_TALKS}`,
  },
};

/** Staff who can wander into the game. They are roles in the book, not names, and stay that way. */
export const STAFF: Record<string, Person> = {
  'The receptionist': { article: 'receptionist', sections: ['Introduction'], sentences: 1, thisYear: () => 'Works the front desk and knows everyone who comes through it.', plays: CAREFUL },
  'The security guard': { article: 'security-guard', sections: ['Introduction'], sentences: 1, thisYear: () => 'Works the screening checkpoint at the doors.', plays: ANYHOW },
  'A receiving hand': { article: 'receiving-crew', sections: ['Introduction'], sentences: 1, thisYear: () => 'One of the crew that moves controlled deliveries through secure receiving.', plays: RECKLESS },
  'The clerk': { sections: [], thisYear: () => 'Keeps the shelves and the boxes in the office behind the lobby.', plays: CAREFUL },
  'A construction worker': { sections: [], thisYear: () => 'Off the site down the street, on a break.', plays: ANYHOW },
  'A fireworks fan': { article: 'fireworks-fans', sections: ['Introduction'], sentences: 1, thisYear: () => 'Came to see Keith Man and Mr. Kevin, and found the game instead.', plays: ANYHOW },
};

export interface Place {
  name: string;
  /** The article the place is filed under. Read only where `sections` names something. */
  article: string;
  sections: readonly string[];
  /** What the place is for the game, in this file's words. */
  note: string;
  /** Inside the walls, with the street at the door: people off the street can wander up. */
  door?: true;
  weight: number;
}

/**
 * Everywhere is in Jersey City. The Dying Saucer is at Point Pleasant, and is only where Thursdays go.
 *
 * A scene is a recording (the creator, November 22, 2026): the company's
 * audio of its people, picked up inside the walls of the building. A badge is
 * recorded wherever it goes, and a contractor has none. So the street and the
 * waterfront have no scenes until Keith and Kevin are badged, and until then
 * the street comes to the loading bay door.
 */
export const PLACES: readonly Place[] = [
  { name: 'Secure receiving', article: 'secure-receiving', sections: ['Introduction'], note: 'A controlled corridor with nothing coming through it. The game is on an upturned crate.', weight: 4 },
  { name: 'The loading bay, with the door up', article: 'secure-receiving', sections: [], note: 'Inside the walls, with the street in view. The game is on a pallet, and people off the street wander up to the door.', weight: 2, door: true },
  { name: 'The skyway', article: 'hero-corp-skyway', sections: ['Introduction'], note: 'Glass on both sides. Anyone crossing can see the game, and the players can see them coming.', weight: 2 },
  { name: 'Outside the recovery lab', article: 'recovery-lab', sections: ['Introduction'], note: 'The corridor by Stitch-Up Girl\'s door, where she comes out to smoke.', weight: 2 },
  { name: 'The lobby, after the doors close', article: 'hero-corp-headquarters', sections: ['Introduction'], note: 'The front desk, with the queue gone home.', weight: 2 },
  { name: 'The street, by the construction barriers', article: 'jersey-city', sections: [], note: 'A step outside headquarters, on the kerb, with buses and repair crews going by and a building site down the block.', weight: 1 },
  { name: 'The waterfront, by the clock', article: 'jersey-city', sections: [], note: 'A bench in sight of the waterfront clock.', weight: 1 },
];

/** Out of the building: on tape only once the people in the scene wear badges. */
export const isOutside = (place: Place) => place.article === 'jersey-city';

/**
 * The week: the same seven days, fifty-two times. There are no weekends at
 * HERO CORP, least of all for contractors (the creator, November 22, 2026),
 * and the year's weight is its routine. That each day has a job is his; which
 * job falls on which day is this file's, in the company's own functions:
 * dispatch, receiving, the forms, repairs, the front desk.
 */
export const WEEK: Record<string, string> = {
  Monday: 'Monday, when the dispatch board goes up for the week.',
  Tuesday: 'Tuesday, when receiving takes the week\'s deliveries.',
  Wednesday: 'Wednesday, when the forms are due upstairs by five.',
  Thursday: 'Thursday, show night at Point Pleasant once the shift lets them go.',
  Friday: 'Friday, inventory, which takes all day and finds what it always finds.',
  Saturday: 'Saturday, the public\'s day off and nobody else\'s, with the lobby queue out the door.',
  Sunday: 'Sunday, when repairs take a floor and everyone works around it. The company works Sundays and the street does not: the truck that stocks the cafeteria does not come on a Sunday, so lunch is what was left of Saturday\'s.',
};

/**
 * The days are not one day (the creator, November 24, 2026, of "Every day in
 * here is a Tuesday": "hero corp is 7 days a week baby, it doesnt really
 * work"). The joke is an office's, where a week has an end to miss. Here the
 * week has none and each day has its job, so a scene is told the days differ
 * and nobody says otherwise. Told "each week is the same seven days as the
 * last" and to complain of "the week with no end to it", Keith said every day
 * was a Monday, a Tuesday or the same day on eighteen days of the first 283.
 */
export const SEVEN_DAYS = 'Each day of the week has its own job here, and everybody knows which day it is by what the building is doing.';
export const NOT_ONE_DAY = 'Nobody says the days are all the same day, or that every day is a Monday or a Tuesday or any one day: the days are different, and there are seven of them a week. Thursday is the one that is theirs.';

/** What is particular to today, on top of the day of the week. */
const WRINKLES: readonly ((promoted: boolean) => string)[] = [
  promoted => `A slow one. Dispatch has nothing for ${promoted ? 'anyone' : 'contractors'}.`,
  () => 'Something is late, and somebody is waiting on it.',
  promoted => `Keith Man and Mr. Kevin are back early from ${promoted ? 'an assignment' : 'a contract job'}.`,
  () => 'A memo went round this morning that nobody has read.',
  () => 'Two forms say different things, and nobody wants to be the one to say so.',
  () => 'The elevators are out, and the stairs are a reason to stay put.',
  () => 'The machine on this floor took somebody\'s bill and gave nothing back.',
  () => 'There is an inspection somewhere in the building, and nobody knows which floor.',
  () => 'The lights here are on a timer and keep going off.',
  () => 'Somebody upstairs is having a leaving party, and nobody down here was asked.',
  () => 'The phones were down for an hour this morning and nobody missed them.',
  () => 'A delivery came for someone who does not work here.',
  // Last, so the first week can leave it out: it has no last week to be the same as.
  () => 'Nothing is different from last week.',
];
/** How many days must pass before a day's wrinkle, or what someone walked in wanting, comes round again. */
export const REST = { wrinkle: 5, want: 6, stitchWant: 4 };

/** One of a pool that has not been picked lately. `lately` is kept by the caller, newest last. */
function fresh<T>(pool: readonly T[], lately: T[], rest: number, roll: number): T {
  const recent = lately.slice(-rest);
  const open = pool.filter(item => !recent.includes(item));
  const from = open.length ? open : pool;
  const picked = from[Math.floor(roll * from.length)];
  lately.push(picked);
  return picked;
}

/**
 * Hints that Hell exists and that Clausen is somewhere in the world. These
 * are this file's inventions, asked for by the creator and written to
 * contradict nothing in the book: the clock and its sign are drawn, the
 * company does recognise infernal claims, and its staff do check them. They
 * are his to strike, change or add to. A hint is noticed and never explained.
 */
export const HINTS: readonly string[] = [
  'Someone has been down to the waterfront clock. The sign under it reads "Hellgate", and nobody knows who put it up or when.',
  'A claimant at the front desk handed in a form the receptionist read twice and sent upstairs without a word.',
  'A phone message came in for the Directors from a Detective Dr. Clausen. Nobody at the desk knows the name, and the area code is not from here.',
  'One of the company forms has a box for infernal claims. Nobody can remember anyone ticking it.',
  'Receiving logged a parcel with a return address nobody wanted to read aloud. It went straight to restricted custody.',
  'Someone swears a cousin took a job in Hell and likes it. Nobody can tell whether it is a joke.',
];

/**
 * What a hint adds when it comes round again, where "not the first time" alone
 * read wrong. The second message from Clausen had the receptionist say "He's
 * called before" of a name the same hint says nobody at the desk knows, and
 * of a woman. What the desk would know is the number on the pad.
 */
const HINT_AGAIN: Readonly<Record<string, string>> = {
  [HINTS[2]]: 'The number on the message pad is the same as last time, which is all the desk can say of the caller. Nobody in the room knows whether the detective is a man or a woman, and nobody says he or she.',
};
const NOT_THE_FIRST = 'It is not the first time this year.';

// ---------------------------------------------------------------------------
// The match: the dice table's own reducer, with two of them in the seats
// ---------------------------------------------------------------------------

export interface MatchRound {
  round: number;
  who: string;
  /**
   * What each throw showed, in the table's words: "Point 4", "Trips 2", "4-5-6",
   * "1-2-3". A press that showed no pair is here too, as "No pair": it costs
   * nothing and is thrown again, and without it "Point 6, pressed 3 times,
   * banked 6" reads as a mistake. No pair before the first score is left out.
   */
  throws: string[];
  presses: number;
  /** The bill the round ended at. */
  bill: number;
  banked: number;
}

export interface Match {
  players: [string, string];
  rounds: MatchRound[];
  scores: [number, number];
  /** The winner's name, or null when the game was stopped before the count. */
  winner: string | null;
  /** Why it stopped early, when it did. */
  stopped: string | null;
}

/**
 * A match of the table game between two named players, each playing their
 * own way. `stopAfter` ends it once that many rounds are logged, with no
 * count: the General came in, or it is show night.
 */
export function playMatch(seed: string, players: [string, string], policies: [TablePolicy, TablePolicy], stopAfter: { rounds: number; why: string } | null = null): Match {
  const dealt = createSeededRng(seed);
  const script = createSeededRng(`${seed}:script`);
  let s: TableState = tableReducer(createTableState(seed), { type: 'NEW_MATCH', mode: 'pass', names: players, seed });
  const rounds: MatchRound[] = [];
  let throws: string[] = [];
  for (let guard = 0; guard < 5000 && s.phase !== 'matchOver'; guard++) {
    if (stopAfter && s.log.length >= stopAfter.rounds) break;
    const action = tableMove(s, script, policies[s.active], dealt, false);
    if (!action) break;
    const before = s;
    s = tableReducer(s, action);
    if ((action.type === 'ROLL' || action.type === 'PRESS') && s.dice) {
      const label = outcomeLabel(s.dice);
      if (label !== 'No pair' || action.type === 'PRESS') throws.push(label);
    }
    if (s.log.length > before.log.length) {
      const entry = s.log[s.log.length - 1];
      rounds.push({ round: entry.round, who: s.seats[entry.seat].name, throws, presses: entry.presses, bill: entry.stake, banked: entry.points });
      throws = [];
    }
  }
  const scores: [number, number] = [s.seats[0].score, s.seats[1].score];
  const done = s.phase === 'matchOver' && s.winner !== null && s.winner !== 'tie';
  return {
    players,
    rounds,
    scores,
    winner: done ? s.seats[s.winner as SeatIndex].name : null,
    stopped: s.phase === 'matchOver' ? null : (stopAfter?.why ?? 'The game broke up.'),
  };
}

/** The match as the prompt and the page tell it: a line a round, then the count. */
export function matchLines(match: Match): string[] {
  const lines = match.rounds.map(r => {
    const thrown = r.throws.length ? r.throws.map((t, i) => (i > 0 && t === 'No pair' ? 'no pair' : t)).join(', then ') : 'nothing';
    const pressed = r.presses > 0 ? `, pressed ${r.presses === 1 ? 'once' : `${r.presses} times`}${r.bill > 1 ? ` to a bill of ${r.bill}` : ''}` : '';
    return `Round ${r.round}, ${r.who}: ${thrown}${pressed}. ${r.banked > 0 ? `Banked ${r.banked}.` : 'Nothing banked.'}`;
  });
  lines.push(match.winner
    ? `The count: ${match.players[0]} ${match.scores[0]}, ${match.players[1]} ${match.scores[1]}. ${match.winner} takes it.`
    : `No count. ${match.stopped} It stood at ${match.players[0]} ${match.scores[0]}, ${match.players[1]} ${match.scores[1]}.`);
  return lines;
}

// ---------------------------------------------------------------------------
// The plan: everything that is true of a day before a word is written
// ---------------------------------------------------------------------------

export interface DayPlan {
  date: DayDate;
  season: string;
  place: Place;
  shift: string;
  /** Keith and Kevin are made full-time on or before this day. */
  promoted: boolean;
  /** Everyone in the room, players or not. */
  present: string[];
  /** There is a dice game today. On a day with none, `match` has no rounds. */
  game: boolean;
  /** Why not, on a day with no game. */
  noGame: string | null;
  /** Days in a row with no game, before today. */
  idle: number;
  /** What each person who walked in came for. Keith and Kevin were already here. */
  wants: Record<string, string>;
  /** Someone takes Keith or Kevin outside for a word, and the microphone stays in the room. */
  stepsOut: { who: string; takes: string; stays: string[] } | null;
  match: Match;
  /** The General stops the game: in person, or on the phone. */
  general: 'walks in' | 'calls' | null;
  /** He walked in and he is staying: what he has come down about. */
  generalStays: string | null;
  /** Never Die Guy checks in on the radio. */
  radio: boolean;
  /** Days since anyone last heard him, before today. */
  silence: number;
  hint: string | null;
  /** Thursday: Keith and Kevin leave for the show at Point Pleasant. */
  showNight: boolean;
  /** A fixed day of the year, in a sentence. */
  milestone: string | null;
  /** Someone is collecting an order while the talk goes on. */
  errand: string | null;
  /** What Keith and Kevin are looking forward to this week. */
  forward: string;
  /** Whether it comes up today. Given every day, it was said every day in the same words. */
  forwardToday: boolean;
  /** Someone quotes this morning's daily update, the one in Never Die Guy's name. */
  update: boolean;
  /** Stitch-Up Girl says a number she cannot know, and somebody checks it. */
  herNumber: boolean;
  /** Bills up or down on the year, after today, for whoever has played. */
  tally: Record<string, number>;
  /** What this day is told on top of its plan, where the author's read asked for it (`DIRECTED`). The talk's, never the dice's. */
  direction: string | null;
  /** What the notes still carry that today leaves alone (`LEFT_ALONE`). The prompt's: no file keeps it. */
  leftAlone: string | null;
  /** The mood ledger's reading of today, for the two it is kept for. Laid over the plan by `moodYear`. */
  mood: Record<Mooded, DayMood>;
}

/** A day as the planner leaves it, before the ledger is laid over it. */
export type BareDay = Omit<DayPlan, 'mood'>;

/**
 * The first week settles what they drink and eat. Nothing here names an
 * order: the scene invents it, and the creator rules on what it invented.
 */
const ORDER_DAYS: readonly number[] = [3, 6];
const ORDER = 'Someone is going up to the cafeteria and asks what anyone wants while the talk goes on. People say what they want without stopping what they were saying, and one of them cares about a detail the cafeteria will get wrong. Put what each of them asked for in the note.';

// ---------------------------------------------------------------------------
// The events: what breaks a day out of the routine, a little
// ---------------------------------------------------------------------------

/**
 * Days with no game: about one in four, and let to bunch, so that after three
 * days without the dice "You bring them?" sounds different on the fourth
 * (the creator's notes, November 22, 2026). Some days they just sit and talk.
 */
export const NO_GAME_DAYS = 91;
const NO_GAME: readonly string[] = [
  'Nobody brought the dice.',
  'The dice are in a pocket and they stay there. Keith and Kevin sit and talk.',
  'Too many people have been through today to get the dice out.',
  'Nobody feels like it today.',
];

/** The day Keith tries to use his right to leave. A fixed day, with no game. */
export const LEAVING_DAY = 18;
const LEAVING = 'Keith decides to use his right to leave: he is going across the street for a coffee. By now Kevin has heard it often enough to hand over his own coffee money. Keith counts the change, and then starts working out what Kevin should say if dispatch calls while he is out, and what it will sound like. He does not go. Give it the room to get past the joke.';

/** How often the General, having walked in, stays for the whole scene. */
const STAYS = 0.3;
/** The one he remembers word for word. It is told once, late in the year. */
const THE_ARGUMENT = 'He has come down to complain about a contractor who disputed a call of his some eight months ago. He remembers the argument perfectly and can quote the man at length. He has no idea the man was Keith Man, who is standing in front of him. Partway through, Keith starts arguing his side again, and the General is as invested the second time as the first. Nobody tells him.';
const ARGUMENT_FROM = 240;
const GRIEVANCES: readonly string[] = [
  'He has come down about a memo nobody answered. He can recite it, and has no idea who he is reciting it to.',
  'He is looking for someone whose name he has lost, to tell them something he has also lost. He stays until he decides it was not important.',
  'He wants to know why the building is the temperature it is, and holds whoever is nearest responsible.',
  'He has taken the two of them for somebody else, and gives them a long set of instructions meant for those people.',
];

/** Everyone who walks in already wants something, and it is small. */
const WANTS: readonly string[] = [
  'a coat, which is on the back of the chair somebody is sitting in',
  'a form signed, by anyone at all',
  'the good stapler, which was last seen here',
  'to know who moved the chairs',
  'ten minutes somewhere the front desk cannot find them',
  'to borrow a pen, which will not come back',
  'change for the machine',
  'to know whether the microwave on this floor works',
  'somewhere to eat lunch that is not their desk',
  'to know if anyone here ordered the thing that came',
  'the key to the supply closet, which someone signed out and did not sign back',
  'a signature on a card for someone who is leaving',
  'to know what day the timesheets are due, which is the day they are always due',
  'somebody to watch the desk for five minutes',
  'an extension cord',
  'to know whose lunch has been in the fridge since last week',
  'two bills for the collection, which nobody remembers what it is for',
  'to sit down, anywhere, for a minute',
  'the clipboard that hangs by this door',
  'to complain about the floor above to someone who has not heard it yet',
];
const STITCH_WANTS: readonly string[] = [
  'in on the game: she heard the dice from the corridor',
  'her coat, which is on the back of somebody\'s chair',
  'a light, and somewhere to stand while she smokes',
  'a second pair of hands to carry something back to the lab, later, not now',
  'her chair back',
  'to know who has been using the lab\'s kettle',
  'quiet, for five minutes, which is why she came down here',
  'someone to tell her what day it is, without the joke',
  'a look at whichever hand Keith has been favouring',
  'the newspaper, if anyone is finished with it',
];
/** The most lines of a scene that may read the dice aloud. The first week spent half its talk calling throws. */
export const DICE_LINES_MOST = 4;
/** How often someone takes one of the two of them outside for a word. */
const A_WORD = 0.12;

const pickWeighted = <T,>(rng: SeededRng, key: string, items: readonly { item: T; weight: number }[]): T => rng.randomWeighted([...items], key)!;

// ---------------------------------------------------------------------------
// The directed days: what the read of a pass asked of particular scenes
// ---------------------------------------------------------------------------

/**
 * The fourth pass was read through day 287 (November 24, 2026), and four of
 * its scenes are kept as written: days 188, 215, 254 and 285. A kept scene
 * leans on days before it that are written again, and sets up days after it.
 * So a few days are told one thing more, each tied to who the plan already
 * has in the room: what leads into a kept scene, what pays one off, and the
 * fixes the read gave by day.
 *
 * These are the talk's and never the dice's: a direction draws nothing from
 * the seed and changes no throw, no place and nobody's presence. They are
 * written for the year of one seed, since they name what its scenes said; in
 * any other year no day has one. A kept day has none: it is not written again.
 */
export const DIRECTED_SEED = 'away';
export const KEPT_DAYS: readonly number[] = [188, 215, 254, 285];

/** Which hand, since day 215 looked at it. The fourth pass had it change sides in March. */
const HIS_HAND = 'The hand is his right, the one she looked at outside the lab in February. When it is sore he throws with his left.';

export interface Directed {
  /** Who the direction needs in the room. The plan must already have them there. */
  needs?: readonly string[];
  /** It needs him on the radio. */
  radio?: true;
  tells: string;
}

export const DIRECTED: Readonly<Record<number, Directed>> = {
  // Day 180 ended on Keith's defence of where he left her box: "By. Near is a place." The next
  // five days asked him to defend it again. Here she uses it, once, and the box is done.
  181: { needs: ['Stitch-Up Girl'], tells: 'Stitch-Up Girl has had enough of her box sitting near the lab and not in it. She does not argue over near and by again: she uses it. She asks Keith for the good stapler, which is with the box. He goes and comes back with it. She thanks him and sends him back for the box. That ends it: the box is in her lab when the recording stops, the note says so, and nobody brings the box up after today.' },
  // Her light, and the lie that day 188 has the receptionist repeat.
  185: { needs: ['Stitch-Up Girl'], radio: true, tells: 'When Stitch-Up Girl asks for a light, Keith\'s answer is: What am I, your lighter? Kevin strikes the match before she can answer him. On the radio, Never Die Guy asks again whether anybody looked at the radiators. Keith tells him he is working on it. He is not, and the whole corridor heard him say it.' },
  // Day 188: "Don't forget Stitch wants you on that case to the lab later." "You volunteered me."
  187: { needs: ['Stitch-Up Girl'], tells: 'Whatever Stitch-Up Girl needs carried to the lab later, Kevin volunteers Keith for it without asking him.' },
  // Day 215: "He rolled with his left Friday too. I wrote it down because it threw the count."
  213: { tells: 'Keith throws with his left hand today. He does not say why and nobody asks. Kevin remarks on it once, only because it throws off the way he keeps the count.' },
  // Day 215: "The man on the radio told him not to cough." "He said take care of it."
  214: { needs: ['Stitch-Up Girl'], radio: true, tells: 'Kevin has taken one of Stitch-Up Girl\'s cigarettes and is coughing when the radio comes on. Never Die Guy hears the cough and tells him to take care of it.' },
  245: { needs: ['Stitch-Up Girl'], tells: `${HIS_HAND} He never came in to have it seen to, and she is not surprised.` },
  246: { needs: ['Stitch-Up Girl'], tells: 'Keith is throwing with his left hand. The right is the sore one, and Stitch-Up Girl looked at it yesterday.' },
  // Day 254: "I still owe Stitch the delivery and her chair from the skyway."
  252: { needs: ['Stitch-Up Girl'], tells: 'Her chair is out here on the skyway. Keith says he will roll it back to the lab, and when the recording stops he has not. He still owes her the carrying she asked for yesterday, too.' },
  255: { needs: ['Stitch-Up Girl'], tells: HIS_HAND },
  // Day 254 ends: "I'll eat here tomorrow too, if nobody minds." Somebody made a friend, and nobody announces it.
  259: { tells: 'Kevin mentions in passing, as a thing already settled, that the receiving hand eats at the front desk now. Keith does not remark on it.' },
  270: { needs: ['Stitch-Up Girl'], tells: `${HIS_HAND} It is better by now, and she checks it anyway.` },
  // The message for Stitch: asked on 281, sat on, and paid off on 287 with her in the room.
  281: { radio: true, tells: 'On the radio he asks whether Stitch is around, and to tell her he asked. Kevin asks whether there is anything he needs from this end, and the answer is: Nothing you can send. After he signs off nobody says how long he has been gone or when he last called. Kevin is the one who goes quiet: give him a line or two afterwards, about something small, before the dice come back.' },
  // Day 285 opens on it: "I told you. Nothing. A paperwork thing."
  283: { tells: 'Kevin asks once what the clerk wanted yesterday. Keith says it was nothing, a paperwork thing, and Kevin lets it go for now. The message for Stitch is not talked about today.' },
  284: { tells: 'What the clerk wanted and the message for Stitch are both left alone today.' },
  286: { tells: 'Kevin brings up the message himself: Never Die Guy asked after Stitch on the radio last week, and she still has not been told. He has a reason to raise it today: he wants to know what Keith is waiting for. Keith has no good answer. She is not here, and it is not settled.' },
  287: { needs: ['Stitch-Up Girl'], tells: 'The message is delivered today, with Stitch-Up Girl standing there. Kevin prompts Keith to tell her, and Keith ducks it by calling out a throw of his own. So Kevin goes around him and tells her in one plain line: he asked if you were around. She wants the exact words back: what did they tell him. Upstairs. She was. That is all she says about it. She takes Keith\'s money and goes back up, and the note says she has been told.' },
};

/** What a day is told on top of its plan: only in the year the directions were written for, and only with the room they need. */
function directionOf(seed: string, day: number, present: readonly string[], radio: boolean): string | null {
  const directed = seed === DIRECTED_SEED ? DIRECTED[day] : undefined;
  if (!directed || (directed.radio && !radio) || !(directed.needs ?? []).every(name => present.includes(name))) return null;
  return directed.tells;
}

/**
 * The whole year from its seed. No day depends on anything the model writes,
 * so the year can be read, counted and tested before a call is made.
 */
export function planYear(seed: string): DayPlan[] {
  const rng = createSeededRng(`${seed}:plan`);
  const tally: Record<string, number> = {};
  const plans: BareDay[] = [];
  let silence = 0;
  let idle = 0;
  // What has come round lately, so the same small thing is not the week's only thing.
  const wrinkled: (typeof WRINKLES)[number][] = [];
  const wanted: string[] = [];
  const forwards: string[] = [];
  let forward = '';
  const stitchWanted: string[] = [];
  let hintsLeft = [...HINTS];
  const hinted = new Set<string>();
  // The first warm day is the first one: when the dice pick the line again it reads as another warm day.
  let warm = 0;
  const weatherAs = (line: string) => (line !== FIRST_WARM || warm++ === 0 ? line : WARM_AGAIN[(warm - 2) % WARM_AGAIN.length]);

  // The General's days first, since a day he comes is a day with a game for him to stop.
  const days = Array.from({ length: YEAR_DAYS }, (_, i) => i + 1);
  const generals = new Map<number, DayPlan['general']>(days.map(day => {
    const roll = rng.random(`d${day}:general`);
    // About one day in eight, and never on the first, the last, the promotion or the day Keith tries to leave.
    return [day, day > 1 && day !== YEAR_DAYS && day !== PROMOTION_DAY && day !== LEAVING_DAY && roll < 0.12 ? (roll < 0.06 ? 'walks in' : 'calls') : null];
  }));
  // The days he stays. One of them, late, is the argument he remembers.
  const walkIns = days.filter(day => generals.get(day) === 'walks in');
  const argument = walkIns.find(day => day >= ARGUMENT_FROM) ?? walkIns.at(-1) ?? 0;
  const stays = new Map<number, string>();
  for (const day of walkIns) {
    if (day === argument) stays.set(day, THE_ARGUMENT);
    else if (rng.random(`d${day}:stays`) < STAYS) stays.set(day, GRIEVANCES[Math.floor(rng.random(`d${day}:grievance`) * GRIEVANCES.length)]);
  }
  // The days with no game: the lowest of a score that runs of four days share, so they bunch.
  const noGame = new Set<number>([LEAVING_DAY, YEAR_DAYS]);
  const runs = new Map<number, number>();
  const run = (day: number) => { const n = Math.floor(day / 4); if (!runs.has(n)) runs.set(n, rng.random(`idle:${n}`)); return runs.get(n)!; };
  const open = days
    .filter(day => day > 1 && !noGame.has(day) && !generals.get(day) && day !== SHELVES_DAY && day !== PROMOTION_DAY)
    .map(day => ({ day, score: 0.45 * rng.random(`d${day}:idle`) + 0.55 * run(day) }))
    .sort((a, b) => a.score - b.score || a.day - b.day);
  for (const { day } of open.slice(0, NO_GAME_DAYS - noGame.size)) noGame.add(day);

  for (let day = 1; day <= YEAR_DAYS; day++) {
    const k = `d${day}`;
    const date = dateOf(day);
    const promoted = day >= PROMOTION_DAY;
    const showNight = date.weekday === 'Thursday';
    const lastDay = day === YEAR_DAYS;

    // Stitch comes for the game about one day in three, and most days it is at her own door.
    const place = day === SHELVES_DAY ? PLACES.find(p => p.name.startsWith('The lobby'))! : pickWeighted(rng, `${k}:place`, PLACES.filter(p => promoted || !isOutside(p)).map(p => ({ item: p, weight: p.weight })));
    const stitch = rng.random(`${k}:stitch`) < (place.article === 'recovery-lab' ? 0.75 : 0.25);
    const staffNames = Object.keys(STAFF).filter(name => {
      // A fan or a man off the site needs the street; the rest need to be inside.
      const outside = isOutside(place);
      if (name === 'A construction worker' || name === 'A fireworks fan') return outside || !!place.door;
      return !outside;
    });
    const staff: string[] = [];
    if (day === SHELVES_DAY) staff.push('The clerk');
    else if (staffNames.length && rng.random(`${k}:staff`) < 0.45) staff.push(staffNames[Math.floor(rng.random(`${k}:which`) * staffNames.length)]);
    const present = ['Keith Man', 'Mr. Kevin', ...(stitch ? ['Stitch-Up Girl'] : []), ...staff];

    // Who sits down. Keith against Kevin is the game; anyone else there takes a seat about half the time.
    const others = present.slice(2);
    const guest = others.length && rng.random(`${k}:guest`) < 0.5 ? others[Math.floor(rng.random(`${k}:seat`) * others.length)] : null;
    const players: [string, string] = guest ? [rng.random(`${k}:host`) < 0.5 ? 'Keith Man' : 'Mr. Kevin', guest] : ['Keith Man', 'Mr. Kevin'];
    const policy = (name: string): TablePolicy => pickWeighted(rng, `${k}:plays:${name}`, (PEOPLE[name]?.plays ?? STAFF[name]?.plays ?? ANYHOW).map(w => ({ item: w.policy, weight: w.weight })));

    const general = generals.get(day) ?? null;
    const game = !noGame.has(day);
    const stop = general
      ? { rounds: 1 + Math.floor(rng.random(`${k}:stop`) * 6), why: general === 'walks in' ? 'The General walked in.' : 'The General called down.' }
      : showNight ? { rounds: 6, why: 'Keith and Kevin had to leave for the show at Point Pleasant.' } : null;
    const match: Match = game
      ? playMatch(`${seed}:match:${day}`, players, [policy(players[0]), policy(players[1])], stop)
      : { players, rounds: [], scores: [0, 0], winner: null, stopped: null };
    const idleBefore = idle;
    idle = game ? 0 : idle + 1;

    // One thing to look forward to a week, from the season the week starts in.
    if ((day - 1) % 7 === 0) forward = fresh(LOOKING_FORWARD[seasonOf(date.month)], forwards, FORWARD_REST, rng.random(`${seed}:forward:${Math.floor((day - 1) / 7)}`));

    // What each of the others came in for, and whether one of them wants a word outside.
    // Nothing anyone wanted this week is wanted again: a pen borrowed four days in seven is a tic.
    const wants: Record<string, string> = {};
    for (const name of others) {
      const from = name === 'Stitch-Up Girl' ? STITCH_WANTS : WANTS;
      wants[name] = day === SHELVES_DAY && name === 'The clerk'
        ? 'the shelves cleared by five, and somewhere to put the boxes'
        : name === 'Stitch-Up Girl' ? fresh(from, stitchWanted, REST.stitchWant, rng.random(`${k}:want:${name}`)) : fresh(from, wanted, REST.want, rng.random(`${k}:want:${name}`));
    }
    let stepsOut: DayPlan['stepsOut'] = null;
    if (others.length && !general && day !== LEAVING_DAY && day !== SHELVES_DAY && !lastDay && rng.random(`${k}:word`) < A_WORD) {
      const who = others[Math.floor(rng.random(`${k}:wordwho`) * others.length)];
      const takes = rng.random(`${k}:wordtakes`) < 0.5 ? 'Keith Man' : 'Mr. Kevin';
      stepsOut = { who, takes, stays: present.filter(n => n !== who && n !== takes) };
    }
    if (match.winner) {
      const [a, b] = match.players;
      const margin = Math.abs(match.scores[0] - match.scores[1]);
      const loser = match.winner === a ? b : a;
      tally[match.winner] = (tally[match.winner] ?? 0) + margin;
      tally[loser] = (tally[loser] ?? 0) - margin;
    }

    // The radio: never two days running, never more than three weeks of silence, and once in the first week.
    const radio = !lastDay && (day === 3 || (silence >= 21) || (silence >= 4 && rng.random(`${k}:radio`) < 0.09));
    const heardBefore = silence;
    silence = radio ? 0 : silence + 1;

    // A hint about one day in twenty, a little more often as the year runs out, each one used once round.
    let hint: string | null = null;
    if (day > 14 && !general && day !== SHELVES_DAY && day !== PROMOTION_DAY && rng.random(`${k}:hint`) < (day > 270 ? 0.09 : 0.045)) {
      if (hintsLeft.length === 0) hintsLeft = [...HINTS];
      const picked = hintsLeft.splice(Math.floor(rng.random(`${k}:hintpick`) * hintsLeft.length), 1)[0];
      hint = hinted.has(picked) ? `${picked} ${HINT_AGAIN[picked] ? `${HINT_AGAIN[picked]} ` : ''}${NOT_THE_FIRST}` : picked;
      hinted.add(picked);
    }

    const milestone = day === 1 ? 'Never Die Guy left yesterday on a retrieval mission. Nobody has said how long he will be.'
      : day === SHELVES_DAY ? 'The shelves in the office behind the lobby are being cleared today. The clerk finds the box of Never Die Guy\'s things, knows whose it is, and puts it under his own desk.'
        : day === PROMOTION_DAY ? 'Keith Man and Mr. Kevin are made full-time today. The gold K chains are handed over, and the life insurance with them.'
          : lastDay ? 'An ordinary day, and the first of another week. It is lunch: whoever is on lunch goes over what the cafeteria has, which is what it always has. Nobody here knows that anything happens tomorrow.'
            : day === LEAVING_DAY ? LEAVING
              : null;

    plans.push({
      date,
      season: weatherAs(SEASONS[seasonOf(date.month)][Math.floor(rng.random(`${k}:weather`) * 3)]),
      place,
      // The first week has no last week to be the same as.
      shift: `${WEEK[date.weekday]} ${fresh(day <= 7 ? WRINKLES.slice(0, -1) : WRINKLES, wrinkled, REST.wrinkle, rng.random(`${k}:shift`))(promoted)}`,
      promoted,
      present,
      game,
      noGame: game ? null : NO_GAME[Math.floor(rng.random(`${k}:nogame`) * NO_GAME.length)],
      idle: idleBefore,
      wants,
      stepsOut,
      match,
      general,
      generalStays: stays.get(day) ?? null,
      radio,
      silence: heardBefore,
      hint,
      showNight,
      milestone,
      errand: ORDER_DAYS.includes(day) ? ORDER : null,
      forward,
      forwardToday: showNight || rng.random(`${k}:forward`) < FORWARD_TODAY,
      update: !lastDay && day !== LEAVING_DAY && rng.random(`${k}:update`) < (staff.length ? UPDATE.withStaff : UPDATE.without),
      herNumber: stitch && !general && rng.random(`${k}:number`) < HER_NUMBER,
      tally: { ...tally },
      direction: directionOf(seed, day, present, radio),
      leftAlone: leftAloneOn(seed, day),
    });
  }
  // The ledger last: it reads the finished year and changes none of it.
  const moods = moodYear(seed, plans);
  return plans.map((plan, i) => ({ ...plan, mood: moods[i] }));
}

// ---------------------------------------------------------------------------
// The mood ledger: laid over the plan, which it reads and never moves
// ---------------------------------------------------------------------------

/**
 * The creator's three rules (November 22, 2026; his words are in
 * `docs/handoff/2026-11-22-year-rulings.md`):
 * 1. Sleep is a gate with a one-day lag. A good day cannot lift a morning
 *    past a bad night. Here what is good waits behind a short night and
 *    lands on the first morning he has slept; what costs him never waits.
 * 2. What recharges someone is their own: being seen to win for Keith, a
 *    thing done in its order for Kevin.
 * 3. A low mood changes what is chosen next. That one is not here: it would
 *    move the dice, which is a fourth pass and his call.
 *
 * Each of the two is measured against his own ordinary, so that a state is
 * worth telling on about one day in four. Keith's ordinary is losing to Kevin
 * with nobody watching, a day or so without the dice, and the thin Thursday
 * crowd of autumn. Kevin's is a game that
 * reaches its count and that he wins. Those days feed nothing either way; the
 * ledger counts what leaves them. The first count, taken against nothing,
 * told something on 294 days of 365.
 *
 * The General is not in it: he remembers nobody and starts every day clean.
 * Which numbers stand below is this file's, and his to change.
 */
export type Mooded = 'Keith Man' | 'Mr. Kevin';
export const MOODED: readonly Mooded[] = ['Keith Man', 'Mr. Kevin'];
export type Fed = 'starved' | 'overfed';

export const MOOD = {
  /** A level is held between this far under and this far over nothing. */
  most: 5,
  /** This far from nothing, either way, is a state. */
  at: 3,
  /** A level moves one step back toward nothing every so many days. */
  step: 2,
  /** A short night that no show explains: how often, and how often it is both of them. They share an apartment. */
  night: 0.1,
  shared: 0.6,
  /** A summer show cannot start until nine. A spring one runs late about this often; autumn and winter end early. */
  springLate: 0.5,
  /** How many days back a scene would be told the causes from. */
  told: 7,
} as const;

const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);

/** What moves a level, by how much, and how it would be told: each phrase finishes "he has". */
interface Feed { by: number; told: (n: number) => string }
export const FEEDS: Record<Mooded, Record<string, Feed>> = {
  'Keith Man': {
    seenWin: { by: 2, told: n => `won at the dice ${times(n)} with someone there to see it` },
    win: { by: 1, told: n => `won at the dice ${times(n)} with only Kevin to see it` },
    seenLoss: { by: -1, told: n => `lost at the dice ${times(n)} with someone watching` },
    // One dry day is his ordinary. The second running is not.
    dry: { by: -1, told: () => 'had no game for days' },
    walkIn: { by: -1, told: n => `had the General walk in on the game ${times(n)}` },
    summerCrowd: { by: 2, told: () => 'played the show to a summer crowd' },
    springCrowd: { by: 1, told: () => 'played the show to the first crowds of the year' },
    noCrowd: { by: -1, told: () => 'played the show to an empty beach' },
    promoted: { by: 3, told: () => 'been made full-time, with the chain to show for it' },
  },
  'Mr. Kevin': {
    // The count kept is his ordinary. Kept a second day running, and a third, is a thing holding.
    kept: { by: 1, told: () => 'had the game reach its count day after day' },
    clean: { by: 1, told: n => `won ${times(n)} without pressing` },
    loss: { by: -1, told: n => `lost the count ${times(n)}` },
    dry: { by: -1, told: () => 'had no game for days' },
    stopped: { by: -1, told: n => `had the General stop the game ${times(n)}` },
    stayed: { by: -2, told: n => `had the General stay and take the room ${times(n)}` },
    word: { by: -1, told: n => `had Keith taken out of the room for a word ${times(n)}` },
    promoted: { by: 3, told: () => 'been made full-time, on the day the paperwork said' },
  },
};

/** The feeds that happen at the show, after the day's recording has ended. */
const TONIGHT = /Crowd$/i;

export interface DayMood {
  /** Last night was short: the show ran late, or it was just a bad night. */
  short: 'show' | 'night' | null;
  /** How many short nights running, this one counted. */
  nights: number;
  /** Where he stands against his own ordinary as the day's recording ends, before any show. Never told to a scene. */
  level: number;
  state: Fed | null;
  /** What happened today that moves it, by its name in `FEEDS`. After a short night what is good waits for a night's sleep, and a show's crowd is never in the same day's level; both are listed all the same. */
  fed: string[];
}

/** What happened to each of them today that is not his ordinary. */
function fedBy(plan: BareDay, keptRunning: number): Record<Mooded, string[]> {
  const keith: string[] = [];
  const kevin: string[] = [];
  const counted = !!plan.match.winner;
  const watched = plan.present.length > 2;
  const season = seasonOf(plan.date.month);
  if (counted && plan.match.players.includes('Keith Man')) {
    if (plan.match.winner === 'Keith Man') keith.push(watched ? 'seenWin' : 'win');
    else if (watched) keith.push('seenLoss');
  }
  if (!plan.game && plan.idle >= 1) keith.push('dry');
  if (plan.general === 'walks in') keith.push('walkIn');
  if (plan.showNight && season === 'summer') keith.push('summerCrowd');
  if (plan.showNight && season === 'spring') keith.push('springCrowd');
  if (plan.showNight && season === 'winter') keith.push('noCrowd');

  if (keptRunning >= 2) kevin.push('kept');
  if (plan.match.winner === 'Mr. Kevin' && plan.match.rounds.filter(r => r.who === 'Mr. Kevin').every(r => r.presses === 0)) kevin.push('clean');
  if (counted && plan.match.players.includes('Mr. Kevin') && plan.match.winner !== 'Mr. Kevin') kevin.push('loss');
  if (!plan.game && plan.idle >= 1) kevin.push('dry');
  if (plan.general) kevin.push(plan.generalStays ? 'stayed' : 'stopped');
  if (plan.stepsOut?.takes === 'Keith Man') kevin.push('word');

  if (plan.date.day === PROMOTION_DAY) { keith.push('promoted'); kevin.push('promoted'); }
  return { 'Keith Man': keith, 'Mr. Kevin': kevin };
}

/**
 * The year's mood, a day at a time, from the plan as it stands. Its dice are
 * its own (`<seed>:mood`), so no draw of the plan's moves, and nothing in a
 * day depends on it.
 */
export function moodYear(seed: string, year: readonly BareDay[]): Record<Mooded, DayMood>[] {
  const rng = createSeededRng(`${seed}:mood`);
  const level: Record<Mooded, number> = { 'Keith Man': 0, 'Mr. Kevin': 0 };
  const nights: Record<Mooded, number> = { 'Keith Man': 0, 'Mr. Kevin': 0 };
  /** What has fed him and not yet lifted him: last night's crowd, and anything good on a day after a short night. */
  const owed: Record<Mooded, number> = { 'Keith Man': 0, 'Mr. Kevin': 0 };
  /** What last night's show cost him: an empty beach. It never waits. */
  const cost: Record<Mooded, number> = { 'Keith Man': 0, 'Mr. Kevin': 0 };
  let lateShow = false;
  let keptRunning = 0;
  return year.map(plan => {
    const day = plan.date.day;
    // Last night. A late show keeps both of them up; a bad night is one of theirs, or the apartment's.
    const bad = rng.random(`d${day}:night`) < MOOD.night;
    const whose = rng.random(`d${day}:whose`);
    const late = rng.random(`d${day}:late`);
    const alone = (1 - MOOD.shared) / 2;
    const badFor: Record<Mooded, boolean> = { 'Keith Man': bad && whose < MOOD.shared + alone, 'Mr. Kevin': bad && (whose < MOOD.shared || whose >= MOOD.shared + alone) };
    const showKeptThem = lateShow;
    const season = seasonOf(plan.date.month);
    lateShow = plan.showNight && (season === 'summer' || (season === 'spring' && late < MOOD.springLate));

    keptRunning = plan.match.winner ? keptRunning + 1 : 0;
    const fed = fedBy(plan, keptRunning);
    const today = {} as Record<Mooded, DayMood>;
    for (const who of MOODED) {
      const short = showKeptThem ? 'show' : badFor[who] ? 'night' : null;
      nights[who] = short ? nights[who] + 1 : 0;
      const held = (n: number) => Math.max(-MOOD.most, Math.min(MOOD.most, n));
      const sum = (kinds: string[]) => kinds.reduce((total, kind) => total + FEEDS[who][kind].by, 0);
      const inTheRoom = fed[who].filter(kind => !TONIGHT.test(kind));
      const good = sum(inTheRoom.filter(kind => FEEDS[who][kind].by > 0));
      const bad = sum(inTheRoom.filter(kind => FEEDS[who][kind].by < 0));
      const back = day % MOOD.step === 0 ? -Math.sign(level[who]) : 0;
      // The gate: after a short night nothing good lifts him, today's or last night's. It waits
      // for the first morning he has slept. What costs him lands at once, each cost on its own
      // and never set against a win, and time still passes.
      let lands = 0;
      let gain = bad;
      if (short) owed[who] += good; else { lands = owed[who]; owed[who] = 0; gain += good; }
      level[who] = held(level[who] + back + lands + cost[who] + gain);
      cost[who] = 0;
      today[who] = { short, nights: nights[who], level: level[who], state: level[who] <= -MOOD.at ? 'starved' : level[who] >= MOOD.at ? 'overfed' : null, fed: fed[who] };
      // The show is after the tape stops: its crowd is never in today's level, and is in
      // tomorrow's only if he sleeps. A summer show runs late, so its crowd reaches him on Saturday.
      const tonight = sum(fed[who].filter(kind => TONIGHT.test(kind)));
      if (tonight > 0) owed[who] += tonight; else cost[who] = tonight;
    }
    return today;
  });
}

/** Whether the ledger has anything to tell of him today. */
export const hasToTell = (mood: DayMood) => !!mood.short || !!mood.state;

/** The year in five stretches, in the order it is lived: it starts and ends in summer. */
export const STRETCHES = ['Summer, as he leaves', 'Autumn', 'Winter', 'Spring', 'Summer, before he lands'] as const;
export function stretchOf(plan: { date: DayDate }): (typeof STRETCHES)[number] {
  const season = seasonOf(plan.date.month);
  return season === 'summer' ? (plan.date.day < YEAR_DAYS / 2 ? STRETCHES[0] : STRETCHES[4]) : season === 'autumn' ? 'Autumn' : season === 'winter' ? 'Winter' : 'Spring';
}

export interface MoodCount { days: number; starved: number; overfed: number; short: number; second: number; toTell: number }

/** The ledger counted, for one of them, over the days given. */
export function moodCount(days: readonly DayPlan[], who: Mooded): MoodCount {
  const n = (test: (m: DayMood) => boolean) => days.filter(p => test(p.mood[who])).length;
  return { days: days.length, starved: n(m => m.state === 'starved'), overfed: n(m => m.state === 'overfed'), short: n(m => !!m.short), second: n(m => m.nights >= 2), toTell: n(hasToTell) };
}

/** A day of the ledger as a line to read: where each of them stands, and what moved it. This is for the author, never for a scene. */
export function moodLine(plan: DayPlan): string {
  const of = (who: Mooded) => {
    const m = plan.mood[who];
    const moved = m.fed.map(kind => `${kind} ${FEEDS[who][kind].by > 0 ? '+' : ''}${FEEDS[who][kind].by}${m.short && FEEDS[who][kind].by > 0 ? ', waits on a night\'s sleep' : TONIGHT.test(kind) ? ', tonight' : ''}`);
    const night = m.short ? `short night (${m.short === 'show' ? 'the show' : 'a bad one'}${m.nights >= 2 ? `, ${m.nights} running` : ''})` : null;
    return `${who === 'Keith Man' ? 'Keith' : 'Kevin'} ${m.level > 0 ? '+' : ''}${m.level}${m.state ? ` ${m.state}` : ''}${night ? `, ${night}` : ''}${moved.length ? ` [${moved.join(', ')}]` : ''}`;
  };
  return `${of('Keith Man')} | ${of('Mr. Kevin')}`;
}

/**
 * What a scene would be told of him today, if it were told: causes, and
 * never a score or a state. A score comes back as the word tired, and causes
 * come back as behaviour. Empty on a day the ledger has nothing to tell.
 * No prompt reads this yet.
 */
export function causesOf(year: readonly DayPlan[], day: number, who: Mooded): string[] {
  const plan = year[day - 1];
  const mood = plan.mood[who];
  if (!hasToTell(mood)) return [];
  const name = who === 'Keith Man' ? 'Keith' : 'Kevin';
  const out: string[] = [];
  if (mood.short) {
    const both = MOODED.every(w => plan.mood[w].short === mood.short);
    const whose = both ? 'Keith and Kevin' : name;
    out.push(mood.short === 'show'
      ? `The show ran late last night and it is a long drive back from Point Pleasant: ${whose} had a short night.${mood.nights >= 2 ? ` It is ${name}'s ${mood.nights === 2 ? 'second' : 'third or more'} running.` : ''}`
      : `${whose} had a short night${both ? ', in the same apartment' : ''}.${mood.nights >= 2 ? ` It is ${name}'s ${mood.nights === 2 ? 'second' : 'third or more'} running.` : ''}`);
  }
  if (mood.state) {
    const sign = mood.state === 'overfed' ? 1 : -1;
    const seen = new Map<string, number>();
    for (const p of year.slice(Math.max(0, day - MOOD.told), day)) for (const kind of p.mood[who].fed) if (Math.sign(FEEDS[who][kind].by) === sign && kind !== 'dry' && !(p === plan && (TONIGHT.test(kind) || (sign > 0 && !!mood.short)))) seen.set(kind, (seen.get(kind) ?? 0) + 1);
    const told = [...seen.entries()].sort((a, b) => Math.abs(FEEDS[who][b[0]].by) * b[1] - Math.abs(FEEDS[who][a[0]].by) * a[1]).map(([kind, n]) => FEEDS[who][kind].told(n));
    if (told.length) out.push(`In the last week ${name} has ${told.length > 1 ? `${told.slice(0, -1).join(', ')} and ${told.at(-1)}` : told[0]}.`);
    if (sign < 0 && !plan.game && plan.idle > 0) out.push(`There has been no game in ${plan.idle + 1} days.`);
    else if (sign < 0 && plan.game && plan.idle >= 2) out.push(`Today's is the first game in ${plan.idle} days.`);
  }
  return out;
}

// ---------------------------------------------------------------------------
// The forgetting
// ---------------------------------------------------------------------------

/** The day the room has mostly forgotten him: from here most days do not bring him up at all. */
export const QUIET_FROM = 181;

/**
 * How much room he still takes up, by how long he has been gone. Early on
 * people ask where he went; as the mission falls further back, they forget
 * (the creator, November 22, 2026). The weeks at which it thins are this
 * file's: a month, a season, half the year, and the last stretch.
 */
export const FORGETTING: readonly { until: number; talk: string; quiet?: string }[] = [
  { until: 28, talk: 'Where he went is still what people wonder first. Everybody has a theory, and a theory can fill the whole conversation.' },
  { until: 90, talk: 'He still comes up most days, but the theories are old now and nobody has a new one. A question about him gets one answer and no second question.' },
  { until: QUIET_FROM - 1, talk: 'He comes up now and then. Talk of him does not last: someone starts, something nearer to hand takes over, lunch or the dice or the forms, and nobody goes back to it.' },
  { until: 300, talk: 'Weeks go by without his name.', quiet: 'Weeks go by without his name, and today is one of those days.' },
  { until: YEAR_DAYS, talk: 'Almost nobody mentions him unless the radio does. Some of the staff started after he left and know him only as a name.', quiet: 'Almost nobody mentions him unless the radio does.' },
];

/**
 * From day 181 a day is one of two kinds. The fourth pass told every scene of
 * this stretch "Weeks go by without his name. When it does come up, people
 * have to count how long it has been, and they get it wrong", under a line
 * that opened "He has been gone N days." The model did the second sentence
 * every day and never the first: someone asked or guessed how long he had
 * been gone on 77 of 107 days, against 3 of the 180 before.
 *
 * So most days are told he is not brought up, and are not handed the count.
 * About one day in eight he comes up, once. Which days is the day's number,
 * never the year's dice: this line is the prompt's and not the plan's, and a
 * draw from the seed here would move every day after it. Eight and not seven,
 * because every seventh day is the same day of the week.
 */
export const COMES_UP_EVERY = 8;
export const comesUpOn = (day: number) => day >= QUIET_FROM && day % COMES_UP_EVERY === 2;
const NOT_TODAY = 'Nobody brings him up today, and nobody says or works out how long he has been gone. If the radio or the morning update puts his name in the room, people answer that and nothing more.';

/**
 * How he comes up on the days he does, late in the year. Counting the days is
 * one way in four. The rest are what the read found worth having: what each
 * of them believes they know about a man they have not met.
 */
export const LATE_COMES_UP: readonly { how: string; counts?: true }[] = [
  { how: 'Today he comes up once, by way of what somebody believes they know about him: how he talks, what he would do in their place. They are sure of it and have nothing to go on, and being asked how they know does not trouble them.' },
  { how: 'Today he comes up once, sideways: something of his that is still in the building, or a job that would have been his. Nobody stays on it.' },
  { how: 'Today someone brings him up once, has to count how long it has been, and gets it wrong. Nobody corrects the count and nobody picks it up.', counts: true },
  { how: 'Today two people turn out to believe different things about him, each of them certain. It is not settled, and something nearer to hand takes over.' },
];

/**
 * How he comes up on a given day while he is still talked about. The first
 * week asked "where do you think he went?" in those words on all seven days,
 * because the prompt said them: so the prompt says how, and never the words.
 */
export const COMES_UP: readonly string[] = [
  'Today somebody asks outright where he is, in their own words.',
  'Today nobody asks. Someone offers a theory that nobody asked for.',
  'Today he comes up sideways: something of his that is still here, or a job that would have been his.',
  'Today someone starts to ask and lets it go, and the talk moves on without him.',
  'Today somebody new to the question asks it, and gets an answer worn smooth from use.',
];
/** The day he stops coming up daily: after it, how often is `FORGETTING`'s to say. */
export const DAILY_UNTIL = 90;

export function absenceOf(day: number): string {
  const stretch = FORGETTING.find(f => day <= f.until)!;
  const gone = day === 1 ? 'He left yesterday.' : `He has been gone ${day} days.`;
  if (day >= QUIET_FROM) {
    if (!comesUpOn(day)) return `${stretch.quiet} ${NOT_TODAY}`;
    // Each way in turn. Only the day that miscounts is handed the count.
    const way = LATE_COMES_UP[Math.floor((day - QUIET_FROM) / COMES_UP_EVERY) % LATE_COMES_UP.length];
    return `${way.counts ? `${gone} ` : ''}${stretch.talk} ${way.how}`;
  }
  // Two steps round five: every way in turn, and never the same way two days running.
  const how = day <= DAILY_UNTIL ? ` ${COMES_UP[(day * 2) % COMES_UP.length]} Nobody puts it the way it was put yesterday.` : '';
  return `${gone} ${stretch.talk}${how}`;
}

/**
 * What the last stretch is given room for (the creator's read of his
 * favourite lines, November 24, 2026): how often somebody hears something
 * different from what the speaker thinks they said. The clerk hears the
 * General get Keith's name wrong and Keith hears a promotion (day 47); Kevin
 * thinks he is saying the boardwalk will be empty and Keith counts Kevin (day
 * 96). Told how and never the words, every third day from day 288, by the
 * day's number and not the dice, on a day with nothing else particular asked
 * of it. Days 1 to 287 were written without it. Days 288 to 326 were told it
 * without its second sentence, and three of ten took it as a word misheard
 * (a slip to sign and "I didn't slip", singing for signing, a light).
 */
export const HEARD_OTHERWISE = 'Today, once, somebody hears something other than what the speaker thinks they said, and takes it their own way. The words are heard right and the meaning taken is their own: it is never a misheard word or a play on one. Nobody points out the gap, and the talk goes on.';
export const HEARD_FROM = 288;
export const HEARD_EVERY = 3;
export function heardOtherwiseOn(plan: Pick<DayPlan, 'date' | 'direction' | 'generalStays' | 'milestone'>): boolean {
  const day = plan.date.day;
  return day >= HEARD_FROM && day % HEARD_EVERY === 0 && !plan.direction && !plan.milestone && !hisOwnOn(plan);
}

/**
 * A thing the notes still carry that is not to be picked up for a while (the
 * same read: "I'd also leave the solo question alone for a while. Kevin heard
 * 'I'd ask you first.' We can trust him to remember it"). Day 285, kept,
 * ends on Keith's answer about the clerk's offer, and its note is handed to
 * the days after it. Told to those days in the year the scene belongs to,
 * while the note is still among the last few. The prompt's, and no part of
 * the plan: a day's file does not carry it.
 */
export const LEFT_ALONE: readonly { from: number; to: number; tells: string }[] = [
  { from: 288, to: 300, tells: 'What the clerk offered Keith is left alone today: nobody raises it or leans on it. Kevin heard the answer and remembers it.' },
];
export const leftAloneOn = (seed: string, day: number): string | null => (seed === DIRECTED_SEED ? LEFT_ALONE.find(row => day >= row.from && day <= row.to)?.tells ?? null : null);

/**
 * What Kevin wants for himself (the read of November 24, 2026: on day 254 he
 * says of the ticketed show "Because of us. I keep saying it to make sure it's
 * real", and it changes how he sounds checking the van and the permit). The
 * count and the forms are what he does; these are what he is after. They are
 * this file's inventions, and the creator's to strike or add to.
 *
 * One comes round every fifth day from day 181, by the day's number and not
 * the dice, on a day that has nothing else particular asked of it. Told every
 * day, it would be said every day. Seven of them, because a day he comes up
 * is let off and those fall every eighth turn: with eight, one would never
 * come round.
 */
export const HIS_OWN: readonly string[] = [
  'the show to go well, and not for the paperwork: people come to see the two of them, and he likes that more than he lets on',
  'to be asked first: something was settled this week without him, and he would have said yes',
  'somebody to notice a thing he got right when nobody was there to see it',
  'to win one the way Keith does, on a press, with somebody watching',
  'to know what was said about him while he was out of the room',
  'to be the one who tells what happened last Thursday, before Keith tells it',
  'to hear Keith say out loud, once, that he was right about something',
];
export const HIS_OWN_EVERY = 5;
export function hisOwnOn(plan: Pick<DayPlan, 'date' | 'direction' | 'generalStays' | 'milestone'>): string | null {
  const day = plan.date.day;
  if (day < QUIET_FROM || day % HIS_OWN_EVERY !== 0 || comesUpOn(day) || plan.direction || plan.generalStays || plan.milestone) return null;
  return HIS_OWN[Math.floor(day / HIS_OWN_EVERY) % HIS_OWN.length];
}

// ---------------------------------------------------------------------------
// The book's guide, as far as this year may know it
// ---------------------------------------------------------------------------

/**
 * The wiki tells the whole of Volume 1, and this year comes before all of
 * it. A sentence of the guide that speaks of anything in the book is left
 * out, so the model is never handed the future to hint at.
 */
const NOT_YET = /Disaster|Clausen|K-Crew|casket|escort|wreckage|gun leg|cannon leg|Hell ?Gate|suitcase|crater|pursuit|\banchors?\b|returns? without|returns? to Jersey|comes back|year away|year-long|landing|missing (a|an|his)|without (a|an|his) (leg|eye)|after reconstruction|K chain/i;

/** Sentences, with a title's full stop (Mr., Dr., Det.) left inside its sentence. */
const sentencesOf = (text: string) => text.replace(/\b(Mr|Dr|Det|Vol)\.\s/g, '$1.\u0001').split(/(?<=[.!?]["\u201D]?)\s+/).filter(Boolean).map(t => t.replace(/\u0001/g, ' '));

export function beforeTheBook(text: string, sentences?: number, not?: RegExp): string {
  const all = sentencesOf(text);
  return (sentences ? all.slice(0, sentences) : all).filter(sentence => !NOT_YET.test(sentence) && !not?.test(sentence)).join(' ');
}

/** What the guide says of someone or somewhere that is already true this year, or nothing. */
export function guideOf(canon: Canon | null, entry: { article?: string; sections: readonly string[]; sentences?: number; not?: RegExp }, most: number): string | undefined {
  if (!entry.article || entry.sections.length === 0) return undefined;
  const text = briefOf(canon, entry.article, entry.sections, 4000);
  const kept = text ? beforeTheBook(text, entry.sentences, entry.not) : '';
  if (!kept) return undefined;
  if (kept.length <= most) return kept;
  const head = kept.slice(0, most);
  const stop = head.lastIndexOf('. ');
  return stop > 0 ? head.slice(0, stop + 1) : head;
}

// ---------------------------------------------------------------------------
// The prompt
// ---------------------------------------------------------------------------

/** Who may have a line today. */
export function speakersOf(plan: DayPlan): string[] {
  return [...plan.present, ...(plan.radio ? [NEVER_DIE_GUY] : []), ...(plan.general ? [THE_GENERAL] : [])];
}

/** The fewest and the most lines of talk in a scene, and the longest a line runs. More talk finds a voice sooner (the creator, November 22, 2026). */
export const SCENE_LINES = { least: 10, most: 24 } as const;
/** The most sounds a recording carries, and the longest one runs. */
export const SOUNDS_MOST = 4;
const SOUND_MOST = 48;
export const SCENE_LINE_MOST = 160;

const personOf = (name: string) => PEOPLE[name] ?? STAFF[name];

/**
 * The year's tally as a scene is told it: the three who are the same people
 * every day. A member of staff is a role, and a different fan or hand each
 * time, so their bills are counted in the plan and never read out as one
 * person's year.
 */
export function tallyLine(plan: DayPlan): string {
  const entries = Object.entries(plan.tally).filter(([name, v]) => v !== 0 && (REGULARS as readonly string[]).includes(name)).sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) return 'Nobody is up or down on the year yet.';
  return `On the year: ${entries.map(([name, v]) => `${name} ${v > 0 ? `up ${v}` : `down ${-v}`}`).join(', ')}.`;
}

export function promptFor(plan: DayPlan, canon: Canon | null, notes: readonly string[] = []): string {
  const speakers = speakersOf(plan);
  const about = (name: string) => {
    const person = personOf(name);
    const guide = guideOf(canon, person, 520);
    return [`${name}. ${person.thisYear(plan.promoted)}`, ...(guide ? [`  From the book's guide: ${guide}`] : []), ...(plan.wants[name] ? [`  Came in wanting: ${plan.wants[name]}.`] : [])];
  };
  const placeGuide = guideOf(canon, plan.place, 380);
  const own = hisOwnOn(plan);
  // Late in the year a scene is not handed a count of days to say aloud.
  const late = plan.date.day >= QUIET_FROM;

  return [
    `You are writing one recording for NEVER DIE GUY, a comic. The comic's author reads every one. There is one for each day of a year.`,
    ``,
    `THE RECORDING`,
    `HERO CORP records its people. This is the audio from one place on one day: what the microphone picked up and nothing else. ${plan.promoted ? 'Keith Man and Mr. Kevin wear badges now, and a badge is recorded wherever it goes.' : 'A badge is recorded wherever it goes, and contractors have no badge, so Keith Man and Mr. Kevin are on tape only inside the walls of the building.'} Everyone knows the building listens. It almost never comes up.`,
    ``,
    `THE YEAR`,
    `Never Die Guy, HERO CORP's most reliable field hero, has been sent away on a retrieval mission. He will be gone a year, though nobody at the company knows that. This is that year, at HERO CORP in Jersey City, among the people he left behind.`,
    `With the model hero away, the workers slack off and gamble. Keith Man and Mr. Kevin, two contractors trying to make full-time, start a dice game most days. Stitch-Up Girl turns up for it when she can: she loves to gamble. Other staff wander in. The General does not play, and the game stops the moment he walks in or calls.`,
    `Never Die Guy checks in on the radio now and then. Nobody has seen him. Nobody can confirm he is alive. He is a man who famously does not die, so nobody can confirm he is dead either, and nobody finds this as funny as it is.`,
    ``,
    `WHAT IS TRUE THIS YEAR AND MUST STAY TRUE`,
    `- Nobody knows when Never Die Guy is coming back, or what he was sent for. Nobody knows the future: nothing that has not happened yet is hinted at as if it were known.`,
    `- Keith Man and Mr. Kevin have never met him or worked with him. ${plan.promoted ? 'They have just been made full-time.' : 'They are contractors, not yet full-time, with no life insurance.'} Keith has both his legs and Kevin both his eyes.`,
    `- They perform the Thursday fireworks show at the Dying Saucer in Point Pleasant every week. It is their favorite part of the week, and it is standing.`,
    `- Every morning the building gets the daily update in Never Die Guy's name: a line of encouragement over the speakers and on the board, the kind that tells you to be like him. It is a new line every morning and has not missed a day since he left. Nobody can say whether he wrote it, recorded a year of them before he went, or the company writes it and signs him. He is also sometimes live on the radio, and it is not always easy to tell the two apart.`,
    `- They know him the way the public does. He is the company's poster child, and the two of them talk about him as people talk about someone famous they feel they know: with opinions, and with nothing of their own to go on. He does not die, so nobody here worries for him. That he will come back is taken for granted.`,
    `- The food is the company's: the cafeteria, sandwiches in shrink wrap, whatever HERO CORP hands out, eaten the way soldiers eat what they are issued. Something from Jersey City turns up now and then. People drink coffee in the morning and nobody makes a thing of it. What each of them likes comes out over time and stays what it was.`,
    `- Nobody at the game drinks on the job. Keith and Kevin have the dice, and that is their vice.`,
    `- ${theirName(plan.promoted)} Nobody here owes the company for anything. Nobody here has died and been brought back.`,
    `- ${WHY_THEM}`,
    `- ${AT_HOME}`,
    `- There are no weekends at HERO CORP, least of all for contractors: the company works all seven days. ${SEVEN_DAYS}`,
    `- Everything happens in Jersey City. The money is bills.`,
    ``,
    `TODAY`,
    `Day ${plan.date.day} of the year. ${plan.date.label}. ${plan.season}`,
    `${plan.place.name}. ${plan.place.note}`,
    ...(placeGuide ? [`From the book's guide: ${placeGuide}`] : []),
    plan.shift,
    ...(plan.milestone ? [`This day matters: ${plan.milestone}`] : []),
    ...(plan.direction ? [`Today, in particular: ${plan.direction}`] : []),
    ...(plan.leftAlone ? [plan.leftAlone] : []),
    ...(heardOtherwiseOn(plan) ? [HEARD_OTHERWISE] : []),
    ...(own ? [`Today Mr. Kevin wants something for himself, and it is not the count or the forms: ${own}. He does not say it straight out. It shows once, in something he does or half says, and nobody names it.`] : []),
    ...(plan.errand ? [plan.errand] : []),
    ...(plan.forwardToday ? [`This week Keith and Kevin are looking forward to ${plan.forward}. Today it comes up, once, in their own words and not in these.`] : [`Nobody talks about the show or the week ahead today.`]),
    ...(plan.update ? [`This morning's daily update is on someone's mind. Invent it: one upbeat line with his name on it, about today's weather or today's work, that has not been quoted on any day before. ${plan.present.length > 2 ? `${plan.present[plan.present.length - 1]} quotes it. Let us hear what the speaker did because of it this morning, or what they want somebody here to do now. Nobody settles whether it was really him.` : 'One of the two quotes it, not kindly, and nobody settles whether it was really him.'}`] : []),
    ...(plan.herNumber ? [`Stitch-Up Girl gives a count she couldn't reasonably know. One of the two has a reason today to question it or use it. She stands by it and owes them no explanation.`] : []),
    ``,
    `THE MAN WHO IS NOT HERE`,
    absenceOf(plan.date.day),
    // A directed day can ask for him by name (the message for Stitch) on a day nobody else would.
    ...(late && plan.direction && !comesUpOn(plan.date.day) ? ['What today asks in particular stands: that much of him is said, and no more.'] : []),
    ``,
    `WHO IS HERE`,
    ...plan.present.flatMap(about),
    ...(plan.radio ? ['', 'ON THE RADIO', ...about(NEVER_DIE_GUY), `It has been ${plan.silence} days since anyone heard from him. He opens with "Just checking in, guys." and he means it. He asks after people. He says nothing useful about himself.${late ? ' When the call is over, nobody works out how long he has been gone or when he last called.' : ''}`] : [late ? 'Never Die Guy does not call today.' : `Nobody has heard from Never Die Guy in ${plan.silence} ${plan.silence === 1 ? 'day' : 'days'}. He does not call today.`]),
    ...(plan.general ? ['', 'THE GENERAL', ...about(THE_GENERAL), plan.generalStays ? `He walks in partway through. The game stops and the dice vanish, and he stays. ${plan.generalStays} He gets nobody's name right and does not try. Give him the scene.` : plan.general === 'walks in' ? `He walks in partway through, already talking. The game stops and the dice vanish. He goes on at whoever is nearest, about anything but the game he did not see, and gets nobody's name right. Give him ${GENERAL_LINES.least} to ${GENERAL_LINES.most} lines. Once he has started, the others get a word in at most ${GENERAL_LINES.answers} times, nobody throws again, and the recording ends with him still going.` : `He calls down partway through. Someone answers and the game stops. He is heard on the phone, going on at whoever picked up without having placed them: two to four lines of him. Nobody throws again, and the scene ends with the call.`, HOW_HE_GOES_ON] : []),
    ``,
    ...(plan.stepsOut ? ['A WORD OUTSIDE', `Partway through, ${plan.stepsOut.who} asks ${plan.stepsOut.takes} for a word and the two of them step out. The microphone stays in the room${plan.stepsOut.stays.length ? ` with ${plan.stepsOut.stays.join(' and ')}` : ''}, and so does the scene. Whatever is said out there is on some other tape. When they come back nobody asks about it: the first thing said is about something small.`, ''] : []),
    ...(plan.game ? [
      `THE GAME`,
      `They play the dice game for bills. Its rules:`,
      ...TABLE_RULES.map(rule => `- ${rule}`),
      `Today it is ${plan.match.players[0]} against ${plan.match.players[1]}. The dice have already been thrown and this is how they fell. Do not change a throw, a score or who won:`,
      ...matchLines(plan.match).map(line => `- ${line}`),
      ...(plan.idle >= 3 ? [`It is the first game in ${plan.idle} days, and somebody had to ask whether anyone brought them.`] : []),
      tallyLine(plan),
      ...(plan.showNight ? [`It is Thursday. Keith and Kevin leave for Point Pleasant and the show before the game can finish.`] : []),
    ] : [
      `NO GAME TODAY`,
      `${plan.noGame}${plan.idle > 0 ? ` That makes ${plan.idle + 1} days running without one.` : ''} Nobody throws and no bills change hands. They play the dice game for bills most days, and the talk can still be about it.`,
      tallyLine(plan),
      ...(plan.showNight ? [`It is Thursday. Keith and Kevin leave for Point Pleasant and the show at the end of the scene.`] : []),
    ]),
    ...(plan.hint ? ['', 'SOMETHING ODD', plan.hint, 'Someone mentions it in a line or two. Nobody understands it, nobody explains it, and the game goes on.'] : []),
    ...(notes.length ? ['', 'THE LAST FEW DAYS (what is true now, so today does not contradict it; most of it is left alone today)', ...notes.map(n => `- ${n}`)] : []),
    ``,
    `HOW TO WRITE IT`,
    `- ${SCENE_LINES.least} to ${SCENE_LINES.most} lines of talk, each on its own line as "Name: what they say". Take the room: let a conversation run past its joke, and let people talk over the thing they are not saying.`,
    `- It is a recording, so there is no narration and nobody is described. A sound the microphone would catch may stand on a line of its own in square brackets, a few words long: [Dice on the crate.] [A door.] [Coins on the table.] No more than ${SOUNDS_MOST} of them, and never what someone does, thinks or looks like.`,
    `- Only these people may speak, under exactly these names: ${speakers.join('; ')}.`,
    `- Staff are who they are by their job. Give nobody a name the list does not have.`,
    `- Short spoken lines, ${SCENE_LINE_MOST} characters at most. People talk about the dice, the work${late ? ' and each other' : ', each other and the man who is not here'}. Not every line is a joke, and nobody explains the premise.`,
    `- Everybody talks in contractions: I'm, don't, it's, that's, he'd. A line without them sounds read aloud.`,
    `- Keith and Kevin complain about the work, the hours and never getting a day off, the way people do while they wait between jobs. ${NOT_ONE_DAY} The routine is the point: most days nothing happens.`,
    `- An old subject comes up only when one person has a reason to bring it up today: they want something by it, and what they want is small and their own. A subject nobody needs anything from today is left alone.`,
    `- A running joke is never said again the way it was said. If it comes back it has changed what somebody does: someone uses it to get a thing done, or acts on it without a word. Otherwise it rests.`,
    `- What has changed between people is said in passing, as a thing already settled, and nobody remarks on it. People know different things about the same small matter, and each speaks from what they saw.`,
    ...(plan.game ? [`- The game goes on under the talk. Nobody calls every throw: at most ${DICE_LINES_MOST} lines in the whole scene say a throw or a score aloud, and they are the ones that mattered, a press that lost it, a four five six, the count at the end. The rest of the talk is about anything else.`] : []),
    ...(Object.keys(plan.wants).length ? [`- Everyone who walks in already wants something small, named above. They get to it in their own time. They may overhear enough to have an opinion, and they may keep it to themselves.`] : []),
    `- Numbers belong to the dice. Away from the game nobody counts things, recounts them, corrects a figure or does a sum, and no tally of boxes or anything else becomes a running joke. Nobody comes to the game to do math.`,
    `- Sentence case. No dashes of any kind, no quotation marks inside a line, no emoji.`,
    `- Nobody else exists: no other heroes, no villains, nobody from outside the list. The shop on the street has no keeper anyone talks to.`,
    ``,
    `After the scene, add one last line beginning "NOTE:" with one plain sentence about anything that changed today that tomorrow should remember. If nothing did, write "NOTE: Nothing new."`,
  ].join('\n');
}

// ---------------------------------------------------------------------------
// Reading the scene
// ---------------------------------------------------------------------------

/** A line of talk, or a sound the microphone caught: then `who` is empty and `sound` is set. */
export interface SceneLine { who: string; text: string; sound?: true }

/** The lines of a scene that somebody said. */
export const spoken = (scene: { lines: readonly SceneLine[] }) => scene.lines.filter(l => !l.sound);

/** What a sound may not hold: anybody, or anything this year does not have. */
const SOUND_NAMES = /\b(Keith|Kevin|Stitch|General|Never Die Guy|he|she|they|his|her|their|someone|somebody)\b/i;

/** How many notes a day is given: the last few that said something. */
export const NOTES_KEPT = 5;

/** A note is carried to later days unless it is missing or opens "Nothing new", however it goes on. */
export const noteCarries = (note: string | null | undefined): note is string => !!note && !/^nothing new\b/i.test(note.trim());

/** The notes the next day is given, from every note so far in order. */
export const notesFor = (notes: readonly (string | null | undefined)[]): string[] => notes.filter(noteCarries).slice(-NOTES_KEPT);

export interface Scene {
  lines: SceneLine[];
  note: string | null;
  /** What was thrown out, and why. */
  struck: { line: string; why: string }[];
}

/**
 * What nobody in this year can say: the people of the deleted game, and what
 * has not happened yet. The K-Crew left this list on November 22, 2026: it is
 * the name the two of them contract under, and theirs to say.
 */
const OUT_OF_YEAR = /Boo G|Maxwell|\bVoss\b|\bWilly\b|Mr\.? Bones|King James|X-?treme|Body Count|Die-?rector|gun leg|Hell Gate|\bescorts?\b|suitcase|\bNDG\b/i;

const ALIASES: Record<string, string> = {
  keith: 'Keith Man', kevin: 'Mr. Kevin', 'mr kevin': 'Mr. Kevin', stitch: 'Stitch-Up Girl', 'stitch up girl': 'Stitch-Up Girl',
  'never die guy': NEVER_DIE_GUY, 'never die guy on the radio': NEVER_DIE_GUY, general: THE_GENERAL, 'the general on the phone': THE_GENERAL,
};

/**
 * A line over the cap, as the same words on consecutive lines of the same
 * speaker: its sentences packed in order, each line as full as the cap
 * allows, nothing reworded. A single sentence over the cap cannot be broken
 * and is handed back in `over`; the sentences either side of it stay, and the
 * one after it starts a line of its own.
 */
export function inTurns(said: string): { turns: string[]; over: string[] } {
  if (said.length <= SCENE_LINE_MOST) return { turns: [said], over: [] };
  const turns: string[] = [];
  const over: string[] = [];
  let open = false;
  for (const sentence of sentencesOf(said)) {
    if (sentence.length > SCENE_LINE_MOST) { over.push(sentence); open = false; continue; }
    const joined = open ? `${turns[turns.length - 1]} ${sentence}` : '';
    if (open && joined.length <= SCENE_LINE_MOST) turns[turns.length - 1] = joined;
    else turns.push(sentence);
    open = true;
  }
  return { turns, over };
}

/**
 * The reply as a scene. A line is struck when its speaker is not there today,
 * when it breaks the copy rules, or when it names something this year does
 * not have. Clausen may be named only on a day whose hint names her.
 *
 * A line is never struck for its length alone (November 24, 2026): the rules
 * are read on the line as it was said, and one that passes them and runs over
 * the cap is kept as two or three lines, split where its sentences end. Only
 * a sentence that is over the cap by itself is lost.
 */
export function readScene(text: string, plan: DayPlan): Scene {
  const allowed = speakersOf(plan);
  const byKey = new Map(allowed.map(name => [name.toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim(), name]));
  const scene: Scene = { lines: [], note: null, struck: [] };
  // A model likes to bold the names. Those stars are dropped; anything else in stars is still a stage direction.
  for (const raw of text.split('\n').map(l => l.replace(/[\u2018\u2019]/g, '\'').replace(/[\u201C\u201D]/g, '"').replace(/\*\*/g, '').trim()).filter(Boolean)) {
    const note = raw.match(/^NOTE:\s*(.+)$/i);
    if (note) { scene.note = note[1].trim(); continue; }
    const sound = raw.match(/^\[([^\[\]]+)\]$/);
    if (sound) {
      const heard = sound[1].trim();
      const why = heard.length > SOUND_MOST ? `a sound over ${SOUND_MOST} characters`
        : SOUND_NAMES.test(heard) ? 'a sound that says what someone does'
          : OUT_OF_YEAR.test(heard) || /Clausen/i.test(heard) ? 'names something this year does not have'
            : scene.lines.filter(l => l.sound).length >= SOUNDS_MOST ? `more than ${SOUNDS_MOST} sounds`
              : null;
      if (why) scene.struck.push({ line: raw, why });
      else scene.lines.push({ who: '', text: `[${heard}]`, sound: true });
      continue;
    }
    const m = raw.match(/^([^:*]{2,40}):\s*(.+)$/);
    if (!m) { scene.struck.push({ line: raw, why: 'not a line of dialogue' }); continue; }
    const key = m[1].toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
    const who = byKey.get(key) ?? (ALIASES[key] && allowed.includes(ALIASES[key]) ? ALIASES[key] : undefined);
    const said = m[2].trim().replace(/^"(.*)"$/, '$1');
    const why = !who ? `${m[1].trim()} is not here today`
      : /[\u2014\u2013]|\s-\s|--/.test(said) ? 'a dash'
        : /\p{Extended_Pictographic}/u.test(said) ? 'an emoji'
          : /[*_#<>[\]{}]|\(.*\)/.test(said) ? 'a stage direction'
            : OUT_OF_YEAR.test(said) ? 'names something this year does not have'
              : /Clausen/i.test(said) && !/Clausen/.test(plan.hint ?? '') ? 'names Clausen on a day she is not hinted at'
                : null;
    if (why || !who) { scene.struck.push({ line: raw, why: why! }); continue; }
    const { turns, over } = inTurns(said);
    for (const sentence of over) scene.struck.push({ line: `${who}: ${sentence}`, why: `over ${SCENE_LINE_MOST} characters` });
    for (const text of turns) scene.lines.push({ who, text });
  }
  return scene;
}

/**
 * A scene is kept when enough of it survived, and the General, if he came,
 * took the room: once he has started the others barely get a word in, and
 * where he is in the room he says more than a line. He is not counted on the
 * phone, where one side of a call is all a room hears.
 */
export function sceneHolds(scene: Scene, plan: DayPlan): string | null {
  const said = spoken(scene).length;
  if (said < SCENE_LINES.least) return `only ${said} lines survived`;
  if (said > SCENE_LINES.most + 4) return `${said} lines is too long`;
  const general = scene.lines.findIndex(l => l.who === THE_GENERAL);
  const his = spoken(scene).filter(l => l.who === THE_GENERAL).length;
  const answers = general < 0 ? 0 : scene.lines.slice(general + 1).filter(l => !l.sound && l.who !== THE_GENERAL).length;
  if (plan.general && !plan.generalStays && answers > GENERAL_LINES.answers) return 'the game went on after the General';
  if (plan.general === 'walks in' && !plan.generalStays && his < GENERAL_LINES.least) return 'the General walked in and said almost nothing';
  if (plan.generalStays && his < 3) return 'the General stayed and said almost nothing';
  return null;
}

/** The day as a page to read: the facts first, as the sim decided them, then the scene. */
export function pageOf(plan: DayPlan, scene: Scene): string {
  return [
    `## Day ${plan.date.day}: ${plan.date.label}`,
    ``,
    `_${plan.place.name}. ${plan.season} ${plan.shift}_`,
    // The day Keith tries to leave is told as direction to the writer ("Give it the room to
    // get past the joke"), which is not a reader's to see. The book's fixed days are printed.
    ...(plan.milestone && plan.date.day !== LEAVING_DAY ? [``, `_${plan.milestone}_`] : []),
    ``,
    ...scene.lines.map(l => (l.sound ? `_${l.text}_  ` : `**${l.who}:** ${l.text}  `)),
    ``,
    `_${plan.game ? matchLines(plan.match).slice(-1)[0] : 'No game today.'} ${tallyLine(plan)}_`,
    ``,
  ].join('\n');
}

// ---------------------------------------------------------------------------
// The run's bookkeeping: a day as its file keeps it, and writing one again
// ---------------------------------------------------------------------------

/** A day's facts as a run keeps them beside the talk: what the sim decided, so the file stands on its own. */
export interface PlannedDay {
  day: number;
  date: string;
  place: string;
  season: string;
  shift: string;
  present: string[];
  milestone: string | null;
  general: DayPlan['general'];
  radio: boolean;
  hint: string | null;
  showNight: boolean;
  game: boolean;
  generalStays: string | null;
  stepsOut: DayPlan['stepsOut'];
  wants: Record<string, string>;
  forward: string;
  forwardToday: boolean;
  update: boolean;
  herNumber: boolean;
  match: { players: [string, string]; rounds: string[]; scores: [number, number]; winner: string | null; stopped: string | null };
  tally: Record<string, number>;
  /** What the day was told on top of its plan. A file written before the directed days has none, which reads the same as a day with none. */
  direction: string | null;
  /** The mood ledger's reading: last night, and the state. A file written before the ledger has none. */
  mood: Record<Mooded, { short: DayMood['short']; state: DayMood['state'] }>;
}

/** A day as a run keeps it: the plan's facts, and what the model wrote for them. */
export interface WrittenDay extends PlannedDay {
  lines: SceneLine[];
  note: string | null;
  model: string;
  /** The scene was written by an earlier pass and left standing when the days around it were written again. */
  kept?: true;
}

/** The plan's facts for a day, in the order the file keeps them. */
export function plannedAs(plan: DayPlan): PlannedDay {
  return {
    day: plan.date.day,
    date: plan.date.label,
    place: plan.place.name,
    season: plan.season,
    shift: plan.shift,
    present: plan.present,
    milestone: plan.milestone,
    general: plan.general,
    radio: plan.radio,
    hint: plan.hint,
    showNight: plan.showNight,
    game: plan.game,
    generalStays: plan.generalStays,
    stepsOut: plan.stepsOut,
    wants: plan.wants,
    forward: plan.forward,
    forwardToday: plan.forwardToday,
    update: plan.update,
    herNumber: plan.herNumber,
    match: { players: plan.match.players, rounds: plan.game ? matchLines(plan.match) : [], scores: plan.match.scores, winner: plan.match.winner, stopped: plan.match.stopped },
    tally: plan.tally,
    direction: plan.direction,
    mood: { 'Keith Man': { short: plan.mood['Keith Man'].short, state: plan.mood['Keith Man'].state }, 'Mr. Kevin': { short: plan.mood['Mr. Kevin'].short, state: plan.mood['Mr. Kevin'].state } },
  };
}

/**
 * The facts that have moved between a day's file and the plan it is read
 * against today, by name. Empty when the file was written from this plan. A
 * plan moves when the planner's code changes under a seed, never on its own.
 */
export function planMoved(record: PlannedDay, plan: DayPlan): string[] {
  const now = plannedAs(plan);
  return (Object.keys(now) as (keyof PlannedDay)[]).filter(k => JSON.stringify(record[k] ?? null) !== JSON.stringify(now[k] ?? null));
}

/**
 * A day left standing from an earlier pass, as a later run records it: the
 * talk and the note exactly as they were, under the plan's facts as they are
 * today. The plan can have moved under a kept scene only in how a fact is
 * worded (the weather's line); `planMoved`, asked first, says which.
 */
export function keptAs(record: WrittenDay, plan: DayPlan): WrittenDay {
  return { ...plannedAs(plan), lines: record.lines, note: record.note, model: record.model, kept: true };
}

/** A written day as the scene it holds, for its page. Nothing of it was struck: what was is in the run's own file. */
export const sceneOf = (record: WrittenDay): Scene => ({ lines: record.lines, note: record.note, struck: [] });

/** The pages of `year.md`, each from its `## Day N:` heading to the next. */
const pagesOf = (md: string) => md.split(/(?=^## Day \d+: )/m);

/**
 * `year.md` with one day's page written again, where it was. A page the file
 * holds twice (a restart by hand once left one behind) comes out once. Null
 * when the day has no page there: then nothing is guessed at.
 */
export function replacePage(md: string, day: number, page: string): string | null {
  const pages = pagesOf(md);
  const mine = (p: string) => new RegExp(`^## Day ${day}: `).test(p);
  const at = pages.findIndex(mine);
  if (at < 0) return null;
  return [...pages.slice(0, at), `${page}\n`, ...pages.slice(at + 1).filter(p => !mine(p))].join('');
}

/** A `.jsonl` file without one day's entries. A line that is not JSON is kept as it is. */
export function withoutDay(jsonl: string, day: number): string {
  const kept = jsonl.split('\n').filter(line => {
    if (!line.trim()) return false;
    try { return JSON.parse(line).day !== day; } catch { return true; }
  });
  return kept.length ? `${kept.join('\n')}\n` : '';
}
