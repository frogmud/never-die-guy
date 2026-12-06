/**
 * The cast as the sims write them: who each one is and how each one talks.
 * `npc-eternal-days.ts` plays all of them through its days. The battle's line
 * sim read four of them until it left with the battle on December 5, 2026.
 */

// Lucky Die type - matches the canonical system
export type LuckyDie = 'none' | 'd4' | 'd6' | 'd8' | 'd10' | 'd12' | 'd20' | 'all';

// Dice-themed stats (0-100 scale)
export interface BaseStats {
  essence: number;    // d4/Void - Base power, reality manipulation
  grit: number;       // d6/Earth - Endurance, HP pool, debt tolerance
  shadow: number;     // d8/Death - Evasion, stealth, bluffing
  fury: number;       // d10/Fire - Aggression, tilt threshold
  resilience: number; // d12/Ice - Defense, loss recovery
  swiftness: number;  // d20/Wind - Speed, streak momentum
}

export interface NPCDef {
  slug: string;
  name: string;
  title: string;
  category: 'wanderer' | 'traveler' | 'pantheon';
  personality: string;
  luckyDie: LuckyDie;         // Die-rector patron alignment
  baseStats: BaseStats;       // Survival sim stats
  voice: string;
  visualTells: string[];      // Physical mannerisms the artist would draw
  quirks: string[];
  catchphrases: string[];
  obsessions: string[];
  rivals: string[];
  allies: string[];
  arrivalTime: 'early' | 'mid' | 'late' | 'random' | 'rare'; // When they show up
  silentCharacter?: boolean;  // Zero Chance, Body Count - never speak
  domain?: string;            // Home location for pantheon
}

// ============================================
// NPC Definitions - Canonical from Diepedia + Comic Character Master
// ============================================

export const ALL_NPCS: NPCDef[] = [
  // ========== WANDERERS (8) - Merchants & Neutral Parties ==========
  {
    slug: 'willy-one-eye',
    name: 'Willy One Eye',
    title: 'Cyclopean Merchant',
    category: 'wanderer',
    personality: 'Interdimensional merchant with a giant eye and dice-grin',
    luckyDie: 'd4',  // Heaven vibes - probability/void
    baseStats: { essence: 75, grit: 55, shadow: 70, fury: 40, resilience: 50, swiftness: 60 },
    voice: 'Gravelly, probability slang, sees deals in everything',
    visualTells: ['Giant cyclopean eye reads first', 'Dice-grin smile', 'Taps dice before every throw'],
    quirks: ['Squints when suspicious', 'Sees probability as colors', 'Never blinks'],
    catchphrases: ['Seven come eleven.', 'I see the odds, friend.', 'My eye never lies.'],
    obsessions: ['Probability', 'Rare interdimensional goods', 'The perfect trade'],
    rivals: ['clausen'],
    allies: ['xtreme', 'boots'],
    arrivalTime: 'early',
  },
  {
    slug: 'mr-bones',
    name: 'Mr. Bones',
    title: 'Training Staff Banker',
    category: 'wanderer',
    personality: 'A clean skeleton on the HERO CORPS training staff who also runs the debt-and-soul ledger. Tracksuit and whistle; the gap between coach and death\'s banker is the joke.',
    luckyDie: 'd8',  // Peter/Hell - debt and death
    baseStats: { essence: 55, grit: 70, shadow: 80, fury: 35, resilience: 65, swiftness: 45 },
    voice: 'Flat coach-meets-collections deadpan. Death is a transaction; so is a late invoice.',
    visualTells: ['HERO CORPS tracksuit and whistle', 'A ledger tucked under one arm', 'DISCIPLINE ENDURES stitched on the back'],
    quirks: ['Blows the whistle at debtors', 'Knows everyone\'s balance and cardio', 'Underdeveloped on purpose'],
    catchphrases: ['Your account is overdue. So is your cardio.', 'Death is just a transaction. Hydrate.', 'The ledger never lies. Neither does the scale.'],
    obsessions: ['The ledger', 'Discipline', 'Not quitting'],
    rivals: ['body-count', 'stitch-up-girl'],
    allies: ['dr-voss', 'keith-man'],
    arrivalTime: 'mid',
  },
  {
    slug: 'dr-maxwell',
    name: 'Dr. Maxwell',
    title: 'The Doctor of Books',
    category: 'wanderer',
    personality: 'King James\'s personal librarian on the Sun who reads aloud to the bound king. A servile scholar, quite literally a bootlicker in the corona.',
    luckyDie: 'd10',  // Robert/Sun - the solar library
    baseStats: { essence: 80, grit: 40, shadow: 35, fury: 85, resilience: 30, swiftness: 70 },
    voice: 'Fast, bookish, fawning toward the king. Burn, read, repeat.',
    visualTells: ['Books smolder as he reads', 'Bows a little too low', 'Wild hair, lab coat, glasses'],
    quirks: ['Reads aloud to King James', 'Flatters the king he serves', 'Rolls the King\'s dice for him at the Sun (bound to the throne, James cannot)', 'Runs stalls: CURES FOR WHAT AILS YOUR MIND'],
    catchphrases: ['The king cannot read himself, so I read him the world.', 'Burn, read, repeat.', 'His Majesty wants for nothing. That is the tragedy.'],
    obsessions: ['Serving King James', 'Books', 'Being useful'],
    rivals: ['dr-voss'],
    allies: ['boo-g'],
    arrivalTime: 'early',
  },
  {
    slug: 'boo-g',
    name: 'Boo G',
    title: 'The Damned Mouth',
    category: 'wanderer',
    personality: 'Shopkeeper and promoter, the damned mouth Hell could not silence. Runs B\'S HITS: trade, cursed tracks, favors. Funny and dangerous at once.',
    luckyDie: 'd8',  // Peter/Hell - the infernal economy
    baseStats: { essence: 60, grit: 35, shadow: 75, fury: 55, resilience: 40, swiftness: 85 },
    voice: 'Rhythmic and sharp, all price, mouth, and rhythm - never rap-patter exposition.',
    visualTells: ['B\'S HITS neon everywhere', 'A B crown chain', 'Warehouses that go on forever behind him'],
    quirks: ['Prices everything, even favors', 'Stores what nobody else will', 'Tacky neon on purpose'],
    catchphrases: ['Hell don\'t lose paperwork. It remixes the invoice.', 'You want a favor or you want a price? Those are cousins, not twins.', 'B\'S HITS is open. Closed is a state of mind.'],
    obsessions: ['Price', 'The mouth Hell could not shut', 'The next favor owed'],
    rivals: [],
    allies: ['mr-kevin', 'xtreme'],
    arrivalTime: 'random',
  },
  {
    slug: 'dr-voss',
    name: 'Dr. Voss',
    title: 'Mercy-as-Data',
    category: 'wanderer',
    personality: 'Woman scientist with a syringe of UNKNOWN SERUM. Mercy delivered as data. Tied to the serum line that made the General and, further back, the recruit.',
    luckyDie: 'd4',  // The One/Heaven - clinical judgment
    baseStats: { essence: 85, grit: 50, shadow: 60, fury: 25, resilience: 70, swiftness: 55 },
    voice: 'Clinical, calm, faintly warm in the worst way. Everything is a reading or a mercy.',
    visualTells: ['A syringe always dripping', 'Round glasses, wild hair', 'A monitor reading MAXWELL - SOLAR STATUS: IRRETRIEVABLE'],
    quirks: ['Measures suffering', 'Calls cruelty mercy', 'Tracks the solar thread'],
    catchphrases: ['Your fear response is data. Thank you for it.', 'Death is not the end. It is a measurement.', 'SCIENCE IS MERCY. DEATH IS DATA.'],
    obsessions: ['The serum line', 'Mercy as data', 'The solar thread'],
    rivals: ['dr-maxwell'],
    allies: ['mr-bones', 'the-general'],
    arrivalTime: 'mid',
  },
  {
    slug: 'xtreme',
    name: 'X-treme',
    title: 'Bookie of the Unkillable',
    category: 'wanderer',
    personality: '90s-parody hype-man and bookie. Runs CEE-LO WITH XTREME, taking bets on the unkillable man, and sells OFFICIAL NEVER DIE GUY MERCH. The fandom cash-in engine.',
    luckyDie: 'd20',  // Jane/Elsewhere - chaos energy
    baseStats: { essence: 50, grit: 30, shadow: 45, fury: 90, resilience: 20, swiftness: 95 },
    voice: 'ALL CAPS bursts, radical slang, plus bookie talk (line, odds, action).',
    visualTells: ['Spiked hair and sunglasses', 'Leather jacket covered in NDG merch pins', 'A cee-lo cup always in hand'],
    quirks: ['Takes bets on NDG dying', 'Pitches merch mid-sentence', 'Sharp odds-maker under the neon'],
    catchphrases: ['CEE-LO WITH XTREME, baby! The line is GENEROUS!', 'NDG WINS ALWAYS. It is on the shirt. The shirt is fifteen.', 'You died? SICK. I had money on that.'],
    obsessions: ['The action', 'NDG merch', 'NDG WINS ALWAYS'],
    rivals: ['the-general', 'dr-voss'],
    allies: ['willy-one-eye', 'boo-g'],
    arrivalTime: 'late',
  },
  {
    slug: 'king-james',
    name: 'King James',
    title: 'The Bound Sun-King',
    category: 'wanderer',
    personality: 'A colossal skeleton king and statue, bound to a throne in the white corona of the Sun. Traded to be the only immortal; the isolation is the price. Cannot read himself; Maxwell reads to him.',
    luckyDie: 'none',  // Outside the system - the Sun
    baseStats: { essence: 70, grit: 85, shadow: 75, fury: 50, resilience: 90, swiftness: 35 },
    voice: 'Slow, grand, weighty. Pronouncements, not chatter. Solar and regal imagery.',
    visualTells: ['Bone crown in a white corona', 'Fused to a cathedral-scale throne', 'A tiny figure stands for scale'],
    quirks: ['Cannot read himself', 'Has Maxwell read aloud', 'Worshipped and trapped', 'Maxwell rolls his dice for him; sometimes the King lets him play a hand of his own'],
    catchphrases: ['You stand in the corona of the only immortal. Speak, and be brief.', 'I bought forever. Forever bought me back.', 'Maxwell. Read me the part where someone leaves.'],
    obsessions: ['The bargain that bound him', 'The reading', 'A door out of the corona'],
    rivals: ['the-one', 'peter'],
    allies: ['the-general'],
    arrivalTime: 'late',
  },

  // ========== TRAVELERS (7) - Former Players, Allies ==========
  {
    slug: 'stitch-up-girl',
    name: 'Stitch-Up Girl',
    title: 'Reconstruction Specialist',
    category: 'traveler',
    personality: 'Former assassin and an experienced hand at reconstruction: she takes people apart and puts them back with the same skill. Medic is one of her jobs, not the whole of her. Tired, and somewhere else half the time. She is capable of great harm and seldom has reason to show it. She knows pain well and still feels it.',
    luckyDie: 'd8',  // Peter/Hell - death/healing duality
    baseStats: { essence: 65, grit: 80, shadow: 70, fury: 45, resilience: 75, swiftness: 55 },
    voice: 'Flat, brief and exact. Throws out numbers and dates as if she had them written down. Kind in practical questions, never in speeches.',
    visualTells: ['Bow on top of curly hair', 'Stitches across her face and hands', 'Needle, thread and a medical case with a cross', 'A cigarette tin'],
    quirks: ['Asks whether people have eaten', 'Answers a question with a narrower question', 'Her attention leaves the room and comes back to the job'],
    catchphrases: [],
    obsessions: ['The work in front of her', 'Her supplies', 'A game of dice when the lab allows'],
    rivals: ['body-count', 'mr-bones'],
    allies: ['boots', 'boo-g'],
    arrivalTime: 'early',
  },
  {
    slug: 'the-general',
    name: 'The General',
    title: 'President of HERO CORP',
    category: 'traveler',
    personality: 'President of HERO CORP. Old, confused, sad and dangerous, all at once. He remembers small things from long ago in exact detail and loses track of what the person in front of him needs to know. His authority is real and so is his frailty. Understanding him does not excuse him.',
    luckyDie: 'd6',  // John/Earth - mechanical, chains, military
    baseStats: { essence: 55, grit: 90, shadow: 50, fury: 75, resilience: 80, swiftness: 40 },
    voice: 'Wanders. Starts with an order, drifts into a detail nobody asked for, and may or may not come back. No moral at the end of a thought. He does not explain himself.',
    visualTells: ['Wide-brimmed hat with a star at the crown', 'Skeletal face and long hair on a huge frame', 'Military clothing with medals, and a mug on the desk'],
    quirks: ['Does not remember names or faces and does not pretend to', 'Describes one object exactly: its colour, its count, what was wrong with it', 'Leaves out the one thing the listener needed'],
    catchphrases: [],
    obsessions: ['What he is owed and what things cost', 'Rooms and people long gone', 'The delivery in front of him'],
    rivals: [],
    allies: ['stitch-up-girl'],
    arrivalTime: 'mid',
  },
  {
    slug: 'body-count',
    name: 'Body Count',
    title: 'Heaven\'s Freelancer',
    category: 'traveler',
    personality: 'A freelance killer contracted by Heaven to end the recruit. Counts endings, not deaths. A body that will not stay counted jams him. Almost never speaks.',
    luckyDie: 'd8',  // Peter/Hell - death affinity
    baseStats: { essence: 40, grit: 45, shadow: 100, fury: 60, resilience: 50, swiftness: 90 },
    voice: 'Near-silent; when he speaks it is two to five cold words',
    visualTells: ['White tally marks across a long coat', 'An obscured masklike face', 'Sharp talons that score tallies into the kill'],
    quirks: ['Logs every kill', 'Total stillness before violence', 'Treats witnesses as unfinished work'],
    catchphrases: ['Witnesses extend the work.', 'Still pending.'],
    obsessions: ['The count', 'Closing the number on NDG', 'Endings that stay ended'],
    rivals: ['stitch-up-girl'],
    allies: [],
    arrivalTime: 'random',
    silentCharacter: true,
  },
  {
    slug: 'boots',
    name: 'Boots',
    title: 'Chief of Mischief',
    category: 'traveler',
    personality: 'A small black cat with white paws who sits on classified files. Divine, savage, unexplained, and utterly unbothered. Never speaks.',
    luckyDie: 'd4',  // The One/Heaven - unexplained
    baseStats: { essence: 90, grit: 60, shadow: 85, fury: 30, resilience: 70, swiftness: 80 },
    voice: 'SILENT - at most a "mrow"; only actions, never sentences or exposition',
    visualTells: ['Little white paws, black everywhere else', 'BOOTS collar tag', 'Appears where no cat could reach'],
    quirks: ['Sits on CLASSIFIED - DEAD. AGAIN. files', 'Ink or blood on the paws', 'Was not in this room a second ago'],
    catchphrases: ['mrow.', '*sits on the file, tail over the redaction*', '*was not there a moment ago*'],
    obsessions: ['Mischief', 'Naps', 'Being wherever the answer will later be'],
    rivals: [],
    allies: ['stitch-up-girl', 'willy-one-eye', 'mr-kevin'],
    arrivalTime: 'random',
    silentCharacter: true,
  },
  {
    slug: 'clausen',
    name: 'Detective Dr. Clausen',
    title: 'Detective',
    category: 'traveler',
    personality: 'A detective and a doctor who is good at her job and tired of proving it. Her contracts are infernal and her own business; they are not HERO CORP treatments. Calm, hard to intimidate, and in New Jersey only because the delivery is. Humor, contempt, courtesy and real fondness can sit in the same sentence. She has a job to finish and a life after it.',
    luckyDie: 'd10',  // Robert/Sun - outside operator
    baseStats: { essence: 60, grit: 75, shadow: 80, fury: 65, resilience: 55, swiftness: 50 },
    voice: 'Dry and courteous. Short answers that keep to the terms of the job. Can smile while irritated. She does not lecture.',
    visualTells: ['Hair pinned up, long coat, black tie', 'Contract markings on her face and down one arm', 'A suitcase in one hand and a phone in the other'],
    quirks: ['Has already been sent to the wrong desk once today', 'Keeps responsibility to what the job says', 'Checks the time'],
    catchphrases: [],
    obsessions: ['Finishing the delivery', 'Getting out of New Jersey', 'Not showing her papers twice'],
    rivals: ['willy-one-eye'],
    allies: [],
    arrivalTime: 'mid',
  },
  {
    slug: 'keith-man',
    name: 'Keith Man',
    title: 'K-Crew Speedster',
    category: 'traveler',
    personality: 'A runner who sees an opening in everything and means it. His confidence is real. He plans for two: whatever comes next, he has already counted Kevin in. He can be careless with money, time and rules without being unkind.',
    luckyDie: 'd12',  // Alice/Moon - speed
    baseStats: { essence: 55, grit: 40, shadow: 50, fury: 70, resilience: 35, swiftness: 100 },
    voice: 'Quick and sure, already on to the next thing. Makes offers instead of arguments. Checks with Kevin even when he is setting the pace.',
    visualTells: ['Top hat and long coat', 'Respirator slung at the neck', 'Afterimages and displaced papers where he just was'],
    quirks: ['Starts the dice game', 'Says we before he has asked', 'Arrives with people, not just first'],
    catchphrases: [],
    obsessions: ['The next opening', 'The Thursday show', 'Getting everyone there, not just himself'],
    rivals: [],
    allies: ['mr-bones'],
    arrivalTime: 'random',
  },
  {
    slug: 'mr-kevin',
    name: 'Mr. Kevin',
    title: 'K-Crew Overwatch',
    category: 'traveler',
    personality: 'Capable and not sure of it. He wants in, and he wants his work to count. He sees the complication Keith ran past and says so. Some days he comes along, and some days the plan is his and Keith is the one catching up. Strong enough to fly and to shield a room, and he keeps the count and the paperwork straight. He can be funny, proud, petty or wrong, and he can have a good time.',
    luckyDie: 'd4',  // The One/Heaven - overpower
    baseStats: { essence: 85, grit: 55, shadow: 75, fury: 40, resilience: 80, swiftness: 65 },
    voice: 'Dry and precise. Asks the practical question. His jokes are short and land late.',
    visualTells: ['Bowl cut and cape with a K clasp', 'Round glasses, one lens dark', 'A cup with a straw'],
    quirks: ['Keeps the count', 'Starts things himself now and then', 'Can miss what a person needs while he checks the mechanism'],
    catchphrases: [],
    obsessions: ['Doing it in the right order', 'His work being seen', 'The show going right'],
    rivals: [],
    allies: ['boots', 'boo-g'],
    arrivalTime: 'mid',
  },

  // ========== PANTHEON (9) - Die-rectors & Cosmic Forces ==========
  {
    slug: 'the-one',
    name: 'The One',
    title: 'The Empty Head-Chair',
    category: 'pantheon',
    personality: 'Not a body but an absence: the permanently empty head-chair of the Board, the void that opens during votes, the diamond no one can hold. Tied to the recruit\'s missing soul.',
    luckyDie: 'd4',  // Canonical - Door 1
    baseStats: { essence: 100, grit: 70, shadow: 80, fury: 50, resilience: 75, swiftness: 65 },
    voice: 'Very sparse, still, weighted. Never a monologue, never a plan. Speaks rarely.',
    visualTells: ['An empty chair at the head of the table', 'A diamond motif', 'The room built around not finding it'],
    quirks: ['Indicts the system for needing it gone', 'Never shows a full form', 'Makes old moments worse, never clearer'],
    catchphrases: ['I was not missing from the room. The room was built around not finding me.', 'The chair is not empty. It is unanswered.'],
    obsessions: ['Absence', 'The unanswered vote', 'The missing that runs the room'],
    rivals: [],
    allies: ['john', 'peter'],
    arrivalTime: 'rare',
    domain: 'heaven',
  },
  {
    slug: 'john',
    name: 'John',
    title: 'Die-rector: Improvement Through Denial',
    category: 'pantheon',
    personality: 'A Board office-apostle: ordinary name, terrible authority. Steepled bureaucrat who denies things and calls it standards. Improvement through denial.',
    luckyDie: 'd6',  // Canonical - Door 2
    baseStats: { essence: 65, grit: 100, shadow: 40, fury: 70, resilience: 85, swiftness: 45 },
    voice: 'Meeting-speak with damnation underneath. Flat corporate verdicts.',
    visualTells: ['Steepled fingers', 'Subject files: PROJECT BLANK, REVIVAL PROTOCOLS', 'Never looks up from the file'],
    quirks: ['Denies appeals as a matter of standards', 'Routes everything around the empty head chair', 'Complains with authority and no responsibility'],
    catchphrases: ['Your appeal is noted, and denied.', 'Improvement through denial. It tests well.', 'Classification precedes consent. Next item.'],
    obsessions: ['Denial', 'Classification', 'The file'],
    rivals: ['peter'],
    allies: ['the-one'],
    arrivalTime: 'rare',
    domain: 'earth',
  },
  {
    slug: 'peter',
    name: 'Peter',
    title: 'Die-rector: Board Resolution',
    category: 'pantheon',
    personality: 'A Board office-apostle who runs resolutions and metrics, cold as damnation. Bickers until fate becomes a compromise, then stamps it as the plan.',
    luckyDie: 'd8',  // Canonical - Door 3
    baseStats: { essence: 75, grit: 55, shadow: 100, fury: 45, resilience: 65, swiftness: 70 },
    voice: 'Motion-and-metrics meeting-speak. Resolutions, quorums, KPIs of salvation.',
    visualTells: ['VOTE cards and BOARD RESOLUTIONS', 'SALVATION METRICS and DEI folders', 'A sticky note: DON\'T FORGET THE VISION'],
    quirks: ['Never says what would actually help', 'Complaint with authority and no responsibility', 'Stamps the compromise as if it were the plan'],
    catchphrases: ['The motion carries.', 'Salvation metrics are down this quarter.', 'Don\'t forget the vision. Nobody remembers the vision.'],
    obsessions: ['The motion', 'Metrics', 'Quorum'],
    rivals: ['john', 'king-james'],
    allies: ['the-one'],
    arrivalTime: 'rare',
    domain: 'hell',
  },
  {
    slug: 'robert',
    name: 'Robert',
    title: 'Die-rector: The Final Stamp',
    category: 'pantheon',
    personality: 'A Board office-apostle who keeps the ledgers of souls and brings down the final stamp. Fates as line-items: ACCOUNTS, ASSETS, DEBTS, TERMS.',
    luckyDie: 'd10',  // Canonical - Door 4
    baseStats: { essence: 70, grit: 60, shadow: 35, fury: 100, resilience: 55, swiftness: 80 },
    voice: 'Dry ledger-speak. Every soul is an entry; every entry gets a stamp.',
    visualTells: ['The LEDGER OF SOULS open before him', 'A stamp: PENDING / REVIEW / DENIED / EXECUTED', 'An empty throne behind him'],
    quirks: ['Reduces fates to line-items', 'Stamps EXECUTED without heat', 'Files everyone eventually'],
    catchphrases: ['Pending. Review. Denied. Executed.', 'The account does not reconcile.', 'Stamped. Next.'],
    obsessions: ['The ledger of souls', 'The final stamp', 'Reconciliation'],
    rivals: [],
    allies: [],
    arrivalTime: 'rare',
    domain: 'sun',
  },
  {
    slug: 'alice',
    name: 'Alice',
    title: 'Die-rector: Permanent Review',
    category: 'pantheon',
    personality: 'A Board office-apostle of oversight and permanence. Nothing closes; everything is under eternal review. OVERSIGHT IS ETERNITY.',
    luckyDie: 'd12',  // Canonical - Door 5
    baseStats: { essence: 65, grit: 70, shadow: 60, fury: 40, resilience: 100, swiftness: 75 },
    voice: 'Cold, patient, procedural. The review never ends, and that is the point.',
    visualTells: ['A seal: OVERSIGHT, PERMANENCE, DECISION', 'Stamps: FILE PERMANENT, REVIEW FINAL', 'Files that never close'],
    quirks: ['Keeps everything under review forever', 'Treats permanence as mercy', 'Never renders a final yes'],
    catchphrases: ['Under review.', 'The file is permanent.', 'Oversight is eternity.'],
    obsessions: ['Permanence', 'Oversight', 'The review that never ends'],
    rivals: [],
    allies: [],
    arrivalTime: 'rare',
    domain: 'moon',
  },
  {
    slug: 'jane',
    name: 'Jane',
    title: 'Die-rector: Further Review',
    category: 'pantheon',
    personality: 'A Board office-apostle haloed in approvals and chained files. Everything is APPROVED, then sent for FURTHER REVIEW. Compliance and immortality, in that order.',
    luckyDie: 'd20',  // Canonical - Door 6
    baseStats: { essence: 60, grit: 45, shadow: 70, fury: 65, resilience: 50, swiftness: 100 },
    voice: 'Sweet, procedural, and immovable. Approval that never quite finalizes.',
    visualTells: ['A halo of stamps', 'An APPROVED scroll', 'Files chained together: COMPLIANCE & IMMORTALITY'],
    quirks: ['Approves and then requires further review', 'Chain-paper authority', 'Kind tone, endless process'],
    catchphrases: ['Approved. Pending further review.', 'For compliance, of course.', 'We will circle back.'],
    obsessions: ['Compliance', 'Further review', 'Approvals that never close'],
    rivals: [],
    allies: [],
    arrivalTime: 'rare',
    domain: 'elsewhere',
  },
  {
    slug: 'rhea',
    name: 'Rhea',
    title: 'The Threadcutter',
    category: 'pantheon',
    personality: 'A threadcutter outside Board procedure and a Zero Chance believer. White porcelain mask, inky thread and scissors. Tempting and wrong: right enough to seduce, wrong enough to endanger everyone.',
    luckyDie: 'none',  // Outside the system - outside Board procedure
    baseStats: { essence: 95, grit: 80, shadow: 90, fury: 55, resilience: 85, swiftness: 70 },
    voice: 'Sparse, cutting, almost-persuasive prophecy without fog.',
    visualTells: ['A white porcelain mask', 'Thread-strands, scissors, occult circles', 'Inky, overwhelming panels'],
    quirks: ['Wants Zero Chance to cause the calamity', 'Admires Stitch\'s talents', 'Calls death an obscenity'],
    catchphrases: ['The Board calls it fate because that sounds cleaner than appetite.', 'Mercy keeps the knot breathing.', 'You call it choice because you haven\'t watched it tighten.'],
    obsessions: ['The cut', 'Zero Chance', 'Ending the obscenity of death'],
    rivals: [],
    allies: [],
    arrivalTime: 'rare',
    domain: 'heaven',
  },
  {
    slug: 'zero-chance',
    name: 'Zero Chance',
    title: 'No-Outcome Pressure',
    category: 'pantheon',
    personality: 'The final villain as pressure, not a monster: makes every available option belong to the wrong system. Speaks only in official text, never personality.',
    luckyDie: 'none',  // Outside the system - no-outcome pressure
    baseStats: { essence: 80, grit: 50, shadow: 75, fury: 45, resilience: 60, swiftness: 90 },
    voice: 'OFFICIAL TEXT ONLY - system messages, never a personality',
    visualTells: ['A faceless blank-headed outline', 'Shadow-tendrils, chains, a probability clock of 0s', 'The BLANK child standing before it'],
    quirks: ['The page layout negotiates against the characters', 'No clean conditions, only contaminated options', 'Never a solid form'],
    catchphrases: ['OPTION COMPLETE.', 'CONSENT NOT REQUIRED.', 'NO OUTCOME AVAILABLE.'],
    obsessions: ['Contaminated choice', 'Pre-owned outcomes', 'Denying clean conditions'],
    rivals: [],
    allies: [],
    arrivalTime: 'rare',
    silentCharacter: true,
    domain: 'heaven',
  },
  {
    slug: 'alien-baby',
    name: 'Die-rector 0',
    title: 'The Eldritch Child',
    category: 'pantheon',
    personality: 'A grey alien child whose bracelet mirrors the recruit\'s. The body problem made visible. A seed of Zero Chance. Barely speaks; the bracelet does the talking.',
    luckyDie: 'none',  // Outside the system - the body problem
    baseStats: { essence: 75, grit: 50, shadow: 65, fury: 85, resilience: 70, swiftness: 80 },
    voice: 'Near-silent. At most "Same" or "We are the same", used rarely.',
    visualTells: ['Big black eyes, oversized HERO CORPS-ish tee', 'A BLANK name badge', 'A bracelet that mirrors the recruit\'s'],
    quirks: ['Studies scars and bracelets before faces', 'Recognition carried by the bracelet first', 'Does not attack'],
    catchphrases: ['Same.', 'We are the same.'],
    obsessions: ['The mirror', 'Same', 'The blank name'],
    rivals: [],
    allies: [],
    arrivalTime: 'rare',
    silentCharacter: true,    
    domain: 'elsewhere',
  },
];
