// ---------------------------------------------------------------------------
// The game. A run is one lead through five stages. Where the game has save slots
// (the handheld file alone), a slot keeps a lead's best receipt and the stages
// cleared, the run under way as it stood at its last stage door, and the bills
// its runs have banked, and one board beside the slots keeps the ten best full
// clears for each lead: "the save slots", "the kept run" and "the records
// board", below. A page keeps nothing of a run.
// ---------------------------------------------------------------------------
// The number of the rules a fight goes by. A change that makes a run easier or
// harder raises it by one, in the same commit: a line on the records board
// carries the number it was earned under, and the board shows the lines of this
// one (BOARD). A new look, a new word or a new screen leaves it alone.
const RULES = 1;
const GRAV = 0.27;
// Whether motion is reduced: the shake, the blinks and the title's slide stand still. The
// page's own answer as the script loads; a host that runs the game answers for it after that.
let CALM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const LADDER = [1, 2, 5, 10];      // the bills, as on the dice table
const CHAMBERS = 6;                // the cylinder

// ---- the round ---------------------------------------------------------------
// One round of 4-5-6, on the bridge. The wave marked `round` (STAGES) brings a
// four, a five and a six. Each keeps the face it came with, whatever pips it
// has lost since, so a stray jab spoils nothing. Put out in that order they
// pay: the three faces come up over the last one's spot, a beat apart, and a
// beat after the third the sound plays and the bill drops. Out of order
// nothing happens and nothing says so. `bill` is the bill's place on the
// ladder above, where the ten is typed once; `hold` is how long the faces stay
// after they have paid, and `up` how far over the spot they stand, clear of a
// die's head. Nothing here reads the dice table's own rules.
const ROUND = { faces: [4, 5, 6], bill: 3, beat: 10, hold: 80, up: 60 };

// ---- the settings ----------------------------------------------------------
// Four things, and no difficulty among them. The speed runs the same fixed
// steps faster and changes no number in the rules: the loop reads RATES, the
// rules never do. The gore is a look, and the rules never read it either: see
// the paint, below.
const RATES = [1, 1.25, 1.5];
const RATE_NAMES = ['Normal', 'Turbo', 'Turbo 2'];
// Whole layouts, never a free remap. `pad` goes by the letter printed on a
// handheld's button (B below, A to the right, Y to the left, X above); a
// controller on the page is read by the same places. `keys` are the page's,
// with J, K, L and the semicolon standing in for Z, X, C and V. Either
// shoulder is always the special. The first is the creator's own, by his word
// of December 4, 2026: Y hits, B jumps, X is the special and A dashes.
const LAYOUTS = [
  { name: 'Type A', pad: { hit: 'Y', jump: 'B', special: 'X', dash: 'A' }, keys: { hit: 'Z', jump: 'X', special: 'C', dash: 'V' } },
  { name: 'Type B', pad: { hit: 'B', jump: 'A', special: 'X', dash: 'Y' }, keys: { hit: 'X', jump: 'Z', special: 'C', dash: 'V' } },
  { name: 'Type C', pad: { hit: 'A', jump: 'B', special: 'Y', dash: 'X' }, keys: { hit: 'C', jump: 'X', special: 'Z', dash: 'V' } },
];

// ---- the dash ----------------------------------------------------------------
// A short burst the way the stick is held, along the row, across it or both,
// and the way the lead faces when nothing is held. Nothing lands on the lead
// for its first `safe` steps. Then it skids, open to a hit, and it cannot be
// done again until `rest` steps after it began. It costs nothing.
const DASH = { run: 8, skid: 4, speed: 3.4, across: 0.62, slow: 0.3, safe: 9, rest: 30 };

// ---- the bowl ----------------------------------------------------------------
// The last hit of a lead's combo throws a die along its row, and while that die
// is in the air it bowls: the first other die it meets there loses `pips` and
// is staggered the way the blow went, as by any light blow, and the thrown die
// bowls no more. Two dice meet when they touch along the row (each has its own
// width) and stand within `row` of one another across it. The die bowled into
// bowls nobody, so one finisher is one more hit for each die it throws. The
// escorts and Clausen are not bowled into. The jump kick and the specials
// throw dice too, and those do not bowl.
const BOWL = { pips: 1, row: 5 };

// ---- the head left behind ------------------------------------------------------
// Stitch-Up Girl's alone, and once a run. A dash begun in the last steps of an
// escort's wind, from inside its swing, leaves her head where she stood. The
// body goes, the swing passes under the head, one stitch pulls taut from her
// collar to it, the head is back on, and the bow after it. It is a look and
// nothing else: no rule reads G.head or G.parted, and the dash is exactly as
// safe as it was (DASH.safe). A swing that catches her all the same puts the
// head back at once, and the look waits for a dodge that works.
const HEAD = { late: 12, taut: 12, bow: 10 }; // steps: how near its end the wind must be, how long the stitch is held, how long the bow hangs after the head is on

// A dash begins: is this the one? Only an escort's swing asks, never its rush,
// its spin, its leap, a die's jab or Clausen's gate.
function leaveHead(p) {
  const f = G.boss;
  if (p.kind !== 'sug' || G.parted || G.head || !f || f.boss === 'clausen' || f.st !== 'wind') return;
  const b = BOSSES[f.boss], fwd = (p.x - f.x) * f.dir;
  if ((f.hp <= f.maxHp / 2 ? b.wind - 8 : b.wind) - f.t > HEAD.late) return;
  if (fwd < b.near || fwd > b.reach + 8 || Math.abs(p.y - f.y) > 13) return;
  G.head = { x: p.x, y: p.y, dir: p.dir, st: 'off', t: 0, of: f };
}

function updHead() {
  const hd = G.head, s = G.p.st;
  if (!hd) return;
  // hit or off her feet, she has her head again at once
  if (s === 'hurt' || s === 'fall' || s === 'down' || s === 'getup' || s === 'dead') { G.head = null; return; }
  if (hd.st === 'off') {
    // it hangs there until the swing is spent and the dash is over
    const f = hd.of, swinging = !f.gone && (f.st === 'wind' || (f.st === 'hit' && f.t <= BOSSES[f.boss].act));
    if (!swinging && s !== 'dash') { hd.st = 'taut'; hd.t = 0; G.parted = true; Sfx.play('thread'); }
    return;
  }
  hd.t++;
  if (hd.st === 'taut' && hd.t >= HEAD.taut) { hd.st = 'bow'; hd.t = 0; }
  else if (hd.st === 'bow' && hd.t >= HEAD.bow) G.head = null;
}

// ---- the drum -----------------------------------------------------------------
// While their shield is up and the gun leg has not fired, a press of Hit is
// Keith Man's knuckles on the inside of the dome: a tink, a tink, and for a
// third the shield's buzz and white sparks round its rim. The special's own
// steps are the window: the dome goes up on its first and the gun leg fires on
// its fourteenth, so a press counts once `from` of them are done and until `to`
// are, and the last tap lands the step before the shot. `held` is how long a
// fist stays on the dome and `rim` how long the sparks stay round it; `fist` is
// where each fist meets the dome, forward of the lead and up from the floor.
// It is a noise and a look and nothing else: no number of the fight reads it,
// it throws no dice, and it leaves no swing waiting behind it.
const DRUM = { from: 1, to: 12, taps: 3, held: 4, rim: 12, fist: [[12, 45], [24, 33]] };

// One call a step, the steps a blow stops the fight on among them, so a press
// in the stop after the dome throws the dice back still counts.
function drum(p) {
  if (p.tapT > 0) p.tapT--;
  if (G.rim > 0) G.rim--;
  if (!In.hit.a || p.kind !== 'keith' || p.st !== 'spec' || p.t < DRUM.from || p.t > DRUM.to || p.taps >= DRUM.taps) return;
  p.taps++; p.tapT = DRUM.held;
  if (p.taps < DRUM.taps) Sfx.play('tink'); else { G.rim = DRUM.rim; Sfx.play('buzz'); }
}

// ---- downstairs ----------------------------------------------------------------
// The stairwell has somebody a floor down, who is never seen and never named
// (a stage's `downstairs`). A knocking blow that puts a die out is heard again
// from below `echo` steps on: the same thud, lower and quieter, and one at a
// time. And once a run, when the stage is cleared and its fanfare is over,
// whoever it is bangs three times on their ceiling: `knock` steps into the
// clear, which is past the fanfare at every speed and before a press can leave
// the screen. Sound alone: nothing is drawn, no word is shown, no rule reads
// it and it throws no dice.
const BELOW = { echo: 14, knock: 58 };
function thump() { if (PLACES[G.stage].downstairs && !G.echoT) G.echoT = BELOW.echo; }
function knocks() { if (PLACES[G.stage].downstairs && !G.knocked) { G.knocked = true; Sfx.play('knocks'); } }

// ---- a Tosser's die, punched back ---------------------------------------------
// A blow of the lead's combo, while it is in its `act` steps, turns a Tosser's
// die that is coming at it inside its reach on the lead's row. The die is the
// lead's from that step: it goes back the way it came at `speed` a step, for
// `life` steps at most, and the first die it meets takes what the lead would
// have, a light blow that costs it `pips`. The window is the blow's own, so
// nothing new is timed. A jump kick and a special turn nothing.
const PUNCHED = { speed: 4, pips: 1, life: 70 };

// ---- the paint ---------------------------------------------------------------
// The gore setting, which is off until Settings turns it on. A blow that lands
// throws paint the way it was going: drops that fly, fall, and stay where they
// land, flat and in the one red, until the stage is over. A blow that takes
// someone off their feet lays a slash of it along the floor at once, and
// whoever is put down for good lies in a pool of it. It is a look and nothing
// else: no rule reads it, and it throws dice of its own (G.spill), never the
// game's, so a run goes the same way with it on or off. A lead who walks
// through a pool leaves three prints on the way out of it: see the shoes, below.
const PAINT = {
  light: 4, heavy: 9, out: 14, down: 22, // drops: a light blow, a heavy one, the one that puts a die out, an escort going down
  lead: 5, floored: 10,                  // the lead's own: a blow taken standing, and one that takes them off their feet
  slash: [16, 12], long: [30, 22],       // a slash's length and how much more the dice may add: a heavy blow's, and the last blow's
  fling: [0.5, 1.6, 3.1], quick: 1.4,    // a drop's speed with the blow, what a light and a hard blow may add, and how fast one lands as a streak
  pool: { die: 7, lead: 14, escort: 26 }, // how far a pool lies each way: past a die's own width, under a lead, under an escort
  flying: 90, held: 280,                 // the most in the air at once, and the most a floor holds: the oldest stain goes first
  prints: [3, 2, 1], foot: [6, 2],       // the prints a lead walks out of a pool, as sizes, and where a foot comes down: so far ahead, so far to its side of the row
  deep: 3.5,                             // how far a pool lies up and down the floor, for whether feet are in it
  peg: { keith: 2 },                     // whose step is not a shoe: Keith Man's second comes down on the gun leg, which leaves the dot
};
const streakLen = (fast) => Math.round(2 + fast * 3);
function poolHalf(who) { return who === 'lead' || who === 'escort' ? PAINT.pool[who] : (FOES[who].wide || 7) + PAINT.pool.die; }

// Every stain the paint can leave, as a shape and a size. Each is one drawing
// (stainArt), and the handheld's build puts every one on its sheet.
function stainKinds() {
  const out = [['dot', 0], ['dab', 0]];
  for (let n = streakLen(PAINT.quick); n <= streakLen(PAINT.fling[0] + PAINT.fling[2]); n++) out.push(['streak', n]);
  for (const s of [PAINT.slash, PAINT.long]) for (let n = s[0]; n <= s[0] + s[1]; n++) out.push(['slash', n]);
  for (const half of new Set([...Object.keys(FOES), 'lead', 'escort'].map(poolHalf))) out.push(['pool', half]);
  for (const size of PAINT.prints) out.push(['print', size]);
  return out;
}

// A stain is where it landed, what shape it is, and how long it runs (a streak, a
// slash: less than nothing for one that went left), how wide it lies (a pool)
// or what size it is (a print: less than nothing for one that walked left).
function stain(x, y, kind, len) {
  G.stains.push({ x: Math.round(x), y: Math.round(clamp(y, FLOOR_TOP - 2, H - 3)), kind, len });
  if (G.stains.length > PAINT.held) G.stains.shift();
}

// Paint leaves a place on a row, at a height, the way of the blow. A hard blow
// throws it further and lays its slash: `slash` is PAINT's pair for how long.
function spill(x, y, z, dir, n, hard, slash) {
  if (!G.gore) return;
  const r = G.spill;
  if (slash) stain(x + dir * 5, y + 1, 'slash', dir * Math.round(slash[0] + r() * slash[1]));
  for (let i = 0; i < n && G.drops.length < PAINT.flying; i++) {
    // most of it goes with the blow, and a little comes back
    const back = r() < 0.18, far = r(), across = r(), up = r(), big = r() < 0.55;
    const vx = dir * (back ? -(0.3 + far * 0.7) : PAINT.fling[0] + far * (hard ? PAINT.fling[2] : PAINT.fling[1]));
    G.drops.push({ x, y, z, vx, vy: (across - 0.5) * 0.9, vz: 0.6 + up * 2.6, big, gone: false });
  }
}

// What a blow knocks out of a die or an escort. Clausen is on a call: a swing
// costs her the call's time and nothing else, so nothing leaves her.
function splash(f, dir, knock) {
  if (!G.gore || f.boss === 'clausen') return;
  const out = f.boss ? f.hp <= 0 : f.pips <= 0;
  spill(f.x, f.y, f.z + (f.boss ? BOSSES[f.boss].mid : 24), dir, out ? (f.boss ? PAINT.down : PAINT.out) : knock ? PAINT.heavy : PAINT.light,
    knock || out, out ? PAINT.long : knock ? PAINT.slash : null);
}

// What a blow knocks out of the lead: less than out of a die, until it is the last.
function splashLead(p, dir, knock) {
  spill(p.x, p.y, p.z + 24, dir, p.hp <= 0 || knock ? PAINT.floored : PAINT.lead, knock, p.hp <= 0 ? PAINT.long : knock ? PAINT.slash : null);
}

// Whoever is put on the floor for good lies in a pool: a die (by its kind), a lead or an escort.
function pool(x, y, who) { if (G.gore) stain(x, y, 'pool', poolHalf(who)); }

// The setting turned off takes every drop of it off the screen at once, and off the lead's shoes.
function wipePaint() { G.drops = []; G.stains = []; G.tread = 0; }
// A stage opens with a clean floor, and the paint's dice from the stage's own seed.
function freshPaint(i) { wipePaint(); G.spill = rng(4000 + i * 91); }

function updPaint() {
  if (!G.drops.length) return;
  for (const d of G.drops) {
    d.vz -= GRAV; d.z += d.vz; d.x += d.vx; d.y += d.vy;
    if (d.z > 0) continue;
    d.gone = true;
    // a drop that was moving lands as a streak the way it went, and a slow one as a spot
    const fast = Math.abs(d.vx);
    if (fast > PAINT.quick) stain(d.x, d.y, 'streak', sign(d.vx) * streakLen(fast));
    else stain(d.x, d.y, d.big ? 'dab' : 'dot', 0);
  }
  G.drops = G.drops.filter((d) => !d.gone);
}

// The lead's shoes. Feet in a pool load them, and the next three steps out of
// it each leave a print: the same shoe at three sizes, since nothing fades. A
// step is a foot coming down, which the walk does twice in its four frames.
// Keith Man's second comes down on the gun leg and leaves the dot. Mr. Kevin
// floats over all of it and leaves nothing. A print is a stain like any other:
// one drawing on the sheet, counted in what a floor holds, and read by no rule.
function updTread() {
  if (!G.gore) return;
  const p = G.p, beat = Math.floor(p.walkT * HEROES[p.kind].speed / 14);
  const down = beat !== G.pace && beat > 0;
  G.pace = beat;
  if (p.z > 0) return;
  for (const s of G.stains) {
    if (s.kind !== 'pool') continue;
    const dx = (p.x - s.x) / s.len, dy = (p.y - s.y) / PAINT.deep;
    if (dx * dx + dy * dy <= 1) { G.tread = PAINT.prints.length; return; }
  }
  if (!down || !G.tread) return;
  // which print this is, counted from one, and the side of the row its foot is on
  const n = PAINT.prints.length - G.tread + 1;
  G.tread--;
  const x = p.x + p.dir * PAINT.foot[0], y = p.y + (n % 2 ? -1 : 1) * PAINT.foot[1];
  if (PAINT.peg[p.kind] === n) stain(x, y, 'dot', 0);
  else stain(x, y, 'print', p.dir * PAINT.prints[n - 1]);
}

// ---- the machine -------------------------------------------------------------
// One vending machine, on the pavement before the shut shop on Jersey Avenue.
// It sells one thing, once a run: the stage's heal, for bills. A hit lands on
// it as on a breakable, and it never breaks. See hitMachine for when a hit
// buys. A first cut, and every line of it the creator's to change.
const MACHINE = {
  stage: 2, x: 664, y: 154,      // where it stands: Jersey Avenue, before the shop's small shutter
  price: 5,                      // what the one thing costs
  sign: 'Baguette $5',           // its sign, in the small face: lit until the thing is sold, dark after
  board: [664, 97],              // the middle of the sign's foot, on its post behind the machine
};

// ---- the lift ----------------------------------------------------------------
// One service lift, in the stairwell, from the creator's brief of December 5,
// 2026 ("Catch the elevator"). Once the wave before it is over, the hall's
// bills lie down the hall past it, and a beat after the Go its bell rings and
// its doors open. A fresh press of Hit by a lead standing in the open doors
// takes it: the lead is in the cab, the doors shut, and it lets them out
// further down the stairwell. The wave it passes never comes, and everything
// that lay in that stretch stays there: that wave's bills and its chamber,
// the hall's bills, and what stood in the hall. A lead who walks on down the
// hall, past `line`, has chosen the hall: the doors shut behind them and stay
// shut. Both ways meet before the stage's last wave and leave by its one door.
//
// `line` is past the far edge of the screen the wave before it locks, so
// nobody is over it when that wave ends, and the bills lie further on than a
// lead short of it can reach: whoever takes one has walked on. The bills are
// laid once, when that wave ends, and the lift lays none. It throws no dice.
// A first cut, and every line of it the creator's to change.
const LIFT = {
  stage: 1, after: 1,            // the stairwell, once its first wave is over
  x: 241, out: 811,              // the middle of its doors: where it is taken, beside floor 6's landing, and where it lets out, beside floor 3's
  wide: 10, deep: 10,            // standing in the doors: so far either side of their middle, and so many rows out from the wall
  line: 352,                     // down the hall: a lead past here has walked on
  bills: [[368, 166], [374, 184], [368, 202]], bill: 2, // the hall's bills: where each lies, and their place on the ladder
  bell: 16,                      // steps from the wave's end to the bell and the doors
  ajar: 5,                       // steps the doors stand halfway, opening or shutting
  board: 8, ride: 36, stay: 40,  // steps the lead stands in the cab before the doors move, the ride with them shut, and how long they stand open where it lets out
  sign: 'Lift',                  // its sign, in the small face: lit while the doors are open or somebody rides, dark otherwise
  sill: 137, kev: [4, 10],       // where a lead in the cab stands on the screen, behind the walk line, and Mr. Kevin from there: so far behind him, so far up
};

// ---- the cart ----------------------------------------------------------------
// One flatbed cart, in the practice room and nowhere else (ROOM in
// 40-stages.js), from the creator's brief of December 5, 2026 ("Flatbed
// cart"). It is one thing: a place on its row, a speed along it, and the list
// of who it has hit this pass. A blow that reaches it sends it the blow's way:
// a light one a short roll, the last hit of a combo a long one, and a die's
// blow sends it back. The floor slows it. A cart rolling fast enough hits
// whoever is in front of it on its row, each of them once a pass; a pass ends
// when a blow turns it round or sends it on from rest, and at a wall. It
// leaves a wall at one dull speed whatever it came in at, too slow to hit anybody, and it never
// comes to rest nearer a wall than `clear`: one that would is carried on into
// the wall, and rolls back out. So a fighter at the wall has their own width
// between the wall and the cart. Nobody stands on it and nobody is stopped by
// it: it is walked through, as a crate is. Once the deck has stopped the
// wheels turn a quarter more.
//
// It throws no dice. A first cut, and every line of it the creator's to change.
const CART = {
  x: 96, y: 186,                 // where it stands as the room opens: on the lead's row, a short walk in front of them
  half: 12, tall: 14,            // half its length, and its height: a lead higher off the floor than that is over it
  jab: 1, far: 3.4, back: 2.4,   // the speed a blow gives it: a light one, a combo's last hit, and a die's
  slow: 0.05,                    // what the floor takes off its speed every step
  walls: [22, 234],              // where its middle meets the wall at either end of the room
  off: 1,                        // the one speed it leaves a wall at
  clear: 10,                     // it does not come to rest nearer a wall than this
  hits: 1.4,                     // the least speed at which it hits anybody: more than a light blow gives it, and more than `off`
  front: 14, row: 9,             // who it hits: in front of its middle by no more than this, and within so many rows of its own
  pips: 1, dmg: 6,               // what a hit takes off a die, and off a lead
  roll: 1.5,                     // the wheels: the floor that goes by between one of their drawings and the next
  tick: 4, last: 3,              // after the deck stops: the steps to each drawing, and how many drawings more (a quarter turn)
};

// ---- the die with a chipped corner ---------------------------------------------
// One Tosser on Jersey Avenue, from the creator's brief of December 5, 2026
// ("The die with a chipped corner"), placed by hand: it stands in the road at
// the far end of the screen the avenue's third wave locks, and it is there on
// every run. It is known by the bite out of one upper corner of its head (the
// `chipped` skin, 30-sprites.js), and by how it throws.
//
// It is a side fight, and a lead can walk round it. It keeps to its place and
// goes back there when a blow has moved it. It throws only at a lead who
// stands on its own row, a throw away, and it holds no wave: a wave it stands
// in ends without it, and it is left behind when the screen moves on. It takes
// no number from the count the wave's dice take theirs from (`id`), no place
// among the two that may swing at once, and no throw of the game's dice, so
// every other die on the avenue is who it was and does what it did.
//
// Its throw is two dice. The first is `fast`. Then it stands for `empty`
// steps with the arm still out and nothing in the hand, reaches behind its
// back for `back` steps, where the second die is in its hand to be seen, and
// throws that one `slow`. An ordinary Tosser's die goes between the two, and
// its one wind is shorter than `back`. A blow that lands on it before the second
// throw ends the throw there.
//
// It pays a test pickup when it falls, in the place of a Tosser's own bill,
// and a second when its own second die, punched back, is what put it down.
// Both are bills, by their place on the ladder, until the kit and the
// creator's word on gems. Once it has paid, the run has had it (G.chipPaid).
// A first cut, and every line of it the creator's to change.
const CHIP = {
  stage: 2, x: 1108, y: 212,     // where it stands: Jersey Avenue, in the road, on the screen the third wave locks
  pips: 2,                       // the hits it takes, as the wave's own Tosser
  fast: 3.6, slow: 1.5,          // how far each of its dice goes in a step: the first and the second (an ordinary Tosser's goes 2.3)
  empty: 34, back: 40,           // steps it stands with an empty hand, and steps it reaches behind its back
  cool: 90,                      // steps from the end of one throw of two to the wind of the next
  falls: 2, returned: 3,         // the two test pickups, as places on the ladder: when it falls, and when its second die put it down
  gone: 24,                      // how far past the screen's edge it is left behind
  hand: [9, 15],                 // the second die in its hand while it reaches: so far behind its mark, so far up from the floor
};

// ---- the taker -----------------------------------------------------------------
// One Roller with an interest in the money, on Jersey Avenue and nowhere else:
// the die marked `$` where the waves are written (STAGES). As its wave opens,
// one bill lies on the floor between the lead and the side the die comes in
// by. While a bill lies on the floor the taker walks to the nearest one, not
// to the lead, folds it under one arm and makes for the nearer edge of the
// screen. Off the edge it is gone and so is the bill: nobody put it out, so it
// is no knockout, and its wave ends without it. A blow that lands on it makes
// it drop what it carries where it stands, at the bill's own value, and from
// that blow on it is a Roller like any other. With no bill on the floor it is
// one already. It takes bills alone, never a heal or a shell.
//
// It throws no dice. A first cut, and every line of it the creator's to change.
const TAKER = {
  bill: 0,                       // the bill laid as its wave opens, as a place on the ladder: a single dollar
  near: [5, 4],                  // how near a bill it must stand to take it: along the row, and across it
  run: 0.9,                      // how far it goes in a step with a bill under its arm (a Roller walks 0.55, and the slowest lead 1.05)
  off: 16,                       // how far past the screen's edge it is gone
  arm: [2, 15],                  // the bill under its arm: so far behind its mark, so far up from the floor
};

// ---- the die under a crate ------------------------------------------------------
// One more crate on the stairwell's floor, in the hall past the lift, clear of
// the stage's three breakables, which is a die and not a prop: a Roller under
// a crate. It is a crate, flat on the floor, until the lead has walked past
// it with the screen on it. From then on, while the lead faces away from it and no wave is locked,
// it is up on its two feet and walks after the lead at a Roller's pace, as
// near as `near`. When the lead faces it, it is flat on the floor and the feet
// are gone. It never strikes from under the crate. The first blow that lands
// breaks the crate, with the breakables' sound and word, and costs the die
// nothing: a Roller with its pips is left standing there for `stood` steps,
// and from then on it is a Roller like any other.
//
// As a crate it is in no wave and locks nothing: it is not among the dice a
// wave waits for or the dice that may be on at once, the dice that walk do
// not step round it, the stage clears and its door opens with it unbroken,
// what puts every die down leaves it be, and it drops nothing.
//
// It takes no number from the count and throws no dice. A first cut, and
// every line of it the creator's to change.
const CRATE = {
  stage: 1, x: 404, y: 172,      // where it lies: the stairwell's hall, past the lift's line and the hall's bills
  pips: 3,                       // the Roller under it
  past: 10,                      // how far past it the lead must be before it first gets up
  near: 26,                      // how near the lead it comes
  stood: 40,                     // how long the Roller stands there once the crate is broken
  cool: 30,                      // and how long after that before it may swing
};

// ---- the wind on the bridge -------------------------------------------------------
// One stretch of the waterfront bridge has a wind across it: the stage names
// the stretch where it is written (`wind`, 40-stages.js). A gust comes on the
// game's clock (`G.t`), the first `first` steps after the stage starts and one
// every `every` after that, and never from the dice. First a scrap of paper
// crosses the deck toward the rail, drawn and nothing more: it is in nobody's
// way and nothing can touch it. `beat` steps after the scrap sets out, every
// bill lying on the floor of the stretch starts to slide the same way, `slide`
// to a step, until it reaches the rail's edge of the floor, and there it
// stays, to be picked up like any bill.
//
// Only bills move: not a heal, not a shell, not a die, not a breakable, not
// the lead. A bill still in the air when the gust arrives is not lying there,
// and waits for the next one. The wind takes no money: a bill at the rail is
// worth what it was.
//
// It takes no number from the count and throws no dice: where the scrap
// crosses is counted from the gusts so far. A first cut, and every line of it
// the creator's to change.
const WIND = {
  first: 150, every: 360,        // the first gust so long after the stage starts, and one so often after that
  beat: 30,                      // the scrap's start on the bills
  scrap: 2,                      // how far the scrap goes in a step
  slide: 1.5,                    // how far a bill slides in a step
  short: 0,                      // how far short of the rail's edge of the floor a bill stops
  near: FLOOR_BOT + 6, far: WALL_Y + 2, // where the scrap sets out, and where it is gone: under the rail
  edge: 12, along: 53,           // the scrap keeps so far inside the stretch and the screen, and each gust's crosses so much further along
};
// The stretch of this stage the wind crosses, or nothing.
function windOf() { const st = PLACES[G.stage]; return (st && st.wind) || null; }
// The rail's edge of the floor, where a blown bill stops.
function windRail() { return FLOOR_TOP + WIND.short; }
function updWind() {
  const span = windOf();
  if (!span) return;
  let g = G.gust;
  if (!g && G.t >= G.windAt) {
    // the scrap crosses in the stretch, and on the screen where any of the stretch is on it
    const cam = Math.floor(G.cam);
    let lo = Math.max(span[0], cam) + WIND.edge, hi = Math.min(span[1], cam + W) - WIND.edge;
    if (lo > hi) { lo = span[0] + WIND.edge; hi = span[1] - WIND.edge; }
    g = G.gust = { t: 0, x: lo + (G.gusts * WIND.along) % (hi - lo + 1), y: WIND.near };
    G.gusts++; G.windAt = G.t + WIND.every;
  }
  if (g) {
    g.t++; g.y -= WIND.scrap;
    if (g.t === WIND.beat) {
      for (const it of G.items) {
        if (it.kind === 'bill' && !it.gone && it.z === 0 && it.vz === 0 && it.x >= span[0] && it.x <= span[1] && it.y > windRail()) it.blown = true;
      }
    }
    if (g.t >= WIND.beat && g.y <= WIND.far) G.gust = null;
  }
  for (const it of G.items) {
    if (!it.blown) continue;
    it.y = Math.max(windRail(), it.y - WIND.slide);
    if (it.y <= windRail()) it.blown = false;
  }
}

// ---- the leads -------------------------------------------------------------
// A lead's `combo` is its hits in order. Never Die Guy alone has a second last
// hit, `elbow`: with the hit before the last landed, a Hit taken while the way
// behind him is held is the elbow in the hook's place. He plants his front
// foot and does not turn round: a blow marked `back` reaches behind the lead
// (`x0` to `x1`, counted that way) and not in front, and knocks that way. It
// ends the combo as the hook does. Its numbers stand beside the hook's and
// began as the hook's own.
const HEROES = {
  ndg: {
    skin: 'ndg', name: 'Never Die Guy', lines: ['Never Die', 'Guy'], role: ['Field hero'], move: 'Slam',
    hp: 120, speed: 1.05, h: 38,
    combo: [
      { pose: 'jab1', pre: 3, act: 4, post: 6, x0: 4, x1: 25, dmg: 1 },
      { pose: 'jab2', pre: 3, act: 4, post: 7, x0: 4, x1: 25, dmg: 1 },
      { pose: 'hook', wind: true, pre: 6, act: 5, post: 14, x0: 4, x1: 28, dmg: 3, knock: true },
    ],
    elbow: { pose: 'elbow', wind: true, pre: 6, act: 5, post: 14, x0: 4, x1: 28, dmg: 3, knock: true, back: true },
    jk: { x0: 2, x1: 26, dmg: 2, knock: true },
  },
  sug: {
    skin: 'sug', name: 'Stitch-Up Girl', lines: ['Stitch-Up', 'Girl'], role: ['Recovery', 'specialist'], move: 'Thread',
    hp: 95, speed: 1.3, h: 36,
    combo: [
      { pose: 'jab1', pre: 2, act: 4, post: 5, x0: 4, x1: 23, dmg: 1 },
      { pose: 'jab2', pre: 2, act: 4, post: 5, x0: 4, x1: 23, dmg: 1 },
      { pose: 'kick', pre: 4, act: 4, post: 7, x0: 4, x1: 27, dmg: 1 },
      { pose: 'cast', wind: true, pre: 6, act: 6, post: 13, x0: 4, x1: 56, dmg: 2, knock: true, whip: true },
    ],
    jk: { x0: 2, x1: 25, dmg: 2, knock: true },
  },
  keith: {
    skin: 'keith', name: 'Keith Man and Mr. Kevin', lines: ['Keith Man', 'and Mr. Kevin'], role: ['Tag team'], move: 'Gun leg',
    hp: 85, speed: 1.7, h: 44,
    combo: [
      { pose: 'jab1', pre: 2, act: 3, post: 4, x0: 4, x1: 25, dmg: 1 },
      { pose: 'jab2', pre: 2, act: 3, post: 4, x0: 4, x1: 25, dmg: 1 },
      { pose: 'kick', pre: 3, act: 4, post: 6, x0: 4, x1: 31, dmg: 1 },
      { pose: 'shoot', wind: true, pre: 5, act: 5, post: 13, x0: 4, x1: 32, dmg: 2, knock: true, bolt: true },
    ],
    jk: { x0: 2, x1: 30, dmg: 2, knock: true },
  },
};
const LEADS = ['ndg', 'sug', 'keith'];

// ---- the other side's hands ------------------------------------------------
const FOES = {
  roller: { speed: 0.55, wind: 22, act: 6, post: 20, reach: 22, dmg: 8, cool: [70, 150], bill: 0, strike: 'jab1' },
  snake: { speed: 1.0, wind: 12, act: 5, post: 14, reach: 23, dmg: 6, cool: [50, 110], bill: 0, strike: 'jab1', flips: true },
  tosser: { speed: 0.6, wind: 28, act: 4, post: 26, reach: 110, dmg: 7, cool: [110, 180], bill: 1, strike: 'jab1', ranged: true },
  boxcar: { speed: 0.4, wind: 36, act: 7, post: 30, reach: 28, dmg: 16, cool: [100, 170], bill: 2, strike: 'hook', knock: true, armour: true, wide: 10 },
};
// Each escort has its swing and one more move. The second rushes along the
// lead's row (`rush`); the first swings its crosspiece all the way round
// (`spin`), which covers the ground behind it and under its swing.
//
// The rush puts out any die it runs through, as it knocks down the lead it
// reaches. So that the lead sees it once, the second escort brings a coworker
// (`mate`): one die that comes in `ahead` of it, keeps to its row halfway to
// the lead, stepping across no faster than `keep`, and does not strike. While
// the coworker stands there the escort's next move is the rush, with no wait
// before it, and the wave's other dice do not come in until the coworker is
// put out or the rush is over. After the rush, a die like any other.
//
// Clausen never swings. She is on a call and walks her own line; the dice
// fight for her, she steps out of a swing, and her bar is the call. At half of
// it the phone goes down on speaker and her hands are free: she draws her
// fingers down the mark on her arm, lets go of the case, and a gate opens in
// the floor where the lead stood. Nobody knocks her out. When the call is
// over she picks up the phone and goes, and at the crater she files first.
// `back` is what she tells the call the first time a run comes back from its
// pause while she is still on it.
// `tall`, `mid`, `top` and `shade` are how high a blow still reaches each of
// the three, where it lands, where the warning hangs, and the shadow's width.
const BOSSES = {
  second: { name: 'Second escort', hp: 44, speed: 0.6, wind: 34, act: 9, post: 38, reach: 66, near: 18, dmg: 18, half: 12,
    tall: 70, mid: 50, top: 104, shade: 20, adds: 'r3 s2<',
    rush: { wind: 30, speed: 3.6, far: 190, dmg: 12 },
    mate: { foe: 'r3', ahead: 40, keep: 0.8 } },
  first: { name: 'First escort', hp: 60, speed: 0.42, wind: 38, act: 9, post: 46, reach: 62, near: 14, dmg: 20, half: 16,
    tall: 70, mid: 50, top: 104, shade: 20, adds: 's2 r3< s2',
    spin: { wind: 30, turns: 42, reach: 46, dmg: 14 } },
  clausen: { name: 'Det. Dr. Clausen', on: ['on a call', 'on speaker'], back: "They're back.", hp: 44, speed: 0.5, half: 8,
    tall: 40, mid: 28, top: 60, shade: 8, hands: 'r2 s2<', more: 260,
    step: { far: 26, t: 10, cool: 100 },
    gate: { wind: 44, set: 26, open: 90, rx: 20, ry: 8, dmg: 14, big: [34, 11] } },
};
// Who stands where depends on the lead. Every lead meets all three, one at a
// time, the escorts in the same order; Clausen is on the skyway for Keith Man
// and Mr. Kevin, on the bridge for Never Die Guy, and at the crater for
// Stitch-Up Girl. A stage's wave names its place here (`boss` in STAGES), and
// a lead with nobody at that place does not have the wave.
const MEETS = {
  keith: { skyway: 'clausen', bridge: 'second', crater: 'first' },
  ndg: { avenue: 'second', bridge: 'clausen', crater: 'first' },
  sug: { avenue: 'second', bridge: 'first', crater: 'clausen' },
};
const WORDS = { light: ['TAK', 'POK', 'THK', 'BIF'], heavy: ['KRAK', 'WHAM', 'THUD', 'BAM'] };

const G = {
  mode: 'title', t: 0, stop: 0, shake: 0, cam: 0, stage: 0, lead: 'ndg', pick: 0,
  bills: 0, kos: 0, frames: 0, continues: 0, paused: false,
  p: null, kev: null, foes: [], items: [], props: [], shots: [], fx: [],
  wave: 0, waves: [], locked: false, queue: [], spawnT: 0, maxOn: 3, maxAtk: 2, go: 0, clearT: 0, count: 0,
  // the gate in the floor and the phone on it, while Clausen has either out,
  // and whether she has told her call that this run came back from a pause
  gate: null, phone: null, told: false,
  boss: null, rnd: rng(1), nextId: 1, introT: 0, endT: 0, dome: 0, touch: false, tap: null,
  // the sparks round the dome's rim, for the steps they are held (the drum)
  rim: 0,
  // downstairs: the steps until a heavy knockout is heard from below, and whether they have knocked this run
  echoT: 0, knocked: false,
  // the pause: which card is up and which row is chosen
  menu: 'pause', at: 0,
  // the settings, as places in the two lists above (the sound's is Sfx.muted), and
  // whoever keeps them or shows them elsewhere, told when one changes
  speed: 0, buttons: 0, onSettings: null,
  // the gore setting, and the paint while it is on: the drops in the air, the
  // stains on this stage's floor, and the dice the paint throws; then the
  // lead's shoes: the prints they still have paint for, and where the walk was
  // when a foot last came down
  gore: false, drops: [], stains: [], spill: rng(2), tread: 0, pace: 0,
  // Stitch-Up Girl's head while it is off her shoulders (where it hangs, which way
  // it faces, how far along the look is, whose swing it was), and whether this
  // run has had the look. The drawing reads them, and no rule does
  head: null, parted: false,
  // whoever can close the game, where anything can: the handheld file sets it and
  // the page never does, and the pause has its fourth row only where it is set
  onClose: null,
  // what Settings says about the keeping, where whoever keeps the settings can
  // say: a line or more, shown one at a time under the card. The handheld file
  // sets it, since a console may refuse to keep a file; the page never does
  kept: null,
  // the one exchange of a run (TALK): whether Mr. Kevin has asked, and Keith Man's
  // answer while it is owed
  asked: false, owed: null,
  // what a host may say (src/68-host.js), and the bare page and the handheld file never do:
  // whether a title stands before ready, the last stage of a run, and whether Start
  // opens the game's own pause card. Then the pause with no card of the game's own,
  // which holds every screen until whoever asked for it closes it
  title: true, last: STAGES.length - 1, cards: true, bare: false,
  // the idles: the steps nothing has been asked for, at ready or on a quiet street, the
  // idle while one is on, and how many have begun. The drawing reads them, and no rule does
  still: 0, idle: null, mused: 0,
  // Boots, the black cat at ready, once he has come in. The drawing reads him, and no rule does
  cat: null,
  // the round of 4-5-6: how many of its three have gone out in order (less than
  // nothing while no round is on), and the payout while its faces are up
  round: -1, payout: null,
  // the vending machine, on the stage that has it, and whether its one thing was bought this run
  machine: null, bought: false,
  // the service lift, on the stage that has it: how far along it is (`st`) and for how many steps
  lift: null,
  // the practice room. `rooms`: whether a slot's practice list opens with the room, which
  // the handheld file sets and the page never does. `practice`: whether the outing under
  // way is a practice, and `drill` the place it is in: the room, or a stage the slot's
  // lead has cleared. `cart`: the cart, in the room and nowhere else
  rooms: false, practice: false, drill: PRACTICE, cart: null,
  // the save slots (SLOTS). `slots`: whoever keeps them, which the handheld file sets and
  // the page never does: it reads a slot's text, writes it, erases it and sets a damaged
  // one aside. `shelf`: the slots as they were last read, each one nothing, the word for
  // a damaged one, or what it holds. `slot`: the one that is open. Then the slot screen:
  // its chosen row, whether a slot is being picked to erase, the initials while they are
  // being set, and the card that asks before something is lost. Then ready's chosen row,
  // Head out or Practice, and the practice list's
  slots: null, shelf: [], slot: null, slotAt: 0, erasing: false, naming: null, ask: null, readyAt: 0, listAt: 0,
  // the records board (BOARD). `board`: the board as it was last read, its lines, or the
  // word for a file that cannot be read. `boardAt`: the lead whose ten are up. `show`: the
  // title's own showing of it while that is on, `shown` how many there have been, and
  // `turns` how many turns the title has taken by itself, its plays and its showings.
  // `placed`: where this run's clear stands among its lead's ten, or nothing
  board: null, boardAt: 0, show: null, shown: 0, turns: 0, placed: 0,
  // the die with a chipped corner: whether this run's has been put down and has paid
  chipPaid: false,
  // the run's money and its claim (RUN). `spent`: what the street has sold this run, so the
  // bills in hand (`bills`) and this are the gross picked up. `turbo`: whether the run began
  // at a Turbo speed and no step of it has been played at Normal. `seed`: the outing's, which
  // every stage's dice are thrown from. `door`: whether the run was written at this stage's
  // door, where a slot keeps it: nothing to say, kept, or not kept. `settled`: whether the
  // run's bills have been banked, which happens once
  spent: 0, turbo: false, seed: 1000, door: null, settled: false,
  // where the last blow that knocked landed, and the step at which looking at
  // it ends. The bus's passengers read it, in the drawing; no rule does
  blow: null,
  // how far the blows nearby have brought the avenue's top poster off its wall,
  // and the step before which the blow that last moved it may still be landing.
  // The poster's drawing reads the count; no rule of the fight reads either
  peel: 0, peelRest: 0,
  // the tune the game has asked for, so that whoever plays another over it can put it back
  tune: null,
  // the title's own play (DEMO). `demos`: whether a title left alone plays itself, which the
  // handheld file sets and the page never does. `alone`: the steps the title has been left
  // alone. `demo`: the play while it is on. `played`: how many there have been
  demos: false, alone: 0, demo: null, played: 0,
  // the sound test (soundList). `soundTest`: whether Settings has the row, which the handheld
  // file sets and the page never does. `testAt`: the sound or tune chosen in the list.
  // `testing`: whether the room is turned up for it, which it is while the row is chosen
  soundTest: false, testAt: 0, testing: false,
};

function rint(a, b) { return a + Math.floor(G.rnd() * (b - a + 1)); }
function pickOf(list) { return list[Math.floor(G.rnd() * list.length)]; }

// The tune for where the game is, or none. Every rule asks through here, so the game knows
// what it asked for last (G.tune). The title's own play has no tune.
function tune(name) { G.tune = G.demo ? null : name; Sfx.music(G.tune); }

// A run as it begins, before any stage: the lead on their feet with nothing in hand. It begins
// at a Turbo speed or it has no claim to a Turbo clear (RUN), and its dice are the outing's seed.
function setRun(lead) {
  G.lead = lead; G.pick = LEADS.indexOf(lead); G.bills = 0; G.kos = 0; G.frames = 0; G.continues = 0; G.bought = false; G.parted = false; G.told = false; G.knocked = false; G.chipPaid = false;
  G.spent = 0; G.turbo = claims(); G.seed = RUN.seed; G.door = null; G.settled = false; G.placed = 0;
  const h = HEROES[lead];
  G.p = {
    kind: lead, x: 40, y: 186, z: 0, vx: 0, vy: 0, vz: 0, dir: 1, st: 'free', t: 0,
    hp: h.hp, maxHp: h.hp, lag: h.hp, lagT: 0, combo: 0, comboT: 0, landed: false, buf: false,
    inv: 0, atk: null, hitSet: new Set(), chambers: 3, hookUsed: false, walkT: 0, flash: 0, dashT: 0,
    // the drum: the taps on the dome this special, and how long the fist is held there
    taps: 0, tapT: 0,
  };
  G.kev = lead === 'keith' ? { x: 20, y: 186, z: 24, dir: 1, pointT: 0 } : null;
  G.asked = false;
}
// A run begins at the first stage. The title's own play is the one caller that names another.
function startRun(lead, at = 0) {
  setRun(lead);
  // a practice opens the place it was asked for, and a run its first stage
  startStage(G.practice ? G.drill : at);
}

function startStage(i) {
  const st = PLACES[i];
  G.stage = i; G.cam = 0; G.wave = 0; G.locked = false; G.queue = []; G.go = 0; G.boss = null;
  G.waves = st.waves.filter((w) => !w.boss || MEETS[G.lead][w.boss]);
  G.gate = null; G.phone = null; G.owed = null; G.head = null;
  G.foes = []; G.items = []; G.shots = []; G.fx = []; G.dome = 0; G.rim = 0; G.echoT = 0;
  G.round = -1; G.payout = null;
  G.rnd = rng(G.seed + i * 77);
  freshPaint(i);
  G.blow = null; G.peel = 0; G.peelRest = 0;
  G.maxOn = i === 0 ? 3 : 4; G.maxAtk = i === 0 ? 1 : 2;
  G.props = st.props.map(([kind, x, y, drop]) => ({ kind, x, y, hp: 2, drop, flash: 0, gone: false }));
  // the machine opens after every wave that locks with it on the screen or before it
  G.machine = i === MACHINE.stage ? { x: MACHINE.x, y: MACHINE.y, flash: 0, after: G.waves.filter((w) => w.lock <= MACHINE.x).length } : null;
  // the lift waits for the wave before it
  G.lift = i === LIFT.stage ? { st: 'wait', t: 0 } : null;
  // the room has the cart, at rest, and its first two dice on their way
  G.cart = i === PRACTICE ? { x: CART.x, y: CART.y, v: 0, hit: [], turn: 0, spin: 0, way: 1, rest: CART.tick * CART.last, flash: 0 } : null;
  if (i === PRACTICE) { G.queue = parseFoes(ROOM.dice); G.spawnT = ROOM.first; }
  // the die with a chipped corner is at its place from the stage's start, unless this run has had it
  if (i === CHIP.stage && !G.chipPaid) spawnChip();
  // the die under a crate lies in its place from the stage's start
  if (i === CRATE.stage) spawnCrate();
  // the wind's clock starts with the stage
  G.gust = null; G.gusts = 0; G.windAt = G.t + WIND.first;
  const p = G.p;
  p.x = 36; p.y = 186; p.z = 0; p.vx = p.vy = p.vz = 0; p.dir = 1; p.st = 'free'; p.inv = 0; p.combo = 0;
  p.hookUsed = false; p.dashT = 0; p.taps = 0; p.tapT = 0;
  if (G.kev) { G.kev.x = 16; G.kev.y = 186; }
  G.mode = 'intro'; G.introT = 0;
  stageArt(i);
  tune(null);
}

function parseFoes(str) {
  const K = { r: 'roller', s: 'snake', t: 'tosser', b: 'boxcar' };
  // a die's letter and its pips, then `$` for the taker, then `<` for one that comes in from the left
  return str.split(' ').filter(Boolean).map((tok) => ({ kind: K[tok[0]], pips: +tok[1], left: tok.endsWith('<'), taker: tok.includes('$') }));
}

function spawnFoe(q, n) {
  const side = q.left ? -1 : 1;
  G.foes.push({
    // `face` is the face a die came with, and the pips it loses do not change it
    id: G.nextId++, kind: q.kind, pips: q.pips, face: q.pips, x: side > 0 ? G.cam + W + 18 + n * 10 : G.cam - 18 - n * 10,
    y: rint(FLOOR_TOP + 6, FLOOR_BOT - 6), z: 0, vx: 0, vz: 0, dir: -side, st: 'walk', t: 0,
    cool: rint(20, 70), side, oy: rint(-22, 22), walkT: rint(0, 30), flash: 0, stitched: 0, gone: false, hitP: false, wait: false,
    // thrown by a combo's last hit and still to bowl: see BOWL
    bowl: false,
    // the taker, while it is one, and the bill under its arm, by its value: see TAKER
    taker: !!q.taker, holds: 0,
  });
}

// The bill laid for the taker as its wave opens: halfway from the lead to the
// edge the die comes in by, on the lead's row. Lying there, not dropped.
function layBill(q) {
  const p = G.p;
  G.items.push({ kind: 'bill', x: Math.round((p.x + G.cam + (q.left ? 0 : W)) / 2), y: Math.round(p.y), z: 0, vz: 0, val: LADDER[TAKER.bill], t: 14, gone: false });
}

function spawnBoss(kind) {
  const b = BOSSES[kind];
  const e = {
    id: G.nextId++, boss: kind, x: G.cam + W + 40, y: 188, z: 0, vx: 0, vz: 0, dir: -1, st: 'walk', t: 0,
    hp: b.hp, maxHp: b.hp, cool: 60, reel: 0, flash: 0, n: 0, gone: false, hitP: false, adds: false, side: 1, from: 0,
    // Clausen's: where she is walking to and for how long, her next call for dice, her next step, the phone down, the case in hand
    tx: G.cam + W - 70, ty: 188, paceT: 200, callT: 0, stepT: 0, vy: 0, spk: false, bag: true, moving: false, gx: 0, gy: 0,
  };
  G.foes.push(e); G.boss = e;
  tune('boss');
}

// The coworker an escort brings: one die, on the escort's row and ahead of
// where the escort first stands, waiting. See `mate` in BOSSES.
function spawnMate(e) {
  const m = BOSSES[e.boss].mate;
  spawnFoe(parseFoes(m.foe)[0], 0);
  const f = G.foes[G.foes.length - 1];
  f.x = G.cam + W - 20 - m.ahead; f.y = e.y; f.wait = true;
}

// The die with a chipped corner, at its place: see CHIP. A Tosser in every
// number but its own. Its `id` is none of the count's, its wait is typed, and
// nothing here throws the game's dice.
function spawnChip() {
  G.foes.push({
    id: -1, kind: 'tosser', chip: true, pips: CHIP.pips, face: CHIP.pips, x: CHIP.x, y: CHIP.y, z: 0, vx: 0, vz: 0, dir: -1, st: 'walk', t: 0,
    cool: 0, side: 1, oy: 0, walkT: 0, flash: 0, stitched: 0, gone: false, hitP: false, wait: false, bowl: false,
    // which die of its two it is on, and whether its own second die, punched back, is what put it down
    shot: 0, returned: false,
  });
}
// The die under a crate, at its place: see CRATE. A Roller in every number.
// Its `id` is none of the count's, and a multiple of three, since a Roller
// that waits its turn reads its place from its id's remainder by three and
// the two languages give a negative one different remainders otherwise. Its
// wait is typed, and nothing here throws the game's dice. `up`: on its feet,
// for the drawing.
function spawnCrate() {
  G.foes.push({
    id: -3, kind: 'roller', crate: true, woke: false, up: false, pips: CRATE.pips, face: CRATE.pips, x: CRATE.x, y: CRATE.y, z: 0, vx: 0, vz: 0, dir: -1, st: 'walk', t: 0,
    cool: 0, side: 1, oy: 0, walkT: 0, flash: 0, stitched: 0, gone: false, hitP: false, wait: false, bowl: false, taker: false, holds: 0,
  });
}
// The crate with a die under it, while it is one.
function crateDie() {
  for (const f of G.foes) if (f.crate && !f.gone) return f;
  return null;
}
// The first blow that lands on it: the crate breaks as a breakable does, and a
// Roller is left standing there, facing the lead. The blow costs it nothing.
function breakCrate(f) {
  f.crate = false; f.up = false; f.moving = false; f.flash = 4;
  G.stop = Math.max(G.stop, 3);
  star(f.x, f.y - 12, C.w);
  Sfx.play('crack');
  word('KRAK', f.x, f.y - 30, C.w);
  f.st = 'stand'; f.t = 0; f.dir = G.p.x >= f.x ? 1 : -1; f.cool = CRATE.cool;
}
// A step of the crate with a die under it. Flat until the lead has passed it;
// then up and after the lead while the lead faces away and no wave is locked.
function crateWalks(f, d) {
  const p = G.p;
  f.moving = false; f.up = false;
  // it first gets up with the screen on it: a lead the lift lets out further on has not passed it
  if (!f.woke) { if (p.x <= f.x + CRATE.past || f.x < G.cam - 12 || f.x > G.cam + W + 12) return; f.woke = true; }
  if (G.locked || (f.x - p.x) * p.dir >= 0) return;
  f.up = true;
  const dx = p.x - f.x, dy = p.y - f.y;
  if (Math.abs(dx) > CRATE.near) { f.x += sign(dx) * d.speed; f.moving = true; }
  if (Math.abs(dy) > 1.5) { f.y += sign(dy) * d.speed * 0.7; f.moving = true; }
  if (f.moving) f.walkT++;
}

// The one that stands, if one does: on its feet or off them, and not yet put out.
function chipDie() {
  for (const f of G.foes) if (f.chip && !f.gone && f.st !== 'ko') return f;
  return null;
}

function word(str, x, y, col) { G.fx.push({ kind: 'word', str, x, y, t: 0, col }); }
function star(x, y, col) { G.fx.push({ kind: 'star', x, y, t: 0, col }); }

function drop(kind, x, y, val) {
  // the room pays nothing
  if (kind === 'bill' && G.stage === PRACTICE) return;
  x = clamp(x, G.cam + 12, G.cam + W - 12);
  G.items.push({ kind, x, y: clamp(y, FLOOR_TOP, FLOOR_BOT), z: 6, vz: 2.6, val: val || 0, t: 0, gone: false });
}

// ---- hits ------------------------------------------------------------------
function hittable(f) {
  if (f.gone) return false;
  // the crate with a die under it is not there to be hit until the screen has it: a blow that reaches past the edge leaves it be
  if (f.crate && (f.x < G.cam - 12 || f.x > G.cam + W + 12)) return false;
  if (f.boss) return f.st !== 'dead' && f.st !== 'step' && f.st !== 'file' && f.st !== 'leave';
  return f.st !== 'fall' && f.st !== 'down' && f.st !== 'getup' && f.st !== 'ko';
}

// A blow that knocks is one to look at: where it landed, and for how long.
// And one that lands near the avenue's poster brings its top sheet one state
// further off the wall, once a blow. Marks for the drawing alone. They throw
// no dice and no rule of the fight reads them.
function noted(x) {
  G.blow = { x, ends: G.frames + RIDERS.held };
  if (G.stage !== POSTER.stage || G.peel >= POSTER.down || G.frames < G.peelRest || Math.abs(x - POSTER.x) > POSTER.reach) return;
  G.peel++; G.peelRest = G.frames + POSTER.rest;
}

function damageFoe(f, dmg, knock, dir, big) {
  // the die under a crate: the first blow that lands is the crate's
  if (f.crate) { breakCrate(f); return; }
  f.flash = f.boss ? 2 : 4;
  if (knock) noted(f.x);
  G.stop = Math.max(G.stop, big || knock ? 5 : 3);
  if (knock && !CALM) G.shake = Math.max(G.shake, 5);
  const hy = f.y - f.z - (f.boss ? BOSSES[f.boss].mid : 24);
  star(f.x - dir * 4, hy, C.y);
  word(pickOf(knock ? WORDS.heavy : WORDS.light), f.x + dir * 6, hy - 12, knock ? C.y : C.w);
  Sfx.play(knock ? 'heavy' : 'hit');
  if (f.boss) {
    f.hp -= dmg; f.reel += dmg;
    splash(f, dir, knock);
    if (f.hp <= 0) { if (f.boss === 'clausen') callEnds(f); else bossDown(f, dir); return; }
    if (f.reel >= 8 && f.st !== 'hit' && f.st !== 'air' && f.st !== 'rush' && f.st !== 'spin' && f.st !== 'mark' && f.st !== 'speaker') { f.reel = 0; f.st = 'hurt'; f.t = 0; f.vx = dir * 1.2; }
    return;
  }
  // the taker's interest in the money ends with the blow, and what it carries is on the floor where it stands
  if (f.taker) { f.taker = false; letFall(f); }
  f.pips -= dmg;
  splash(f, dir, knock);
  if (f.pips <= 0) {
    f.pips = 0; f.st = 'fall'; f.vz = 3.5; f.vx = dir * 2.3; f.stitched = 0;
    G.kos++; Sfx.play('ko');
    if (knock) thump();
    return;
  }
  const d = FOES[f.kind];
  if (knock) { f.st = 'fall'; f.vz = 3.2; f.vx = dir * 1.8; f.stitched = 0; return; }
  if (d.armour && (f.st === 'wind' || f.st === 'strike')) return;
  if (f.stitched > 0 && f.st === 'hurt') { f.vx = dir * 0.6; return; }
  f.st = 'hurt'; f.t = d.armour ? 8 : 0; f.vx = dir * 1.3;
}

// The bill under a die's arm, if it has one, is on the floor where the die stands.
function letFall(f) {
  if (!f.holds) return;
  drop('bill', f.x, f.y, f.holds);
  f.holds = 0;
}

function bossDown(f, dir) {
  f.hp = 0; f.st = 'dead'; f.t = 0; f.vx = dir * 0.8;
  G.kos++; G.stop = 14;
  if (!CALM) G.shake = 12;
  Sfx.play('slam'); tune(null);
  word('DOOM', f.x, f.y - 84, C.y);
  pool(f.x + dir * 4, f.y, 'escort');
  for (let i = 0; i < 3; i++) drop('bill', f.x + (i - 1) * 16, f.y + rint(-4, 6), 10);
  drop('chicken', f.x - dir * 30, f.y + 8);
  G.queue = [];
  for (const o of G.foes) if (!o.boss && !o.crate && hittable(o)) { o.pips = 0; o.st = 'fall'; o.vz = 3.2; o.vx = sign(o.x - f.x) * 2; }
}

// The call is over. She is not knocked out and nobody counts her: the dice go
// down, the bills are on the floor, and she has a phone to pick up.
function callEnds(f) {
  f.hp = 0; f.st = G.stage === STAGES.length - 1 ? 'file' : 'leave'; f.t = 0; f.bag = true; f.moving = false;
  G.stop = 14;
  Sfx.play('clear'); tune(null);
  for (let i = 0; i < 3; i++) drop('bill', f.x + (i - 1) * 16, f.y + rint(-4, 6), 10);
  drop('chicken', f.x - f.dir * 30, f.y + 8);
  G.queue = []; G.gate = null;
  for (const o of G.foes) if (!o.boss && !o.crate && hittable(o)) { o.pips = 0; o.st = 'fall'; o.vz = 3.2; o.vx = sign(o.x - f.x) * 2; }
}

function damageProp(pr, dir) {
  pr.hp--; pr.flash = 4; G.stop = Math.max(G.stop, 3);
  star(pr.x, pr.y - 12, C.w);
  Sfx.play('crack');
  if (pr.hp <= 0) {
    pr.gone = true;
    word('KRAK', pr.x, pr.y - 30, C.w);
    drop(pr.drop, pr.x + dir * 4, pr.y + 1, pr.drop === 'bill' ? LADDER[rint(1, 2)] : 0);
  }
}

// A hit on the machine. It buys once the wave at the shop is over, with no
// wave locked and none of its dice standing, the price in hand and nothing
// bought yet this run: the price comes off the bills and the stage's heal
// drops at the lead's feet, whatever the lead's health. Any other hit thuds.
function hitMachine(m, dir) {
  m.flash = 4; G.stop = Math.max(G.stop, 3);
  star(m.x - dir * 8, m.y - 20, C.w);
  const quiet = G.wave >= m.after && !G.locked && liveFoes() === 0;
  if (!quiet || G.bought || G.bills < MACHINE.price) { Sfx.play('land'); return; }
  G.bought = true; G.bills -= MACHINE.price; G.spent += MACHINE.price;
  drop('chicken', G.p.x, G.p.y + 1); // a row nearer than the lead, so it is seen landing
  Sfx.play('bill');
}

// ---- the lift, taken or left ---------------------------------------------------
// Standing in the open doors: on their feet with nothing under way, at the
// wall, within the doors' width, on a quiet street.
function inLift(p) {
  const l = G.lift;
  if (!l || l.st !== 'open' || l.t < LIFT.ajar || G.locked || liveFoes() > 0) return false;
  return p.st === 'free' && p.z === 0 && Math.abs(p.x - LIFT.x) <= LIFT.wide && p.y <= FLOOR_TOP + LIFT.deep;
}
// The press that takes it. The lead is in the cab from this step, and nothing is asked of them until it lets them out.
function takeLift(p) {
  const l = G.lift;
  l.st = 'in'; l.t = 0;
  p.st = 'ride'; p.t = 0; p.x = LIFT.x; p.y = FLOOR_TOP; p.dir = 1; p.vx = p.vy = 0; p.combo = 0; p.atk = null; p.walkT = 0;
}
// It lets the lead out past the wave it skipped. That wave never locks and pays
// nothing, and whatever lay in the hall is left in the hall.
function letOut(l, p) {
  l.st = 'out'; l.t = 0;
  G.wave++;
  G.cam = LIFT.out - 112; p.x = LIFT.out;
  G.items = []; G.shots = []; G.fx = [];
  if (G.kev) { G.kev.x = p.x - p.dir * 17; G.kev.y = p.y - 1; }
  Sfx.play('bell');
}
// A step of the lift. `wait`: the wave before it is not over. `due`: it is,
// the hall's bills are down, and the bell has not rung. `open`. `shut`: the
// doors closing behind a lead who walked on. `in`: a lead in the cab, the
// doors closing and the ride. `out`: where it lets out, the doors opening,
// standing open and closing. `gone`: shut for the rest of the stage.
function updLift() {
  const l = G.lift, p = G.p;
  if (!l || l.st === 'gone') return;
  l.t++;
  switch (l.st) {
    case 'wait':
      if (G.wave < LIFT.after) break;
      l.st = 'due'; l.t = 0;
      // lying there, not dropped: a drop keeps to the screen, and these are past its edge
      for (const [x, y] of LIFT.bills) G.items.push({ kind: 'bill', x, y, z: 0, vz: 0, val: LADDER[LIFT.bill], t: 14, gone: false, hall: true });
      break;
    case 'due':
      if (p.x > LIFT.line) l.st = 'gone';
      else if (l.t >= LIFT.bell) { l.st = 'open'; l.t = 0; Sfx.play('bell'); }
      break;
    case 'open':
      if (p.x > LIFT.line) { l.st = 'shut'; l.t = 0; }
      break;
    case 'shut':
      if (l.t >= LIFT.ajar) { l.st = 'gone'; Sfx.play('land'); }
      break;
    case 'in':
      if (l.t === LIFT.board + LIFT.ajar) Sfx.play('land');
      if (l.t >= LIFT.board + LIFT.ajar + LIFT.ride) letOut(l, p);
      break;
    case 'out':
      if (l.t === LIFT.ajar) { p.st = 'free'; G.go = 150; }
      if (l.t >= LIFT.ajar * 2 + LIFT.stay) { l.st = 'gone'; Sfx.play('land'); }
      break;
  }
}

// ---- the cart, sent and rolling ------------------------------------------------
// A blow lands on the cart and sends it one way. A cart at rest, or one the
// blow turns round, starts a new pass: it may hit everybody again. (A wall
// ends a pass too: see the cart's step.) A blow the way it already rolls never
// slows it.
function sendCart(c, way, speed) {
  if (c.v * way <= 0) c.hit = [];
  c.v = way * Math.max(speed, c.v * way);
  c.way = way; c.flash = 4;
  G.stop = Math.max(G.stop, 3);
  star(c.x - way * CART.half, c.y - 14, C.w);
  Sfx.play('crack');
}
// How far the cart will have rolled in `steps`, the floor slowing it all the way.
function cartRolls(c, steps) {
  const v = Math.abs(c.v), t = Math.min(steps, Math.ceil(v / CART.slow));
  return v * t - CART.slow * t * (t - 1) / 2;
}
// A step of the cart. At rest, the wheels' last quarter turn. Rolling: it
// moves, its wheels with it; a wall sends it back at the one dull speed, and
// ends the pass; the floor slows it, but not to rest within `clear` of the
// wall it rolls at; and while it is fast enough it hits whoever is in front of
// it on its row and on the floor, once each a pass. A hit that finds a lead who cannot be hurt
// (mid dash, getting up) is still that lead's one hit of the pass.
function updCart() {
  const c = G.cart;
  if (!c) return;
  if (c.flash > 0) c.flash--;
  if (c.v === 0) {
    if (c.rest < CART.tick * CART.last && ++c.rest % CART.tick === 0) c.turn = (c.turn + c.way + CART_TURNS) % CART_TURNS;
    return;
  }
  const way = c.v > 0 ? 1 : -1, fast = Math.abs(c.v) >= CART.hits, wall = CART.walls[way > 0 ? 1 : 0];
  c.way = way;
  c.x += c.v;
  c.spin += Math.abs(c.v);
  while (c.spin >= CART.roll) { c.spin -= CART.roll; c.turn = (c.turn + way + CART_TURNS) % CART_TURNS; }
  if ((c.x - wall) * way >= 0) { c.x = wall; c.v = -way * CART.off; c.hit = []; Sfx.play('land'); return; }
  let v = Math.abs(c.v) - CART.slow;
  if (v < CART.off && (wall - c.x) * way < CART.clear) v = CART.off;
  if (v < CART.slow / 2) { c.v = 0; c.rest = 0; return; }
  c.v = way * v;
  if (!fast) return;
  for (const f of G.foes) {
    if (f.boss || !hittable(f) || c.hit.includes(f.id)) continue;
    const ahead = (f.x - c.x) * way;
    if (ahead < 0 || ahead > CART.front || Math.abs(f.y - c.y) > CART.row || f.z >= CART.tall) continue;
    c.hit.push(f.id);
    damageFoe(f, CART.pips, false, way);
  }
  // the lead is nobody's die: 0 in the list
  const p = G.p, ahead = (p.x - c.x) * way;
  if (!c.hit.includes(0) && ahead >= 0 && ahead <= CART.front && Math.abs(p.y - c.y) <= CART.row && p.z < CART.tall) {
    c.hit.push(0);
    hurtPlayer(CART.dmg, false, way);
  }
}
// Whether a die on its feet should swing at the cart now. A cart coming at it
// fast enough to hit is swung at with no wait, timed so the swing meets it. A
// cart standing between the die and the lead, or creeping, is swung at as the
// lead is: by a die whose wait is over, while there is room for another swing.
function batsCart(f, d, ready) {
  const c = G.cart, p = G.p;
  if (!c || d.ranged || f.wait || Math.abs(c.y - f.y) > CART.row) return false;
  const gap = Math.abs(c.x - f.x), coming = c.v * (f.x - c.x) > 0;
  if (coming && Math.abs(c.v) >= CART.hits) {
    const then = gap - cartRolls(c, d.wind);
    return then >= CART.front && then <= d.reach + CART.half;
  }
  return ready && attackers() < G.maxAtk && Math.abs(c.v) < CART.hits && gap > 6 && gap <= d.reach + CART.half && (c.x - f.x) * (p.x - c.x) > 0;
}
// The room's keeper, where a stage has its waves: two dice come in at the
// shutter, and once both are put out and the room has stood empty a beat, two
// more, with a chamber for the lead as a wave's end gives one.
function updRoom() {
  const p = G.p;
  if (G.queue.length) { if (--G.spawnT <= 0) { spawnFoe(G.queue.shift(), 0); G.spawnT = ROOM.gap; } return; }
  if (liveFoes() > 0) { G.spawnT = ROOM.beat; return; }
  if (--G.spawnT > 0) return;
  G.queue = parseFoes(ROOM.dice);
  p.chambers = Math.min(CHAMBERS, p.chambers + 1);
}

// Which way a blow goes: the way the lead faces, or behind them for one marked `back`.
function wayOf(p, a) { return a.back ? -p.dir : p.dir; }

// One attack against everything it reaches: in front of the lead, or behind
// for a blow marked `back`. A die the last hit of the combo throws is one that
// bowls, and the elbow that stands in the last hit's place is a last hit.
function strike(p, a) {
  const h = HEROES[p.kind], tall = h.h, way = wayOf(p, a), last = a === h.combo[h.combo.length - 1] || a === h.elbow;
  for (const f of G.foes) {
    if (!hittable(f) || p.hitSet.has(f.id)) continue;
    const half = f.boss ? BOSSES[f.boss].half : (FOES[f.kind].wide || 7);
    const fwd = (f.x - p.x) * way;
    if (fwd < a.x0 - half || fwd > a.x1 + half) continue;
    if (Math.abs(f.y - p.y) > (f.boss ? 13 : 10)) continue;
    if (p.z > (f.boss ? BOSSES[f.boss].tall : 34) || f.z > tall) continue;
    p.hitSet.add(f.id); p.landed = true;
    damageFoe(f, a.dmg, a.knock, way);
    if (last && !f.boss && f.st === 'fall') f.bowl = true;
  }
  for (const pr of G.props) {
    if (pr.gone || p.hitSet.has(pr)) continue;
    const fwd = (pr.x - p.x) * way;
    if (fwd < a.x0 - 9 || fwd > a.x1 + 9 || Math.abs(pr.y - p.y) > 11 || p.z > 22) continue;
    p.hitSet.add(pr); p.landed = true;
    damageProp(pr, way);
  }
  // the machine, where there is one: reached as a breakable is
  const m = G.machine;
  if (m && !p.hitSet.has(m)) {
    const fwd = (m.x - p.x) * way;
    if (fwd >= a.x0 - 9 && fwd <= a.x1 + 9 && Math.abs(m.y - p.y) <= 11 && p.z <= 22) {
      p.hitSet.add(m); p.landed = true;
      hitMachine(m, way);
    }
  }
  // the cart, in the room: reached from behind its middle, on its row, and sent the blow's way
  const c = G.cart;
  if (c && !p.hitSet.has(c)) {
    const fwd = (c.x - p.x) * way;
    if (fwd > 0 && fwd <= a.x1 + CART.half && Math.abs(c.y - p.y) <= 11 && p.z <= 22) {
      p.hitSet.add(c); p.landed = true;
      sendCart(c, way, last ? CART.far : CART.jab);
    }
  }
}

// A thrown die that still bowls looks along its row for the nearest other die
// in its way. What it does to that one is a light blow's work, so the paint,
// the armour of a die mid swing, the thread's hold and a knockout are what
// they are for any other blow.
function bowl(f) {
  const dir = sign(f.vx), half = FOES[f.kind].wide || 7;
  let met = null, near = 0;
  for (const o of G.foes) {
    if (o === f || o.boss || !hittable(o)) continue;
    const fwd = (o.x - f.x) * dir;
    if (fwd < 0 || fwd > half + (FOES[o.kind].wide || 7) || Math.abs(o.y - f.y) > BOWL.row) continue;
    if (!met || fwd < near) { met = o; near = fwd; }
  }
  if (!met) return;
  f.bowl = false;
  damageFoe(met, BOWL.pips, false, dir);
}

// A Tosser's die inside a blow's reach, coming at the lead, is punched back:
// see PUNCHED. The row is a blow's own row for a die on legs, and the little
// die is 4 each way. From here it is one of the lead's shots, and updShots
// lands it as it lands Mr. Kevin's bolt.
function punchBack(p, a) {
  const way = wayOf(p, a); // the blow's own way: behind the lead for the elbow
  for (const s of G.shots) {
    if (s.hero || s.kind !== 'die' || s.vx * way >= 0) continue;
    const fwd = (s.x - p.x) * way;
    if (fwd < a.x0 - 4 || fwd > a.x1 + 4 || Math.abs(s.y - p.y) > 10) continue;
    s.hero = true; s.vx = way * PUNCHED.speed; s.dmg = PUNCHED.pips; s.life = PUNCHED.life;
    p.landed = true;
    G.stop = Math.max(G.stop, 3);
    star(s.x, s.y - s.z, C.w);
    Sfx.play('clack');
  }
}

function hurtPlayer(dmg, knock, dir) {
  const p = G.p;
  if (p.inv > 0 || p.st === 'fall' || p.st === 'down' || p.st === 'getup' || p.st === 'dead' || p.st === 'spec' || p.st === 'win' || p.st === 'ride') return false;
  p.hp = Math.max(0, p.hp - dmg); p.lagT = 40; p.flash = 4;
  G.stop = Math.max(G.stop, 4);
  if (!CALM) G.shake = Math.max(G.shake, knock ? 6 : 3);
  star(p.x, p.y - p.z - 24, C.r);
  word(pickOf(knock ? WORDS.heavy : WORDS.light), p.x - dir * 4, p.y - p.z - 40, C.r);
  Sfx.play('hurt');
  splashLead(p, dir, knock);
  p.combo = 0; p.atk = null;
  if (p.hp <= 0 || knock || p.z > 0) { p.st = 'fall'; p.vz = 3.4; p.vx = dir * 1.6; p.vy = 0; }
  else { p.st = 'hurt'; p.t = 0; p.vx = dir * 0.9; p.inv = Math.max(p.inv, 26); }
  return true;
}

// ---- the lead --------------------------------------------------------------
// The combo's hit `i` starts, or with `back` the elbow that stands in its place:
// that one is thrown from a planted foot, with no step into it.
function startAttack(p, i, back) {
  const h = HEROES[p.kind];
  if (i >= h.combo.length) i = 0;
  p.atk = back ? h.elbow : h.combo[i]; p.combo = i + 1; p.comboT = 44;
  p.st = 'atk'; p.t = 0; p.buf = false; p.landed = false; p.hitSet.clear();
  if (!back) p.x += p.dir * 2;
}
// Whether the combo's hit `i` is the elbow: the lead has one, the hit is the
// last, and the way behind them is the way held (`ax`).
function elbows(p, i, ax) { const h = HEROES[p.kind]; return !!h.elbow && i === h.combo.length - 1 && ax === -p.dir; }

function startSpecial(p) {
  p.chambers--; p.st = 'spec'; p.t = 0; p.inv = Math.max(p.inv, 56); p.hitSet.clear(); p.atk = null;
  p.taps = 0; p.tapT = 0;
  Sfx.play('special');
}

// The dash starts: which way, and how long before the next.
function startDash(p, ax, ay) {
  leaveHead(p);
  if (ax) p.dir = ax;
  p.vx = (ax || (ay ? 0 : p.dir)) * DASH.speed; p.vy = ay * DASH.speed * DASH.across;
  p.st = 'dash'; p.t = 0; p.dashT = DASH.rest; p.inv = Math.max(p.inv, DASH.safe);
  p.combo = 0; p.atk = null; p.walkT = 0;
  Sfx.play('swing');
}

function special(p) {
  const t = p.t;
  if (p.kind === 'ndg') {
    if (t === 14) {
      for (const f of G.foes) {
        if (!hittable(f)) continue;
        if (Math.abs(f.x - p.x) < 70 && Math.abs(f.y - p.y) < 32) damageFoe(f, 3, true, sign(f.x - p.x), true);
      }
      for (const pr of G.props) if (!pr.gone && Math.abs(pr.x - p.x) < 60 && Math.abs(pr.y - p.y) < 30) { pr.hp = 1; damageProp(pr, sign(pr.x - p.x)); }
      const m = G.machine;
      if (m && Math.abs(m.x - p.x) < 60 && Math.abs(m.y - p.y) < 30) hitMachine(m, sign(m.x - p.x));
      const c = G.cart;
      if (c && Math.abs(c.x - p.x) < 60 && Math.abs(c.y - p.y) < 30) sendCart(c, sign(c.x - p.x), CART.far);
      G.fx.push({ kind: 'ring', x: p.x, y: p.y, t: 0 });
      word('KBOOM', p.x, p.y - 56, C.y);
      if (!CALM) G.shake = 10;
      Sfx.play('slam');
    }
    return t >= 42;
  }
  if (p.kind === 'sug') {
    if (t === 8) {
      let n = 0;
      for (const f of G.foes) {
        if (!hittable(f)) continue;
        const fwd = (f.x - p.x) * p.dir;
        if (fwd < 0 || fwd > 170 || Math.abs(f.y - p.y) > 16) continue;
        damageFoe(f, 1, false, p.dir, true);
        // An escort or Clausen the thread holds still a while. One it finished keeps
        // what the finish made of it, and one in the air is let land: like the reel,
        // the thread never stops a leap.
        if (f.boss) { if (f.hp > 0 && f.st !== 'air') { f.reel = 0; f.st = 'hurt'; f.t = -30; f.vx = 0; } continue; }
        if (f.st === 'fall') continue;
        f.x = p.x + p.dir * (28 + n * 9); f.y = p.y + (n % 2 ? 2 : -2); f.st = 'hurt'; f.t = -74; f.vx = 0; f.stitched = 90;
        n++;
      }
      p.hp = Math.min(p.maxHp, p.hp + 12); p.lag = Math.max(p.lag, p.hp);
      word('FWIP', p.x + p.dir * 50, p.y - 44, C.w);
      Sfx.play('thread');
    }
    return t >= 30;
  }
  // Keith Man and Mr. Kevin: the shield goes up, the gun leg fires.
  if (t === 1) {
    G.dome = 40; Sfx.play('dome');
    if (G.kev) G.kev.pointT = 40;
    word('VMM', p.x, p.y - 62, C.w);
    for (const f of G.foes) {
      if (!hittable(f) || f.boss) continue;
      if (Math.abs(f.x - p.x) < 36 && Math.abs(f.y - p.y) < 18) { damageFoe(f, 1, false, sign(f.x - p.x), true); f.x = p.x + sign(f.x - p.x) * 38; }
    }
  }
  if (t === 14) {
    G.shots.push({ kind: 'slug', x: p.x + p.dir * 20, y: p.y, z: 22, vx: p.dir * 5.5, dmg: 3, knock: true, hero: true, pierce: true, life: 60, hit: new Set() });
    word('BLAM', p.x + p.dir * 26, p.y - 46, C.y);
    star(p.x + p.dir * 22, p.y - 22, C.y);
    Sfx.play('shot');
    if (!CALM) G.shake = 5;
  }
  return t >= 36;
}

function updPlayer(p) {
  const h = HEROES[p.kind];
  if (p.inv > 0) p.inv--;
  if (p.flash > 0) p.flash--;
  if (p.lagT > 0) p.lagT--; else if (p.lag > p.hp) p.lag = Math.max(p.hp, p.lag - 2);
  if (p.comboT > 0 && --p.comboT === 0) p.combo = 0;
  if (p.dashT > 0) p.dashT--;
  const ax = (In.held.right ? 1 : 0) - (In.held.left ? 1 : 0), ay = (In.held.down ? 1 : 0) - (In.held.up ? 1 : 0);
  switch (p.st) {
    case 'free': {
      if (In.hit.s && p.chambers > 0) { startSpecial(p); break; }
      if (In.hit.b) {
        p.st = 'jump'; p.vz = 4.6; p.vx = ax * h.speed * 1.1; p.vy = ay * h.speed * 0.5; p.hitSet.clear();
        Sfx.play('jump'); break;
      }
      if (In.hit.d && p.dashT === 0) { startDash(p, ax, ay); break; }
      // in the lift's open doors a press of Hit takes the lift, and is no punch
      if (In.hit.a && inLift(p)) { takeLift(p); break; }
      if (In.hit.a) { const i = p.comboT > 0 && p.landed ? p.combo : 0; startAttack(p, i, elbows(p, i, ax)); break; }
      p.vx = ax * h.speed; p.vy = ay * h.speed * 0.72;
      if (ax) p.dir = ax;
      if (ax || ay) p.walkT++; else p.walkT = 0;
      p.x += p.vx; p.y += p.vy;
      break;
    }
    case 'atk': {
      const a = p.atk; p.t++;
      if (In.hit.a) p.buf = true;
      if (In.hit.s && p.chambers > 0 && p.t >= a.pre) { startSpecial(p); break; }
      // once the swing is spent, a dash gets the lead out of what is left of it
      if (In.hit.d && p.dashT === 0 && p.t >= a.pre + a.act) { startDash(p, ax, ay); break; }
      if (p.t === a.pre) {
        Sfx.play(a.whip ? 'thread' : 'swing');
        if (a.bolt && G.kev) {
          G.kev.pointT = 16;
          G.shots.push({ kind: 'bolt', x: G.kev.x + p.dir * 10, y: p.y, z: 20, vx: p.dir * 4.2, dmg: 1, knock: false, hero: true, pierce: false, life: 34, hit: new Set() });
        }
      }
      if (p.t >= a.pre && p.t < a.pre + a.act) { strike(p, a); punchBack(p, a); }
      if (p.t >= a.pre + a.act && p.buf && p.combo < h.combo.length) {
        // the next hit turns the way held, but for the elbow, which goes that way and leaves him facing as he was
        const i = p.landed ? p.combo : 0, back = elbows(p, i, ax);
        if (ax && !back) p.dir = ax;
        startAttack(p, i, back); break;
      }
      if (p.t >= a.pre + a.act + a.post) { p.st = 'free'; if (p.combo >= h.combo.length) p.combo = 0; }
      break;
    }
    case 'jump': case 'jkick': {
      p.vz -= GRAV; p.z += p.vz;
      p.vx = clamp(p.vx + ax * 0.06, -h.speed * 1.2, h.speed * 1.2);
      p.x += p.vx; p.y += p.vy;
      if (p.st === 'jump' && In.hit.a) { p.st = 'jkick'; if (ax) p.dir = ax; Sfx.play('swing'); }
      if (p.st === 'jkick') strike(p, h.jk);
      if (p.z <= 0) { p.z = 0; p.st = 'land'; p.t = 0; Sfx.play('land'); }
      break;
    }
    case 'dash': {
      const k = p.t < DASH.run ? 1 : DASH.slow;
      p.x += p.vx * k; p.y += p.vy * k;
      if (++p.t >= DASH.run + DASH.skid) p.st = 'free';
      break;
    }
    case 'land': if (++p.t >= 5) p.st = 'free'; break;
    case 'hurt': p.x += p.vx; p.vx *= 0.8; if (++p.t >= 14) p.st = 'free'; break;
    case 'fall': {
      p.vz -= GRAV; p.z += p.vz; p.x += p.vx;
      if (p.z <= 0) {
        p.z = 0; p.t = 0; p.st = p.hp <= 0 ? 'dead' : 'down'; Sfx.play('land');
        if (p.st === 'dead') pool(p.x, p.y, 'lead');
      }
      break;
    }
    case 'down': if (++p.t >= 28) { p.st = 'getup'; p.t = 0; } break;
    case 'getup': if (++p.t >= 12) { p.st = 'free'; p.inv = 70; } break;
    case 'dead': {
      p.t++;
      if (p.t === 54) {
        if (p.kind === 'ndg' && !p.hookUsed) {
          // He gets back up, once a stage.
          p.hookUsed = true; p.hp = Math.round(p.maxHp / 2); p.lag = p.hp; p.st = 'getup'; p.t = 0; p.inv = 110;
          Sfx.play('rise');
        } else if (G.practice || G.stage === PRACTICE) endPractice(); // a practice has no continue: out
        else { G.mode = 'continue'; G.count = 9 * 60 + 59; tune(null); }
      }
      break;
    }
    case 'spec': p.t++; if (special(p)) p.st = 'free'; break;
    case 'win': p.t++; break;
    // in the lift: the lift lets them out (updLift)
    case 'ride': p.t++; break;
  }
  p.y = clamp(p.y, FLOOR_TOP, FLOOR_BOT);
  p.x = clamp(p.x, G.cam + 10, G.cam + W - 10);
  if (G.kev) {
    const k = G.kev;
    k.x += (p.x - p.dir * 17 - k.x) * 0.14; k.y += (p.y - 1 - k.y) * 0.2;
    k.z = 24 + Math.round(Math.sin(G.t / 14) * 2);
    k.dir = p.dir;
    if (k.pointT > 0) k.pointT--;
  }
}

// ---- the dice --------------------------------------------------------------
// The dice with a swing under way, of the few that may at once. The chipped die is not one of them.
function attackers() {
  let n = 0;
  for (const f of G.foes) if (!f.boss && !f.chip && (f.st === 'wind' || f.st === 'strike')) n++;
  return n;
}
function playerOpen() {
  const s = G.p.st;
  return s !== 'dead' && s !== 'down' && s !== 'fall' && s !== 'getup' && s !== 'win' && s !== 'ride';
}

// A coworker is waiting: a die its escort brought that has not yet seen the rush.
function mateWaits() {
  for (const f of G.foes) if (f.wait && !f.gone && f.pips > 0) return true;
  return false;
}
// And one is where the rush will find it: on its feet, between this escort and the lead, on the escort's row.
function mateSet(e) {
  const p = G.p;
  for (const f of G.foes) if (f.wait && hittable(f) && (f.x - e.x) * (p.x - f.x) > 0 && Math.abs(f.y - e.y) <= 11) return true;
  return false;
}
// The coworker's wait: halfway between its escort and the lead, on the escort's row, facing the lead.
function waitBetween(f, d) {
  const e = G.boss, p = G.p, keep = BOSSES[e.boss].mate.keep;
  f.dir = p.x >= f.x ? 1 : -1;
  const mx = clamp((e.x + p.x) / 2, G.cam + 8, G.cam + W - 8) - f.x, my = e.y - f.y;
  let moved = false;
  if (Math.abs(mx) > 1.5) { f.x += sign(mx) * d.speed; moved = true; }
  if (Math.abs(my) > 0.5) { f.y += clamp(my, -keep, keep); moved = true; }
  if (moved) f.walkT++;
  f.moving = moved;
}

// The chipped die on its feet: see CHIP. Left behind once the screen has moved
// on; otherwise back to its place if a blow moved it, facing the lead, and a
// throw of its two begun at a lead on its row, a throw away.
function chipStands(f, d) {
  const p = G.p;
  if (f.x < G.cam - CHIP.gone) { f.gone = true; return; }
  if (f.cool > 0) f.cool--;
  const dx = p.x - f.x, mx = CHIP.x - f.x, my = CHIP.y - f.y, adx = Math.abs(dx);
  f.dir = dx >= 0 ? 1 : -1;
  let moved = false;
  if (Math.abs(mx) > 1.5) { f.x += sign(mx) * d.speed; moved = true; }
  if (Math.abs(my) > 1.5) { f.y += sign(my) * d.speed * 0.7; moved = true; }
  if (moved) f.walkT++;
  f.moving = moved;
  const onScreen = f.x > G.cam + 6 && f.x < G.cam + W - 6;
  if (f.cool <= 0 && playerOpen() && onScreen && Math.abs(p.y - f.y) < 6 && adx > 56 && adx < 150) { f.st = 'wind'; f.t = 0; f.shot = 0; }
}
// A step after one of its two dice has left its hand. After the first: the
// arm out and the hand empty, then the reach behind its back. After the
// second: a Tosser's own recovery, and its wait.
function chipThrew(f, d) {
  if (f.shot === 0) { if (f.t >= d.act + CHIP.empty) { f.st = 'wind'; f.t = 0; f.shot = 1; } }
  else if (f.t >= d.act + d.post) { f.st = 'walk'; f.cool = CHIP.cool; f.shot = 0; }
}
// It has come to rest, put out, and pays: the first test pickup always, and
// the second beside it when its own second die is what put it down. Once.
// A drop is kept on the screen, and the second lies on the side of the first
// that the die faced, so the two are two to the eye where it fell past the edge.
function chipPays(f) {
  G.chipPaid = true;
  const x = clamp(f.x, G.cam + 12, G.cam + W - 12);
  drop('bill', x, f.y, LADDER[CHIP.falls]);
  if (f.returned) drop('bill', x + f.dir * 14, f.y + 4, LADDER[CHIP.returned]);
}

// The taker on its feet, with business of its own: a bill under its arm, or
// one lying on the floor. With one under its arm it makes for the nearer edge
// of the screen along its row, and past the edge it is gone. Otherwise it
// walks to the nearest bill that lies there and takes it. Says whether it had
// any: with no bill anywhere, no, and the step is a Roller's.
function takerWalks(f, d) {
  let tx = 0, ty = f.y, speed = d.speed;
  if (f.holds) {
    tx = f.x < G.cam + W / 2 ? G.cam - TAKER.off - 2 : G.cam + W + TAKER.off + 2;
    speed = TAKER.run;
  } else {
    let it = null, best = 0;
    for (const o of G.items) {
      if (o.kind !== 'bill' || o.gone || o.z > 0) continue;
      const far = Math.abs(o.x - f.x) + Math.abs(o.y - f.y);
      if (!it || far < best) { it = o; best = far; }
    }
    if (!it) return false;
    tx = it.x; ty = it.y;
    if (Math.abs(tx - f.x) <= TAKER.near[0] && Math.abs(ty - f.y) <= TAKER.near[1]) {
      it.gone = true; f.holds = it.val; f.moving = false;
      Sfx.play('select');
      return true;
    }
  }
  const mx = tx - f.x, my = ty - f.y;
  let moved = false;
  if (Math.abs(mx) > 1.5) { f.x += sign(mx) * speed; f.dir = sign(mx); moved = true; }
  if (Math.abs(my) > 1.5) { f.y += sign(my) * speed * 0.7; moved = true; }
  if (moved) f.walkT++;
  f.moving = moved;
  if (f.holds && (f.x < G.cam - TAKER.off || f.x > G.cam + W + TAKER.off)) f.gone = true;
  return true;
}

function updFoe(f) {
  if (f.boss) { updBoss(f); return; }
  const d = FOES[f.kind], p = G.p;
  if (f.flash > 0) f.flash--;
  if (f.stitched > 0) f.stitched--;
  switch (f.st) {
    case 'walk': {
      if (f.chip) { chipStands(f, d); break; }
      if (f.crate) { crateWalks(f, d); break; }
      if (f.wait && G.boss && G.boss.st !== 'dead') { waitBetween(f, d); break; }
      if (f.cool > 0) f.cool--;
      // the taker, while a bill lies on the floor or under its arm, has no eyes for the lead
      if (f.taker && takerWalks(f, d)) break;
      const dx = p.x - f.x, dy = p.y - f.y;
      if (Math.abs(dx) > 22) f.side = dx > 0 ? -1 : 1;
      f.dir = dx >= 0 ? 1 : -1;
      const ready = f.cool <= 0 && playerOpen();
      let tx, ty;
      if (d.ranged) { tx = p.x + f.side * 92; ty = p.y; }
      else if (ready) { tx = p.x + f.side * (d.reach - 6); ty = p.y; }
      else { tx = p.x + f.side * (50 + (f.id % 3) * 15); ty = p.y + f.oy; }
      tx = clamp(tx, G.cam + 8, G.cam + W - 8);
      ty = clamp(ty, FLOOR_TOP + 1, FLOOR_BOT - 1);
      const mx = tx - f.x, my = ty - f.y;
      let moved = false;
      if (Math.abs(mx) > 1.5) { f.x += sign(mx) * d.speed; moved = true; }
      if (Math.abs(my) > 1.5) { f.y += sign(my) * d.speed * 0.7; moved = true; }
      if (moved) f.walkT++;
      f.moving = moved;
      const onScreen = f.x > G.cam + 6 && f.x < G.cam + W - 6;
      if (ready && onScreen && attackers() < G.maxAtk && Math.abs(dy) < 6) {
        const adx = Math.abs(dx);
        if (d.ranged ? (adx > 56 && adx < 150) : (adx <= d.reach + 1 && adx > 6)) { f.st = 'wind'; f.t = 0; }
      }
      // in the room, the cart: a die that swings at it turns to it
      if (f.st === 'walk' && onScreen && batsCart(f, d, ready)) { f.st = 'wind'; f.t = 0; f.dir = G.cart.x >= f.x ? 1 : -1; }
      break;
    }
    case 'wind': {
      // the chipped die's second wind is its reach behind its back, and each of its two dice has its own speed.
      // A die it throws says which of the two it is (`chip`), and any other Tosser's says neither
      const second = f.chip && f.shot === 1;
      if (++f.t >= (second ? CHIP.back : d.wind)) {
        f.st = 'strike'; f.t = 0; f.hitP = false; f.hitC = false; Sfx.play('swing');
        if (d.ranged) G.shots.push({ kind: 'die', x: f.x + f.dir * 10, y: f.y, z: 20, vx: f.dir * (f.chip ? (second ? CHIP.slow : CHIP.fast) : 2.3), dmg: d.dmg, knock: false, hero: false, life: 130, hit: new Set(), chip: f.chip ? f.shot + 1 : 0 });
      }
      break;
    }
    case 'strike': {
      f.t++;
      if (f.chip) { chipThrew(f, d); break; }
      if (!d.ranged && !f.hitP && f.t <= d.act) {
        const fwd = (p.x - f.x) * f.dir;
        if (fwd >= -2 && fwd <= d.reach + 6 && Math.abs(p.y - f.y) <= 9 && p.z < 26) {
          if (hurtPlayer(d.dmg, d.knock, f.dir)) f.hitP = true;
        }
      }
      // the cart, where its near end is in the swing: sent back the die's way, once a swing
      const c = G.cart;
      if (c && !d.ranged && !f.hitC && f.t <= d.act) {
        const fwd = (c.x - f.x) * f.dir;
        if (fwd > 0 && fwd <= d.reach + 6 + CART.half && Math.abs(c.y - f.y) <= CART.row) { f.hitC = true; sendCart(c, f.dir, d.knock ? CART.far : CART.back); }
      }
      if (f.t >= d.act + d.post) { f.st = 'walk'; f.cool = rint(d.cool[0], d.cool[1]); f.oy = rint(-22, 22); if (d.flips) f.side = -f.side; }
      break;
    }
    case 'hurt': f.x += f.vx; f.vx *= 0.8; if (++f.t >= 16) { f.st = 'walk'; f.cool = Math.max(f.cool, 24); } break;
    // the Roller whose crate has just been broken stands there a while: see CRATE
    case 'stand': f.moving = false; if (++f.t >= CRATE.stood) { f.st = 'walk'; f.t = 0; } break;
    case 'fall': {
      f.vz -= GRAV; f.z += f.vz; f.x += f.vx;
      if (f.bowl) bowl(f);
      if (f.z <= 0) {
        f.z = 0; f.t = 0; f.bowl = false; Sfx.play('land');
        if (f.pips <= 0) {
          f.st = 'ko'; pool(f.x, f.y, f.kind);
          letFall(f);
          if (f.chip) chipPays(f); else drop('bill', f.x, f.y, LADDER[d.bill]);
          if (f.kind === 'boxcar') drop('chicken', f.x - f.dir * 14, f.y + 4);
          roundTakes(f);
        } else f.st = 'down';
      }
      break;
    }
    case 'down': if (++f.t >= 34) { f.st = 'getup'; f.t = 0; } break;
    case 'getup': if (++f.t >= 12) { f.st = 'walk'; f.cool = 30; } break;
    case 'ko': if (++f.t >= 48) f.gone = true; break;
  }
  f.y = clamp(f.y, FLOOR_TOP, FLOOR_BOT);
}

// Clausen. See BOSSES for the whole of her.
function updClausen(f) {
  const b = BOSSES.clausen, p = G.p, gt = b.gate;
  if (f.flash > 0) f.flash--;
  if (f.stepT > 0) f.stepT--;
  const going = f.st === 'file' || f.st === 'leave';
  // the dice that fight for her: more whenever she is down to one
  if (!going && ++f.callT >= b.more) { f.callT = 0; if (liveFoes() + G.queue.length < 2) G.queue.push(...parseFoes(b.hands)); }
  // the gate: a rim while it sets, then the floor is gone for a while
  let gate = G.gate;
  if (gate && !gate.on && f.st !== 'mark') { G.gate = null; gate = null; }
  if (gate && gate.on && !gate.stay) {
    if (!gate.hit && p.z < 6 && Math.abs(p.x - gate.x) <= gt.rx && Math.abs(p.y - gate.y) <= gt.ry) {
      if (hurtPlayer(gt.dmg, true, sign(p.x - gate.x))) gate.hit = true;
    }
    if (++gate.t >= gt.open) { G.gate = null; f.bag = true; f.cool = rint(80, 140); }
  }
  if (!f.spk && f.hp <= f.maxHp / 2 && f.st === 'walk') { f.st = 'speaker'; f.t = 0; f.moving = false; }
  switch (f.st) {
    case 'walk': {
      if (Math.abs(f.tx - f.x) + Math.abs(f.ty - f.y) < 3 || --f.paceT <= 0) {
        f.tx = G.cam + rint(40, W - 40); f.ty = rint(FLOOR_TOP + 8, FLOOR_BOT - 8); f.paceT = rint(120, 240);
      }
      const sp = f.spk ? b.speed * 1.4 : b.speed, dx = f.tx - f.x, dy = f.ty - f.y;
      f.moving = Math.abs(dx) > 1 || Math.abs(dy) > 1;
      if (Math.abs(dx) > 1) { f.x += sign(dx) * sp; f.dir = sign(dx); }
      if (Math.abs(dy) > 1) f.y += sign(dy) * sp * 0.7;
      // a swing that would reach her finds she has stepped to another row, and then she cannot for a while
      const fwd = p.st === 'atk' ? (f.x - p.x) * wayOf(p, p.atk) : 0;
      if (f.stepT <= 0 && p.st === 'atk' && p.t <= 1 && fwd > 0 && fwd < 44 && Math.abs(p.y - f.y) <= 13) {
        f.st = 'step'; f.t = 0; f.stepT = b.step.cool;
        f.vy = (f.y - FLOOR_TOP > FLOOR_BOT - f.y ? -1 : 1) * b.step.far / b.step.t;
        Sfx.play('swing');
      } else if (f.spk && !G.gate) {
        if (f.cool > 0) f.cool--;
        else if (playerOpen()) { f.st = 'mark'; f.t = 0; f.moving = false; f.gx = p.x; f.gy = p.y; Sfx.play('warn'); }
      }
      break;
    }
    case 'step':
      f.y += f.vy;
      if (++f.t >= b.step.t) { f.st = 'walk'; f.ty = f.y; }
      break;
    // the phone goes down on the floor, on speaker
    case 'speaker':
      if (++f.t === 20 && !G.phone) { G.phone = { x: f.x + f.dir * 12, y: f.y + 2 }; Sfx.play('select'); }
      if (f.t >= 40) { f.spk = true; f.st = 'walk'; f.cool = 50; }
      break;
    // her fingers go down the mark. The gate follows the lead, then sets where it will open.
    case 'mark':
      f.dir = p.x >= f.x ? 1 : -1; f.t++;
      if (f.t < gt.wind - gt.set) { f.gx = p.x; f.gy = p.y; }
      else if (f.t === gt.wind - gt.set) G.gate = { x: f.gx, y: f.gy, t: 0, on: false, hit: false, stay: false };
      if (f.t >= gt.wind) {
        if (G.gate) G.gate.on = true;
        f.st = 'walk'; f.bag = false; f.n++;
        if (!CALM) G.shake = Math.max(G.shake, 5);
        Sfx.play('slam');
      }
      break;
    case 'hurt':
      f.moving = false; f.x = clamp(f.x + f.vx, G.cam + 20, G.cam + W - 20); f.vx *= 0.85;
      if (++f.t >= 20) f.st = 'walk';
      break;
    // the crater: the mark once more, the case goes down, and the delivery is filed
    case 'file':
      if (++f.t === 36) {
        G.gate = { x: clamp(f.x + f.dir * 22, G.cam + 40, G.cam + W - 40), y: f.y, t: 0, on: true, hit: true, stay: true };
        f.bag = false;
        G.fx.push({ kind: 'note', str: 'Filed', x: G.gate.x, y: f.y - 72, t: 0, col: C.w });
        if (!CALM) G.shake = 12;
        Sfx.play('slam');
      }
      if (f.t >= 80) { f.st = 'leave'; f.t = 0; }
      break;
    // to the phone, up with it, and off the way she was going
    case 'leave': {
      const ph = G.phone;
      if (ph && Math.abs(ph.x - f.x) + Math.abs(ph.y - f.y) > 3) {
        const dx = ph.x - f.x, dy = ph.y - f.y;
        if (Math.abs(dx) > 1) { f.x += sign(dx) * Math.min(1.4, Math.abs(dx)); f.dir = sign(dx); }
        if (Math.abs(dy) > 1) f.y += sign(dy) * Math.min(1, Math.abs(dy));
        f.moving = true;
      } else if (ph) {
        f.moving = false;
        if (++f.t >= 18) { G.phone = null; Sfx.play('select'); }
      } else {
        f.dir = 1; f.x += 1.3; f.moving = true;
        if (f.x > G.cam + W + 30) { f.st = 'dead'; f.gone = true; }
      }
      break;
    }
  }
  f.x = clamp(f.x, G.cam - 40, G.cam + W + 60);
  f.y = clamp(f.y, FLOOR_TOP, FLOOR_BOT);
}

function updBoss(f) {
  if (f.boss === 'clausen') { updClausen(f); return; }
  const b = BOSSES[f.boss], p = G.p;
  if (f.flash > 0) f.flash--;
  const rage = f.hp <= f.maxHp / 2;
  if (rage && !f.adds) {
    f.adds = true;
    G.queue.push(...parseFoes(b.adds));
  }
  switch (f.st) {
    case 'walk': {
      if (f.cool > 0) f.cool--;
      const dx = p.x - f.x, dy = p.y - f.y, adx = Math.abs(dx);
      f.dir = dx >= 0 ? 1 : -1;
      const sp = b.speed * (rage ? 1.35 : 1);
      const want = b.reach - 14;
      if (adx > want) f.x += sign(dx) * sp; else if (adx < b.near + 12) f.x -= sign(dx) * sp * 0.6;
      if (Math.abs(dy) > 2) f.y += sign(dy) * sp * 0.7;
      f.x = clamp(f.x, G.cam + 20, G.cam + W - 20);
      // with its coworker stood in the row, the escort rushes, and does not wait to
      const set = !!b.mate && mateSet(f);
      if ((f.cool <= 0 || set) && playerOpen()) {
        if (f.boss === 'first' && (f.n % 3 === 2 || adx > 120)) { f.st = 'crouch'; f.t = 0; Sfx.play('warn'); }
        else if (b.rush && (f.n % 3 === 2 || adx > 110 || set)) { f.st = 'rear'; f.t = 0; Sfx.play('warn'); }
        else if (b.spin && f.n % 2 === 1 && adx <= b.spin.reach && Math.abs(dy) < 14) { f.st = 'coil'; f.t = 0; Sfx.play('warn'); }
        else if (adx <= b.reach && Math.abs(dy) < 10) { f.st = 'wind'; f.t = 0; Sfx.play('warn'); }
      }
      break;
    }
    case 'wind': if (++f.t >= (rage ? b.wind - 8 : b.wind)) { f.st = 'hit'; f.t = 0; f.hitP = false; Sfx.play('swing'); } break;
    case 'hit': {
      f.t++;
      if (!f.hitP && f.t <= b.act) {
        const fwd = (p.x - f.x) * f.dir;
        if (fwd >= b.near && fwd <= b.reach + 8 && Math.abs(p.y - f.y) <= 13 && p.z < 40) {
          if (hurtPlayer(b.dmg, true, f.dir)) f.hitP = true;
        }
      }
      if (f.t >= b.act + b.post) { f.st = 'walk'; f.cool = rint(40, 90); f.n++; }
      break;
    }
    // The slab's second move: it leaves the floor and comes down where the lead stands.
    case 'crouch': if (++f.t >= 34) { f.st = 'air'; f.t = 0; f.vz = 6.2; f.tx = p.x; f.ty = p.y; } break;
    case 'air': {
      f.t++; f.vz -= GRAV; f.z += f.vz;
      if (f.vz > 0) { f.tx = p.x; f.ty = p.y; }
      f.x += clamp(f.tx - f.x, -2.2, 2.2); f.y += clamp(f.ty - f.y, -1.2, 1.2);
      f.y = clamp(f.y, FLOOR_TOP, FLOOR_BOT);
      if (f.z <= 0) {
        f.z = 0; f.st = 'hit'; f.t = b.act; f.hitP = true; f.n++;
        G.fx.push({ kind: 'ring', x: f.x, y: f.y, t: 0 });
        word('DOOM', f.x, f.y - 92, C.r);
        if (!CALM) G.shake = 12;
        Sfx.play('slam');
        if (p.z < 5 && Math.abs(p.x - f.x) < 84 && Math.abs(p.y - f.y) < 30) hurtPlayer(14, true, sign(p.x - f.x));
      }
      break;
    }
    // The second escort's other move: it draws back, finds the lead's row, and
    // runs the length of it. Leave the row or jump it; it is open where it stops.
    // A die it runs through is put out, whoever sent it: it falls the way of the
    // rush with no pips left, and counts as any knockout does.
    case 'rear': {
      const dy = p.y - f.y;
      if (Math.abs(dy) > 1) f.y += sign(dy) * 0.8;
      f.dir = p.x >= f.x ? 1 : -1;
      if (++f.t >= (rage ? b.rush.wind - 8 : b.rush.wind)) { f.st = 'rush'; f.t = 0; f.hitP = false; f.from = f.x; Sfx.play('swing'); }
      break;
    }
    case 'rush': {
      f.t++; f.x += f.dir * b.rush.speed;
      for (const o of G.foes) {
        if (o.boss || !hittable(o) || Math.abs(o.x - f.x) >= b.half + 10 || Math.abs(o.y - f.y) > 11) continue;
        damageFoe(o, o.pips, true, f.dir, true);
      }
      if (!f.hitP && Math.abs(p.x - f.x) < b.half + 10 && Math.abs(p.y - f.y) <= 11 && p.z < 24) {
        if (hurtPlayer(b.rush.dmg, true, f.dir)) f.hitP = true;
      }
      const edge = f.x <= G.cam + 20 || f.x >= G.cam + W - 20;
      if (edge || Math.abs(f.x - f.from) >= b.rush.far) {
        f.x = clamp(f.x, G.cam + 20, G.cam + W - 20);
        f.st = 'hit'; f.t = b.act; f.hitP = true;
        // the first rush is over: a coworker still standing is a die like any other from here
        for (const o of G.foes) o.wait = false;
        if (edge) { if (!CALM) G.shake = Math.max(G.shake, 6); Sfx.play('slam'); }
      }
      break;
    }
    // The first escort's other move: the crosspiece goes all the way round, and
    // the ground on both sides of it is the wrong place to stand. Jump it or back off.
    case 'coil': if (++f.t >= (rage ? b.spin.wind - 8 : b.spin.wind)) { f.st = 'spin'; f.t = 0; f.hitP = false; Sfx.play('swing'); } break;
    case 'spin': {
      f.t++;
      if (f.t % 7 === 0) { f.dir = -f.dir; Sfx.play('swing'); }
      if (!f.hitP && Math.abs(p.x - f.x) <= b.spin.reach && Math.abs(p.y - f.y) <= 14 && p.z < 30) {
        if (hurtPlayer(b.spin.dmg, true, sign(p.x - f.x))) f.hitP = true;
      }
      if (f.t >= b.spin.turns) { f.dir = p.x >= f.x ? 1 : -1; f.st = 'hit'; f.t = b.act; f.hitP = true; }
      break;
    }
    case 'hurt': f.x += f.vx; f.vx *= 0.85; if (++f.t >= 26) { f.st = 'walk'; f.cool = Math.max(f.cool, 20); } break;
    // one put down in the air comes down the way the leap would have
    case 'dead':
      f.t++; f.x += f.vx; f.vx *= 0.9;
      if (f.z > 0) { f.vz -= GRAV; f.z += f.vz; if (f.z <= 0) { f.z = 0; f.vz = 0; } }
      break;
  }
  f.y = clamp(f.y, FLOOR_TOP, FLOOR_BOT);
}

// ---- shots, pickups --------------------------------------------------------
function updShots() {
  const p = G.p;
  for (const s of G.shots) {
    s.x += s.vx; s.life--;
    if (s.life <= 0 || s.x < G.cam - 30 || s.x > G.cam + W + 30) { s.gone = true; continue; }
    if (s.hero) {
      for (const f of G.foes) {
        if (!hittable(f) || s.hit.has(f.id)) continue;
        const half = f.boss ? BOSSES[f.boss].half : 8;
        if (Math.abs(f.x - s.x) > half + 4 || Math.abs(f.y - s.y) > 11) continue;
        s.hit.add(f.id);
        damageFoe(f, s.dmg, s.knock, sign(s.vx), true);
        // the chipped die's own second die, punched back, is what put it down
        if (f.chip && s.chip === 2 && f.pips <= 0) f.returned = true;
        if (!s.pierce) { s.gone = true; break; }
      }
      if (!s.gone) for (const pr of G.props) {
        if (pr.gone || s.hit.has(pr)) continue;
        if (Math.abs(pr.x - s.x) < 12 && Math.abs(pr.y - s.y) < 11) { s.hit.add(pr); pr.hp = 1; damageProp(pr, sign(s.vx)); if (!s.pierce) { s.gone = true; break; } }
      }
      const m = G.machine;
      if (!s.gone && m && !s.hit.has(m) && Math.abs(m.x - s.x) < 12 && Math.abs(m.y - s.y) < 11) { s.hit.add(m); hitMachine(m, sign(s.vx)); if (!s.pierce) s.gone = true; }
      // the cart: a shot that knocks sends it as a combo's last hit does, and any other as a light blow
      const c = G.cart;
      if (!s.gone && c && !s.hit.has(c) && Math.abs(c.x - s.x) < CART.half && Math.abs(c.y - s.y) < 11) { s.hit.add(c); sendCart(c, sign(s.vx), s.knock ? CART.far : CART.jab); if (!s.pierce) s.gone = true; }
    } else if (Math.abs(p.x - s.x) < 8 && Math.abs(p.y - s.y) < 8 && p.z < 16) {
      if (hurtPlayer(s.dmg, false, sign(s.vx))) s.gone = true;
    }
  }
  G.shots = G.shots.filter((s) => !s.gone);
}

function updItems() {
  const p = G.p;
  for (const it of G.items) {
    // one the taker has just folded under its arm is nobody else's
    if (it.gone) continue;
    it.t++;
    if (it.z > 0 || it.vz > 0) { it.vz -= GRAV; it.z += it.vz; if (it.z <= 0) { it.z = 0; it.vz = 0; } }
    if (it.t < 14 || p.z > 4 || p.st === 'dead' || p.st === 'fall' || p.st === 'down') continue;
    if (Math.abs(it.x - p.x) < 13 && Math.abs(it.y - p.y) < 9) {
      it.gone = true;
      if (it.kind === 'chicken') {
        p.hp = Math.min(p.maxHp, p.hp + 45); p.lag = Math.max(p.lag, p.hp);
        G.fx.push({ kind: 'plus', str: '+', x: p.x, y: p.y - 48, t: 0, col: C.w });
        Sfx.play('chicken');
      } else if (it.kind === 'bill') {
        G.bills += it.val;
        G.fx.push({ kind: 'plus', str: '$' + it.val, x: p.x, y: p.y - 48, t: 0, col: C.gr });
        Sfx.play('bill');
      } else {
        p.chambers = Math.min(CHAMBERS, p.chambers + 1);
        G.fx.push({ kind: 'plus', str: '+1', x: p.x, y: p.y - 48, t: 0, col: C.y });
        Sfx.play('shell');
      }
    }
  }
  G.items = G.items.filter((it) => !it.gone);
}

// ---- the round, counted and paid ---------------------------------------------
// A die has come to rest, put out. In a round, a face of the three either is
// the next one wanted or ends the round; any other die is nothing to it. The
// third in order starts the payout where it lies.
function roundTakes(f) {
  if (G.round < 0) return;
  const i = ROUND.faces.indexOf(f.face);
  if (i < 0) return;
  if (i !== G.round) { G.round = -1; return; }
  if (++G.round < ROUND.faces.length) return;
  G.round = -1;
  G.payout = { x: clamp(f.x, G.cam + 20, G.cam + W - 20), y: f.y, dir: f.dir, t: 0 };
}

// The payout: a face a beat, then the sound and the bill, on the side of the
// die its plate is not, then the faces held and gone.
function updRound() {
  const o = G.payout;
  if (!o) return;
  o.t++;
  if (o.t === ROUND.beat * ROUND.faces.length) { Sfx.play('chicken'); drop('bill', o.x + o.dir * 14, o.y + 4, LADDER[ROUND.bill]); }
  if (o.t >= ROUND.beat * ROUND.faces.length + ROUND.hold) G.payout = null;
}

// ---- waves -----------------------------------------------------------------
// The dice that hold a wave: every one still to be put out, but the chipped die, which holds none.
function liveFoes() {
  let n = 0;
  for (const f of G.foes) if (!f.gone && !f.boss && !f.chip && !f.crate && f.st !== 'ko') n++;
  return n;
}

function updWaves() {
  const st = STAGES[G.stage], p = G.p;
  if (G.wave >= G.waves.length) {
    // the stage is done once the lead is on their feet to see it
    if (playerOpen() && p.z === 0) { G.mode = 'clear'; G.clearT = 0; tune(null); Sfx.play('clear'); stageCleared(); }
    return;
  }
  const wave = G.waves[G.wave];
  if (!G.locked) {
    const maxCam = wave ? wave.lock : st.len - W;
    const want = clamp(p.x - 112, G.cam, maxCam);
    G.cam += clamp(want - G.cam, 0, 2.4);
    if (wave && G.cam >= wave.lock - 0.5) {
      G.cam = wave.lock; G.locked = true; G.go = 0;
      G.queue = parseFoes(wave.foes); G.spawnT = 10;
      G.round = wave.round ? 0 : -1;
      // the taker's dollar lies there as its wave opens
      for (const q of G.queue) if (q.taker) layBill(q);
      if (wave.boss) {
        spawnBoss(MEETS[G.lead][wave.boss]);
        if (BOSSES[G.boss.boss].mate) spawnMate(G.boss);
      }
    }
    return;
  }
  // while a coworker waits for the rush, the wave's other dice wait for the coworker
  if (G.queue.length && liveFoes() < G.maxOn && !mateWaits() && --G.spawnT <= 0) {
    spawnFoe(G.queue.shift(), 0); G.spawnT = 46;
  }
  const bossLeft = G.boss && G.boss.st !== 'dead';
  if (!G.queue.length && liveFoes() === 0 && !bossLeft) {
    G.locked = false; G.wave++;
    p.chambers = Math.min(CHAMBERS, p.chambers + 1);
    // the wave's dice in the air go with the wave; the chipped die's are its own
    G.shots = G.shots.filter((s) => s.hero || s.chip);
    if (G.wave < G.waves.length) { G.go = 150; Sfx.play('go'); }
  }
}

// ---- the talk ----------------------------------------------------------------
// One exchange in a run, and only with Keith Man and Mr. Kevin as the lead. On
// Jersey Avenue's longest walk, past the shut shop, Mr. Kevin asks, and Keith
// Man answers after a beat. A lead who has the next wave locked before the beat
// is out is answered when that wave's last die is on the floor. It is a look
// and nothing else: the lines are marks over two heads, no rule reads them,
// and they throw no dice.
const TALK = {
  stage: 2, wave: 2, mark: 640,   // Jersey Avenue, the walk up to its third lock, and where the lead is when he asks: the shop's door
  ask: ['You still want anything', 'from the store?'], answer: ['Coffee.'],
  held: [150, 110],               // how many steps each line is on
  beat: 195,                      // from the question to the answer, on a quiet street
};
// A line somebody says: over the lead or over Mr. Kevin, for so many steps.
function said(over, lines, hold) { G.fx.push({ kind: 'said', over, lines, t: 0, hold }); }

function updTalk() {
  if (!G.kev || !playerOpen()) return;
  if (!G.asked) {
    if (G.stage !== TALK.stage || G.wave !== TALK.wave || G.locked || G.p.x < TALK.mark) return;
    G.asked = true; G.owed = { t: 0, cut: false };
    said('kev', TALK.ask, TALK.held[0]);
    return;
  }
  const o = G.owed;
  if (!o) return;
  // a wave that locks first keeps the answer until its last die is on the floor
  if (G.locked) { o.cut = true; return; }
  if (!o.cut && ++o.t < TALK.beat) return;
  G.owed = null;
  said('lead', TALK.answer, TALK.held[1]);
}

function updFx() {
  for (const f of G.fx) {
    f.t++;
    // a note said over an escort goes where she goes. A line of the exchange is
    // a `said`, whose `over` is a name, and the drawing places that one
    if (f.over && f.kind === 'note') [f.x, f.y] = saidOver(f.over, f.str);
  }
  G.fx = G.fx.filter((f) => f.t < (f.hold || (f.kind === 'ring' ? 18 : f.kind === 'star' ? 7 : f.kind === 'plus' ? 30 : f.kind === 'note' ? 110 : 16)));
}

function updPlay() {
  G.frames++;
  // the open slot's clock: the street's steps, a run's or a practice's, and no other
  if (G.slot && !G.demo) { G.slot.played++; G.slot.dirty = true; }
  // a step of the street at Normal ends the run's claim to a Turbo clear (RUN)
  if (!claims()) G.turbo = false;
  drum(G.p);
  if (G.stop > 0) { G.stop--; return; }
  if (G.shake > 0) G.shake--;
  if (G.dome > 0) G.dome--;
  if (G.go > 0) G.go--;
  updRound();
  if (G.echoT > 0 && --G.echoT === 0) Sfx.play('echo');
  updPlayer(G.p);
  for (const f of G.foes) updFoe(f);
  // dice do not stand inside one another, but for the chipped die, which keeps its place and moves nobody,
  // and the die under a crate, which nobody steps round
  for (let i = 0; i < G.foes.length; i++) for (let j = i + 1; j < G.foes.length; j++) {
    const a = G.foes[i], b = G.foes[j];
    if (a.st !== 'walk' || b.st !== 'walk' || a.boss || b.boss || a.chip || b.chip || a.crate || b.crate) continue;
    if (Math.abs(a.x - b.x) < 12 && Math.abs(a.y - b.y) < 6) { const s = a.y <= b.y ? -1 : 1; a.y += s * 0.5; b.y -= s * 0.5; }
  }
  G.foes = G.foes.filter((f) => !f.gone);
  // nobody stands inside an escort
  const b = G.boss, p = G.p;
  if (b && b.st !== 'dead' && b.st !== 'air' && b.st !== 'rush' && b.st !== 'step' && b.st !== 'leave' && p.z < 30 && p.st !== 'fall') {
    const half = BOSSES[b.boss].half + 6, dx = p.x - b.x;
    if (Math.abs(dx) < half && Math.abs(p.y - b.y) < 8) p.x = clamp(b.x + (dx >= 0 ? half : -half), G.cam + 10, G.cam + W - 10);
  }
  for (const pr of G.props) if (pr.flash > 0) pr.flash--;
  if (G.machine && G.machine.flash > 0) G.machine.flash--;
  updCart();
  updShots(); updItems(); updWind(); updFx(); updPaint(); updTread(); updHead();
  // the room has a keeper where a stage has its waves
  if (G.mode === 'play') { if (G.stage === PRACTICE) updRoom(); else updWaves(); }
  updLift();
  updTalk();
}

// ---- the settings, out and in ------------------------------------------------
// The one record that outlives a visit. Nothing of a run is in it.
function settingsOut() { return { sound: !Sfx.muted, speed: G.speed, buttons: G.buttons, gore: G.gore }; }
function settingsIn(o) {
  if (!o || typeof o !== 'object') return;
  if (typeof o.sound === 'boolean') Sfx.setMuted(!o.sound);
  if (Number.isInteger(o.speed) && o.speed >= 0 && o.speed < RATES.length) G.speed = o.speed;
  if (Number.isInteger(o.buttons) && o.buttons >= 0 && o.buttons < LAYOUTS.length) G.buttons = o.buttons;
  if (typeof o.gore === 'boolean') G.gore = o.gore;
}
function settingsChanged() { if (G.onSettings) G.onSettings(); }

// ---- the pause ---------------------------------------------------------------
// Two cards: the pause, and Settings under it. Up and down choose a row, the
// hit button takes it, and Start resumes from either card. Where the game can
// close itself (G.onClose) the pause has a fourth row that does; a page cannot
// close its tab, so the page has none.
const PAUSE_ROWS = ['Resume', 'Settings', 'Exit to menu'];
const CLOSE_ROWS = [...PAUSE_ROWS, 'Close game'];
const SET_ROWS = ['Sound', 'Speed', 'Buttons', 'Gore', 'Back'];
// Where Settings has its sound test (G.soundTest), the row stands above Back.
const TEST_ROW = 'Sound test';
const TEST_ROWS = [...SET_ROWS.slice(0, -1), TEST_ROW, 'Back'];
const MENU_Y = 74, MENU_STEP = 22;
// A card of six rows starts higher and sets them closer, so its small print stands where a card of five has it.
const MENU_SIX = [64, 20];
function menuRows() { return G.menu === 'settings' ? (G.soundTest ? TEST_ROWS : SET_ROWS) : G.onClose ? CLOSE_ROWS : PAUSE_ROWS; }
// Where a card's first row stands, and how far it is from one row to the next.
function menuAt() { return menuRows().length > 5 ? MENU_SIX : [MENU_Y, MENU_STEP]; }

// ---- the sound test ------------------------------------------------------------
// A row in Settings, where somebody set it (G.soundTest): the handheld file does,
// to hear each sound and tune on the console's speaker, and the page never
// does. Left and right choose from the game's own list, every sound and then
// every tune, and the hit button plays the one chosen. It is not a setting:
// nothing of it is kept, and whoever keeps the settings is not told.
//
// The pause turns the room down, and the stage's tune goes on under it. So
// while the row is chosen the room is up again and that tune is off, and each
// thing is heard alone, as loud as a fight plays it. A tune that was played
// stops when another name is chosen. When the row is left, however it is left,
// the stage's tune is asked for again and the room goes back down.
function soundList() { return [...Sfx.names.map((name) => ['sound', name]), ...Object.keys(Sfx.songs).map((name) => ['tune', name])]; }
// What the row reads: a sound by its name in the list, a tune as `Tune` and its name.
function soundName(i) {
  const [kind, name] = soundList()[i];
  return kind === 'tune' ? 'Tune ' + name : name[0].toUpperCase() + name.slice(1);
}
function testRoom() {
  const on = G.paused && G.menu === 'settings' && menuRows()[G.at] === TEST_ROW;
  if (on === G.testing) return;
  G.testing = on;
  if (on) { Sfx.hush(false); Sfx.music(null); } else { Sfx.music(G.tune); Sfx.hush(G.paused); }
}
function soundTest(way) {
  const list = soundList();
  // another name: whatever tune was playing stops, with the blip of any row that turns
  if (way) { G.testAt = (G.testAt + way + list.length) % list.length; Sfx.music(null); Sfx.play('select'); return; }
  const [kind, name] = list[G.testAt];
  // a tune from its top, each time it is asked for
  if (kind === 'tune') { Sfx.music(null); Sfx.music(name); } else Sfx.play(name);
}
// The line under Settings, where there is one (G.kept): each of its lines is
// held for KEPT_HOLD steps and then gives way to the next, and round again.
const KEPT_HOLD = 150;
function keptLine() {
  const k = G.kept;
  return k && k.length ? k[Math.floor(G.t / KEPT_HOLD) % k.length] : null;
}
// What a setting's row reads now; null for a row that is not a setting.
function valueOf(row) {
  return row === 'Sound' ? (Sfx.muted ? 'Off' : 'On') : row === 'Speed' ? RATE_NAMES[G.speed] : row === 'Buttons' ? LAYOUTS[G.buttons].name
    : row === 'Gore' ? (G.gore ? 'On' : 'Off') : row === TEST_ROW ? soundName(G.testAt) : null;
}

// Where a line said over an escort hangs: above where their warning would, and whole on the screen.
function saidOver(f, str) {
  const half = str.length * ADV / 2 + 4;
  return [clamp(f.x, G.cam + half, G.cam + W - half), f.y - f.z - BOSSES[f.boss].top - 12];
}

// Clausen notices the pause. The first time in a run that the game comes back
// from it while she is on the stage and her call is still on, she tells
// whoever is on the other end. The line hangs over her as "Filed" hangs over
// her gate. She keeps walking: nothing about her changes, and no rule reads it.
function backFromPause() {
  const f = G.boss;
  if (G.told || !f || f.boss !== 'clausen' || f.st === 'dead' || f.st === 'file' || f.st === 'leave') return;
  G.told = true;
  const str = BOSSES.clausen.back, [x, y] = saidOver(f, str);
  G.fx.push({ kind: 'note', str, x, y, t: 0, col: C.w, over: f });
}

// His rule for a held button goes with the way back: after a pause closes, a button that
// was held is not a press until it has been let go (In.letGo).
function setPause(on) {
  const back = G.paused && !on;
  G.paused = on; G.menu = 'pause'; G.at = 0; Sfx.hush(on);
  testRoom();
  if (back) { backFromPause(); In.letGo(); }
}

// The pause with no card of the game's own. Whoever asked for it shows what it likes
// over the screen and closes it itself. It holds every screen, not a fight alone: while
// it is on, a step moves nothing and reads no button. Over a fight it is the game's
// pause too, so everything that knows a fight is paused still does.
function hold(on) {
  if (on === G.bare) return;
  G.bare = on;
  if (on) { if (G.mode === 'play' && !G.paused) setPause(true); else Sfx.hush(true); }
  else if (G.paused) setPause(false);
  else { Sfx.hush(false); In.letGo(); }
}

// Off the street, whichever screen comes next: the pause closed, and nothing of the fight left ringing.
function leaveStreet() {
  setPause(false);
  G.stop = 0; G.shake = 0; G.go = 0;
}
// Back to the title, with ready behind it, or straight to ready where no title stands. The run is
// dropped. The title has no slot open: the one that was is kept as it stands, and shut.
function exitToMenu() {
  leaveStreet();
  if (G.title) { shutSlot(); G.mode = 'title'; G.t = 0; } else toReady();
  tune(null);
}
// Out of a practice, by its clear or by the lead's fall: back to the list it was picked from, with
// nothing of it kept but the clock. Where no slot is open there is no list, and it is the title.
function endPractice() {
  if (!G.slot) { exitToMenu(); return; }
  leaveStreet();
  keepSlot();
  toList();
  tune(null);
}

// One step of the card, and then the sound test's room, which follows the row chosen.
function updMenu() { menuStep(); testRoom(); }
function menuStep() {
  const rows = menuRows(), [y0, gap] = menuAt();
  let step = In.hit.a ? 1 : 0;
  if (In.hit.up) { G.at = (G.at + rows.length - 1) % rows.length; Sfx.play('select'); }
  if (In.hit.down) { G.at = (G.at + 1) % rows.length; Sfx.play('select'); }
  // a tap or a click on a row takes that row
  if (G.tap) {
    const i = Math.floor((G.tap.y - (y0 - 4)) / gap);
    if (i >= 0 && i < rows.length) { G.at = i; step = 1; }
  }
  const row = rows[G.at];
  // left and right turn a setting, and do nothing on any other row
  if (valueOf(row) !== null) { if (In.hit.right) step = 1; else if (In.hit.left) step = -1; }
  // the sound test: left and right choose and the hit button plays, and no setting has changed
  if (row === TEST_ROW) { if (In.hit.left || In.hit.right) soundTest(In.hit.right ? 1 : -1); else if (step) soundTest(0); return; }
  if (!step) return;
  switch (row) {
    case 'Resume': setPause(false); Sfx.play('pause'); return;
    case 'Settings': G.menu = 'settings'; G.at = 0; Sfx.play('select'); return;
    case 'Exit to menu': Sfx.play('select'); exitToMenu(); return;
    // at once, with no card between and no sound that would be cut short. The settings are kept as each is changed.
    case 'Close game': keepSlot(); G.onClose(); return;
    case 'Back': G.menu = 'pause'; G.at = 1; Sfx.play('select'); return;
    case 'Sound': Sfx.setMuted(!Sfx.muted); break;
    case 'Speed': G.speed = (G.speed + step + RATES.length) % RATES.length; break;
    // a key held under the old layout has another name under the new one: let go of them all
    case 'Buttons': G.buttons = (G.buttons + step + LAYOUTS.length) % LAYOUTS.length; In.clear(); break;
    // off, and what is on the floor goes with it; on, and the next blow that lands is the first to show
    case 'Gore': G.gore = !G.gore; if (!G.gore) wipePaint(); break;
  }
  Sfx.play('select');
  settingsChanged();
}

// ---- ready -------------------------------------------------------------------
// The one screen before a run, and the one a run comes back to. It shows one
// lead at a time, standing on a strip of street: the name and the role under
// it, the move beside it, and Head out, the one filled action. Head out is
// chosen from the first frame and nothing else on the screen can be: left and
// right change the lead where it stands. `x` and `y` are where the lead
// stands, `floor` the top of the street, `btn` the main control and `side` how
// far from the lead a tap has to be to change it. Under the control the screen
// is left empty down to its foot: `rows` is where Roll dice and Shop will sit
// when they are drawn, and nothing is drawn there yet. `dice` is how far from
// the lead's place Keith Man crouches while the tag team's dice are out.
const READY = { x: 128, y: 104, floor: 88, deep: 24, side: 22, dice: -14, go: 'Head out', btn: { x: 78, y: 156, w: 100, h: 21 }, rows: { y: 184, h: 17, gap: 4 } };
// To ready, with the lead the last run had still chosen.
function toReady() { G.mode = 'ready'; G.t = 0; }

// ---- the save slots ----------------------------------------------------------
// His ask of December 5, 2026: save slots for a profile, "pokemon style", three
// of them. Where somebody keeps them (G.slots), the press that leaves the title
// opens the slot screen: three rows, and a fourth that erases one once any
// holds something. A slot in use shows its initials, how many of the fifteen
// lead and stage pairs it has cleared, and its time played. An empty one says
// New, and asks for three initials once. Choosing one goes to ready. The
// handheld file sets `G.slots` and the page never does, so the page goes from
// its title to ready as it always did.
//
// A slot keeps its initials, its time played, the best receipt for each lead
// (fewest continues first, then most bills, then the fastest time) and the
// stages each lead has cleared in a run. The time is the street's steps, a
// run's or a practice's: the pause, the cards and every other screen add
// nothing, and Turbo does not stretch it. It keeps the bills its runs have
// banked, the leads that have a Turbo mark, and the run under way as it stood
// at its last stage door: "the kept run", below. No rule of a fight reads any
// of it.
//
// One file a slot, and this is its form. The first line names the form and the
// last says the file is whole; between them a line is a fact, a name, an
// equals sign and a value:
//   initials=KEV               three capitals
//   played=5400                steps on the street
//   best.ndg=0 38 5400 41      a lead's best: continues, bills, steps, knockouts
//   cleared.ndg=1 2 3          the stages that lead has cleared, counted from 1
//   bills=120                  the bills banked
//   turbo=ndg keith            the leads with a Turbo mark, where any has one
//   post=sug standard 1 KEV 0 38 5400 41 9120   a clear that waits for the records board (BOARD)
//   run.lead=sug               the kept run, where there is one: a line a fact (RUN)
// A line the game does not know is kept and written back as it was, after the
// ones it does, so a later build adds a fact without a new form. A file with
// another first line, without its last, or with a fact it cannot read is a
// damaged slot: it is never opened and never written over, and it is set
// aside under another name when its row is taken or erased.
//
// The words are first cuts and his to change, all of them here. `rows`, `ask`,
// `name` and `list` are where the screens sit; the drawing reads them.
const SLOTS = {
  count: 3, form: 'K-Crew through JC, slot, form 1', last: 'end=1', letters: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  head: 'Choose a slot', fresh: 'New', bad: 'Damaged', erase: 'Erase a slot', which: 'Erase which slot?',
  cleared: 'cleared', played: 'played', initials: 'Your initials', back: 'Back',
  asks: {
    erase: { no: 'Keep', yes: 'Erase', slot: 'slot', note: 'It cannot be brought back', aside: 'Its file stays on the card' },
    // New run, at ready while a run is kept: the kept run goes, and the bills it held are not banked
    fresh: { no: 'Keep', yes: 'New run', head: 'Start a new run?', note: 'The kept run is lost', bills: ['The kept run and its $', ' are lost'] },
  },
  rows: { x: 28, w: 200, y: 58, gap: 29, h: 25 },
  // under the three: the rows that are one word, Erase and the records board, and the small print at the foot
  words: { y: 142, gap: 23, h: 21, foot: 188 },
  ask: { x: 20, y: 46, w: 216, h: 126 },
  name: { y: 84, gap: 40, size: 4 },
  list: { x: 28, w: 200, y: 64, gap: 20 },
  // on ready: where the best line stands, how far Head out moves down to make room for it, and the Practice row under it
  best: 151, low: 9, row: { y: 196, h: 17 },
};
// The best line at ready: bills, then continues.
function bestLine(b) { return 'Best: $' + b[1] + ' / ' + b[0] + (b[0] === 1 ? ' continue' : ' continues'); }
// A slot's time played, in hours and minutes.
function hmm(steps) {
  const m = Math.floor(steps / 3600);
  return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');
}
// How many of the lead and stage pairs a slot has cleared, and how many there are.
function clearedIn(s) {
  let n = 0;
  for (const id of LEADS) for (const c of s.cleared[id] || []) if (c) n++;
  return n;
}
const PAIRS = LEADS.length * STAGES.length;
// One receipt against another: fewest continues, then most bills, then the fastest.
function better(a, b) { return a[0] !== b[0] ? a[0] < b[0] : a[1] !== b[1] ? a[1] > b[1] : a[2] < b[2]; }

// A whole number as a file writes one, or null: digits alone, and no more than twelve.
function wholeOf(v) { return /^[0-9]{1,12}$/.test(v) ? Number(v) : null; }
// What a slot's file holds, or null for one that cannot be read.
function slotRead(text) {
  if (typeof text !== 'string') return null;
  const lines = text.split('\n');
  // the line break that ends the file
  if (lines[lines.length - 1] === '') lines.pop();
  if (lines.length < 3 || lines[0] !== SLOTS.form || lines[lines.length - 1] !== SLOTS.last) return null;
  const s = { initials: null, played: 0, best: {}, cleared: {}, bills: 0, marks: {}, post: [], run: null, more: [] };
  let run = null;
  for (let i = 1; i < lines.length - 1; i++) {
    const ln = lines[i], eq = ln.indexOf('='), key = eq < 0 ? '' : ln.slice(0, eq), v = ln.slice(eq + 1);
    const dot = key.indexOf('.'), kind = dot < 0 ? key : key.slice(0, dot), id = dot < 0 ? '' : key.slice(dot + 1);
    if (key === 'initials') {
      if (v.length !== 3 || [...v].some((ch) => !SLOTS.letters.includes(ch))) return null;
      s.initials = v;
    } else if (key === 'played') {
      const n = wholeOf(v);
      if (n === null) return null;
      s.played = n;
    } else if (kind === 'best' && LEADS.includes(id)) {
      const b = v.split(' ').map(wholeOf);
      if (b.length !== 4 || b.includes(null)) return null;
      s.best[id] = b;
    } else if (kind === 'cleared' && LEADS.includes(id)) {
      const c = STAGES.map(() => false);
      for (const w of v === '' ? [] : v.split(' ')) {
        const n = wholeOf(w);
        if (n === null || n < 1 || n > STAGES.length) return null;
        c[n - 1] = true;
      }
      s.cleared[id] = c;
    } else if (key === 'bills') {
      const n = wholeOf(v);
      if (n === null) return null;
      s.bills = n;
    } else if (key === 'turbo') {
      for (const w of v === '' ? [] : v.split(' ')) {
        if (!LEADS.includes(w)) return null;
        s.marks[w] = true;
      }
    } else if (key === 'post') {
      // a clear that waits for the board: one this build cannot read is a damaged file, and one for a lead it does not know is carried
      const c = clearRead(v);
      if (!c) return null;
      if (LEADS.includes(c.lead)) s.post.push(c); else s.more.push(ln);
    } else if (kind === 'run' && dot >= 0) {
      if (!run) run = [];
      run.push([id, v, ln]);
    } else s.more.push(ln);
  }
  if (run) {
    const r = runRead(run);
    if (!r) return null;
    // a run this build cannot take up is closed as a fall closes one, its bills banked, and the slot stays (RUN)
    if (runFits(r)) s.run = r; else { s.bills += r.gross - r.spent; s.closed = true; }
  }
  return s.initials ? s : null;
}
// A slot as its file holds it.
function slotText(s) {
  const out = [SLOTS.form, 'initials=' + s.initials, 'played=' + s.played];
  for (const id of LEADS) if (s.best[id]) out.push('best.' + id + '=' + s.best[id].join(' '));
  for (const id of LEADS) {
    const c = [];
    (s.cleared[id] || []).forEach((on, i) => { if (on) c.push(i + 1); });
    if (c.length) out.push('cleared.' + id + '=' + c.join(' '));
  }
  out.push('bills=' + s.bills);
  const marks = LEADS.filter((id) => s.marks[id]);
  if (marks.length) out.push('turbo=' + marks.join(' '));
  for (const c of s.post) out.push('post=' + clearText(c));
  if (s.run) out.push(...runLines(s.run));
  out.push(...s.more, SLOTS.last);
  return out.join('\n') + '\n';
}
// The three slots, as whoever keeps them has them now.
function readShelf() {
  G.shelf = [];
  for (let n = 0; n < SLOTS.count; n++) {
    const text = G.slots.read(n);
    const s = typeof text === 'string' ? slotRead(text) || 'damaged' : null;
    // a slot whose run was closed as it was read has that to write, the next time it is written
    if (s && s !== 'damaged') { s.n = n; s.dirty = !!s.closed; }
    G.shelf.push(s);
  }
}
// The open slot, written if anything in it has moved since it was last written: one
// write, whole. A console that will not keep it costs the game nothing but the keeping.
// It answers whether the write was kept, and with nothing where there was none to make.
function writeSlot(s) { s.dirty = false; return !!G.slots.write(s.n, slotText(s)); }
function keepSlot() {
  const s = G.slot;
  if (!s || !s.dirty || !G.slots) return null;
  return writeSlot(s);
}
function shutSlot() { keepSlot(); G.slot = null; }
// A stage cleared in a run is the slot's for that lead, from the step of its clear. A
// practice clears nothing, and nor does the title's own play.
function stageCleared() {
  const s = G.slot;
  if (!s || G.practice || G.demo) return;
  if (!s.cleared[G.lead]) s.cleared[G.lead] = STAGES.map(() => false);
  s.cleared[G.lead][G.stage] = true; s.dirty = true;
  keepSlot();
}

// ---- the kept run --------------------------------------------------------------
// His requirements: "At each stage entrance save the lead, kit and spent
// effects, health, chambers, receipt totals, and whether the run still
// qualifies for a Turbo clear." Where a slot is open, the run is written into
// the slot's file at each stage's door, the first included, by the game
// itself: there is no Save row, and the stage's card says one small word when
// the write was kept. A console switched off mid stage, the pause's Exit to
// menu and its Close game all leave the run at that door, and cost it nothing
// (his answers of December 5, 2026).
//
// Ready, while the slot holds a run, shows that run's lead and nobody else,
// with Resume where Head out stands and the run's stage in a line over it.
// Under it is New run, behind the card that asks: it drops the kept run, the
// bills it held are not banked (his answer), and ready is Head out again.
// A resumed stage opens as the stage does, from the outing's seed, so the
// stand-in stopped and resumed at every door ends with the receipt it ends
// with unbroken; a test holds that.
//
// The kept run in the slot's file, a line a fact, between the slot's own facts
// and the lines no build knows:
//   run.lead=sug           who
//   run.stage=3            the stage whose door it stands at, counted from 1
//   run.seed=1000          the outing's seed: every stage's dice are thrown from it
//   run.health=84          the lead's health at the door
//   run.chambers=4         and the chambers loaded
//   run.gross=58           the bills picked up so far
//   run.spent=5            what the street has sold so far
//   run.knockouts=37       the receipt's other totals
//   run.steps=9120
//   run.continues=1
//   run.turbo=1            whether the run can still earn a Turbo mark
//   run.clock=9480         the game's clock at the door (`G.t`)
//   run.dice=47            the number the next die to come in will have (`G.nextId`)
//   run.rules=1            the number of the rules the run is played under (RULES)
//   run.paid=machine chip  what the outing has already paid, by name
//   run.had=talk head      and the once-a-run looks it has already had
// A resume reads `paid` and pays nothing on it a second time: the machine's one
// sale and the chipped die's payout today, and a later task's hall, vend or
// marked drop by a name of its own. A name or a `run.` line this build does
// not know is carried from door to door as it was, and goes with the run.
//
// The seed is the stages' own today (`seed`, which every outing begins with),
// and it is kept so a later task can vary an outing without a new form. The
// clock is kept because the bridge's wind, Mr. Kevin's hover and the
// stand-in's hands all count on it, and the dice's count because where a die
// waits its turn follows its number: with both put back, the resumed stage is
// the unbroken one step for step, and not only alike.
//
// A run that reads and that this build cannot take up is closed, and the slot
// stays: one kept under another number of the rules (a file from before the
// number was kept is under 1), or one whose health, chambers or stage is past
// what the game has now, as a change to the fight can leave it. It is closed
// as a fall closes one, its bills banked, and ready is Head out again. A run
// that does not read at all is still a damaged file, never half a run.
//
// The run ends once, by its last clear or by a fall with no continue, and one
// write settles it (settle): the bills in hand go to the slot's banked bills,
// a clear is set against the lead's best, a Turbo clear marks the lead, and
// a clear is set down for the records board (BOARD), and
// the run leaves the file. The score is the gross picked up and the wallet
// takes the gross less what the street sold: his "Picking up $20 and buying a
// $5 baguette records a $20 score and puts $15 in the wallet." Nothing spends
// the banked bills yet.
//
// A Turbo mark, by his unlock rules: the run begins at Turbo or Turbo 2 and no
// step of the street is played at Normal, through the last clear, continues
// allowed, once for each lead. A run that comes back at Normal has lost the
// claim. Nothing shows the marks yet: they are kept for a later stage.
//
// The words are first cuts and his to change, all of them here and in
// `SLOTS.asks.fresh`. `line`, `btn` and `rows` are where ready's pieces stand
// while a run is kept: the run's line, Resume, and the rows under it.
const RUN = {
  seed: 1000,
  facts: ['stage', 'seed', 'health', 'chambers', 'gross', 'spent', 'knockouts', 'steps', 'continues', 'turbo', 'clock', 'dice'],
  // what a run pays once and what it shows once: the file's name for each, and where the game holds it
  paid: [['machine', 'bought'], ['chip', 'chipPaid']],
  had: [['talk', 'asked'], ['head', 'parted'], ['call', 'told'], ['knock', 'knocked']],
  go: 'Resume', at: 'Stage', fresh: 'New run', kept: 'Saved', lost: 'Not saved',
  gross: 'Gross', spent: 'Expenses', home: 'Take-home',
  btn: 156, rows: [185, 205],
};
// Whether a step played now keeps a run's claim to a Turbo clear: the speed is one of the
// two Turbos. The one place the claim reads the setting; no rule of a fight reads either.
function claims() { return G.speed > 0; }
// A kept run as a slot's file has it, from its lines in their order (the fact's name, its
// value and the whole line), or null for one that does not read.
function runRead(lines) {
  const r = { rules: 1, paid: [], had: [], more: [] }, seen = Object.create(null);
  for (const [id, v, ln] of lines) {
    if (seen[id]) return null;
    seen[id] = true;
    if (id === 'lead') { if (!LEADS.includes(v)) return null; r.lead = v; }
    else if (RUN.facts.includes(id)) { const n = wholeOf(v); if (n === null) return null; r[id] = n; }
    else if (id === 'rules') { const n = wholeOf(v); if (n === null || n < 1) return null; r.rules = n; }
    else if (id === 'paid' || id === 'had') {
      r[id] = v === '' ? [] : v.split(' ');
      if (r[id].some((w) => !/^[a-z0-9-]+$/.test(w))) return null;
    } else r.more.push(ln);
  }
  if (!r.lead) return null;
  for (const k of RUN.facts) if (r[k] === undefined) return null;
  if (r.stage < 1 || r.health < 1 || r.spent > r.gross || r.turbo > 1) return null;
  return r;
}
// Whether this build can take a kept run up: it was kept under the rules as they are now,
// and nothing in it is past what the game has. One that does not fit is closed (slotRead).
function runFits(r) { return r.rules === RULES && r.stage <= STAGES.length && r.health <= HEROES[r.lead].hp && r.chambers <= CHAMBERS; }
function runLines(r) {
  const out = ['run.lead=' + r.lead];
  for (const k of RUN.facts) out.push('run.' + k + '=' + r[k]);
  out.push('run.rules=' + r.rules, 'run.paid=' + r.paid.join(' '), 'run.had=' + r.had.join(' '), ...r.more);
  return out;
}
// The run's line at ready: the stage whose door it stands at, by its number and its name.
function runLine(r) { return RUN.at + ' ' + r.stage + ': ' + STAGES[r.stage - 1].name; }
// The run as it stands at this stage's door, into the open slot: one write. A practice
// keeps nothing, and nor does the title's own play.
function keepDoor() {
  const s = G.slot;
  if (!s || G.practice || G.demo) return;
  const was = s.run, p = G.p;
  const r = {
    lead: G.lead, stage: G.stage + 1, seed: G.seed, health: p.hp, chambers: p.chambers, gross: G.bills + G.spent, spent: G.spent,
    knockouts: G.kos, steps: G.frames, continues: G.continues, turbo: G.turbo ? 1 : 0, clock: G.t, dice: G.nextId, rules: RULES, paid: [], had: [], more: was ? was.more : [],
  };
  for (const list of ['paid', 'had']) {
    const known = RUN[list].map(([name]) => name);
    for (const [name, key] of RUN[list]) if (G[key]) r[list].push(name);
    // a name a later build wrote is carried as it was
    if (was) for (const name of was[list]) if (!known.includes(name)) r[list].push(name);
  }
  s.run = r; s.dirty = true;
  G.door = keepSlot();
}
// The kept run, back at its door: the lead as the door found them, the receipt so far,
// and everything the outing has already paid or shown. The stage opens as the stage does.
function resumeRun() {
  const r = G.slot.run;
  G.practice = false;
  setRun(r.lead);
  const p = G.p;
  p.hp = r.health; p.lag = p.hp; p.chambers = r.chambers;
  G.spent = r.spent; G.bills = r.gross - r.spent; G.kos = r.knockouts; G.frames = r.steps; G.continues = r.continues; G.seed = r.seed;
  for (const list of ['paid', 'had']) for (const [name, key] of RUN[list]) G[key] = r[list].includes(name);
  // the claim to a Turbo clear holds only if the run comes back at a Turbo speed too
  G.turbo = r.turbo === 1 && claims();
  G.t = r.clock; G.nextId = r.dice;
  startStage(r.stage - 1);
  keepDoor();
}
// New run, behind its card: the kept run leaves the slot, and nothing of it is banked.
function dropRun() {
  const s = G.slot;
  s.run = null; s.dirty = true; G.readyAt = 0;
  keepSlot();
}
// The run's end, settled once: by its last clear (`cleared`) or by a fall with no
// continue. One write banks the bills in hand, sets a clear against the slot's best for
// its lead (the gross picked up is the score), marks a Turbo clear, and closes the run.
function settle(cleared) {
  const s = G.slot;
  if (!s || G.practice || G.demo || G.settled) return;
  G.settled = true;
  if (cleared) {
    const now = [G.continues, G.bills + G.spent, G.frames, G.kos], was = s.best[G.lead];
    if (!was || better(now, was)) s.best[G.lead] = now;
    if (G.turbo) s.marks[G.lead] = true;
    // the clear rides in this one write, as a line that waits for the records board
    s.post.push({ lead: G.lead, kit: BOARD.kit, rules: RULES, initials: s.initials, fig: now, at: s.played });
  }
  s.bills += G.bills; s.run = null; s.dirty = true;
  keepSlot();
  // and from the slot's file it goes onto the board, which says where it placed
  if (cleared) G.placed = post(s);
}

// The slot screen's rows: the three, Erase once any holds something, and the records
// board, which is always the last.
function eraseRow() { return G.shelf.some((s) => s) ? SLOTS.count : -1; }
function slotRows() { return SLOTS.count + (eraseRow() < 0 ? 0 : 1) + 1; }
function toSlots() {
  readShelf();
  // a clear that a slot's file still holds for the board goes onto it now
  for (const s of G.shelf) if (s && s !== 'damaged') post(s);
  readBoard();
  G.mode = 'slots'; G.t = 0; G.erasing = false; G.ask = null; G.naming = null;
  G.slotAt = Math.min(G.slotAt, slotRows() - 1);
}
function openSlot(n) {
  G.slot = G.shelf[n]; G.readyAt = 0; G.listAt = 0; G.practice = false;
  // a slot that holds a run opens on that run's lead
  if (G.slot.run) G.pick = LEADS.indexOf(G.slot.run.lead);
  toReady(); Sfx.play('start');
}
// A slot erased, behind its card. A damaged one is not deleted: its file is set aside.
function eraseSlot(n) {
  if (G.shelf[n] === 'damaged') G.slots.aside(n); else G.slots.erase(n);
  readShelf();
  G.erasing = false; G.slotAt = n;
}
// The card that asks before something is lost: two rows, the one that loses nothing
// first and chosen. The jump button is that row from anywhere on the card.
function updAsk() {
  const hit = In.hit, o = G.ask;
  if (hit.up || hit.down) { o.at = 1 - o.at; Sfx.play('select'); }
  if (hit.b) { G.ask = null; Sfx.play('select'); return; }
  if (!(hit.a || hit.start) || G.t <= 12) return;
  G.ask = null; Sfx.play('select');
  if (o.at === 1 && o.what === 'erase') eraseSlot(o.n);
  if (o.at === 1 && o.what === 'fresh') dropRun();
}
function updSlots() {
  if (G.ask) { updAsk(); return; }
  const hit = In.hit, take = (hit.a || hit.start) && G.t > 12, n = SLOTS.count;
  if (G.erasing) {
    // only a slot that holds something can be chosen, and the jump button goes back
    const used = [];
    for (let i = 0; i < n; i++) if (G.shelf[i]) used.push(i);
    const at = used.indexOf(G.slotAt);
    if (hit.up) { G.slotAt = used[(at + used.length - 1) % used.length]; Sfx.play('select'); }
    else if (hit.down) { G.slotAt = used[(at + 1) % used.length]; Sfx.play('select'); }
    if (hit.b) { G.erasing = false; G.slotAt = n; Sfx.play('select'); }
    else if (take) { G.ask = { what: 'erase', n: G.slotAt, at: 0 }; G.t = 0; Sfx.play('select'); }
    return;
  }
  const rows = slotRows();
  if (hit.up) { G.slotAt = (G.slotAt + rows - 1) % rows; Sfx.play('select'); }
  else if (hit.down) { G.slotAt = (G.slotAt + 1) % rows; Sfx.play('select'); }
  // the jump button goes back to the title
  if (hit.b) { G.mode = 'title'; G.t = 0; Sfx.play('select'); return; }
  if (!take) return;
  if (G.slotAt === rows - 1) { toBoard(); Sfx.play('select'); return; }
  if (G.slotAt === eraseRow()) { G.erasing = true; G.slotAt = G.shelf.findIndex((s) => s); G.t = 0; Sfx.play('select'); return; }
  const s = G.shelf[G.slotAt];
  if (s && s !== 'damaged') { openSlot(G.slotAt); return; }
  // an empty slot, or a damaged one taken afresh: three initials, once
  G.naming = { n: G.slotAt, letters: [0, 0, 0], at: 0 }; G.mode = 'name'; G.t = 0; Sfx.play('select');
}
// The initials: up and down change the letter, the hit button goes on to the next and
// takes all three from the last, Start takes them from anywhere, and the jump button
// goes back a letter and then back to the slots. The slot is written as it is made.
function updName() {
  const hit = In.hit, o = G.naming, all = SLOTS.letters.length;
  if (hit.up) { o.letters[o.at] = (o.letters[o.at] + 1) % all; Sfx.play('select'); }
  else if (hit.down) { o.letters[o.at] = (o.letters[o.at] + all - 1) % all; Sfx.play('select'); }
  if (hit.right && o.at < 2) { o.at++; Sfx.play('select'); }
  else if (hit.left && o.at > 0) { o.at--; Sfx.play('select'); }
  if (hit.b) {
    if (o.at > 0) o.at--; else { G.naming = null; G.mode = 'slots'; G.t = 0; }
    Sfx.play('select');
    return;
  }
  if (G.t <= 12) return;
  if (hit.a && !hit.start && o.at < 2) { o.at++; Sfx.play('select'); return; }
  if (!hit.a && !hit.start) return;
  // a damaged file is set aside before anything is written where it stood; where that cannot be done, nothing is
  G.naming = null;
  if (G.shelf[o.n] === 'damaged' && !G.slots.aside(o.n)) { G.mode = 'slots'; G.t = 0; Sfx.play('select'); return; }
  G.shelf[o.n] = { n: o.n, initials: o.letters.map((i) => SLOTS.letters[i]).join(''), played: 0, best: {}, cleared: {}, bills: 0, marks: {}, post: [], run: null, more: [], dirty: true };
  openSlot(o.n);
  keepSlot();
}

// ---- the records board --------------------------------------------------------
// His requirements: "Keep ten full clears per lead and starting kit class,
// Standard or Equipped. Compare initials, bills, continues, and simulation
// time." One board for all three slots, with each slot's initials on its
// lines, as on a cabinet. It is the handheld file's alone, as the slots are:
// only a keeper of slots (G.slots) can hold it.
//
// A kept file of its own beside the slots, which the keeper knows as the
// number after the last slot (`n`). Its first line names its form and its last
// says the file is whole, as a slot's do, and between them a line is a clear:
//   clear=sug standard 1 KEV 0 38 5400 41 9120
// the lead, the kit the run started with, the number of the rules it was
// earned under (RULES), the slot's initials, then the receipt's four figures
// as a slot's best has them (continues, bills, steps, knockouts), and the
// slot's own clock at the clear, which tells two clears apart. A line the game
// does not know is kept and written back as it was, and so is a clear for a
// lead it does not know. A file with another first line, without its last, or
// with a clear it cannot read is a damaged board: it is shown as one, never
// written over and never deleted, and it is set aside whole under another name
// before the next clear is written where it stood.
//
// A board is one lead's clears with one kit under one number of the rules, ten
// at the most, the best first by the comparison a slot's best uses: fewest
// continues, then most bills, then the fastest. One that ties stands under the
// one that was there. Every clear is `standard` until there is a kit to start
// with, and the file carries the word so the Equipped board needs no new form.
// The screen shows the boards of the current number and the file keeps the
// rest, each to its ten.
//
// A full clear reaches the board through the write that settles its receipt
// (settle): that one write to the slot's file banks the bills, closes the run
// and sets the clear down as a line that waits (`post=`). From there it goes
// onto the board and the line leaves the slot. A console switched off between
// the two still has the line in the slot, and the slot screen posts it the
// next time it opens. A clear the board already has is never put there twice,
// so a receipt opened twice writes one line.
//
// The board opens from the slot screen's last row: a lead at a time, left and
// right change the lead. The receipt says where a clear placed, and a title
// left alone shows the board in turns with its own play, where there is a line
// to show (his answers of December 6, 2026). The words are first cuts and his
// to change, all of them here. `at` is where the screen sits; `show` is how
// long the title shows it, in steps.
const BOARD = {
  n: SLOTS.count, form: 'K-Crew through JC, records, form 1', last: 'end=1', kit: 'standard', keep: 10,
  row: 'Records', head: 'Records', cols: ['Initials', 'Bills', 'Continues', 'Time'], open: 'Open',
  placed: ' in the records', ords: ['st', 'nd', 'rd', 'th'],
  at: { head: 12, name: 34, arrows: 40, heads: 58, y: 70, gap: 12, cols: [30, 38, 128, 188, 234], foot: 198 },
  show: 600,
};
// A clear as the board's file writes it, and as a slot's file writes one that waits.
function clearText(c) { return [c.lead, c.kit, c.rules, c.initials, c.fig[0], c.fig[1], c.fig[2], c.fig[3], c.at].join(' '); }
// A clear from its words, or null for one that does not read.
function clearRead(v) {
  const w = v.split(' ');
  if (w.length !== 9) return null;
  const rules = wholeOf(w[2]), n = [wholeOf(w[4]), wholeOf(w[5]), wholeOf(w[6]), wholeOf(w[7]), wholeOf(w[8])];
  if (!/^[a-z]+$/.test(w[0]) || !/^[a-z]+$/.test(w[1]) || rules === null || rules < 1 || n.includes(null)) return null;
  if (w[3].length !== 3 || [...w[3]].some((ch) => !SLOTS.letters.includes(ch))) return null;
  return { lead: w[0], kit: w[1], rules, initials: w[3], fig: [n[0], n[1], n[2], n[3]], at: n[4] };
}
// Whether two clears stand on one board: the lead, the kit and the number of the rules.
function sameBoard(a, c) { return a.lead === c.lead && a.kit === c.kit && a.rules === c.rules; }
// A clear onto the board, among the ten of its own. It answers with its place, counted
// from 1, or with nothing where it does not make the ten. A clear the board already has
// is not put there again, and answers with the place it has.
function boardAdd(b, c) {
  const mine = clearText(c);
  let n = 0, at = -1, last = -1, place = 0;
  for (let i = 0; i < b.lines.length; i++) {
    const o = b.lines[i];
    if (!sameBoard(o, c)) continue;
    n++; last = i;
    if (clearText(o) === mine) return n;
    if (at < 0 && better(c.fig, o.fig)) { at = i; place = n; }
  }
  if (at < 0) {
    if (n >= BOARD.keep) return 0;
    at = last < 0 ? b.lines.length : last + 1; place = n + 1;
  }
  b.lines.splice(at, 0, c); b.dirty = true;
  // the eleventh of its board goes
  if (n + 1 > BOARD.keep) b.lines.splice(last + 1, 1);
  return place;
}
// What the board's file holds, or null for one that cannot be read.
function boardRead(text) {
  if (typeof text !== 'string') return null;
  const lines = text.split('\n');
  if (lines[lines.length - 1] === '') lines.pop();
  if (lines.length < 2 || lines[0] !== BOARD.form || lines[lines.length - 1] !== BOARD.last) return null;
  const b = { lines: [], more: [], dirty: false };
  for (let i = 1; i < lines.length - 1; i++) {
    const ln = lines[i];
    if (ln.slice(0, 6) !== 'clear=') { b.more.push(ln); continue; }
    const c = clearRead(ln.slice(6));
    if (!c) return null;
    if (LEADS.includes(c.lead)) boardAdd(b, c); else b.more.push(ln);
  }
  b.dirty = false;
  return b;
}
// The board as its file holds it.
function boardText(b) {
  const out = [BOARD.form];
  for (const c of b.lines) out.push('clear=' + clearText(c));
  out.push(...b.more, BOARD.last);
  return out.join('\n') + '\n';
}
// The board, as whoever keeps it has it now: its lines, none yet, or the word for a file that cannot be read.
function readBoard() {
  const text = G.slots ? G.slots.read(BOARD.n) : null;
  G.board = typeof text === 'string' ? boardRead(text) || 'damaged' : { lines: [], more: [], dirty: false };
  return G.board;
}
// One lead's ten under the rules as they are now, the best first.
function boardLines(b, lead) {
  const out = [];
  if (b && b !== 'damaged') for (const c of b.lines) if (c.lead === lead && c.kit === BOARD.kit && c.rules === RULES) out.push(c);
  return out;
}
// A slot's clears that wait for the board, onto it, and out of the slot once the board
// has them: the board's write first, then the slot's. A board that cannot be read is set
// aside whole before a line is written where it stood, and where it cannot be, or the
// console will not hold the board, the clears wait in the slot. It answers with the place
// of the last of them, or with nothing.
function post(s) {
  if (!s.post.length || !G.slots) return 0;
  let b = readBoard();
  if (b === 'damaged') {
    if (!G.slots.aside(BOARD.n)) return 0;
    b = readBoard();
    if (b === 'damaged') return 0;
  }
  let place = 0;
  for (const c of s.post) place = boardAdd(b, c);
  if (b.dirty) {
    b.dirty = false;
    if (!G.slots.write(BOARD.n, boardText(b))) return place;
  }
  s.post = [];
  writeSlot(s);
  return place;
}
// A place as the receipt says it: 1st, 2nd, 3rd, and th from there to the tenth.
function nth(n) { return n + BOARD.ords[Math.min(n, BOARD.ords.length) - 1]; }
function toBoard() { readBoard(); G.show = null; G.mode = 'board'; G.t = 0; }
// The title's own showing of the board: the leads that have a line take it in turn, by
// the count of showings. It answers whether there was anything to show.
function showBoard() {
  if (!G.slots) return false;
  const b = readBoard(), has = [];
  for (let i = 0; i < LEADS.length; i++) if (boardLines(b, LEADS[i]).length) has.push(i);
  if (!has.length) return false;
  G.boardAt = has[G.shown++ % has.length];
  G.show = { t: 0 }; G.mode = 'board'; G.t = 0;
  return true;
}
// The title's turn, once it has been left alone long enough: its play, and every second
// time the board, where the game keeps one and it has a line to show.
function titleTurn() {
  const n = G.turns++;
  if (n % 2 === 1 && showBoard()) return;
  startDemo();
}
// The title's own showing, a step of it: anything asked ends it at the title, and so do
// `show` steps. The press that ends it does nothing else.
function updShow() {
  if (asked() || ++G.show.t > BOARD.show) { G.show = null; G.mode = 'title'; G.t = 0; G.alone = 0; }
}
// The board's buttons, opened from the slot screen: left and right change the lead, and
// any of the three buttons goes back.
function updBoard() {
  const hit = In.hit, n = LEADS.length;
  if (hit.left) { G.boardAt = (G.boardAt + n - 1) % n; Sfx.play('select'); }
  else if (hit.right) { G.boardAt = (G.boardAt + 1) % n; Sfx.play('select'); }
  if (hit.b || ((hit.a || hit.start) && G.t > 12)) { G.mode = 'slots'; G.t = 0; Sfx.play('select'); }
}

// ---- the practice list ---------------------------------------------------------
// Ready's second row, where a slot is open: the room, where the game has one
// (G.rooms), and then each stage the slot has cleared in a run with the lead
// who stands at ready, by the stage's own name. Picking one starts that place
// with that lead as a run starts, full health and three chambers. A stage
// plays as the stage does, and ends at its clear or at the lead's fall, with
// no continue and no receipt, back at the list. A practice clears nothing and
// betters no receipt: the slot's clock is all it moves.
function practiceRows() {
  const s = G.slot, c = s && s.cleared[LEADS[G.pick]], rows = G.rooms ? [PRACTICE] : [];
  if (c) for (let i = 0; i < STAGES.length; i++) if (c[i]) rows.push(i);
  return rows;
}
// Whether ready has its Practice row: a slot is open, and its list has something in it.
function readyRows() { return !!G.slot && practiceRows().length > 0; }
// Ready's rows, from the top: Head out, or Resume and New run while the slot holds a run
// (RUN); then Practice, where the slot has a list.
function readyList() {
  const rows = G.slot && G.slot.run ? ['resume', 'fresh'] : ['go'];
  if (readyRows()) rows.push('list');
  return rows;
}
function toList() { G.mode = 'list'; G.t = 0; G.listAt = Math.min(G.listAt, practiceRows().length); }
function updList() {
  const hit = In.hit, rows = practiceRows(), n = rows.length + 1;
  if (hit.up) { G.listAt = (G.listAt + n - 1) % n; Sfx.play('select'); }
  else if (hit.down) { G.listAt = (G.listAt + 1) % n; Sfx.play('select'); }
  // the jump button is Back from anywhere on the list
  if (hit.b) { toReady(); Sfx.play('select'); return; }
  if (!(hit.a || hit.start) || G.t <= 12) return;
  if (G.listAt >= rows.length) { toReady(); Sfx.play('select'); return; }
  G.practice = true; G.drill = rows[G.listAt];
  Sfx.play('start'); startRun(LEADS[G.pick]);
}

// ---- the idles ---------------------------------------------------------------
// His requirements of December 4, 2026, "Character idles and Boots". After about
// four seconds with nothing asked of them, at ready or on a cleared stretch of
// street with no die standing, the lead idles. Stitch-Up Girl takes a drag: the
// hand at her mouth with one bright pixel at her fingertips, the hand down,
// then the smoke, and she holds the hand down until the next. Keith Man and Mr.
// Kevin crouch over three dice: Keith rolls, Mr. Kevin reaches for the pot while
// one die still moves, and Keith puts his hand over the money. Never Die Guy
// puts his hands in his pockets and turns his back, and the back of the shirt
// holds long enough to look down the street with him.
//
// An idle is a look. It is counted here, at the end of a step, after every
// rule has run, and no rule reads `G.still`, `G.idle` or `G.mused`. What it
// throws, it throws with dice of its own (`rnd` on the idle, seeded by how many
// idles have begun), never the game's: the tag team's three dice are numbers on
// the idle and nothing else, and their pot is a drawing, not the bills. Any
// button, a way held or a tap ends it on that step, before the frame is drawn,
// so the frame shows what was asked for.
//
// All counts are steps. `wait` is how long nothing must be asked. For Never Die
// Guy: side on with his hands in his pockets before he turns, how long his back
// holds, and side on again before the next turn. For Stitch-Up Girl: the drag,
// the hand down before the smoke, the smoke (so many puffs, each on for `puff`),
// and the least and the most she holds the hand down after it. For the tag
// team: both down by `down`, the dice out of Keith Man's hand at `out`, where
// each stops (`stops`, and `spots` along the floor from him), Mr. Kevin reaching
// from `reach` until `off`, Keith Man's hand over the money from `cover` until
// he gathers the dice at `up`, and the next throw at `again`; `kev` and `pot` are
// how far in front of Keith Man the other two things are.
const IDLE = {
  wait: 240,
  ndg: { turn: 30, back: 360, front: 150 },
  sug: { drag: 44, hold: 20, smoke: 70, puffs: 3, puff: 34, rest: [140, 300] },
  keith: { down: 30, out: 38, stops: [58, 70, 104], spots: [11, 17, 26], reach: 78, cover: 90, off: 124, up: 190, again: 220, kev: 40, pot: 20 },
};
// A cleared stretch of street: no wave locked, no die standing or in the air, the lead
// on their feet with nothing under way, and nobody saying anything.
function streetQuiet() {
  const p = G.p;
  if (G.locked || G.wave >= G.waves.length || liveFoes() > 0 || G.shots.length || G.owed || G.head || G.payout) return false;
  if (p.st !== 'free' || p.z !== 0) return false;
  // nor the chipped die, while the screen has it
  const c = chipDie();
  if (c && c.x > G.cam - CHIP.gone && c.x < G.cam + W + CHIP.gone) return false;
  for (const f of G.fx) if (f.kind === 'said') return false;
  return true;
}
// What this turn of an idle throws, from its own dice.
function idleRoll(o) {
  const whole = (n) => Math.floor(o.rnd() * n);
  if (o.kind === 'sug') {
    const [least, most] = IDLE.sug.rest;
    o.rest = least + whole(most - least + 1);
    o.puffs = [];
    for (let i = 0; i < IDLE.sug.puffs; i++) o.puffs.push({ at: i * 12 + whole(8), x: whole(3), drift: whole(3) - 1 });
  } else if (o.kind === 'keith') {
    o.dice = IDLE.keith.spots.map((x) => ({ x: x + whole(3) - 1, y: whole(3) - 1, face: 1 + whole(6), spin: whole(6) }));
  }
}
function updIdle() {
  // nobody idles in the title's own play: it leaves nothing behind it, the count of the idles included
  const quiet = G.mode === 'ready' || (G.mode === 'play' && !G.paused && !G.demo && streetQuiet());
  let asked = !!G.tap;
  for (const k of NAMES) if (In.held[k] || In.hit[k]) asked = true;
  // and so does another lead or another screen, however it came
  const who = G.mode === 'ready' ? LEADS[G.pick] : G.lead;
  if (!quiet || asked || (G.idle && (G.idle.kind !== who || G.idle.at !== G.mode))) { G.still = 0; G.idle = null; return; }
  const o = G.idle;
  if (!o) {
    if (++G.still < IDLE.wait) return;
    G.idle = { kind: who, at: G.mode, t: 0, turns: 0, rnd: rng(6000 + 53 * G.mused), rest: 0, puffs: [], dice: [] };
    G.mused++;
    idleRoll(G.idle);
    return;
  }
  o.t++;
  const L = IDLE[o.kind];
  if (o.kind === 'ndg') { if (o.t >= L.turn + L.back + L.front) { o.t = L.turn; o.turns++; } }
  else if (o.kind === 'sug') { if (o.t >= L.drag + L.hold + L.smoke + o.rest) { o.t = 0; o.turns++; idleRoll(o); } }
  else if (o.t >= L.again) { o.t = L.down; o.turns++; idleRoll(o); }
}

// ---- Boots -------------------------------------------------------------------
// The black cat at ready. He walks in from the side once the first idle has
// begun, and he is a look: no rule reads him, he throws no dice, and Head out
// never waits on him. With Never Die Guy chosen he goes along the boot, round
// behind him once, and sits beside him; with the others he sits at the edge.
// `from` is where he comes in, off the left of the screen. He stands still one
// step in every `slow`. Round Never Die Guy, from his mark: `near` is how far
// past him the cat goes, `front` and `behind` how far in front and behind,
// `seat` where he sits, and `brush` how near the boot his tail is up. `edge` is
// the quiet place, across the screen and from the lead's row. His tail is
// somewhere else for the last `flick[1]` of every `flick[0]` steps he sits.
const BOOTS = { from: -12, slow: 4, near: 13, front: 2, behind: 2, seat: [-15, 1], brush: 9, edge: [34, -7], flick: [200, 14] };
// Where he is going: the places of his walk, in order, the last where he sits.
function bootsWay(plan) {
  const x = READY.x, y = READY.y;
  if (plan !== 'ndg') return [[BOOTS.edge[0], y + BOOTS.edge[1]]];
  return [[x + BOOTS.near, y + BOOTS.front], [x + BOOTS.near, y - BOOTS.behind], [x + BOOTS.seat[0], y - BOOTS.behind], [x + BOOTS.seat[0], y + BOOTS.seat[1]]];
}
function updBoots() {
  if (G.mode !== 'ready') return;
  let c = G.cat;
  if (!c) {
    if (!G.idle) return;
    c = G.cat = { x: BOOTS.from, y: READY.y + BOOTS.front, dir: 1, st: 'walk', t: 0, plan: '', leg: 0 };
  }
  // another lead, and he gets up and goes to where he sits with them
  const plan = LEADS[G.pick] === 'ndg' ? 'ndg' : 'edge';
  if (c.plan !== plan) { c.plan = plan; c.leg = 0; c.st = 'walk'; c.t = 0; }
  c.t++;
  if (c.st !== 'walk') return;
  const way = bootsWay(plan), [gx, gy] = way[c.leg];
  if (c.t % BOOTS.slow) {
    if (c.y !== gy && (c.x === gx || c.t & 1)) c.y += sign(gy - c.y);
    if (c.x !== gx) { c.dir = sign(gx - c.x); c.x += c.dir; }
  }
  if (c.x === gx && c.y === gy && ++c.leg >= way.length) { c.st = 'sit'; c.t = 0; c.dir = 1; }
}

// ---- the title plays itself ----------------------------------------------------
// Where somebody set it (G.demos): the handheld file does, as a cabinet left
// alone shows its game, and the page never does. A title nobody has touched
// for `wait` steps plays a little of a stage by itself. The stand-in plays
// (botPlayer), and its buttons are the game's for those steps. The lead and
// the stage come from the count of how many times it has played, never from
// the game's dice: the three leads in turn and the five stages in turn, so
// fifteen plays show every pair. It opens on the street, with no card before
// it and no tune, and the gore is as Settings has it.
//
// Any button, a tap, the lead's fall or `most` steps ends it at the title, and
// the press that ends it does nothing else. A stage the stand-in clears inside
// those steps has its clear, and that ends it too. Nothing of it is kept or
// scored: what a run does not set for itself is put back as it was (the lead
// chosen, and the count the dice take their numbers from), nobody idles in it,
// and the drawing shows no status bar, the title's words and `word`.
// A first cut, and every line of it the creator's to change.
const DEMO = { wait: 1200, most: 2400, word: 'Demo' };
// Whether anything is asked of the game this step: a button down, or a tap.
function asked() {
  if (G.tap) return true;
  for (const k of NAMES) if (In.held[k] || In.hit[k]) return true;
  return false;
}
function startDemo() {
  const n = G.played++;
  G.demo = { t: 0, prev: {}, pick: G.pick, lead: G.lead, nextId: G.nextId };
  G.practice = false;
  startRun(LEADS[n % LEADS.length], n % STAGES.length);
  G.mode = 'play';
}
function endDemo() {
  const d = G.demo;
  exitToMenu();
  G.demo = null;
  G.pick = d.pick; G.lead = d.lead; G.nextId = d.nextId;
  G.alone = 0;
}
// The stand-in's buttons for this step of it, read as In.poll reads them.
function demoHands(d) {
  const o = botPlayer(), held = {}, hit = {};
  for (const k of NAMES) { held[k] = !!o[k]; hit[k] = held[k] && !d.prev[k]; }
  d.prev = held; In.held = held; In.hit = hit;
}

// ---- the screens around a run ----------------------------------------------
function update() {
  if (G.bare) { G.tap = null; return; }
  G.t++;
  // the title's own play: anything asked ends it and is spent; otherwise this step's buttons are the stand-in's
  const d = G.demo, own = d ? [In.held, In.hit] : null;
  if (d) {
    if (asked() || ++d.t > DEMO.most) { endDemo(); G.tap = null; return; }
    demoHands(d);
  }
  // the title's own showing of the records board has no buttons either: whatever is asked ends it, and is spent
  if (G.show) { updShow(); G.tap = null; return; }
  const any = In.hit.a || In.hit.start || In.hit.b;
  if (In.hit.mute) { Sfx.setMuted(!Sfx.muted); settingsChanged(); }
  switch (G.mode) {
    case 'title':
      // the press that leaves the title opens the slots, where the game has them, and ready otherwise
      if (any) { if (G.slots) toSlots(); else toReady(); Sfx.play('start'); }
      // left alone long enough, where the title plays itself, it does
      if (G.demos && !any) { if (asked()) G.alone = 0; else if (++G.alone >= DEMO.wait) titleTurn(); }
      break;
    case 'ready': {
      // the card that asks before a kept run is dropped has the buttons while it is up
      if (G.ask) { updAsk(); break; }
      let moved = 0;
      if (In.hit.left) moved = -1;
      if (In.hit.right) moved = 1;
      let go = In.hit.a || In.hit.start;
      // a tap on Head out heads out, and a tap to either side of the lead changes the lead
      if (G.tap) {
        const b = READY.btn, x = G.tap.x, y = G.tap.y;
        go = x >= b.x - 4 && x < b.x + b.w + 4 && y >= b.y - 4 && y < b.y + b.h + 4;
        if (!go && y < b.y - 4) moved = x < READY.x - READY.side ? -1 : x > READY.x + READY.side ? 1 : 0;
      }
      // while the slot holds a run, ready is that run's: its lead stands there, and no other can be chosen
      const kept = G.slot && G.slot.run;
      if (kept) { moved = 0; G.pick = LEADS.indexOf(kept.lead); }
      if (moved) { G.pick = (G.pick + moved + 3) % 3; Sfx.play('select'); }
      // where a slot is open, Down goes down the rows under Head out or Resume, and Up comes back
      const rows = readyList();
      if (G.readyAt >= rows.length) G.readyAt = 0;
      if (In.hit.down && G.readyAt < rows.length - 1) { G.readyAt++; Sfx.play('select'); }
      else if (In.hit.up && G.readyAt > 0) { G.readyAt--; Sfx.play('select'); }
      if (go && G.t > 12) {
        const row = rows[G.readyAt];
        if (row === 'list') { toList(); Sfx.play('select'); }
        else if (row === 'fresh') { G.ask = { what: 'fresh', at: 0 }; G.t = 0; Sfx.play('select'); }
        else if (row === 'resume') { Sfx.play('start'); resumeRun(); }
        // a run heads out, and where a slot is open its first door is written
        else { Sfx.play('start'); G.practice = false; startRun(LEADS[G.pick]); keepDoor(); }
      }
      break;
    }
    case 'slots': updSlots(); break;
    case 'name': updName(); break;
    case 'list': updList(); break;
    case 'board': updBoard(); break;
    case 'intro':
      if (++G.introT > 110 || (G.introT > 20 && any)) { G.mode = 'play'; tune(PLACES[G.stage].music); }
      break;
    case 'play':
      // Start opens the game's own card, or where a host owns the pause, asks for the bare one
      if (In.hit.start) { if (G.cards) setPause(!G.paused); else hold(true); Sfx.play('pause'); }
      else if (G.paused) updMenu();
      if (!G.paused && G.mode === 'play') updPlay();
      break;
    case 'clear': {
      G.clearT++;
      const p = G.p;
      if (p.st === 'free' && G.clearT > 30) { p.st = 'win'; p.t = 0; }
      if (G.clearT === BELOW.knock) knocks();
      const keep = In.hit;
      In.hit = {};
      updPlay();
      In.hit = keep;
      if (G.clearT > 190 || (G.clearT > 80 && any)) {
        p.st = 'free';
        // a practice ends at its clear; a run goes on to the next stage, or to the receipt after its last
        if (G.practice) endPractice();
        else if (G.stage < G.last) { startStage(G.stage + 1); keepDoor(); }
        else { G.mode = 'end'; G.endT = 0; settle(true); }
      }
      break;
    }
    case 'continue': {
      G.count--;
      if (G.count % 60 === 59 && G.count > 60) Sfx.play('tick');
      if (any && G.count < 9 * 60 + 30) {
        const p = G.p;
        G.continues++; p.hp = p.maxHp; p.lag = p.hp; p.st = 'getup'; p.t = 0; p.inv = 130; p.chambers = Math.max(p.chambers, 3);
        for (const f of G.foes) if (!f.boss && !f.crate && hittable(f) && Math.abs(f.x - p.x) < 70) { f.st = 'fall'; f.vz = 3; f.vx = sign(f.x - p.x) * 2; }
        G.mode = 'play'; Sfx.play('rise'); tune(G.boss && G.boss.st !== 'dead' ? 'boss' : PLACES[G.stage].music);
      } else if (G.count <= 0) { G.mode = 'over'; G.endT = 0; Sfx.play('over'); settle(false); }
      break;
    }
    case 'over':
      if (++G.endT > 50 && any) toReady();
      break;
    case 'end':
      if (G.endT === 0) Sfx.play('clear');
      if (++G.endT > 90 && any) toReady();
      break;
  }
  // the lead's fall ends the title's play, and so does the end of a clear; then the buttons are the player's again
  if (G.demo && G.mode !== 'play' && G.mode !== 'clear') endDemo();
  if (G.mode !== 'title') G.alone = 0;
  if (own) [In.held, In.hit] = own;
  updIdle();
  updBoots();
  G.tap = null;
}
