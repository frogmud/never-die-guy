/**
 * HERO CORP advertising.
 *
 * The break between matches is an ad break. HERO CORP employs the heroes,
 * bills them for their own reconstruction, and sells the results back to the
 * public. The copy is written the way the company
 * would write it: helpful, procedural, and entirely unbothered. The small
 * print is where it admits things.
 *
 * NDG hates the dice game the company put his face on. That ad is in here too.
 *
 * Since September 26, 2026 an ad answers the moment: a bust brings the
 * Recovery plan, a soul sale the Claims desk, a big press the Liability
 * desk. `AD_MOMENTS` says which ads fit which moment and `pickAdFor` picks
 * among them by seed, so a break still reads the same on a reload.
 *
 * Until December 5, 2026 the battle's breaks ran these too: B's Hits had a
 * set of its own, two of the company's ads carried a coupon for it, and two
 * moments (a phase closing, the shop coming up) were asked for by the battle
 * alone. All of that left with the battle; the coupons are listed in
 * docs/handoff/2026-12-05-battle-retired.md.
 */

/**
 * How an ad is laid out (the creator, November 19, 2026: art-direct the ads
 * as individual pieces, each advertiser its own). `notice` is the company's
 * memo, the card every ad wore until then and most still do. `bill` is the
 * Dying Saucer's fight bill: yellow stock, the headline big enough to read
 * across the room, the venue small. `poster` is HERO CORP's own paper, first its recruiting poster: white
 * paper, a stiff photo, clean type. A department of the company that gets a
 * piece gets this one, with its own photograph.
 * `billboard` is the dice game's: a board on two posts, the game's own
 * wordmark and line on one half and the hero walking away on the other.
 *
 * The look is the ad's; the picture is not. A machine hands the card its
 * art, and none does today: the pictures are the wiki's, which production
 * and the download do not carry, so the dice table and the settings page show
 * the layouts in type alone.
 */
export type AdLook = 'notice' | 'bill' | 'poster' | 'billboard';

export interface HeroCorpAd {
  id: string;
  /** Small label above the headline - the product or department */
  product: string;
  headline: string;
  body: string;
  /** The disclaimer. This is where the joke lands, so keep it flat. */
  smallPrint: string;
  /** The layout. The company's notice unless said. */
  look?: AdLook;
  /** A short line set small on a bill: where it is. */
  venue?: string;
  /** A poster's paper, where it is not the company's white: black is the executive level's. */
  stock?: 'black';
}

/** What just happened, as far as an ad cares: the last hand or the count at the table, or the offer. */
export type AdMoment = 'bust' | 'soul' | 'press' | 'win' | 'loss' | 'rematch';

/** The player's numbers, for the small print. Whatever the machine has. */
export interface AdFigures {
  /** The person's stack and the other seat's. */
  score?: number;
  opponent?: number;
  wallet?: number;
  souls?: number;
}

export const HERO_CORP_ADS: HeroCorpAd[] = [
  {
    id: 'recovery-plan',
    // The company's own paper, as its recruiting poster: every department of HERO CORP prints on it.
    look: 'poster',
    product: 'Recovery plan',
    headline: 'Come back to work',
    body: 'Full reconstruction from any recovered anchor. Most employees are returned within one shift.',
    smallPrint: 'Reconstruction is billed to the employee. Payment plans available through payroll.',
  },
  {
    id: 'dice-game',
    look: 'billboard',
    product: 'Never Die Guy: the dice game',
    headline: 'Throw bones. Feed the myth.',
    body: 'The official game of the hero who keeps coming back. Now in stores across New Jersey.',
    smallPrint: 'Likeness used under employment agreement. Employee approval not required.',
  },
  {
    id: 'casket-service',
    look: 'poster',
    product: 'Restricted receiving',
    headline: 'Some things we hold for you',
    body: 'Sealed transport and secure custody for recovered material. Chain of custody maintained end to end.',
    smallPrint: 'Contents are the property of HERO CORP on arrival. Retrieval requires Director approval.',
  },
  {
    id: 'liability',
    look: 'poster',
    product: 'Liability services',
    headline: 'Property damage handled',
    body: 'Our claims staff resolve structural loss at the scene so your crew can move to the next assignment.',
    smallPrint: 'Resolved amounts are charged against the responsible crew. Charges survive death.',
  },
  {
    id: 'thursday-show',
    look: 'bill',
    product: 'The Dying Saucer',
    // In capitals as the creator wrote it for the bill; written so, never styled so.
    headline: 'THURSDAY NIGHT FIGHT',
    body: 'Two heroes, live, for the whole family.',
    venue: 'Point Pleasant. On the pier.',
    smallPrint: 'Seating near the pier is sold at standing-room risk. No refunds for evacuation.',
  },
  {
    id: 'payroll',
    look: 'poster',
    product: 'Payroll',
    headline: 'Your hours are being counted',
    body: 'A year in the field is a year on the books. Mission time accrues at the standard field rate.',
    smallPrint: 'Field rate is the standard rate less deductions. Deductions are not itemized.',
  },
  {
    id: 'orientation',
    look: 'poster',
    product: 'Crew classification',
    // The recruiting poster's line, in capitals as the creator wrote it.
    headline: 'JOIN HERO CORP',
    body: 'You have been assigned a crew. It simplifies dispatch, payroll, and shared obligation to the company.',
    smallPrint: 'Obligations are shared. Any crew member may be billed for the whole.',
  },
  {
    id: 'repairs',
    look: 'poster',
    product: 'Repairs',
    headline: 'We can fix that',
    body: 'Our recovery lab restores function after catastrophic loss. Cosmetic finishing available.',
    smallPrint: 'Cosmetic finishing is not covered. Employees are returned to functional condition only.',
  },
  {
    id: 'dispatch',
    look: 'poster',
    product: 'Dispatch',
    headline: 'Always somewhere to be',
    body: 'Assignments are matched to availability. Availability is assumed unless recorded otherwise.',
    smallPrint: 'Death does not record as unavailable.',
  },
  {
    id: 'merch',
    look: 'poster',
    product: 'HERO CORP retail',
    headline: 'Wear the skull',
    body: 'Official merchandise from the company behind the heroes. Now at the lobby kiosk.',
    smallPrint: 'Employees pay retail.',
  },
  {
    id: 'claims',
    look: 'poster',
    product: 'Claims',
    headline: 'File with confidence',
    body: 'Recognized claimants are processed in the order received. Most claims reach a Director eventually.',
    smallPrint: 'Infernal filings are processed in the order received. The order received is not disclosed.',
  },
  {
    id: 'wellness',
    look: 'poster',
    product: 'Employee wellness',
    headline: 'Rest is part of the job',
    body: 'Scheduled recovery time between assignments, coordinated through your crew lead.',
    smallPrint: 'Recovery time is unpaid. Scheduling is at the discretion of dispatch.',
  },
  {
    id: 'anchors',
    look: 'poster',
    product: 'Return anchors',
    headline: 'Leave something behind',
    body: 'Registered anchors make recovery faster and cheaper for everyone involved.',
    smallPrint: 'Unregistered employees may not be recoverable. HERO CORP accepts no obligation to try.',
  },
  {
    id: 'executive',
    look: 'poster',
    stock: 'black',
    product: 'A message from the executive level',
    headline: 'Thank you for your continued service',
    body: 'The Directors note the quarter with satisfaction and look forward to your next assignment.',
    smallPrint: 'The Directors do not take questions.',
  },
];

/**
 * Pick an ad. Seeded on the room so it stays put across re-renders, and cycles
 * rather than repeating the same ad twice running.
 */
function hashOf(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

export function pickHeroCorpAd(seed: string): HeroCorpAd {
  return HERO_CORP_ADS[hashOf(seed) % HERO_CORP_ADS.length];
}

/** Which of the company's ads answer which moment. Every id here exists above. */
export const AD_MOMENTS: Record<AdMoment, string[]> = {
  bust: ['recovery-plan', 'anchors', 'repairs', 'wellness'],
  soul: ['claims', 'casket-service', 'payroll'],
  press: ['liability', 'orientation', 'dispatch'],
  // The Saucer's bill answers a win too since November 19, 2026, so the printed piece is seen.
  win: ['payroll', 'merch', 'executive', 'dice-game', 'thursday-show'],
  loss: ['recovery-plan', 'wellness', 'claims', 'liability'],
  rematch: ['dice-game', 'thursday-show', 'merch', 'wellness'],
};

/**
 * The ad for a moment, picked by seed among the ads that fit it. An empty
 * fit falls back to the seeded pick over the whole set, so there is always
 * an ad.
 */
export function pickAdFor({ moment, seed }: { moment: AdMoment; seed: string }): HeroCorpAd {
  const pool = AD_MOMENTS[moment].map((id) => HERO_CORP_ADS.find((ad) => ad.id === id)).filter((ad): ad is HeroCorpAd => !!ad);
  if (pool.length === 0) return pickHeroCorpAd(seed);
  return pool[hashOf(`${moment}:${seed}`) % pool.length];
}

/**
 * The words of the figures' line, with a `{name}` where a number goes. Kept as data, so a build that cannot run this file
 * can still read the same sentences, and filled by `fill` here.
 */
export const FIGURES_COPY = {
  match: 'Match closed at {score} to {opponent}.',
  souls: 'Souls on file: {souls}.',
  purse: 'Purse {wallet}.',
  /** The line's last sentence, by the moment. */
  closing: {
    win: 'Figures are final and not a bonus.',
    loss: 'Figures are final. Recovery is available.',
    other: 'Figures are on file and not disputed.',
  },
} as const;

const fill = (line: string, values: Record<string, string | number>) => line.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name]));

/** The player's numbers in the company's voice, for the small print. Empty when there are none. */
export function figuresLine(moment: AdMoment, f: AdFigures): string {
  const parts: string[] = [];
  if (f.score !== undefined && f.opponent !== undefined) parts.push(fill(FIGURES_COPY.match, { score: f.score, opponent: f.opponent }));
  if (f.souls) parts.push(fill(FIGURES_COPY.souls, { souls: f.souls }));
  if (f.wallet !== undefined) parts.push(fill(FIGURES_COPY.purse, { wallet: f.wallet }));
  if (parts.length === 0) return '';
  const closing = moment === 'win' ? FIGURES_COPY.closing.win : moment === 'loss' || moment === 'bust' ? FIGURES_COPY.closing.loss : FIGURES_COPY.closing.other;
  return `${parts.join(' ')} ${closing}`;
}

/** The company's offer when the money runs out: the one ad that is a question. */
export const SOUL_OFFER: HeroCorpAd = {
  id: 'soul-credit',
  product: 'HERO CORP credit',
  headline: 'Out of cash? We take souls.',
  body: 'One soul, unlimited replays. Appraised at intake, collected on file. Employee approval not required.',
  smallPrint: 'HERO CORP is not responsible for what comes back.',
};
