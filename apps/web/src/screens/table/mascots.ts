/**
 * HERO CORP's heroes. Not the heroes.
 *
 * The company licenses two of its most famous employees as spokespeople for
 * the dice game's ads, the way it already uses NDG's face on a billboard in
 * Issue 1 without asking him. What speaks here is the trademarked, sanitised,
 * company-approved version, and it speaks only inside the ads: the ad break
 * between matches and the soul offer. No art, no seat at the table, no lines
 * in the history. The comic is who they really are; in the book Stitch is too
 * high to care about the merchandising and NDG breaks a billboard on the way
 * back to work.
 *
 * The General is not in the game (creator, September 19, 2026): if he ever
 * appears here he is a shadow in a cowboy hat. Sprites were tried on the entry
 * screen and cut the same day; their place is not settled, so BONES type
 * carries the mascots for now.
 *
 * Lines are data, keyed to the ad's moment, picked with the match seed:
 * a general line for any break, one for the offer, and a few that answer
 * what just happened. Placeholders in the company voice, for review with
 * the ads.
 *
 * NEVER DIE GUY
 */

import type { AdMoment } from '../../data/hero-corp-ads';

/** The two moments the mascots always have a line for, plus any of the ads' moments. */
export type MascotMoment = 'adBreak' | 'offer' | AdMoment;

export interface Mascot {
  slug: string;
  /** The licensed name. Shown with the mark. */
  name: string;
  /** The job the company gives them in the ad. */
  title: string;
  lines: { adBreak: string[]; offer: string[] } & Partial<Record<AdMoment, string[]>>;
}

/** The company's mark on everything it owns. */
export const MARK = '\u2122';

export const MASCOTS: Mascot[] = [
  {
    slug: 'never-die-guy',
    name: 'Never Die Guy',
    title: 'Company spokesman',
    lines: {
      adBreak: ['A word from my employer.', 'They asked me to say this. I am saying this.', 'Play responsibly. I do not, but I am insured.'],
      offer: ['I did not read mine either.', 'Standard terms. I have been on them for years.'],
      bust: ['That one is on you. The next one is on payroll.', 'I have had worse. This morning.'],
      win: ['The company thanks you. I was told to say that.', 'Keep it. They will bill you for the rest.'],
      loss: ['Recovery is available. I know the desk.', 'It happens. To me, weekly.'],
    },
  },
  {
    slug: 'stitch-up-girl',
    name: 'Stitch-Up Girl',
    title: 'Recovery specialist',
    lines: {
      adBreak: ['Advertising. Hold still.', 'This message was pre-approved. So were you.'],
      offer: ['Read the intake form. All of it.', 'Whatever you lose, we file. Whatever we file, we keep.'],
      bust: ['Hold still. Again.', 'That is a recovery, not a loss. Different form.'],
      win: ['Your recovery plan is unchanged.', 'Noted. Filed. Next.'],
      loss: ['Bring the anchor. Bring all of it.', 'We file what comes back.'],
    },
  },
];

/** Small string hash for seeded picks. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** The spokesperson for a match seed, or undefined when the list is empty. */
export function mascotFor(seed: string): Mascot | undefined {
  if (!MASCOTS.length) return undefined;
  return MASCOTS[hash(`mascot:${seed}`) % MASCOTS.length];
}

/** A line for a moment; a moment without its own lines takes the general break line, the soul moment the offer's. */
export function talkFor(mascot: Mascot, moment: MascotMoment, seed: string, occurrence: number): string {
  const pool = mascot.lines[moment] ?? (moment === 'soul' ? mascot.lines.offer : mascot.lines.adBreak);
  return pool[hash(`${seed}:${moment}:${occurrence}`) % pool.length];
}

export const marked = (mascot: Mascot) => `${mascot.name}${MARK}`;
