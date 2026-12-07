/**
 * The web game's rules, played by the stand-in and written down: one line of
 * the state every twenty steps. test/parity.lua writes the same lines from
 * the Lua, and test/parity.sh compares the two. With `gore` after the lead the
 * run has the gore setting on, and must write the very same lines: the paint
 * is a look, and these lines are the rules.
 *   node apps/game-brawler/test/trace.mjs ndg
 *   node apps/game-brawler/test/trace.mjs ndg gore
 *
 * With `shop` after the lead, the stand-in is the one that buys from the
 * vending machine on Jersey Avenue, and each line ends with whether it has.
 *   node apps/game-brawler/test/trace.mjs ndg shop
 *
 * With `machine`, a lead and a script, the lead stands at the machine with the
 * wave at the shop a step from locking and $20 in hand, and the script is
 * played with nobody else at the buttons: a number is that many steps, a
 * button's name is one step with it pressed, `$4` puts that much in hand, and
 * `quiet` ends the wave and stands the lead back at the machine. Each token
 * writes a line, which ends with the hits that have landed on the machine.
 *   node apps/game-brawler/test/trace.mjs machine keith "a 12 quiet 3 a 12"
 *
 * With `lift` after the lead, the stand-in is the one that takes the service
 * lift in the stairwell, and each line ends with how far along the lift is.
 *   node apps/game-brawler/test/trace.mjs ndg lift
 *
 * With `lift`, a lead and a script, the lead stands in the stairwell with the
 * wave before the lift just over, and the script is played with nobody else at
 * the buttons: a number is that many steps, a button's name is one step with
 * it pressed, `hold:9` is nine steps with Hit held down and `right:9` nine
 * with the way on held, `door` stands the lead in the lift's doors, `floor` at
 * the doors on the floor's nearest row and `beside` at the wall a step past
 * them, `at:370:184` anywhere, `die` brings a die on and `quiet` sends every die away. Each token
 * writes a line, which ends with the lift, the hall's bills still lying, and
 * the knockouts.
 *   node apps/game-brawler/test/trace.mjs lift keith "door 30 a 60"
 *
 * With `chip` after the lead, the stand-in is the one that stays for the die
 * with a chipped corner on Jersey Avenue, and each line ends with that die
 * (its state, which of its two dice it is on, the hits it has left) and
 * whether the run has had it.
 *   node apps/game-brawler/test/trace.mjs sug chip
 *
 * With `chip`, a lead and a script, the lead stands on Jersey Avenue with the
 * wave the chipped die stands in over and nobody else on the screen, off the
 * die's row, and a line is written every step. A number is that many steps
 * with nobody at the buttons, a button's name one step with it pressed. `row`
 * stands the lead on the die's row a throw away, `off` off it, `near` beside
 * the die; `to:1250` holds the way on until the lead is that far along;
 * `walk:120` is that many steps of the plain stand-in, and `hunt` is the one
 * that stays, until the die has paid and its bills are in hand; `stage`
 * starts the stage again. A line is the step, the word of the script, the
 * wave, the lock, the screen, the lead (state, place, height, health), the
 * bills, the knockouts, the die (as above, then its step, place, facing,
 * wait and whether its own second die put it down), whether the run has had
 * it, every die in the air (place, speed, which of the two, whose), every
 * pickup (place, worth), and how many stand on the stage.
 *   node apps/game-brawler/test/trace.mjs chip keith "row 210 hunt stage 5"
 *
 * With `taker`, a lead and a script, the lead stands on Jersey Avenue as the
 * taker's wave opens, with the dollar laid and the taker alone of the wave's
 * dice still to come, and a line is written every step. A number is that many
 * steps with nobody at the buttons, a button's name one step with it pressed.
 * `chicken:150:190` and `shell:140:186` lay a heal or a shell so far along
 * the screen on that row; `takes` plays on until the bill is under its arm;
 * `by` stands the lead in its way, facing it; `walk:300` is that many steps
 * of the plain stand-in; `stage` opens the wave again. A line is the step,
 * the word of the script, the wave, the lock, the lead (state, place,
 * health), the bills, the knockouts, the taker (state, place, facing, what
 * it carries, whether it is still a taker, its hits), what lies on the floor
 * (kind, place, worth), how many stand on the stage and how many are to come.
 *   node apps/game-brawler/test/trace.mjs taker sug "takes by a 30 walk:300"
 *
 * With `crate`, a lead and a script, the lead stands in the stairwell's hall
 * a little short of the crate with a die under it, the first wave over, and a
 * line is written every step. A number is that many steps with nobody at the
 * buttons, a button's name one step with it pressed. `right:60` and `left:1`
 * hold a way for that many steps; `lock` holds the way on until a wave
 * locks; `quiet` sends the wave's dice away and leaves the crate; `by` stands
 * the lead beside it, facing it; `done` ends the stage's last wave;
 * `walk:300` is that many steps of the plain stand-in; `stage` begins the
 * stage again. A line is the step, the word of the script, the mode, the
 * wave, the lock, the screen, the lead (state, place, facing, health), the
 * bills, the knockouts, the die (whether it is still a crate, has got up
 * once, is up now and is walking, then its state, place, facing, hits, step
 * and wait), how many stand on the stage, how many are to come, what lies on
 * the floor, and the words in the air.
 *   node apps/game-brawler/test/trace.mjs crate ndg "30 right:60 40 left:1 30 right:1 60"
 *
 * With `wind`, a lead and a script, the lead stands on the waterfront bridge
 * inside the stretch the wind crosses, the first wave over and nothing on the
 * floor, and a line is written every step. A number is that many steps with
 * nobody at the buttons, a button's name one step with it pressed.
 * `bill:600:200`, `chicken:600:200` and `shell:600:200` lay a dollar, a heal
 * or a shell at that place on the stage; `air:600:200` drops a dollar there,
 * still in the air; `gust` brings the next gust on the next step; `at:560:190`
 * stands the lead there; `right:60`, `left:60`, `up:20` and `down:20` hold a
 * way for that many steps; `walk:300` is that many steps of the plain
 * stand-in; `stage` begins the stage again. A line is the step, the word of
 * the script, the mode, the screen, the lead (state, place), the bills, the
 * gust (its step, and the scrap's place), the gusts so far, the steps to the
 * next, and what lies on the floor (kind, place, height, whether the wind
 * has it).
 *   node apps/game-brawler/test/trace.mjs wind ndg "bill:600:200 chicken:620:204 gust 100"
 *
 * With `cart` after the lead, the outing is the practice room and the stand-in
 * is the one that works its cart, for six thousand steps or until the lead is
 * put out, and each line ends with the cart: its place, its speed, its wheels,
 * the steps it has been at rest, and who it has hit this pass.
 *   node apps/game-brawler/test/trace.mjs ndg cart
 *
 * With `cart`, a lead and a script, the lead stands in the practice room with
 * nobody coming, and the script is played with nobody else at the buttons: a
 * number is that many steps, a button's name is one step with it pressed,
 * `mash:40` is forty steps with Hit pressed every fourth, `right:9` and
 * `left:9` nine steps with that way held, `at:60:186` stands the lead there,
 * facing the cart, `cart:128` stands the cart there at rest, `roll:-24` sets it
 * rolling at that many tenths of a pixel a step, `die:200` stands a Roller
 * there on the cart's row with its wait over (`die:200:wait` with a long wait
 * still to go), and `quiet` sends every die away. Each token writes a line:
 * the lead, the cart (place, speed, wheels, rest, flash, who it has hit), each
 * die, the knockouts, the bills, and what lies on the floor or flies.
 *   node apps/game-brawler/test/trace.mjs cart ndg "at:74:186 a 30 mash:60 200"
 *
 * With `ready` and a script, it starts at the title with nobody at the buttons
 * and walks the screens around a run: a number is that many steps, a button's
 * name is one step with it pressed, `receipt` takes the run under way straight
 * to its receipt and `over` to its game over. Each press writes a line: the
 * screen, the lead chosen, the lead of the last run, and the screen's count.
 *   node apps/game-brawler/test/trace.mjs ready "20 a 20 right a"
 *
 * With `slots`, a script and what the store starts with, it starts at the
 * title with the slots and the practice room on, as the handheld file has
 * them, and walks the slot screen, the initials, ready, the practice list, a
 * practice, a run and the card that erases: a number is that many steps, a
 * button's name is one step with it pressed, `fall` puts the lead out where
 * they stand, `toclear` lets the stand-in play until a stage is cleared and
 * `toend` until the run's receipt. Each press writes a line: the screen,
 * ready's chosen row, whether the outing is a practice, the stage, the lead,
 * whether a cart stands, the pause, the bills and the continues, and then the
 * slots as shelfLine in headless.mjs has them, the speed, and the records
 * board as boardLine has it. After the last press the store's files are
 * written out whole, the board's as the fourth, and the ones set aside. The
 * store is this visit's memory: `fresh` starts with nothing in it, `used`
 * with a slot that has cleared two stages as Stitch-Up Girl and holds a line
 * no build knows, a file cut off halfway, and an empty place, `board` with a
 * slot whose last clear waits for a board that is full, `late` with three
 * slots that each keep a run, two of them runs this build cannot take up, and `torn` with a
 * slot and a board cut off halfway.
 *   node apps/game-brawler/test/trace.mjs slots "20 a 20 a" fresh
 *
 * With `demo` and a script, it starts at the title as the handheld file has
 * it, where a title left alone plays itself, with nobody at the buttons: a
 * number is that many steps, a button's name is one step with it pressed, and
 * `fall` puts the lead out where they stand. A line is written at each press,
 * on the step a play begins and the step it ends, and every twentieth step
 * while one is on: the screen, the play's count of steps, how many plays there
 * have been, the steps the title has been left alone, the lead chosen and the
 * lead of the last run, the stage, ready's row, whether the outing is a
 * practice, the count the dice take their numbers from, the count of the idles,
 * the sound, and then the lead and the fight. With `gore` after the script
 * the gore is on, as the handheld file comes, and with `board` after that
 * the records board has two lines, so the title shows it in turn with its
 * play: a line is written on the step it comes up and the step it goes.
 *   node apps/game-brawler/test/trace.mjs demo "1250 a 5 a" gore
 *
 * With `sound` and a script, it walks the pause with the Sound test row in
 * Settings, as the handheld file has it: a number is that many steps of the
 * stand-in's play, a button's name is one step with it pressed, and each press
 * writes a line: the screen, the pause, the card and its row, how many rows it
 * has, the sound chosen and its name, whether the room is up for it, the tune
 * the game has asked for, and the settings. By ear, it writes the room going
 * down and up as well as every sound and tune. A lead after the script plays
 * that lead.
 *   node apps/game-brawler/test/trace.mjs sound "300 start down a up up a right a"
 *
 * With `idle`, a lead and a script, it starts at ready with that lead chosen
 * and nobody at the buttons, and writes a line every step: the screen, the
 * steps nothing has been asked for, how many idles have begun, and the idle
 * while one is on, with what its own dice gave it (her wait and her smoke, the
 * tag team's three dice). Then Boots, once he has come in: where he is, the
 * way he faces, whether he walks or sits and for how long, where he is going,
 * and the frame he is drawn in. A number is that many steps, a button's name
 * one step with it pressed.
 *   node apps/game-brawler/test/trace.mjs idle keith "700 a 500 b 300"
 *
 * With `menu` and a script, it walks the pause instead: a number in the
 * script is that many steps of the stand-in's play, a button's name is one
 * step with that button pressed, and each press writes a line.
 *   node apps/game-brawler/test/trace.mjs menu "40 start down a"
 * A lead after the script plays that lead instead of Never Die Guy, which is
 * how the walk reaches Clausen on her call (Keith Man and Mr. Kevin meet her
 * on the skyway). A line ends with whether she has told the call the run is
 * back, and how many lines hang over anybody.
 *   node apps/game-brawler/test/trace.mjs menu "1700 start start" keith
 *
 * The walk and the monkey play with the pause's fourth row on, as the handheld
 * file has it: something stands where the game's closing would be, and counts.
 *
 * With `mash` or `twitch`, a lead, a seed and a count of steps, the monkey of
 * headless.mjs plays instead (as itself, or as fits of the stand-in), and a
 * line is written every twenty steps and at the last. The monkey starts with
 * the gore setting on, so its lines hold the paint to the Lua's too, and with
 * the slots and the practice room, as the handheld file has them, kept in
 * memory. With `room` last it starts in the practice room.
 *   node apps/game-brawler/test/trace.mjs twitch sug 7 40000
 *   node apps/game-brawler/test/trace.mjs mash keith 3 20000 room
 *
 * With `late`, it writes one number: the first seed under which the twitching
 * monkey, as Stitch-Up Girl, dodges an escort's swing late and the look runs
 * whole, or 0. `test/parity.sh` plays that seed through both languages.
 *   node apps/game-brawler/test/trace.mjs late
 * With `talk` and a way of walking, it stands Keith Man and Mr. Kevin on Jersey
 * Avenue's long walk, short of the mark, and writes a line every step: the
 * wave, whether it is locked, whether Mr. Kevin has asked, what is owed, the
 * dice standing, and every line being said with where the drawing puts it.
 * `quiet` walks to the mark and stands until Keith Man has answered, then
 * lets the stand-in play on; `cut` starts past the mark and dashes for the
 * lock, and the stand-in fights the wave to its last die and a little beyond.
 *   node apps/game-brawler/test/trace.mjs talk cut
 *
 * With `punch` and a lead, it stands the lead alone with one Tosser a throw
 * away on their row and writes a line every step, through three throws. The
 * first is met by the lead's first jab, begun so that the jab opens with the
 * die just inside its reach; the second is left alone; the third is met by a
 * jab begun too soon, which is spent before the die is there. A line is the
 * step, the throw, the lead (state, step of it, health, place), the game's
 * stop, the Tosser (state, pips, place), the knockouts, the marks, and every
 * shot: its kind, whose it is, where, how fast, what it costs, how long it has.
 *   node apps/game-brawler/test/trace.mjs punch sug
 *
 * With `round`, a lead and an order, it plays the bridge's round of 4-5-6:
 * the lead stands in the wave that carries it and is kept on full health, and
 * the script puts out the die that came with each face of the order in turn,
 * as the last blow on it would (no pips, off its feet), waiting for each to
 * come on and to come to rest. Then the stand-in plays on. A line every second
 * step: the round's count and its payout beside the bills and what lies on the
 * floor. `456` must pay and any other order must not.
 *   node apps/game-brawler/test/trace.mjs round ndg 456
 * With `head` and a script, it stages Stitch-Up Girl's late dodges: `run:2`
 * starts a run and stands her at whoever waits for her on that stage (counted
 * from 0), and `late:4:up` puts that escort's swing four steps from the end of
 * its wind with her inside it, dashes her the way named (up, down, back, on or
 * none) and writes a line a step for the 46 steps after. The dice are sent away.
 *   node apps/game-brawler/test/trace.mjs head "run:2 late:4:up"
 *
 * With `drum` and a script, Keith Man stands alone at the skyway's door: a
 * number is that many steps with no button down, a button's name is one step
 * with that button pressed, and every step writes a line of the special, the
 * taps on the dome and the sparks round its rim.
 *   node apps/game-brawler/test/trace.mjs drum "120 s a a a a 50"
 *
 * With `heard` before any of those, the same play is written down by ear: a
 * line for every sound and every tune the rules ask for, with the step it was
 * asked on. A sound moves no rule, so the lines above cannot hold one, and
 * these do.
 *   node apps/game-brawler/test/trace.mjs heard keith
 *   node apps/game-brawler/test/trace.mjs heard mash keith 11 30000
 *
 * With `elbow` and who, it stands a lead on the skyway between two Rollers,
 * one in reach in front and one coming up behind, lands two jabs on the one in
 * front, and takes the third Hit with the way behind held. A line is a step:
 * the lead's state, blow, place and facing, then each die's hits left, state,
 * place and speed along the row, then the knockouts. `ndg` throws the elbow
 * and does not turn; `sug` has none, so she turns round and kicks; `clausen`
 * is Never Die Guy with Clausen behind him where the second Roller was, who
 * steps out of the elbow as she steps out of any swing (her line is her call,
 * her state and her row).
 *   node apps/game-brawler/test/trace.mjs elbow ndg
 */
import { boardLine, chipLine, lateSeed, load as loadPage, monkey, playThrough, shelfLine, slotStore, stateLine } from '../headless.mjs';

// These lines are the rules, and the rules open with the gore off in both
// languages (G in src/50-game.js, and handheld/game.lua). The page turns it on
// as it comes (src/65-keep.js, December 6, 2026), as the handheld's main file
// does, and neither is a rule: every walk here starts as the Lua's starts,
// and a walk with the gore on says so itself.
function load(opts) {
  const g = loadPage(opts);
  g.G.gore = false;
  return g;
}

const heard = process.argv[2] === 'heard';
const argv = process.argv.slice(heard ? 3 : 2);
const lead = argv[0] || 'ndg';
const r = (v) => Math.round(v * 1000);
const lines = [];
// By ear: the step is the count of times the buttons were read, in whichever loop reads them.
const sounds = [];
function listen(g) {
  if (!heard) return;
  let now = 0;
  const poll = g.In.poll;
  g.In.polls = 0;
  g.In.poll = function () { now++; this.polls = now; return poll.call(this); };
  g.Sfx.play = (name) => { sounds.push(`${now} ${name}`); };
  g.Sfx.music = (name) => { sounds.push(`${now} tune ${name || 'off'}`); };
}
if (lead === 'mash' || lead === 'twitch') {
  const g = load();
  const [who, seed, steps] = [argv[1] || 'ndg', +argv[2] || 1, +argv[3] || 20000];
  g.G.onClose = () => {};
  // the slots and the practice room too, as the handheld file has them; with `room` last, the monkey starts in the room
  g.G.rooms = true;
  g.G.slots = slotStore();
  g.G.practice = argv[4] === 'room';
  g.G.gore = true;
  listen(g);
  g.startRun(who);
  g.In.bot = monkey(g, seed, lead === 'twitch');
  for (let n = 1; n <= steps; n++) {
    g.In.poll(); g.update();
    if (n % 20 === 0 || n === steps) lines.push(stateLine(g, n));
  }
} else if (lead === 'late') {
  lines.push(String(lateSeed()));
} else if (lead === 'punch') {
  const g = load();
  const { G, In } = g, who = argv[1] || 'ndg', a = g.HEROES[who].combo[0];
  g.startRun(who); G.mode = 'play';
  const p = G.p;
  p.x = G.cam + 100;
  g.spawnFoe(g.parseFoes('t3')[0], 0);
  const f = G.foes[0];
  f.x = p.x + 92; f.y = p.y; f.cool = 0; f.side = 1;
  const PLAN = ['timed', 'none', 'soon'];
  let throws = 0, die = null, pressed = false;
  for (let n = 1; n <= 3000; n++) {
    const coming = G.shots.find((s) => s.kind === 'die' && !s.hero);
    if (coming && coming !== die) { die = coming; throws++; pressed = false; }
    if (throws > PLAN.length) break;
    if (coming && !pressed) {
      const way = PLAN[throws - 1], ahead = (die.x - p.x) * p.dir, v = Math.abs(die.vx);
      if ((way === 'timed' && ahead <= a.x1 + 4 + (a.pre + 1) * v) || (way === 'soon' && ahead <= a.x1 + 4 + (a.pre + a.act + 2) * v + 2)) { In.press('a'); pressed = true; }
    }
    In.poll(); g.update();
    lines.push([n, throws, p.st, p.t, p.hp, r(p.x), G.stop, f.st, f.pips, r(f.x), G.kos, G.fx.length,
      ...G.shots.map((s) => `${s.kind}:${s.hero ? 1 : 0}:${r(s.x)}:${r(s.vx)}:${s.dmg}:${s.life}`)].join(' '));
  }
} else if (lead === 'talk') {
  const g = load();
  const { G, In, TALK } = g, cut = argv[1] === 'cut';
  g.startRun('keith'); g.startStage(TALK.stage);
  G.mode = 'play'; G.wave = TALK.wave; G.cam = g.STAGES[TALK.stage].waves[TALK.wave - 1].lock;
  G.p.x = cut ? TALK.mark + 120 : TALK.mark - 80; G.kev.x = G.p.x - 17;
  let n = 0, held = {};
  In.bot = () => held;
  const step = () => {
    G.p.hp = G.p.maxHp;
    In.poll(); g.update(); n++;
    const o = G.owed, cam = Math.round(G.cam);
    lines.push([n, G.wave, G.locked ? 1 : 0, G.asked ? 1 : 0, o ? `${o.t}/${o.cut ? 1 : 0}` : '-', g.liveFoes(), G.fx.length,
      ...G.fx.filter((f) => f.kind === 'said').map((f) => `${f.over}:${f.t}:${f.hold}:${g.saidAt(f, cam).join(',')}:${f.lines.join('|')}`)].join(' '));
  };
  const talking = () => G.owed || G.fx.some((f) => f.kind === 'said');
  if (cut) {
    // straight for the lock, with a dash whenever there is one, then the wave to its last die
    while (!G.locked && n < 600) { held = { right: true, d: n % 30 === 0 }; step(); }
    In.bot = g.botPlayer;
    while (G.wave === TALK.wave && n < 6000) step();
  } else {
    while (!G.asked && n < 600) { held = { right: true }; step(); }
    held = {};
    while (talking() && n < 1200) step();
    In.bot = g.botPlayer;
  }
  for (let i = 0; i < 300; i++) step();
} else if (lead === 'round') {
  const g = load();
  const { G, In } = g, who = argv[1] || 'ndg', order = (argv[2] || '456').split('').map(Number);
  g.startRun(who); g.startStage(3); G.mode = 'play';
  G.wave = G.waves.findIndex((w) => w.round); G.cam = G.waves[G.wave].lock; G.p.x = G.cam + 100;
  let n = 0;
  const step = () => {
    G.p.hp = G.p.maxHp; In.poll(); g.update(); n++;
    if (n % 2) return;
    let fx = 0, pips = 0;
    for (const f of G.foes) { fx += f.x; pips += f.pips; }
    lines.push([n, G.wave, G.round, G.payout ? G.payout.t : -1, G.bills, G.items.length, G.foes.length, r(fx), pips, G.p.st, r(G.p.x)].join(' '));
  };
  for (const face of order) {
    let f = null;
    for (let i = 0; i < 600 && !f; i++) { f = G.foes.find((o) => o.face === face && g.hittable(o)) || null; if (!f) step(); }
    if (!f) throw new Error(`no ${face} came on`);
    f.pips = 0; f.st = 'fall'; f.vz = 3.5; f.vx = 0;
    for (let i = 0; i < 200 && f.st !== 'ko'; i++) step();
  }
  In.bot = g.botPlayer;
  for (let i = 0; i < 400; i++) step();
} else if (lead === 'machine') {
  const g = load();
  const { G, In } = g;
  g.startRun(argv[1] || 'ndg'); g.startStage(g.MACHINE.stage); G.mode = 'play';
  const m = G.machine, p = G.p;
  const home = () => { p.x = m.x - 18; p.y = m.y + 2; p.z = 0; p.dir = 1; p.st = 'free'; p.inv = 0; p.hp = p.maxHp - 50; p.lag = p.hp; };
  G.wave = m.after - 1; G.cam = G.waves[G.wave].lock - 1; G.bills = 20; home();
  let n = 0, hits = 0;
  const step = () => { const was = m.flash; In.poll(); g.update(); n++; if (m.flash > was) hits++; };
  for (const tok of (argv[2] || '').split(' ').filter(Boolean)) {
    if (/^\d+$/.test(tok)) for (let i = 0; i < +tok; i++) step();
    else if (tok[0] === '$') G.bills = +tok.slice(1);
    else if (tok === 'quiet') { G.foes = []; G.queue = []; G.shots = []; G.items = []; step(); home(); }
    else { In.press(tok); step(); }
    lines.push([n, tok, G.mode, G.wave, G.locked ? 1 : 0, G.bills, G.bought ? 1 : 0, G.items.length, p.hp, p.st, p.chambers, G.frames, hits].join(' '));
  }
} else if (lead === 'lift') {
  const g = load();
  const { G, In, LIFT } = g;
  listen(g);
  g.startRun(argv[1] || 'ndg'); g.startStage(LIFT.stage); G.mode = 'play';
  const p = G.p;
  const stand = (x, y) => { p.x = x; p.y = y; p.z = 0; p.vx = p.vy = 0; p.dir = 1; p.st = 'free'; p.t = 0; p.atk = null; p.combo = 0; p.comboT = 0; p.inv = 0; p.dashT = 0; };
  G.wave = LIFT.after; G.cam = G.waves[LIFT.after - 1].lock; stand(LIFT.x, g.FLOOR_TOP + 2);
  let n = 0, held = {};
  In.bot = () => held;
  const step = () => { In.poll(); g.update(); n++; };
  for (const tok of (argv[2] || '').split(' ').filter(Boolean)) {
    const [what, count, row] = tok.split(':');
    if (/^\d+$/.test(tok)) for (let i = 0; i < +tok; i++) step();
    else if (what === 'hold' || what === 'right') { held = what === 'hold' ? { a: true } : { right: true }; for (let i = 0; i < +count; i++) step(); held = {}; }
    else if (what === 'at') stand(+count, +row);
    else if (tok === 'door') stand(LIFT.x, g.FLOOR_TOP + 2);
    else if (tok === 'floor') stand(LIFT.x, g.FLOOR_BOT);
    else if (tok === 'beside') stand(LIFT.x + LIFT.wide + 6, g.FLOOR_TOP + 2);
    else if (tok === 'die') g.spawnFoe(g.parseFoes('r2')[0], 0);
    else if (tok === 'quiet') { G.foes = []; G.queue = []; G.shots = []; }
    else { In.press(tok); step(); }
    const l = G.lift;
    lines.push([n, tok, G.wave, G.locked ? 1 : 0, r(G.cam), p.st, r(p.x), r(p.y), G.bills, G.items.length, G.go, l.st, l.t, G.items.filter((it) => it.hall).length, G.kos].join(' '));
  }
} else if (lead === 'chip') {
  const g = load();
  const { G, In, CHIP } = g;
  listen(g);
  g.startRun(argv[1] || 'ndg');
  const p = G.p;
  const stand = (x, y) => { p.x = x; p.y = y; p.z = 0; p.vx = p.vy = 0; p.dir = 1; p.st = 'free'; p.t = 0; p.atk = null; p.combo = 0; p.comboT = 0; p.inv = 0; p.dashT = 0; };
  // Jersey Avenue with the wave the chipped die stands in over: the screen where that wave locked, and nobody else on it
  const open = () => { g.startStage(CHIP.stage); G.mode = 'play'; G.wave = 3; G.cam = G.waves[2].lock; G.props = []; stand(CHIP.x - 100, CHIP.y - 30); };
  open();
  let n = 0, held = {}, tok = '';
  In.bot = () => held;
  const step = () => {
    In.poll(); g.update(); n++;
    const f = G.foes.find((o) => o.chip);
    lines.push([n, tok, G.wave, G.locked ? 1 : 0, r(G.cam), p.st, r(p.x), r(p.y), r(p.z), p.hp, G.bills, G.kos, chipLine(g),
      f ? [f.t, r(f.x), r(f.y), f.dir, f.cool, f.returned ? 1 : 0].join(':') : '-', G.chipPaid ? 1 : 0,
      G.shots.map((s) => [r(s.x), r(s.vx), s.chip || 0, s.hero ? 1 : 0].join(':')).join(',') || '-',
      G.items.map((it) => [r(it.x), it.val].join(':')).join(',') || '-', G.foes.length].join(' '));
  };
  for (tok of (argv[2] || '').split(' ').filter(Boolean)) {
    const [what, count] = tok.split(':');
    if (/^\d+$/.test(tok)) for (let i = 0; i < +tok; i++) step();
    else if (tok === 'row') stand(CHIP.x - 100, CHIP.y);
    else if (tok === 'off') stand(CHIP.x - 100, CHIP.y - 30);
    else if (tok === 'near') stand(CHIP.x - 20, CHIP.y);
    else if (tok === 'stage') open();
    else if (what === 'to') { held = { right: true }; for (let i = 0; i < 2000 && p.x < +count; i++) step(); held = {}; }
    else if (what === 'walk') { In.bot = g.botPlayer; for (let i = 0; i < +count; i++) step(); In.bot = () => held; }
    // the stand-in that stays, until the die has paid and its bills are in hand, or for a long while
    else if (tok === 'hunt') { In.bot = g.botHunter; for (let i = 0; i < 2000 && !(G.chipPaid && !G.items.length); i++) step(); In.bot = () => held; }
    else { In.press(tok); step(); }
  }
} else if (lead === 'taker') {
  const g = load();
  const { G, In } = g;
  listen(g);
  g.startRun(argv[1] || 'ndg');
  const p = G.p;
  const stand = (x, y, dir) => { p.x = x; p.y = y; p.z = 0; p.vx = p.vy = 0; p.dir = dir || 1; p.st = 'free'; p.t = 0; p.atk = null; p.combo = 0; p.comboT = 0; p.inv = 0; p.dashT = 0; };
  // the taker, once it is in and for as long as it is on the stage, whatever it has become since
  let who = null;
  const taker = () => { who = who || G.foes.find((f) => f.taker) || null; return who && G.foes.includes(who) && !who.gone ? who : null; };
  // the stage whose waves have the taker, as its wave opens: the lead well to the left of the screen, the bill laid,
  // and of the wave's dice the taker alone still to come
  let stage = 0, wave = 0;
  for (let i = 0; i < g.STAGES.length; i++) g.STAGES[i].waves.forEach((w, k) => { if ((w.foes || '').includes('$')) { stage = i; wave = k; } });
  const open = () => {
    g.startStage(stage); G.mode = 'play'; G.props = []; G.wave = wave; G.cam = G.waves[wave].lock; who = null;
    stand(G.cam + 41, 190);
    In.poll(); g.update();
    G.queue = G.queue.filter((q) => q.taker);
  };
  open();
  let n = 0, held = {}, tok = '';
  In.bot = () => held;
  const step = () => {
    In.poll(); g.update(); n++;
    const f = taker();
    lines.push([n, tok, G.wave, G.locked ? 1 : 0, p.st, r(p.x), r(p.y), p.hp, G.bills, G.kos,
      f ? [f.st, r(f.x), r(f.y), f.dir, f.holds, f.taker ? 1 : 0, f.pips].join(':') : '-',
      G.items.filter((it) => !it.gone).map((it) => [it.kind, r(it.x), r(it.y), it.val].join(':')).join(',') || '-', G.foes.length, G.queue.length].join(' '));
  };
  for (tok of (argv[2] || '').split(' ').filter(Boolean)) {
    const [what, a, b] = tok.split(':');
    if (/^\d+$/.test(tok)) for (let i = 0; i < +tok; i++) step();
    else if (tok === 'stage') open();
    // a heal or a shell lying on the floor, so far along the screen and on that row
    else if (what === 'chicken' || what === 'shell') G.items.push({ kind: what, x: G.cam + +a, y: +b, z: 0, vz: 0, val: 0, t: 14, gone: false });
    // on until the taker has a bill under its arm, or for a long while
    else if (tok === 'takes') for (let i = 0; i < 2000 && !(taker() && taker().holds); i++) step();
    // the lead stood beside the taker, on the side it is making for, and facing it
    else if (tok === 'by') { const f = taker(); stand(f.x + f.dir * 20, f.y, -f.dir); }
    else if (what === 'walk') { In.bot = g.botPlayer; for (let i = 0; i < +a; i++) step(); In.bot = () => held; }
    else { In.press(tok); step(); }
  }
} else if (lead === 'crate') {
  const g = load();
  const { G, In, CRATE } = g;
  listen(g);
  g.startRun(argv[1] || 'ndg');
  const p = G.p;
  const stand = (x, y, dir) => { p.x = x; p.y = y; p.z = 0; p.vx = p.vy = 0; p.dir = dir || 1; p.st = 'free'; p.t = 0; p.atk = null; p.combo = 0; p.comboT = 0; p.inv = 0; p.dashT = 0; };
  // the stairwell with its first wave over, the screen come on to the hall, and the lead a little short of the crate
  let f = null;
  const open = () => { g.startStage(CRATE.stage); G.mode = 'play'; G.props = []; G.items = []; G.wave = 1; G.cam = CRATE.x - 150; stand(CRATE.x - 16, CRATE.y + 14); f = g.crateDie(); };
  open();
  let n = 0, held = {}, tok = '';
  In.bot = () => held;
  const step = () => {
    In.poll(); g.update(); n++;
    lines.push([n, tok, G.mode, G.wave, G.locked ? 1 : 0, r(G.cam), p.st, r(p.x), r(p.y), p.dir, p.hp, G.bills, G.kos,
      G.foes.includes(f) ? [f.crate ? 1 : 0, f.woke ? 1 : 0, f.up ? 1 : 0, f.moving ? 1 : 0, f.st, r(f.x), r(f.y), f.dir, f.pips, f.t, f.cool].join(':') : '-',
      G.foes.length, G.queue.length, G.items.length, G.fx.filter((o) => o.kind === 'word').map((o) => o.str).join(',') || '-'].join(' '));
  };
  for (tok of (argv[2] || '').split(' ').filter(Boolean)) {
    const [what, a] = tok.split(':');
    if (/^\d+$/.test(tok)) for (let i = 0; i < +tok; i++) step();
    else if (tok === 'stage') open();
    else if (what === 'right' || what === 'left') { held = { [what]: true }; for (let i = 0; i < +a; i++) step(); held = {}; }
    // the way on held until a wave locks, or for a long while
    else if (tok === 'lock') { held = { right: true }; for (let i = 0; i < 2000 && !G.locked; i++) step(); held = {}; }
    // every die of the wave sent away and none to come: the crate alone is left
    else if (tok === 'quiet') { G.foes = G.foes.filter((o) => o === f); G.queue = []; G.shots = []; }
    // the lead stood beside it, facing it
    else if (tok === 'by') stand(f.x - 20, f.y, 1);
    // the last wave over: the stage is done
    else if (tok === 'done') { G.foes = G.foes.filter((o) => o === f); G.queue = []; G.locked = false; G.wave = G.waves.length; }
    else if (what === 'walk') { In.bot = g.botPlayer; for (let i = 0; i < +a; i++) step(); In.bot = () => held; }
    else { In.press(tok); step(); }
  }
} else if (lead === 'wind') {
  const g = load();
  const { G, In } = g;
  listen(g);
  g.startRun(argv[1] || 'ndg');
  const p = G.p;
  const stage = g.PLACES.findIndex((st) => st.wind), span = g.PLACES[stage].wind;
  const stand = (x, y) => { p.x = x; p.y = y; p.z = 0; p.vx = p.vy = 0; p.dir = 1; p.st = 'free'; p.t = 0; p.atk = null; p.combo = 0; p.comboT = 0; p.inv = 0; p.dashT = 0; };
  // the bridge with its first wave over and nothing on its floor, the screen inside the stretch and short of the next lock
  const open = () => { g.startStage(stage); G.mode = 'play'; G.props = []; G.items = []; G.wave = 1; G.cam = span[0] + 4; stand(G.cam + 100, 200); };
  open();
  let n = 0, held = {}, tok = '';
  In.bot = () => held;
  const step = () => {
    In.poll(); g.update(); n++;
    const w = G.gust;
    lines.push([n, tok, G.mode, r(G.cam), p.st, r(p.x), r(p.y), G.bills, w ? [w.t, r(w.x), r(w.y)].join(':') : '-', G.gusts, G.windAt - G.t,
      G.items.map((it) => [it.kind, r(it.x), r(it.y), r(it.z), it.blown ? 1 : 0].join(':')).join(',') || '-'].join(' '));
  };
  for (tok of (argv[2] || '').split(' ').filter(Boolean)) {
    const [what, a, b] = tok.split(':');
    if (/^\d+$/.test(tok)) for (let i = 0; i < +tok; i++) step();
    else if (tok === 'stage') open();
    else if (tok === 'gust') G.windAt = G.t + 1;
    else if (what === 'bill' || what === 'chicken' || what === 'shell') G.items.push({ kind: what, x: +a, y: +b, z: 0, vz: 0, val: what === 'bill' ? 1 : 0, t: 14, gone: false });
    // a dollar as a die drops one: up off the floor and on its way down
    else if (what === 'air') G.items.push({ kind: 'bill', x: +a, y: +b, z: 6, vz: 2.6, val: 1, t: 0, gone: false });
    else if (what === 'at') stand(+a, +b);
    else if (what === 'right' || what === 'left' || what === 'up' || what === 'down') { held = { [what]: true }; for (let i = 0; i < +a; i++) step(); held = {}; }
    else if (what === 'walk') { In.bot = g.botPlayer; for (let i = 0; i < +a; i++) step(); In.bot = () => held; }
    else { In.press(tok); step(); }
  }
} else if (lead === 'cart') {
  const g = load();
  const { G, In } = g;
  listen(g);
  G.practice = true; g.startRun(argv[1] || 'ndg'); G.mode = 'play';
  // nobody comes in until the script's own die has been and gone
  G.queue = []; G.spawnT = 1e9;
  const p = G.p, c = G.cart;
  const stand = (x, y) => { p.x = x; p.y = y; p.z = 0; p.vx = p.vy = 0; p.dir = c.x >= x ? 1 : -1; p.st = 'free'; p.t = 0; p.atk = null; p.combo = 0; p.comboT = 0; p.inv = 0; p.dashT = 0; };
  let n = 0, held = {};
  In.bot = () => held;
  const step = () => { In.poll(); g.update(); n++; };
  for (const tok of (argv[2] || '').split(' ').filter(Boolean)) {
    const [what, a, b] = tok.split(':');
    if (/^\d+$/.test(tok)) for (let i = 0; i < +tok; i++) step();
    else if (what === 'mash') for (let i = 0; i < +a; i++) { if (i % 4 === 0) In.press('a'); step(); }
    else if (what === 'right' || what === 'left') { held = { [what]: true }; for (let i = 0; i < +a; i++) step(); held = {}; }
    else if (what === 'at') stand(+a, +b);
    else if (what === 'cart') { c.x = +a; c.v = 0; c.hit = []; c.rest = g.CART.tick * g.CART.last; }
    else if (what === 'roll') { c.v = +a / 10; c.hit = []; }
    else if (what === 'die') {
      g.spawnFoe(g.parseFoes('r3')[0], 0);
      const f = G.foes[G.foes.length - 1];
      f.x = +a; f.y = c.y; f.cool = b === 'wait' ? 999 : 0; f.oy = 0; f.side = f.x >= p.x ? 1 : -1;
    }
    else if (tok === 'quiet') { G.foes = []; G.queue = []; G.shots = []; G.spawnT = 1e9; }
    else { In.press(tok); step(); }
    lines.push([n, tok, G.mode, p.st, r(p.x), r(p.y), p.hp, p.dir, p.chambers, G.stop, r(c.x), r(c.v), c.turn, c.rest, c.flash, c.hit.join(',') || '-',
      G.foes.map((f) => `${f.st}:${f.pips}:${r(f.x)}:${f.dir}`).join(',') || '-', G.kos, G.bills, G.items.length, G.shots.length].join(' '));
  }
} else if (lead === 'head') {
  const g = load(), { G, In } = g;
  const WAYS = { up: { up: true }, down: { down: true }, back: { left: true }, on: { right: true }, none: {} };
  let n = 0;
  const step = () => { for (const f of G.foes) if (!f.boss) f.gone = true; G.queue.length = 0; In.poll(); g.update(); n++; };
  for (const tok of (argv[1] || '').split(' ').filter(Boolean)) {
    const [what, a, way] = tok.split(':');
    if (what === 'run') {
      g.startRun('sug'); g.startStage(+a); G.mode = 'play';
      G.wave = G.waves.findIndex((w) => w.boss); G.cam = G.waves[G.wave].lock; G.p.x = G.cam + 100;
      while (!G.boss) step();
      continue;
    }
    const p = G.p, b = G.boss;
    p.x = G.cam + 120; p.y = 190; p.z = 0; p.vx = 0; p.vy = 0; p.dir = 1; p.st = 'free'; p.t = 0; p.atk = null; p.dashT = 0; p.inv = 0; p.hp = p.maxHp;
    b.x = p.x + 40; b.y = p.y; b.dir = -1; b.hp = b.maxHp; b.st = 'wind'; b.t = g.BOSSES[b.boss].wind - +a;
    G.stop = 0;
    In.bot = () => WAYS[way]; In.press('d');
    for (let i = 0; i <= 46; i++) {
      step(); In.bot = null;
      const hd = G.head;
      lines.push([n, tok, p.st, r(p.x), r(p.y), p.hp, p.dir, b.st, b.t, hd ? hd.st : '-', hd ? hd.t : 0, hd ? r(hd.x) : 0, hd ? r(hd.y) : 0, hd ? hd.dir : 0, G.parted ? 1 : 0].join(' '));
    }
  }
} else if (lead === 'drum') {
  const g = load();
  const { G, In } = g;
  listen(g);
  g.startRun('keith');
  let n = 0;
  const step = () => {
    In.poll(); g.update(); n++;
    const p = G.p;
    lines.push([n, G.mode, p.st, p.t, p.taps, p.tapT, G.rim, G.dome, G.stop, p.chambers, G.shots.length].join(' '));
  };
  for (const tok of (argv[1] || '').split(' ').filter(Boolean)) {
    if (/^\d+$/.test(tok)) { for (let i = 0; i < +tok; i++) step(); continue; }
    In.press(tok); step();
  }
} else if (lead === 'elbow') {
  const g = load();
  const { G, In } = g, who = argv[1] || 'ndg';
  g.startRun(who === 'clausen' ? 'ndg' : who);
  G.mode = 'play'; G.locked = true;
  const p = G.p;
  p.x = 120;
  const die = (x, cool) => {
    g.spawnFoe({ kind: 'roller', pips: 4, left: x < p.x }, 0);
    const f = G.foes[G.foes.length - 1];
    f.x = x; f.y = p.y; f.oy = 0; f.cool = cool;
    return f;
  };
  // the one in front has no mind to strike; the one behind is on its way in to
  const front = die(p.x + 18, 999);
  let behind = null;
  if (who === 'clausen') { g.spawnBoss('clausen'); behind = G.boss; behind.x = behind.tx = p.x - 30; behind.y = behind.ty = p.y; behind.dir = 1; } else behind = die(p.x - 34, 0);
  let n = 0, held = {};
  In.bot = () => held;
  const step = (hit) => {
    if (hit) In.press('a');
    In.poll(); g.update(); n++;
    const f = behind;
    lines.push([n, G.stop, p.st, p.atk ? p.atk.pose : '-', p.t, p.combo, p.landed ? 1 : 0, p.dir, r(p.x), p.hp,
      front.pips, front.st, r(front.x), r(front.vx), ...(f.boss ? [f.hp, f.st, r(f.x), r(f.y)] : [f.pips, f.st, r(f.x), r(f.vx)]), G.kos].join(' '));
  };
  // a Hit as soon as the blow under way is spent and the game is not held on a hit
  const next = () => { for (let i = 0; i < 60 && (G.stop > 0 || p.t < p.atk.pre + p.atk.act); i++) step(false); };
  step(true); next();
  step(true); next();
  held = { left: true }; step(true);
  for (let i = 0; i < 12; i++) step(false);
  held = {};
  for (let i = 0; i < 60; i++) step(false);
} else if (lead === 'ready') {
  const g = load();
  const { G, In } = g;
  let n = 0;
  const step = () => { In.poll(); g.update(); n++; };
  for (const tok of (argv[1] || '').split(' ').filter(Boolean)) {
    if (/^\d+$/.test(tok)) { for (let i = 0; i < +tok; i++) step(); continue; }
    // a run taken straight to its receipt, or to its game over
    if (tok === 'receipt' || tok === 'over') { G.mode = tok === 'over' ? 'over' : 'end'; G.endT = 0; continue; }
    In.press(tok); step();
    lines.push([n, tok, G.mode, G.pick, G.lead, G.t].join(' '));
  }
} else if (lead === 'slots') {
  const g = load();
  const { G, In } = g;
  listen(g);
  G.rooms = true;
  const form = g.SLOTS.form;
  const late = (health, rules) => 'run.lead=ndg\nrun.stage=3\nrun.seed=1000\n' + health + '\nrun.chambers=2\nrun.gross=43\nrun.spent=5\nrun.knockouts=31\nrun.steps=6100\nrun.continues=1\nrun.turbo=0\nrun.clock=61\nrun.dice=40\n' + rules + 'run.paid=machine\nrun.had=\n';
  const store = slotStore(argv[2] === 'used' ? {
    0: form + '\ninitials=KEV\nplayed=7300\nbest.sug=1 30 9000 40\ncleared.sug=1 3\nlater=a line no build knows\nend=1\n',
    1: form + '\ninitials=CUT\nplayed=12',
  } : argv[2] === 'board' ? {
    // a slot whose last clear still waits for the board, and a board that holds ten for Never Die Guy, a line for
    // Stitch-Up Girl, one under other rules, one for a lead no build knows and a line no build knows
    0: form + '\ninitials=KEV\nplayed=7300\npost=ndg standard 1 KEV 0 150 20000 80 7000\nlater=a line no build knows\nend=1\n',
    3: g.BOARD.form + '\n' + [240, 220, 200, 180, 160, 140, 120, 100, 80, 60].map((b, i) => `clear=ndg standard 1 ${'ABCDEFGHIJ'[i].repeat(3)} 0 ${b} 20000 80 ${i + 1}`).join('\n')
      + '\nclear=sug standard 1 BZC 1 100 9000 50 300\nclear=ndg standard 2 OLD 0 999 100 99 5\nclear=zed standard 1 ZZZ 0 1 1 1 1\nlater=a line no build knows\nend=1\n',
  } : argv[2] === 'torn' ? {
    // a slot, and a board cut off halfway
    0: form + '\ninitials=KEV\nplayed=7300\nend=1\n',
    3: g.BOARD.form + '\nclear=ndg standard 1 AAA 0 240 20000',
  } : argv[2] === 'late' ? {
    // three slots that each keep a run at the third door with $38 in hand: one kept under other rules, one with more
    // health than the lead has, and one from before the number of the rules was kept, which is a run like any other
    0: form + '\ninitials=KEV\nplayed=7300\nbills=12\n' + late('run.health=77', 'run.rules=2\n') + 'end=1\n',
    1: form + '\ninitials=BZC\nplayed=7300\nbills=12\n' + late('run.health=999', 'run.rules=1\n') + 'end=1\n',
    2: form + '\ninitials=OLD\nplayed=7300\nbills=12\n' + late('run.health=77', '') + 'end=1\n',
  } : {});
  G.slots = store;
  let n = 0;
  const step = () => { In.poll(); g.update(); n++; };
  const until = (modes) => { In.bot = g.botPlayer; for (let i = 0; i < 60 * 60 * 30 && !modes.includes(G.mode); i++) step(); In.bot = null; };
  for (const tok of (argv[1] || '').split(' ').filter(Boolean)) {
    if (/^\d+$/.test(tok)) { for (let i = 0; i < +tok; i++) step(); continue; }
    // the lead put out where they stand, with nothing left to get up on
    if (tok === 'fall') { const p = G.p; p.hp = 0; p.st = 'dead'; p.t = 0; p.hookUsed = true; continue; }
    // the stand-in at the buttons until a stage is cleared, or until the run's receipt
    if (tok === 'toclear') { until(['clear', 'end', 'title', 'ready', 'list']); lines.push([n, tok, G.mode, G.stage, shelfLine(g)].join(' ')); continue; }
    if (tok === 'toend') { until(['end', 'title', 'ready', 'list']); lines.push([n, tok, G.mode, G.stage, shelfLine(g)].join(' ')); continue; }
    In.press(tok); step();
    lines.push([n, tok, G.mode, G.readyAt, G.practice ? 1 : 0, G.stage, G.lead, G.cart ? 1 : 0, G.paused ? 1 : 0, G.bills, G.continues, shelfLine(g), G.speed, boardLine(g)].join(' '));
  }
  for (let i = 0; i < 4; i++) for (const ln of (i in store.files ? store.files[i] : '(none)').split('\n')) lines.push(`file ${i}: ${ln}`);
  store.asides.forEach((text, i) => { for (const ln of text.split('\n')) lines.push(`aside ${i}: ${ln}`); });
} else if (lead === 'demo') {
  const g = load();
  const { G, In, Sfx } = g;
  listen(g);
  // with `board` last, the records board has a line for Never Die Guy and one for Keith Man and Mr. Kevin
  G.demos = true; G.rooms = true; G.onClose = () => {}; G.gore = argv[2] === 'gore';
  G.slots = slotStore(argv[3] === 'board' ? { 3: g.BOARD.form + '\nclear=ndg standard 1 KEV 0 174 19344 91 7000\nclear=keith standard 1 BZC 0 226 13440 86 900\nend=1\n' } : {});
  let n = 0, was = false, shown = false;
  const line = (tok) => {
    const p = G.p;
    lines.push([n, tok, G.mode, G.demo ? G.demo.t : -1, G.played, G.alone, G.pick, G.lead, G.stage, G.readyAt, G.practice ? 1 : 0, G.nextId, G.mused, Sfx.muted ? 1 : 0,
      ...(p ? [r(p.x), r(p.y), p.hp, p.st, G.bills, G.kos, G.foes.length, G.wave, G.frames, G.stains.length] : [])].join(' '));
  };
  const step = (tok) => {
    In.poll(); g.update(); n++;
    const on = !!G.demo;
    if (tok || on !== was || (on && n % 20 === 0)) line(tok || (on !== was ? (on ? 'begins' : 'ends') : '-'));
    was = on;
    // the title's own showing of the records board, the step it comes up and the step it goes
    if (!!G.show !== shown) { shown = !shown; lines.push([n, shown ? 'shows' : 'hides', G.mode, G.alone, boardLine(g)].join(' ')); }
  };
  for (const tok of (argv[1] || '').split(' ').filter(Boolean)) {
    if (/^\d+$/.test(tok)) { for (let i = 0; i < +tok; i++) step(); continue; }
    // the lead put out where they stand, with nothing left to get up on
    if (tok === 'fall') { const p = G.p; p.hp = 0; p.st = 'dead'; p.t = 0; p.hookUsed = true; continue; }
    In.press(tok); step(tok);
  }
} else if (lead === 'sound') {
  const g = load();
  const { G, In, Sfx } = g;
  listen(g);
  // by ear, the room going down and up too
  if (heard) Sfx.hush = (on) => { sounds.push(`${g.In.polls} hush ${on ? 'on' : 'off'}`); };
  G.onClose = () => {};
  G.soundTest = true;
  g.startRun(argv[2] || 'ndg');
  let n = 0;
  const step = () => { In.poll(); g.update(); n++; };
  for (const tok of (argv[1] || '').split(' ').filter(Boolean)) {
    if (/^\d+$/.test(tok)) { In.bot = g.botPlayer; for (let i = 0; i < +tok; i++) step(); In.bot = null; continue; }
    In.press(tok); step();
    lines.push([n, tok, G.mode, G.paused ? 1 : 0, G.menu, G.at, g.menuRows().length, G.testAt, g.soundName(G.testAt).replace(' ', '_'), G.testing ? 1 : 0, G.tune || '-',
      Sfx.muted ? 1 : 0, G.speed, G.buttons, G.gore ? 1 : 0, G.frames, r(G.p.x)].join(' '));
  }
} else if (lead === 'idle') {
  const g = load();
  const { G, In } = g;
  g.toReady(); G.pick = g.LEADS.indexOf(argv[1] || 'ndg');
  let n = 0;
  const step = () => {
    In.poll(); g.update(); n++;
    const o = G.idle;
    const c = G.cat;
    lines.push([n, G.mode, G.still, G.mused, o ? [o.kind, o.t, o.turns, o.rest, o.puffs.map((p) => `${p.at}/${p.x}/${p.drift}`).join(';') || '-', o.dice.map((d) => `${d.x}/${d.y}/${d.face}/${d.spin}`).join(';') || '-'].join(' ') : 'none',
      c ? ['cat', c.x, c.y, c.dir, c.st, c.t, c.plan, c.leg, g.bootsFrame(c)].join(' ') : 'nocat'].join(' '));
  };
  for (const tok of (argv[2] || '').split(' ').filter(Boolean)) {
    if (/^\d+$/.test(tok)) { for (let i = 0; i < +tok; i++) step(); continue; }
    In.press(tok); step();
  }
} else if (lead === 'menu') {
  const g = load();
  const { G, In, Sfx } = g;
  let closed = 0;
  G.onClose = () => { closed++; };
  g.startRun(argv[2] || 'ndg');
  let n = 0;
  const step = () => { In.poll(); g.update(); n++; };
  for (const tok of (argv[1] || '').split(' ').filter(Boolean)) {
    if (/^\d+$/.test(tok)) { In.bot = g.botPlayer; for (let i = 0; i < +tok; i++) step(); In.bot = null; continue; }
    In.press(tok); step();
    lines.push([n, tok, G.mode, G.paused ? 1 : 0, G.menu, G.at, Sfx.muted ? 1 : 0, G.speed, G.buttons, G.frames, r(G.p.x), g.menuRows().length, closed,
      G.gore ? 1 : 0, G.stains.length, G.drops.length, G.told ? 1 : 0, G.fx.filter((f) => f.kind === 'note').length].join(' '));
  }
} else {
  const shop = argv[1] === 'shop', lift = argv[1] === 'lift', cart = argv[1] === 'cart', chip = argv[1] === 'chip';
  playThrough(lead, {
    gore: argv[1] === 'gore',
    shop,
    lift,
    cart,
    chip,
    // the room has no end of its own: its walk is so many steps, or until the lead is put out
    ...(cart ? { limit: 6000 } : {}),
    listen,
    each(g, n) {
      if (n % 20) return;
      const { G } = g, p = G.p;
      let fx = 0, fy = 0, pips = 0;
      for (const f of G.foes) { fx += f.x; fy += f.y; pips += f.boss ? f.hp : f.pips; }
      lines.push([n, G.mode, G.stage, G.wave, r(G.cam), r(p.x), r(p.y), r(p.z), p.hp, p.st, p.chambers, G.bills, G.kos,
        G.foes.length, r(fx), r(fy), pips, G.items.length, G.shots.length, G.continues, G.frames].join(' ') + (shop ? (G.bought ? ' 1' : ' 0') : '') + (lift ? ' ' + (G.lift ? G.lift.st : '-') : '')
        + (cart && G.cart ? ' ' + [r(G.cart.x), r(G.cart.v), G.cart.turn, G.cart.rest, G.cart.hit.join(',') || '-'].join(' ') : '')
        + (chip ? ' ' + chipLine(g) + ' ' + (G.chipPaid ? 1 : 0) : ''));
    },
  });
}
console.log((heard ? sounds : lines).join('\n'));
