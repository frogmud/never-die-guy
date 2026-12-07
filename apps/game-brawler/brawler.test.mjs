/**
 * The brawler stays whole: the committed page and the committed handheld file
 * are what their sources build, a stand-in can finish the game with every
 * lead, the handheld's rules agree with the web game's wherever LuaJIT is
 * there to play them, the pause and its settings do what he asked of them,
 * the gore is paint and moves no rule, the second escort's rush puts out the
 * dice it runs through, a Tosser's die goes back off a timed blow, Never Die
 * Guy's back elbow is his alone and reaches only behind him, the one
 * exchange is said when it should be and moves no rule either, the bridge's
 * round of 4-5-6 pays in its order and in no other, a combo's last hit bowls
 * one die into the next and no further, the stairwell's lift is taken by one
 * fresh press in its open doors or left for the hall and its bills, and both
 * ways leave by the same door, the practice room is opened by the handheld's
 * practice list alone and is no part of a run, its cart rolls a short way off a jab
 * and a long way off a combo's last hit, is sent back by a die, leaves a wall
 * once and rests clear of it, and hits each one in its way once a pass, the
 * die with a chipped corner stands off the route on Jersey Avenue, holds no
 * wave, throws a fast die and then a slow one from behind its back, and pays
 * a second pickup when that second die, punched back, puts it down, the
 * taker walks to a bill and not to the lead, leaves with it by the nearer
 * edge as no knockout, and drops it at the first blow that lands, the die
 * under a crate in the stairwell's hall walks only behind the lead's back
 * and never in a lock, holds no wave, and is a Roller after the one blow
 * that breaks the crate, ready
 * is the one screen before a run
 * and the one it comes back to, a title left alone plays a little of a stage
 * by itself where the handheld file says so and gives the title back at any
 * press, Settings plays every sound and tune by its name there and keeps
 * nothing of it, the handheld file has three save slots between its title and
 * ready, a file each, which keep a player's initials, time, best receipts and
 * cleared stages and move no rule, a file that cannot be read is a damaged
 * slot and is never deleted, a host that is not the game's own page can run
 * it through one seam, and the game keeps the creator's rules for a game.
 *   node --test apps/game-brawler/brawler.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildModule, buildPage, lateSeed, load, monkey, ndgPixel, playThrough, slotStore, sourceFiles, stateLine } from './headless.mjs';
import { LOVE_FILE, drift, files } from './handheld/build.mjs';
import { mix } from './sound-files.mjs';
import { contents, readZip } from '../game-computer/zip.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => fs.readFileSync(path.join(here, f), 'utf8');
const built = files();

test('the committed page is what its sources build', () => {
  assert.ok(read('k-crew-through-jc.html') === buildPage(), 'run node apps/game-brawler/build.mjs');
});

test('the stand-in finishes the game with every lead', () => {
  const g = load();
  for (const lead of g.LEADS) {
    const run = playThrough(lead);
    assert.equal(run.mode, 'end', `${lead} stopped in ${run.mode} on stage ${run.stage + 1} after ${run.steps} steps`);
    assert.equal(run.stage, g.STAGES.length - 1);
    assert.ok(run.continues <= 3, `${lead} needed ${run.continues} continues`);
    // it walks past the vending machine, so its receipt is what it was before there was one
    assert.equal(run.bought, false, `${lead}'s stand-in bought from the machine`);
  }
});

test('a monkey at the buttons breaks nothing', () => {
  // Random buttons, and the stand-in taken by fits of them, for each lead. Every fortieth step is
  // drawn into the canvas, and after every step the state must still be one a game can be in.
  const real = (v, what, n) => assert.ok(Number.isFinite(v), `${what} is ${v} at step ${n}`);
  for (const twitch of [false, true]) {
    for (const [i, lead] of ['ndg', 'sug', 'keith'].entries()) {
      const g = load(), { G, In } = g, cx = g.newCanvas(g.W, g.H)[1], seen = new Set();
      // with the gore on, so the paint is drawn and counted too, until the monkey finds its row
      G.gore = true;
      g.startRun(lead);
      In.bot = monkey(g, 101 + i, twitch);
      for (let n = 1; n <= 10000; n++) {
        In.poll(); g.update();
        if (n % 40 === 0) g.render(cx);
        const p = G.p, who = `${twitch ? 'twitch' : 'mash'} ${lead}`;
        seen.add(p.st);
        for (const k of ['x', 'y', 'z', 'hp', 'lag']) real(p[k], `${who}: the lead's ${k}`, n);
        assert.ok(p.hp <= p.maxHp && p.z >= 0, `${who}: hp ${p.hp}, z ${p.z} at step ${n}`);
        assert.ok(p.chambers >= 0 && p.chambers <= g.CHAMBERS, `${who}: ${p.chambers} chambers at step ${n}`);
        real(G.cam, `${who}: the camera`, n);
        assert.ok(G.foes.length <= 12 && G.fx.length <= 80 && G.items.length <= 40 && G.shots.length <= 40,
          `${who}: ${G.foes.length} hands, ${G.fx.length} marks, ${G.items.length} things, ${G.shots.length} shots at step ${n}`);
        for (const f of G.foes) for (const k of ['x', 'y', 'z']) real(f[k], `${who}: a hand's ${k}`, n);
        assert.ok(G.drops.length <= g.PAINT.flying && G.stains.length <= g.PAINT.held, `${who}: ${G.drops.length} drops, ${G.stains.length} stains at step ${n}`);
        for (const d of G.drops) for (const k of ['x', 'y', 'z']) real(d[k], `${who}: a drop's ${k}`, n);
        assert.ok(G.gore || G.drops.length + G.stains.length === 0, `${who}: paint with the gore off at step ${n}`);
        assert.ok(G.at >= 0 && G.at < g.menuRows().length, `${who}: row ${G.at} at step ${n}`);
        // her head is off her shoulders only while she is on her feet, and nobody else's ever is
        if (G.head) assert.ok(lead === 'sug' && ['off', 'taut', 'bow'].includes(G.head.st) && !['hurt', 'fall', 'down', 'getup', 'dead'].includes(p.st), `${who}: a head ${G.head.st} with the lead in ${p.st} at step ${n}`);
        assert.ok(g.STAGES[G.stage], `${who}: stage ${G.stage} at step ${n}`);
      }
      // it did fight: the monkey jumped, kicked, dashed and spent a chamber, and the twitching stand-in was hit
      for (const st of twitch ? ['atk', 'jump', 'hurt', 'spec'] : ['atk', 'jump', 'jkick', 'spec', 'dash']) assert.ok(seen.has(st), `${twitch ? 'twitch' : 'mash'} ${lead} never reached ${st}`);
    }
  }
});

test('the committed handheld file is what its sources build', () => {
  assert.ok(fs.existsSync(LOVE_FILE), 'run node apps/game-brawler/handheld/build.mjs');
  assert.deepEqual(drift(built, fs.readFileSync(LOVE_FILE)), [], 'run node apps/game-brawler/handheld/build.mjs');
});

test('the handheld file opens as a LÖVE game and holds all it asks for', () => {
  const names = new Set(readZip(fs.readFileSync(LOVE_FILE)).map((e) => e.name));
  for (const f of ['main.lua', 'conf.lua', 'baked.lua', 'art/atlas.png', 'art/atlas-hit.png', 'art/veil.png', 'art/title-sky.png']) {
    assert.ok(names.has(f), `${f} is not in the file`);
  }
  // every sound the rules can ask for, in either language, is a file
  const asked = new Set();
  for (const f of sourceFiles()) for (const m of read(`src/${f}`).matchAll(/Sfx\.play\('(\w+)'\)/g)) asked.add(m[1]);
  for (const m of read('handheld/game.lua').matchAll(/Sfx\.play\('(\w+)'\)/g)) asked.add(m[1]);
  assert.ok(asked.size > 15, 'the rules no longer name their sounds the way this test reads them');
  for (const name of asked) assert.ok(names.has(`snd/${name}.wav`), `the rules play ${name}, which is not a file`);
  // every picture a required module loads by name is there
  const lua = readZip(fs.readFileSync(LOVE_FILE)).filter((e) => e.name.endsWith('.lua') && e.name !== 'baked.lua').map((e) => contents(e).toString('utf8')).join('\n');
  for (const m of lua.matchAll(/require\('(\w+)'\)/g)) assert.ok(names.has(`${m[1]}.lua`), `${m[1]}.lua is required and not in the file`);
});

// LuaJIT's compiler for ARM64, as these handhelds' systems carry it, dies on
// the rules mid fight (test/arm.sh). The first thing the game does is turn it off.
test('the handheld runs under the interpreter alone', () => {
  const main = read('handheld/main.lua');
  const off = main.indexOf('if jit then jit.off(); jit.flush() end');
  assert.ok(off > 0, 'handheld/main.lua no longer turns the compiler off');
  assert.ok(off < main.indexOf('require('), 'the compiler goes off before anything else is loaded');
  for (const f of ['game.lua', 'draw.lua', 'input.lua', 'sound.lua', 'conf.lua']) assert.ok(!/jit\.on\b/.test(read(`handheld/${f}`)), `${f} turns the compiler back on`);
});

test('every sprite the drawing can ask for is on the sheet', () => {
  const g = load();
  const baked = built.find(([name]) => name === 'baked.lua')[1].toString('utf8');
  const has = (key) => baked.includes(`[${JSON.stringify(key)}] = {`);
  for (const lead of g.LEADS) for (const pose of Object.keys(g.POSES).concat('lie')) assert.ok(has(`${g.HEROES[lead].skin}|${pose}|0`), `${lead} ${pose}`);
  for (const [kind, d] of Object.entries(g.FOES)) {
    for (const pose of ['idle0', 'idle1', 'walk0', 'walk3', 'wind', d.strike, 'hurt', 'crouch', 'lie']) for (let v = 0; v <= 6; v++) assert.ok(has(`${kind}|${pose}|${v}`), `${kind} ${pose} ${v}`);
  }
  for (const kind of ['second', 'first']) for (const pose of ['idle0', 'idle1', 'walk', 'wind', 'hit', 'hurt', 'down']) assert.ok(has(`boss|${kind}|${pose}`), `${kind} ${pose}`);
  // Clausen's three sets (on the call, hands free with the case, and without it), and her two frames of her own
  for (const set of ['c', 'f', 'o']) for (const pose of ['idle0', 'idle1', 'walk0', 'walk1', 'walk2', 'walk3', 'hurt']) assert.ok(has(`boss|clausen|${set}${pose}`), `clausen ${set}${pose}`);
  for (const pose of ['mark', 'set']) assert.ok(has(`boss|clausen|${pose}`), `clausen ${pose}`);
  for (const kind of Object.keys(g.BOSSES)) assert.ok(g.bossPoses(kind).length > 0, kind);
  for (const name of ['chicken', 'bill', 'shell', 'crate', 'can', 'cone', 'die', 'bolt', 'slug', 'phone']) assert.ok(has(`prop|${name}`), name);
  // the paint: every stain the gore setting can leave
  assert.ok(g.stainKinds().length > 40);
  for (const [kind, len] of g.stainKinds()) assert.ok(has(`stain|${kind}|${len}`), `a ${kind} of ${len}`);
  // every plate a heal can wear, every breakable a stage stands up, and each one's cracked drawing
  for (const name of g.PLATES) assert.ok(has(`prop|${name}`), name);
  for (const st of g.STAGES) for (const [kind] of st.props) for (const name of [kind, kind + g.CRACKED]) assert.ok(has(`prop|${name}`), name);
  for (const name of g.BREAKS) assert.ok(has(`prop|${name}${g.CRACKED}`), `${name}, cracked`);
  // the round of 4-5-6: a face for each of its three
  for (const n of g.ROUND.faces) assert.ok(has(`face|${n}`), `the face of a ${n}`);
  // the vending machine, lit and sold
  for (const name of ['machine', 'machine' + g.SOLD]) assert.ok(has(`prop|${name}`), name);
  // the service lift: its cab, and its frame with the doors open, halfway and shut
  assert.deepEqual(Array.from(g.LIFT_ART), ['cab', 'open', 'ajar', 'shut']);
  for (const name of g.LIFT_ART) assert.ok(has(`lift|${name}`), `the lift, ${name}`);
  // the practice room's cart: once for every place its wheels can stand at
  for (let n = 0; n < g.CART_TURNS; n++) assert.ok(has(`cart|${n}`), `the cart, ${n}`);
  // the crate with a die under it, up on its feet: the two places of a step
  for (const n of [0, 1]) assert.ok(has(`crate|${n}`), `the crate on its feet, ${n}`);
  // the die with a chipped corner: a Tosser's frames in its own skin, for every count of hits it can show
  for (const pose of ['idle0', 'idle1', 'walk0', 'walk3', 'wind', g.FOES.tosser.strike, 'hurt', 'lie']) for (let v = 0; v <= g.CHIP.pips; v++) assert.ok(has(`chipped|${pose}|${v}`), `the chipped die, ${pose}, ${v}`);
  // Stitch-Up Girl without her head and without her bow, in every frame she has on her feet, and the two parts on their own
  for (const pose of Object.keys(g.POSES)) for (const v of [1, 2]) assert.ok(has(`sug|${pose}|${v}`), `Stitch-Up Girl, ${pose}, ${v}`);
  for (const part of g.HEAD_PARTS) assert.ok(has(`head|${part}`), `her ${part}`);
  assert.ok(/\n  HEADS = \{/.test(baked) && Object.keys(g.POSES).every((pose) => new RegExp(`\\n    ${pose} = \\{ -?\\d+, -?\\d+ \\},`).test(baked)), 'the handheld does not know where each frame puts her head');
});

test('the display lettering is NDG Pixel as it is drawn', () => {
  const g = load();
  const drawn = fs.readFileSync(path.join(here, '../../scripts/fonts/ndg-pixel/glyphs.txt'), 'utf8');
  // a capital, a descender and a figure, each found in the face's own file row for row
  for (const [ch, name] of [['A', 'A'], ['g', 'g'], ['0', 'zero'], ['?', 'question']]) {
    const d = g.NDG_PIXEL[ch];
    assert.ok(d && d.rows.length > 0, `${ch} is not in the game`);
    assert.ok(new RegExp(`^glyph ${name} U\\+[0-9A-F]{4}[^\\n]*\\n${d.rows.map((r) => r.replace(/\./g, '\\.')).join('\\n')}\\n\\n`, 'm').test(drawn), `${ch} is not the drawing in glyphs.txt`);
  }
  assert.equal(g.NDG_PIXEL.A.rows.length, 12, 'a capital is twelve pixels tall');
  assert.ok(buildPage().includes(ndgPixel()), 'the page does not carry the face');
  // one of the face's pixels is always a whole number of the screen's
  for (const k of Object.values(g.BIG)) assert.ok(Number.isInteger(k) && k >= 1);
  const baked = built.find(([name]) => name === 'baked.lua')[1].toString('utf8');
  assert.ok(/\n  big = \{/.test(baked), 'the handheld sheet has no NDG Pixel');
});

test('the handheld rules agree with the web game, step for step, and its buttons hold', (t) => {
  if (spawnSync('luajit', ['-v']).status !== 0) { t.skip('no LuaJIT on this machine: a cloud session or CI runs test/parity.sh'); return; }
  const run = spawnSync('sh', [path.join(here, 'test/parity.sh')], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stdout + run.stderr);
});

// A place to keep things that writes down every use of it.
function shelf(start = {}) {
  const kept = { ...start }, writes = [];
  return { kept, writes, getItem: (k) => (k in kept ? kept[k] : null), setItem: (k, v) => { kept[k] = String(v); writes.push(k); } };
}
// One step with one button pressed.
function press(g, ...names) { for (const n of names) { g.In.press(n); g.In.poll(); g.update(); } }
// A run under way, in play.
function running({ lead = 'ndg', ...opts } = {}) {
  const g = load(opts);
  g.startRun(lead);
  for (let i = 0; i < 200 && g.G.mode !== 'play'; i++) press(g, 'a');
  assert.equal(g.G.mode, 'play');
  return g;
}

test('the pause holds Resume, Settings and Exit to menu', () => {
  const g = running(), { G } = g;
  press(g, 'start');
  assert.ok(G.paused);
  assert.deepEqual([...g.menuRows()], ['Resume', 'Settings', 'Exit to menu']);
  assert.equal(G.at, 0, 'Resume is chosen on arrival');
  // a paused game does not move
  const frames = G.frames;
  press(g, 'down', 'up', 'left', 'right');
  assert.equal(G.frames, frames);
  // the hit button takes the row chosen
  press(g, 'a');
  assert.ok(!G.paused, 'Resume did not resume');
  // Start resumes from either card, whatever row is chosen
  press(g, 'start', 'down', 'down', 'start');
  assert.ok(!G.paused);
  press(g, 'start', 'down', 'a');
  assert.equal(G.menu, 'settings');
  press(g, 'start');
  assert.ok(!G.paused);
  press(g, 'start');
  assert.equal(G.menu, 'pause', 'the pause opens on its own card');
  // Exit to menu drops the run for the title, and the next run starts clean
  G.bills = 7; G.kos = 3;
  press(g, 'down', 'down', 'a');
  assert.equal(G.mode, 'title');
  assert.ok(!G.paused);
  press(g, 'a');
  assert.equal(G.mode, 'ready');
  for (let i = 0; i < 20; i++) press(g, 'down');
  press(g, 'a');
  assert.equal(G.mode, 'intro');
  assert.deepEqual([G.bills, G.kos, G.frames, G.stage], [0, 0, 0, 0]);
});

// His ask of December 4, 2026, after an evening with it on the console: a way to close the game
// from its own pause. A page cannot close its tab, so the row is the handheld's alone.
test('where the game can close itself the pause has a fourth row, Close game, and the page has none', () => {
  // the page: nothing sets who closes the game, so its pause is the three rows above
  assert.equal(load().G.onClose, null);
  for (const f of sourceFiles()) assert.ok(!/onClose\s*=[^=]/.test(read(`src/${f}`)), `${f} gives the page a Close game row`);
  // set, as the handheld's main file sets it
  const store = shelf();
  const g = running({ storage: store }), { G } = g;
  let closed = 0;
  G.onClose = () => { closed++; };
  press(g, 'start');
  assert.deepEqual([...g.menuRows()], ['Resume', 'Settings', 'Exit to menu', 'Close game']);
  assert.equal(G.at, 0, 'Resume is still the row chosen on arrival');
  // up from Resume goes round to it, and down from it round to Resume
  press(g, 'up');
  assert.equal(G.at, 3);
  press(g, 'down');
  assert.equal(G.at, 0);
  // Settings is as it was, and the pause is no taller than that card, which the screen already holds
  press(g, 'down', 'a');
  assert.deepEqual([...g.menuRows()], ['Sound', 'Speed', 'Buttons', 'Gore', 'Back']);
  press(g, 'down', 'a', 'down', 'down', 'down', 'a');
  assert.deepEqual([G.menu, G.at, G.speed], ['pause', 1, 1]);
  assert.ok(g.menuRows().length <= 4, 'the pause is taller than it was');
  g.render(g.newCanvas(g.W, g.H)[1]);
  // it is not a setting: left and right do nothing on it
  press(g, 'down', 'down', 'left', 'right');
  assert.equal(G.at, 3);
  assert.equal(closed, 0);
  // the hit button takes it: the game is told to close, once, and the rules do nothing else.
  // Nothing is written on the way out: the setting changed above was kept when it changed.
  const before = JSON.stringify([G.mode, G.paused, G.menu, G.at, G.frames, G.speed]), writes = store.writes.length;
  press(g, 'a');
  assert.equal(closed, 1);
  assert.equal(JSON.stringify([G.mode, G.paused, G.menu, G.at, G.frames, G.speed]), before);
  assert.equal(store.writes.length, writes, 'closing wrote something down');
  assert.equal(JSON.parse(Object.values(store.kept)[0]).speed, 1, 'the setting changed before closing was not kept');
  // Exit to menu is still the third row, and still drops the run for the title
  press(g, 'up', 'a');
  assert.equal(G.mode, 'title');
  // the handheld's main file is the one place that sets it, the Lua carries the row, and the chord still leaves
  const main = read('handheld/main.lua');
  assert.ok(main.includes('Game.G.onClose = function() love.event.quit() end'), 'handheld/main.lua no longer closes the game from the pause');
  assert.ok(main.includes('if quitHeld > 20 then Game.keepSlot(); love.event.quit() end'), 'Start and Select together no longer leave, or leave without writing the open slot');
  const lua = read('handheld/game.lua');
  assert.ok(lua.includes("{ 'Resume', 'Settings', 'Exit to menu', 'Close game' }") && lua.includes("row == 'Close game' then SLOT.keep(); G.onClose()"), 'handheld/game.lua has no Close game row');
});

test('Settings holds the sound, the speed, the buttons and the gore, and no difficulty', () => {
  const g = running(), { G, Sfx } = g;
  press(g, 'start', 'down', 'a');
  assert.deepEqual([...g.menuRows()], ['Sound', 'Speed', 'Buttons', 'Gore', 'Back']);
  // the sound: off and on, by the hit button or by left and right, and Select still does it
  press(g, 'a');
  assert.equal(Sfx.muted, true);
  press(g, 'left');
  assert.equal(Sfx.muted, false);
  press(g, 'mute');
  assert.equal(Sfx.muted, true);
  assert.equal(g.valueOf('Sound'), 'Off');
  // the speed: every rate in turn, and round
  assert.equal(g.RATES[0], 1, 'Normal is the game as it was');
  assert.equal(g.RATES.length, g.RATE_NAMES.length);
  for (const rate of g.RATES.slice(1)) assert.ok(rate > 1 && rate <= 1.5, `a turbo of ${rate}`);
  press(g, 'down');
  const names = [];
  for (let i = 0; i < g.RATES.length; i++) { names.push(g.valueOf('Speed')); press(g, 'a'); }
  assert.deepEqual(names, [...g.RATE_NAMES]);
  assert.equal(G.speed, 0);
  press(g, 'left');
  assert.equal(G.speed, g.RATES.length - 1);
  // the buttons: whole layouts, each giving every action a button and no button two actions
  press(g, 'down');
  assert.ok(g.LAYOUTS.length >= 2);
  for (const lay of g.LAYOUTS) {
    for (const set of [lay.pad, lay.keys]) {
      const all = set.hit + set.jump + set.special + set.dash;
      assert.ok(set.hit && set.jump && set.special && set.dash, `${lay.name} leaves an action without a button`);
      assert.equal(new Set(all).size, all.length, `${lay.name} gives one button two actions`);
    }
    assert.deepEqual([...lay.pad.hit + lay.pad.jump + lay.pad.special + lay.pad.dash].sort().join(''), 'ABXY', `${lay.name} does not use the four face buttons`);
  }
  // his word of December 4, 2026: punch with Y, jump with B, special with X, and a dash on A
  assert.deepEqual([g.LAYOUTS[0].pad.hit, g.LAYOUTS[0].pad.jump, g.LAYOUTS[0].pad.special, g.LAYOUTS[0].pad.dash], ['Y', 'B', 'X', 'A'], 'the first layout is the one he asked for');
  // the legend and the keys follow the layout chosen
  for (let i = 0; i < g.LAYOUTS.length; i++) {
    const k = g.LAYOUTS[G.buttons].keys, words = g.say();
    assert.ok(words.legend.join('  ').includes(`${k.hit} hit  ${k.jump} jump  ${k.special} special  ${k.dash} dash`), words.legend.join(' / '));
    for (const line of words.legend) assert.ok(g.textW(line) <= g.W - 8, `"${line}" is wider than the screen`);
    assert.ok(words.layout.includes(`${k.dash} dash`) && g.textW(words.layout) <= g.W - 8, words.layout);
    assert.ok(words.getUp.includes(` ${k.hit} `) && words.menu.startsWith(k.hit));
    assert.deepEqual(['hit', 'jump', 'special', 'dash'].map((a) => g.keyOf('Key' + k[a])), ['a', 'b', 's', 'd']);
    assert.equal(g.keyOf('Semicolon'), 'd', 'the semicolon stands in for V');
    assert.equal(g.keyOf('Space'), 'a');
    press(g, 'right');
  }
  assert.equal(G.buttons, 0);
  // the gore: on as the page comes, off and on by the hit button or by left and right
  press(g, 'down');
  assert.equal(g.valueOf('Gore'), 'On');
  press(g, 'a');
  assert.deepEqual([G.gore, g.valueOf('Gore')], [false, 'Off']);
  press(g, 'left');
  assert.equal(G.gore, true);
  press(g, 'right');
  assert.equal(G.gore, false);
  press(g, 'a');
  assert.deepEqual([G.gore, g.valueOf('Gore')], [true, 'On']);
  // the card with its five rows and its two lines of small print still stands on the screen
  const rowsEnd = 74 + g.menuRows().length * 22 + 4 + 11 + 9;
  assert.ok(rowsEnd <= g.H, `Settings runs to ${rowsEnd} on a screen ${g.H} tall`);
  g.render(g.newCanvas(g.W, g.H)[1]);
  press(g, 'a');
  // Back, and nothing among the rows that could make the game easier or harder
  press(g, 'down', 'a');
  assert.equal(G.menu, 'pause');
  assert.equal(G.at, 1, 'Back returns to the row it came from');
  const src = read('src/50-game.js');
  const rules = src.slice(src.indexOf('// ---- the leads'), src.indexOf('// ---- the settings, out and in')) + src.slice(src.indexOf('// ---- the screens around a run'));
  assert.ok(rules.length > 20000, 'the rules are no longer where this test reads them');
  for (const word of ['G.speed', 'RATES', 'G.buttons', 'LAYOUTS', 'G.gore', 'G.drops', 'G.stains', 'G.spill', 'PAINT']) assert.ok(!rules.includes(word), `the rules read ${word}`);
});

test('the settings are kept between visits, the handheld file keeps its three slots beside them, a slot keeps its run at the last door and its banked bills, the records board is one file beside them, and nothing else is kept', () => {
  const KEY = 'k-crew-through-jc.settings';
  // on the page a whole run keeps nothing
  const store = shelf();
  const g = load({ storage: store });
  g.startRun('sug'); g.In.bot = g.botPlayer;
  for (let n = 0; n < 60 * 60 * 30 && g.G.mode !== 'end'; n++) { g.In.poll(); g.update(); }
  assert.equal(g.G.mode, 'end');
  assert.deepEqual(store.writes, [], 'a run wrote something down');
  // a changed setting is one record under one name: the four settings and no more
  const s2 = shelf();
  const h = running({ storage: s2 });
  h.G.bills = 9; h.G.kos = 4;
  press(h, 'start', 'down', 'a', 'a', 'down', 'right', 'right', 'down', 'right');
  assert.deepEqual(Object.keys(s2.kept), [KEY]);
  assert.deepEqual(JSON.parse(s2.kept[KEY]), { sound: false, speed: 2, buttons: 1, gore: true });
  press(h, 'down', 'a');
  assert.equal(JSON.parse(s2.kept[KEY]).gore, false, 'the gore was turned off and it was not kept');
  press(h, 'start', 'mute');
  assert.equal(JSON.parse(s2.kept[KEY]).sound, true, 'Select changed the sound and it was not kept');
  // and the next visit opens with them
  const again = load({ storage: shelf(s2.kept) });
  assert.deepEqual([again.Sfx.muted, again.G.speed, again.G.buttons, again.G.gore], [false, 2, 1, false]);
  // a record from before the gore was a setting opens with it on, as the page comes
  assert.equal(load({ storage: shelf({ [KEY]: '{"sound":true,"speed":1,"buttons":2}' }) }).G.gore, true);
  // a record that is not one changes nothing, and neither does no place to keep it
  for (const junk of ['{', 'null', '7', '{"speed":9,"buttons":-1,"sound":"yes","gore":1,"bills":50}', '{"speed":1.5,"gore":"on"}']) {
    const j = load({ storage: shelf({ [KEY]: junk }) });
    assert.deepEqual([j.Sfx.muted, j.G.speed, j.G.buttons, j.G.gore, j.G.bills], [false, 0, 0, true, 0], junk);
  }
  const bare = running();
  press(bare, 'start', 'down', 'a', 'down', 'a');
  assert.equal(bare.G.speed, 1);

  // the page names its keeping place in one file, and no other kind of keeping, and fetches nothing
  const page = buildPage();
  for (const word of ['sessionStorage', 'indexedDB', 'document.cookie', 'fetch(', 'XMLHttpRequest', 'http://', 'https://']) {
    assert.ok(!page.includes(word), `the page names ${word}`);
  }
  for (const f of sourceFiles()) assert.equal(read(`src/${f}`).includes('localStorage'), f === '65-keep.js', `${f} and localStorage`);
  assert.equal(read('src/65-keep.js').split('setItem(').length, 2, 'the page writes in more than one place');
  // the handheld writes its settings' one small file, a file a slot and the records board's one file, and one file alone knows how a file is written: keep.lua, the store
  for (const f of fs.readdirSync(path.join(here, 'handheld')).filter((f) => f.endsWith('.lua'))) {
    const lua = read(`handheld/${f}`), store = f === 'keep.lua';
    for (const word of ['love.filesystem.append', 'love.filesystem.newFile', 'socket', 'http', 'io.popen', 'ffi']) assert.ok(!lua.includes(word), `${f} names ${word}`);
    for (const word of ['io.open', 'os.execute', 'os.rename', 'os.remove', 'love.filesystem.write', 'love.filesystem.read', 'love.filesystem.remove']) {
      assert.equal(lua.includes(word), store, `${f} and ${word}`);
    }
  }
  const main = read('handheld/main.lua');
  assert.ok(/Keep\.write\(KEEP, string\.format\('sound=%d\\nspeed=%d\\nbuttons=%d\\ngore=%d\\n'/.test(main), 'the kept file is no longer the four settings');
  assert.deepEqual([...main.matchAll(/Keep\.(write|read|remove|aside)\(([^,)]+)/g)].map((m) => m[1] + ' ' + m[2]),
    ['write KEEP', 'read KEEP', 'read slotFile(n', 'write slotFile(n', 'remove slotFile(n', 'aside slotFile(n'], 'the main file keeps or reads something that is neither the settings, a slot nor the records board');
  assert.ok(/^local KEEP = 'settings\.txt'$/m.test(main));
  // the board is the number after the last slot's, and the one name that is not a slot's
  assert.ok(main.includes("local function slotFile(n) return n == D.BOARD.n and 'records.txt' or string.format('slot%d.txt', n + 1) end"), 'a slot is no longer a file of its own, or the records board is not the one file beside them');
  assert.equal(load().BOARD.n, load().SLOTS.count);
  assert.deepEqual([...main.matchAll(/'([a-z0-9%]+\.txt)'/g)].map((m) => m[1]), ['settings.txt', 'records.txt', 'slot%d.txt'], 'the main file names a kept file that is not the settings, the board or a slot');
  // and no other file of the handheld's asks the store for anything
  for (const f of fs.readdirSync(path.join(here, 'handheld')).filter((f) => f.endsWith('.lua') && f !== 'main.lua' && f !== 'keep.lua')) {
    assert.ok(!/\bKeep\.|require\('keep'\)/.test(read(`handheld/${f}`)), `${f} asks the store for something`);
  }
});

// His word of December 5, 2026: the settings did not come back on his console. Two things
// answer it. The store (handheld/keep.lua) tries three places and trusts one only once it
// has read back what it wrote there; test/kept.sh plays that under LÖVE, a pair of launches
// for each kind of save folder. And Settings says what happened, in one line under its rows,
// where whoever keeps the settings can say: the handheld file does, and the page never does.
test('Settings says whether the settings are kept, where somebody can say, and the page says nothing', () => {
  const frame = (h) => { const [cv, cx] = h.newCanvas(h.W, h.H); h.render(cx); return Buffer.from(cv.data); };
  const at = (h) => { press(h, 'start', 'down', 'a'); assert.equal(h.G.menu, 'settings'); };
  // the page: nothing sets it, and its Settings card is the card it was
  assert.equal(load().G.kept, null);
  for (const f of sourceFiles()) assert.ok(!/\bkept\s*=[^=]/.test(read(`src/${f}`).replace(/const kept = /g, '')), `${f} gives the page a line about the keeping`);
  const g = running(), { G } = g;
  at(g);
  assert.equal(g.keptLine(), null);
  const bare = frame(g);
  // set, as the handheld's main file sets it: one line, under the card's small print, on Settings alone
  G.kept = ['Kept on the card'];
  assert.equal(g.keptLine(), 'Kept on the card');
  const said = frame(g);
  assert.ok(!said.equals(bare), 'the line is not drawn');
  let top = g.H, bottom = -1;
  for (let i = 0; i < said.length; i += 4) if (said[i] !== bare[i] || said[i + 1] !== bare[i + 1] || said[i + 2] !== bare[i + 2]) { const y = Math.floor(i / 4 / g.W); top = Math.min(top, y); bottom = Math.max(bottom, y); }
  const rows = g.menuRows().length;
  assert.ok(top >= g.MENU_Y + rows * g.MENU_STEP + 4 + 22 - 2 && bottom < g.H, `the line is drawn from ${top} to ${bottom}, over the card or off the screen`);
  // it moves nothing: the same rows, the same row chosen, and no button reads it
  assert.deepEqual([...g.menuRows()], ['Sound', 'Speed', 'Buttons', 'Gore', 'Back']);
  press(g, 'down', 'down', 'down', 'down', 'a');
  assert.equal(G.menu, 'pause');
  assert.ok(frame(g).equals((() => { const k = G.kept; G.kept = null; const f = frame(g); G.kept = k; return f; })()), 'the pause card shows the line too');
  // more lines than one are shown one at a time, each held as long as the last, and round again
  press(g, 'a');
  assert.equal(G.menu, 'settings');
  G.kept = ['Not kept on this console', 'First way: Could not set write directory', 'Second way: No such file or directory', 'Third way: Read-only file system'];
  const seen = [];
  for (let n = 0; n < g.KEPT_HOLD * 5; n++) { g.In.poll(); g.update(); if (seen[seen.length - 1] !== g.keptLine()) seen.push(g.keptLine()); }
  assert.ok(seen.length >= 5 && seen.length <= 6, `the lines turned ${seen.length} times`);
  for (const line of G.kept) assert.ok(seen.includes(line), `never shown: ${line}`);
  assert.equal(G.paused, true, 'the fight went on under the card');
  // an empty list is no line
  G.kept = [];
  assert.equal(g.keptLine(), null);
  assert.ok(frame(g).equals((() => { G.kept = null; return frame(g); })()));

  // the store's own words: every one in the small face's letters and whole on the screen's 256 pixels
  const keep = read('handheld/keep.lua');
  const words = [...keep.matchAll(/'((?:Kept|Not kept|First|Second|Third)[^']*)'/g)].map((m) => m[1]);
  assert.deepEqual(words, ['First way', 'Second way', 'Third way', 'Kept on the card', 'Kept on the card, the second way', 'Kept on the card, the third way', 'Not kept on this console']);
  const wide = +keep.match(/^local WIDE = (\d+)$/m)[1];
  assert.ok(g.textW('m'.repeat(wide)) + 6 <= g.W, `a line of ${wide} letters is wider than the screen`);
  for (const str of words) {
    assert.ok(str.length <= wide, str);
    for (const ch of str) assert.ok(ch === ' ' || g.GLYPHS[ch], `the small face has no ${ch}`);
  }
  // a refusal is cut down to the face's letters before it is shown, and the line to the screen's width
  assert.ok(keep.includes(`why:gsub("[^%w %.,:'/%-]", ' ')`) && keep.includes(':sub(1, WIDE)'));
  // the Lua carries the value, the line and its place under the card, and the main file is the one place that sets it
  const lua = read('handheld/game.lua'), draw = read('handheld/draw.lua');
  assert.ok(lua.includes('kept = nil,') && lua.includes(`M.KEPT_HOLD = ${g.KEPT_HOLD}`) && lua.includes('function M.keptLine()'));
  assert.ok(draw.includes("local kept = G.menu == 'settings' and Game.keptLine() or nil") && draw.includes('if kept then small(kept, y + 11, C.g3) end'));
  const main = read('handheld/main.lua');
  assert.equal(main.split('Game.G.kept = Keep.lines()').length - 1, 4, 'the main file tells Settings as the game opens and after every write, the settings\' and a slot\'s');
  assert.ok(main.indexOf('Keep.open()') < main.indexOf('readSettings()\n    Game.G.onSettings'), 'the store is opened before the settings are read');
});

// His word of December 5, 2026: "gore on as default is preferred", taken first for the handheld
// file, where he said it. On December 6, 2026 he gave it for the site's brawler too (the game is
// better with it), so the page and the site's cabinet come with it on: the page's keep turns it on
// before the kept settings are read, as the handheld's main file does. The rules open with it off
// in both languages, so neither default is a rule's, and the handheld file does not move.
test('the gore is on as the handheld file and the page come, a kept setting still wins, and the rules open with it off', () => {
  const KEY = 'k-crew-through-jc.settings';
  assert.equal(load().G.gore, true, 'the page comes with the gore off');
  assert.equal(load({ strict: true }).G.gore, true, 'the game built into a page comes with the gore off');
  assert.equal(load({ storage: shelf({ [KEY]: '{"gore":false}' }) }).G.gore, false, 'a player who turned the gore off on the page finds it on');
  assert.equal(load({ storage: shelf({ [KEY]: '{"gore":true}' }) }).G.gore, true);
  const keep = read('src/65-keep.js');
  const pageOn = keep.indexOf('\nG.gore = true;'), pageKept = keep.indexOf('settingsIn(JSON.parse(');
  assert.ok(pageOn > 0 && pageOn < pageKept, 'the page does not turn the gore on before the kept settings are read');
  assert.equal(keep.split('G.gore = ').length - 1, 1);
  // the page's default is in its keep alone: no other source sets it, and the rules open with it off, as the Lua's do
  for (const file of sourceFiles().filter((f) => f !== '65-keep.js')) assert.ok(!/G\.gore = true/.test(read('src/' + file)), `${file} turns the gore on`);
  assert.ok(/\n {2}gore: false, drops: \[\],/.test(read('src/50-game.js')), 'the web rules no longer open with the gore off, as the Lua does');
  assert.ok(/\n {2}gore = false,/.test(read('handheld/game.lua')), 'the Lua rules no longer open with the gore off, as the web game does');
  const main = read('handheld/main.lua');
  const on = main.indexOf('Game.G.gore = true'), kept = main.indexOf('readSettings()\n    Game.G.onSettings');
  assert.ok(on > 0 && on < kept, 'the gore is not turned on before the kept settings are read');
  assert.equal(main.split('Game.G.gore = ').length - 1, 1);
  // a kept line that is not a switch's is passed over, so a damaged file cannot turn it off
  assert.ok(main.includes('if v == 0 or v == 1 then return v == 1 end return nil'));
});

// His ask of December 5, 2026: a gore setting, with cartoon paint for it. Off as the game comes.
test('the gore: paint in the one red, a look and nothing else, and none while it is off', () => {
  // with it off a whole run throws none (playThrough sets it, off unless asked: the page comes with it on)
  const line = (g) => { const { G } = g, p = G.p; return [G.mode, G.stage, G.wave, G.cam, p.x, p.y, p.z, p.hp, p.st, p.chambers, G.bills, G.kos, G.foes.length, G.foes.reduce((n, f) => n + f.x + f.y, 0), G.items.length, G.fx.length, G.frames].join(' '); };
  for (const lead of ['ndg', 'sug', 'keith']) {
    const off = [], on = [];
    let most = 0;
    const kinds = new Set(), drawn = new Set(load().stainKinds().map(([kind, len]) => `${kind} ${len}`));
    const plain = playThrough(lead, { each(g) { off.push(line(g)); assert.equal(g.G.drops.length + g.G.stains.length, 0, 'paint with the gore off'); } });
    const red = playThrough(lead, {
      gore: true,
      each(g) {
        on.push(line(g));
        most = Math.max(most, g.G.stains.length);
        // every stain lies on the floor, and is one of the six shapes at a size the sheet holds
        for (const s of g.G.stains) {
          kinds.add(s.kind);
          assert.ok(s.y >= g.FLOOR_TOP - 2 && s.y <= g.H - 3 && Number.isInteger(s.x), `a stain at ${s.x}, ${s.y}`);
          assert.ok(drawn.has(`${s.kind} ${Math.abs(s.len)}`), `a ${s.kind} of ${s.len} is drawn nowhere`);
        }
      },
    });
    // the same run, step for step: the paint throws its own dice and no rule reads it
    assert.deepEqual(red, plain, `${lead} plays another run with the gore on`);
    assert.equal(on.length, off.length);
    for (let i = 0; i < on.length; i++) if (on[i] !== off[i]) assert.fail(`${lead}: the gore changes step ${i + 1}: ${off[i]} / ${on[i]}`);
    assert.ok(most > 100, `${lead}: the floor never held more than ${most} stains`);
    // the sixth is the print a lead walks out of a pool, which the stand-in does on its way to a bill
    assert.deepEqual([...kinds].sort(), ['dab', 'dot', 'pool', 'print', 'slash', 'streak']);
  }

  // a fight with it on: what it adds to the picture is the one red, and the glint of white on a pool
  const g = running(), { G, In } = g;
  G.gore = true;
  In.bot = g.botPlayer;
  let n = 0;
  while ((G.kos < 2 || !G.drops.length) && n++ < 6000) { In.poll(); g.update(); }
  In.bot = null;
  assert.ok(G.kos >= 2 && G.drops.length && G.stains.some((s) => s.kind === 'pool'), 'no fight to look at');
  const [cvA, cxA] = g.newCanvas(g.W, g.H), [cvB, cxB] = g.newCanvas(g.W, g.H);
  g.render(cxA);
  const kept = [G.drops, G.stains];
  G.drops = []; G.stains = [];
  g.render(cxB);
  [G.drops, G.stains] = kept;
  const hex = (d, o) => '#' + [d[o], d[o + 1], d[o + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
  const added = {};
  for (let o = 0; o < cvA.data.length; o += 4) if (hex(cvA.data, o) !== hex(cvB.data, o)) added[hex(cvA.data, o)] = (added[hex(cvA.data, o)] || 0) + 1;
  const red = g.C.r.toLowerCase();
  for (const colour of Object.keys(added)) assert.ok(colour === red || colour === g.C.w, `the paint puts ${colour} on the screen`);
  assert.ok(added[red] > 150 && (added[g.C.w] || 0) <= 3 * G.stains.filter((s) => s.kind === 'pool').length, JSON.stringify(added));
  // nothing is painted over the status bar or the wall
  for (let o = 0; o < g.W * (g.FLOOR_TOP - 60) * 4; o += 4) assert.equal(hex(cvA.data, o), hex(cvB.data, o), 'paint above the floor, far from any blow');

  // a blow throws more the harder it is, a slash when it floors, and nothing leaves Clausen
  const thrown = (f, knock) => { G.drops = []; G.stains = []; g.splash(f, 1, knock); return [G.drops.length, G.stains.filter((s) => s.kind === 'slash').length]; };
  const die = { x: G.cam + 120, y: 190, z: 0, pips: 2 };
  assert.deepEqual(thrown(die, false), [g.PAINT.light, 0]);
  assert.deepEqual(thrown(die, true), [g.PAINT.heavy, 1]);
  assert.deepEqual(thrown({ ...die, pips: 0 }, false), [g.PAINT.out, 1]);
  assert.deepEqual(thrown({ ...die, boss: 'second', hp: 0 }, true), [g.PAINT.down, 1]);
  assert.deepEqual(thrown({ ...die, boss: 'clausen', hp: 0 }, true), [0, 0]);
  assert.ok(g.PAINT.light < g.PAINT.heavy && g.PAINT.heavy < g.PAINT.out && g.PAINT.out < g.PAINT.down && g.PAINT.lead < g.PAINT.floored);
  // the air and the floor hold so much and no more: the oldest stain goes first
  G.drops = []; G.stains = [];
  for (let i = 0; i < 40; i++) g.splash({ ...die, pips: 0 }, 1, true);
  assert.equal(G.drops.length, g.PAINT.flying);
  for (let i = 0; i < 400; i++) { g.splash({ ...die, x: die.x + i, pips: 0 }, 1, true); }
  assert.equal(G.stains.length, g.PAINT.held);
  assert.equal(G.stains[G.stains.length - 1].x, die.x + 399 + 5, 'the newest stain is not the one kept');

  // turned off, every drop of it leaves at that press; a new stage starts with a clean floor
  press(g, 'start', 'down', 'a', 'down', 'down', 'down');
  assert.ok(G.stains.length && G.drops.length);
  press(g, 'a');
  assert.deepEqual([G.gore, G.drops.length, G.stains.length], [false, 0, 0]);
  press(g, 'a', 'start');
  G.stains.push({ x: 50, y: 180, kind: 'dot', len: 0 });
  g.startStage(1);
  assert.deepEqual([G.gore, G.drops.length, G.stains.length], [true, 0, 0]);

  // the paint throws dice of its own, in both languages, and never the game's
  const cut = (text, from, to) => { const a = text.indexOf(from), b = text.indexOf(to, a); assert.ok(a > 0 && b > a, `the paint is no longer between "${from}" and "${to}"`); return text.slice(a, b); };
  for (const [name, part] of [['src/50-game.js', cut(read('src/50-game.js'), '// ---- the paint', '// ---- the leads')], ['handheld/game.lua', cut(read('handheld/game.lua'), '-- ---- the paint', '\nlocal startStage\n')]]) {
    assert.ok(part.includes('G.spill') && !/G\.rnd|rint\(|pickOf\(|Math\.random|math\.random/.test(part), `${name}: the paint throws the game's dice`);
  }
  // nothing fades: no drawing asks for a see-through colour
  assert.ok(!/globalAlpha|rgba\(/.test(read('src/55-draw.js')), 'the web game draws something see-through');
  // the Lua carries the row, the wipe and the kept line
  const lua = read('handheld/game.lua');
  assert.ok(lua.includes("{ 'Sound', 'Speed', 'Buttons', 'Gore', 'Back' }") && lua.includes("row == 'Gore' then G.gore = not G.gore; if not G.gore then wipePaint() end"), 'handheld/game.lua has no Gore row');
  assert.ok(read('handheld/main.lua').includes('o.sound, o.gore = switch(o.sound), switch(o.gore)'), 'handheld/main.lua no longer reads the gore back');
  // a stain is the one red, with white for a pool's glint and nowhere else, and no larger than the largest thing on the floor is tall
  for (const [kind, len] of g.stainKinds()) {
    const s = g.stainArt(kind, len).cv, seen = new Set();
    for (let o = 0; o < s.data.length; o += 4) if (s.data[o + 3]) seen.add(hex(s.data, o));
    assert.deepEqual([...seen].sort(), kind === 'pool' ? [red, g.C.w] : [red], `a ${kind} of ${len}`);
    assert.ok(s.height <= 8 && s.width <= 68, `a ${kind} of ${len} is ${s.width} by ${s.height}`);
  }
  // both drawings take a stain off the sheet, and the handheld draws each in one call
  assert.ok(read('src/55-draw.js').includes('blit(cx, stainArt(s.kind, Math.abs(s.len)), s.x - cam, s.y, s.len < 0 ? -1 : 1)') && read('handheld/draw.lua').includes("quads['stain|' .. s.kind .. '|' .. abs(s.len)]"), 'a stain is no longer one picture in both drawings');
});

// Three footprints out of the paint (December 5, 2026, cloud task 72, from the
// lists he passed on). With the gore on, a lead whose feet cross a pool leaves
// a print at each of the next three steps: the same shoe at three sizes, since
// nothing fades. Keith Man's second is the gun leg's dot, and Mr. Kevin floats.
test('the footprints: three prints out of a pool, each a size smaller, a dot for the gun leg, and none with the gore off', () => {
  const P = load().PAINT;
  assert.deepEqual([[...P.prints], { ...P.peg }], [[3, 2, 1], { keith: 2 }]);
  // a lead alone on the skyway's first stretch, stood in a pool and walked out of it along the row
  const HALF = 14, ROW = 190;
  const stand = (lead, dir, gore = true) => {
    const g = load({ calm: true }), { G, In } = g;
    G.gore = gore;
    g.startRun(lead); G.mode = 'play';
    const p = G.p, x0 = dir > 0 ? 60 : 180;
    p.x = x0; p.y = ROW; p.dir = dir;
    G.stains.push({ x: x0, y: ROW, kind: 'pool', len: HALF });
    const walk = (far, each) => {
      const from = p.x;
      In.bot = () => ({ [dir > 0 ? 'right' : 'left']: true });
      let stopped = false;
      // `each` is told of every step, and stops the walk by saying so
      for (let n = 0; n < 600 && !stopped && Math.abs(p.x - from) < far; n++) { In.poll(); g.update(); stopped = !!(each && each()); }
      In.bot = null;
      assert.ok(stopped || Math.abs(p.x - from) >= far && !G.foes.length, `${lead} could not walk ${far} with nobody about`);
    };
    return { g, G, p, x0, walk, left: () => Array.from(G.stains).filter((s) => s.kind !== 'pool').map((s) => [s.kind, s.len]) };
  };

  for (const lead of ['ndg', 'sug', 'keith']) for (const dir of [1, -1]) {
    const t = stand(lead, dir), { G, p, x0 } = t, who = `${lead} walking ${dir > 0 ? 'right' : 'left'}`;
    const at = [];
    let seen = 1;
    t.walk(90, () => {
      // a print is set down at the step a foot comes down, where that foot is
      if (G.stains.length === seen) return false;
      const s = G.stains[G.stains.length - 1];
      assert.equal(G.stains.length, ++seen, `${who}: two prints in one step`);
      assert.equal(s.x, Math.round(p.x + dir * P.foot[0]), `${who}: a print away from the foot`);
      at.push(s);
      return false;
    });
    // three, each a size smaller, the way the lead was going; Keith Man's second is the dot
    assert.deepEqual(t.left(), lead === 'keith' ? [['print', 3 * dir], ['dot', 0], ['print', dir]] : [['print', 3 * dir], ['print', 2 * dir], ['print', dir]], who);
    // out of the pool, a step apart along the row, and one foot each side of it
    assert.deepEqual(at.map((s) => s.y), [ROW - P.foot[1], ROW + P.foot[1], ROW - P.foot[1]], who);
    assert.ok(Math.abs(at[0].x - x0) > HALF, `${who}: the first print is in the pool`);
    for (let i = 1; i < 3; i++) { const gap = (at[i].x - at[i - 1].x) * dir; assert.ok(gap >= 12 && gap <= 16, `${who}: prints ${gap} apart`); }
    // and no fourth, however far they walk on. Mr. Kevin, who floats beside Keith Man, left none at all
    assert.equal(G.tread, 0);
    if (dir > 0) t.walk(60);
    assert.equal(G.stains.length, 4, `${who}: a fourth print`);
  }

  // feet, not a jump: over the pool in the air the shoes stay clean, and on the floor in it they are loaded
  const air = stand('ndg', 1), { G } = air, { In } = air.g;
  air.p.st = 'jump'; air.p.z = 20; air.p.vz = 2;
  In.poll(); air.g.update();
  assert.equal(G.tread, 0, 'a jump over a pool loaded the shoes');
  air.p.st = 'free'; air.p.z = 0; air.p.x = air.x0;
  In.poll(); air.g.update();
  assert.equal(G.tread, 3);
  // walked out for one print and back in: loaded again, and three more on the way out
  air.walk(90, () => air.left().length === 1);
  assert.deepEqual([G.tread, air.left().length], [2, 1]);
  air.p.x = air.x0; air.p.walkT = 0;
  In.poll(); air.g.update();
  assert.equal(G.tread, 3);
  air.walk(90);
  assert.deepEqual(air.left().map(([kind]) => kind), ['print', 'print', 'print', 'print']);

  // a print counts toward the most a floor holds: the oldest stains go to make room
  const full = stand('sug', 1);
  full.G.stains.length = 0;
  for (let i = 1; i < P.held; i++) full.G.stains.push({ x: 300 + i, y: 200, kind: 'dot', len: 0 });
  full.G.stains.push({ x: full.x0, y: ROW, kind: 'pool', len: HALF });
  full.walk(90);
  assert.equal(full.G.stains.length, P.held);
  assert.deepEqual(Array.from(full.G.stains.slice(-3), (s) => s.kind), ['print', 'print', 'print']);
  assert.equal(full.G.stains[0].x, 304, 'the oldest stains did not go first');

  // off with the gore, gone with it: the row turned off takes the prints and what is on the shoes
  const off = stand('ndg', 1);
  off.walk(90, () => off.left().length === 1);
  assert.deepEqual([off.G.tread, off.left().length], [2, 1]);
  press(off.g, 'start', 'down', 'a', 'down', 'down', 'down', 'a');
  assert.deepEqual([off.G.gore, off.G.stains.length, off.G.tread], [false, 0, 0]);
  press(off.g, 'start');
  off.walk(60);
  assert.equal(off.G.stains.length, 0);
  // with the gore off a pool put there by hand loads nobody's shoes
  const plain = stand('keith', 1, false);
  plain.walk(90);
  assert.deepEqual([plain.G.tread, plain.G.stains.length], [0, 1]);
  // and a new stage opens with clean shoes
  const next = stand('ndg', 1);
  next.g.In.poll(); next.g.update();
  assert.equal(next.G.tread, 3);
  next.g.startStage(1);
  assert.equal(next.G.tread, 0);

  // every print is a drawing: the same shoe, toe to the right, with less paint in it at each size, and no larger than a shoe
  const g = load(), paint = (s) => { let n = 0; for (let o = 3; o < s.data.length; o += 4) if (s.data[o]) n++; return n; };
  const kinds = g.stainKinds().map(([kind, len]) => `${kind} ${len}`);
  const sizes = [...P.prints].map((n) => { assert.ok(kinds.includes(`print ${n}`), `no print of ${n} is drawn`); const s = g.stainArt('print', n).cv; return [s.width, s.height, paint(s)]; });
  assert.deepEqual(sizes, [[8, 3, 19], [6, 2, 9], [5, 1, 4]]);
  // a walk through a pool puts nothing but the one red on the screen
  const seenWalk = stand('keith', 1);
  seenWalk.walk(90);
  const [cvA, cxA] = g.newCanvas(g.W, g.H), [cvB, cxB] = g.newCanvas(g.W, g.H);
  seenWalk.g.render(cxA);
  seenWalk.G.stains = [seenWalk.G.stains[0]];
  seenWalk.g.render(cxB);
  const hex = (d, o) => '#' + [d[o], d[o + 1], d[o + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
  let added = 0;
  for (let o = 0; o < cvA.data.length; o += 4) if (hex(cvA.data, o) !== hex(cvB.data, o)) { added++; assert.equal(hex(cvA.data, o), g.C.r.toLowerCase(), 'a print in another colour'); }
  assert.ok(added > 20 && added <= 19 + 6 + 4, `${added} pixels of prints`);

  // no rule reads it: outside the paint's own part the shoes are named once, where G is made, in both languages
  const cut = (text, from, to) => { const a = text.indexOf(from), b = text.indexOf(to, a); assert.ok(a > 0 && b > a); return [text.slice(a, b), text.slice(0, a) + text.slice(b)]; };
  for (const [name, [part, rest]] of [['src/50-game.js', cut(read('src/50-game.js'), '// ---- the paint', '// ---- the leads')], ['handheld/game.lua', cut(read('handheld/game.lua'), '-- ---- the paint', '\nlocal startStage\n')]]) {
    assert.ok(part.includes('function updTread()') && !/G\.rnd|G\.spill|rint\(|pickOf\(|Math\.random|math\.random/.test(part.slice(part.indexOf('function updTread()'))), `${name}: the prints throw dice`);
    assert.deepEqual(rest.match(/\b(tread|pace)\b/g), ['tread', 'pace'], `${name}: something outside the paint reads the lead's shoes`);
    assert.ok(/updPaint\(\); updTread\(\)/.test(rest), `${name}: the shoes are not looked at each step`);
  }
  // the monkey that test/parity.sh plays through both languages does leave prints, so the Lua's are held to these
  const m = load(), made = new Set();
  m.G.gore = true; m.G.onClose = () => {};
  m.startRun('keith');
  m.In.bot = monkey(m, 11, true);
  for (let n = 1; n <= 30000; n++) { m.In.poll(); m.update(); const s = m.G.stains[m.G.stains.length - 1]; if (s && s.kind === 'print') made.add(s); }
  assert.ok(made.size >= 20, `the monkey left ${made.size} prints`);
});

// An escort alone with a lead who does nothing: every step the dice are sent
// away and the lead is stood where the test wants him. `setup` may bring dice
// of its own, and one it marks `kept` is not sent away.
function duel(kind, place, setup) {
  const g = running({ calm: true });
  g.G.foes.length = 0; g.G.queue.length = 0;
  g.spawnBoss(kind);
  if (setup) setup(g);
  const b = g.G.boss, p = g.G.p, seen = new Set(), hurt = {};
  for (let n = 0; n < 4000; n++) {
    for (const f of g.G.foes) if (!f.boss && !f.kept) f.gone = true;
    g.G.queue.length = 0;
    p.hp = p.maxHp;
    place(b, p, n, g);
    const before = p.hp, was = b.st;
    g.In.poll(); g.update();
    seen.add(b.st);
    if (p.hp < before) hurt[was] = before - p.hp;
    // the lead can stand ten from the screen's edge, and the slam lands on him
    assert.ok(b.x >= g.G.cam + 6 && b.x <= g.G.cam + g.W - 6, `the ${kind} escort left the screen at step ${n}`);
  }
  return { g, seen, hurt };
}

test('each escort has its swing and one more move', () => {
  const B = load().BOSSES;
  // the second: a lead who stands still far down its row is run over
  const still = duel('second', () => {});
  for (const st of ['rear', 'rush', 'wind', 'hit']) assert.ok(still.seen.has(st), `the second escort never reached ${st}`);
  assert.equal(still.hurt.rush, B.second.rush.dmg, 'the rush costs what the table says');
  // and a lead who leaves the row as it starts to run is not
  const aside = duel('second', (b, p) => { if (b.st === 'rush') p.y = b.y > 185 ? b.y - 30 : b.y + 30; });
  assert.ok(aside.seen.has('rush'));
  assert.equal(aside.hurt.rush, undefined, 'the rush caught a lead who had left its row');
  // the first: a lead who stands close beside it meets the crosspiece coming round
  // (he is stood on whichever side of it has the room, so the screen's edge does not hold him in)
  const side = (g, b) => (b.x - g.G.cam > g.W / 2 ? -1 : 1);
  const close = duel('first', (b, p, n, g) => { if (b.st === 'walk' || b.st === 'coil') { p.x = b.x + side(g, b) * 30; p.y = b.y; p.z = 0; } });
  for (const st of ['coil', 'spin', 'crouch', 'air', 'hit']) assert.ok(close.seen.has(st), `the first escort never reached ${st}`);
  assert.equal(close.hurt.spin, B.first.spin.dmg, 'the spin costs what the table says');
  // and a lead who keeps out of its reach while it turns is not
  const back = duel('first', (b, p, n, g) => {
    if (b.st === 'walk' || b.st === 'coil') { p.x = b.x + side(g, b) * 30; p.y = b.y; p.z = 0; }
    if (b.st === 'spin') p.x = b.x + side(g, b) * (B.first.spin.reach + 12);
  });
  assert.ok(back.seen.has('spin'));
  assert.equal(back.hurt.spin, undefined, 'the spin caught a lead who had backed out of its reach');
  // the Lua names the same moves
  const lua = read('handheld/game.lua');
  for (const st of ['rear', 'rush', 'coil', 'spin']) assert.ok(lua.includes(`st == '${st}'`), `handheld/game.lua has no ${st}`);
});

// Stitch-Up Girl in play with one of the three on her row and nobody else,
// `at` ahead of her, on `hp`, with a chamber for the thread. The escort stands
// and does not swing.
function threaded(kind, { hp = 1, at = 60 } = {}) {
  const g = running({ lead: 'sug', calm: true }), { G } = g, p = G.p;
  while (p.st !== 'free') hold(g, {});
  G.foes.length = 0; G.queue.length = 0;
  p.x = G.cam + 60; p.dir = 1; p.chambers = Math.max(p.chambers, 1);
  g.spawnBoss(kind);
  const b = G.boss;
  b.x = p.x + at; b.y = p.y; b.hp = hp; b.cool = 9999;
  return g;
}
// Play on with the dice sent away and nothing pressed but what `press` asks for
// at step `n`. What the steps paid out: the bills of ten put on the floor, as
// the escorts and Clausen leave them, and the knockouts counted.
function playOn(g, steps, { press = () => [], each = () => {} } = {}) {
  const { G } = g, bills = new Set(), kos = G.kos;
  for (let n = 0; n < steps; n++) {
    for (const f of G.foes) if (!f.boss) f.gone = true;
    G.queue.length = 0;
    hold(g, {}, ...press(n));
    for (const it of G.items) if (it.kind === 'bill' && it.val === 10) bills.add(it);
    each(n);
  }
  return { bills: bills.size, kos: G.kos - kos };
}

// The thread on an escort or Clausen its own blow finishes (December 5, 2026).
// It held whatever it caught in a reel, even one it had just put down: the
// escort got up on nothing and paid out again at the next hit, and Clausen's
// call ended twice.
test("Stitch-Up Girl's thread puts down an escort or Clausen once: what it finishes stays finished, and pays once", () => {
  for (const kind of ['first', 'second', 'clausen']) {
    const g = threaded(kind), { G } = g, b = G.boss, p = G.p;
    // the thread, then a jab at where it stood every eight steps for ten seconds
    let caught = null;
    const after = new Set();
    const paid = playOn(g, 600, {
      press: (n) => (n === 0 ? ['s'] : n % 8 === 0 ? ['a'] : []),
      each: () => { if (caught) after.add(b.st); else if (p.st === 'spec' && p.t === 8) caught = [b.hp, b.st]; },
    });
    // the finish's own state: the escort down, Clausen off her call (the skyway is not the crater, so she leaves)
    const done = kind === 'clausen' ? 'leave' : 'dead';
    assert.deepEqual(caught, [0, done], `${kind}: the thread's blow did not finish it, or held it after`);
    assert.deepEqual([...after].filter((st) => st !== done && st !== 'dead'), [], `${kind} was on its feet again after the thread finished it`);
    // three bills, and a knockout for an escort and none for her, once
    assert.deepEqual(paid, { bills: 3, kos: kind === 'clausen' ? 0 : 1 }, `${kind} paid out more than once`);
  }
  // one the thread does not finish it holds as it always has
  for (const kind of ['first', 'second', 'clausen']) {
    const g = threaded(kind, { hp: 20 }), b = g.G.boss, p = g.G.p;
    hold(g, {}, 's');
    while (p.t < 8) hold(g, {});
    assert.deepEqual([b.hp, b.st, b.t <= -29], [19, 'hurt', true], `${kind}: the thread no longer holds what it does not finish`);
  }
  // the Lua carries the same rule
  assert.ok(read('handheld/game.lua').includes("if f.hp > 0 and f.st ~= 'air' then f.reel = 0; f.st = 'hurt'; f.t = -30; f.vx = 0 end"), 'handheld/game.lua holds a finished escort in the thread');
});

// An escort put down in the air comes down (December 5, 2026). It lay where
// the blow found it, at the height of its leap, and the thread held one in a
// reel up there, where nothing brings a reel down.
test('an escort put down in mid-leap comes down to the floor, and the thread never holds one up there', () => {
  // the first escort four steps from leaving the floor as the thread starts, so it is well up when the thread lands
  const leaping = (hp) => {
    const g = threaded('first', { hp }), { G } = g, b = G.boss, p = G.p;
    hold(g, {}, 's');
    b.st = 'crouch'; b.t = 30;
    while (p.t < 7) hold(g, {});
    assert.ok(b.st === 'air' && b.z > 10, `the escort is not up in its leap: ${b.st} at ${b.z}`);
    return g;
  };
  // the thread finishes it up there: it comes down, lies on the floor, and pays once
  {
    const g = leaping(1), b = g.G.boss;
    const paid = playOn(g, 200, { each: (n) => { if (n === 0) assert.ok(b.st === 'dead' && b.z > 10, `the thread's blow did not put it down in the air: ${b.st} at ${b.z}`); } });
    assert.deepEqual([b.st, b.z, b.vz], ['dead', 0, 0], 'the escort the thread put down lies in the air');
    assert.deepEqual(paid, { bills: 3, kos: 1 });
  }
  // the thread does not finish it: the leap goes on, and it lands with its slam as it would have
  {
    const g = leaping(20), b = g.G.boss, seen = [];
    playOn(g, 200, { each: () => { if (seen.at(-1) !== b.st) seen.push(b.st); } });
    assert.equal(b.hp, 19);
    assert.deepEqual(seen.slice(0, 2), ['air', 'hit'], 'the thread held the escort in its leap');
    assert.equal(b.z, 0);
  }
  // and whatever blow puts it down at the top of its leap, it comes down from there
  {
    const g = running({ calm: true }), { G } = g;
    G.foes.length = 0; G.queue.length = 0;
    g.spawnBoss('first');
    const b = G.boss;
    b.x = G.p.x + 80; b.y = G.p.y; b.st = 'crouch'; b.t = 33;
    let top = 0;
    for (let n = 0; n < 100 && (b.st === 'crouch' || b.vz > 0); n++) { hold(g, {}); top = Math.max(top, b.z); }
    g.damageFoe(b, b.hp, true, 1, true);
    assert.ok(b.st === 'dead' && b.z > 0.9 * top, `the blow did not land near the top of the leap: ${b.st} at ${b.z}`);
    const heights = [];
    playOn(g, 200, { each: () => heights.push(b.z) });
    assert.ok(heights.every((z, i) => i === 0 || z <= heights[i - 1]), 'it rose after it was put down at the top');
    assert.deepEqual([b.st, b.z], ['dead', 0], 'the escort put down at the top of its leap lies in the air');
  }
  // the Lua brings it down the same way
  const lua = read('handheld/game.lua'), boss = lua.slice(lua.indexOf('updBoss = function(f)'), lua.indexOf('local function updShots()'));
  assert.ok(boss.slice(boss.indexOf("elseif st == 'dead' then")).includes('if f.z > 0 then f.vz = f.vz - GRAV; f.z = f.z + f.vz; if f.z <= 0 then f.z = 0; f.vz = 0 end end'), 'handheld/game.lua leaves a dead escort in the air');
});

// One step with these buttons held, and these pressed.
function hold(g, held, ...names) { g.In.bot = () => held; for (const n of names) g.In.press(n); g.In.poll(); g.update(); g.In.bot = null; }

test('the dash: a burst the way the stick is held, safe at its start, then a rest', () => {
  const g = running({ calm: true }), { G, DASH } = g, p = G.p;
  const alone = () => { G.foes.length = 0; G.queue.length = 0; G.shots.length = 0; };
  const settle = () => { for (let i = 0; i < DASH.rest + 4; i++) { alone(); hold(g, {}); } assert.equal(p.st, 'free'); };
  const far = DASH.run * DASH.speed + DASH.skid * DASH.speed * DASH.slow;
  // nothing held: the way the lead faces
  settle(); p.x = G.cam + 120; p.y = 186; p.dir = 1;
  let x0 = p.x, y0 = p.y;
  hold(g, {}, 'd');
  assert.equal(p.st, 'dash');
  for (let i = 0; i < DASH.run + DASH.skid; i++) { assert.equal(p.st, 'dash', `the dash ended at step ${i}`); hold(g, {}); }
  assert.equal(p.st, 'free', 'the dash did not end');
  assert.ok(Math.abs(p.x - x0 - far) < 1e-6 && p.y === y0, `it went ${p.x - x0} along and ${p.y - y0} across`);
  // held back: it turns and goes that way
  settle(); x0 = p.x;
  hold(g, { left: true }, 'd');
  for (let i = 0; i < DASH.run + DASH.skid; i++) hold(g, {});
  assert.equal(p.dir, -1);
  assert.ok(Math.abs(x0 - p.x - far) < 1.2, `back: it went ${x0 - p.x}`);
  // held up alone: across the row, far enough to leave it, and it keeps facing as it was
  settle(); x0 = p.x; y0 = p.y;
  hold(g, { up: true }, 'd');
  for (let i = 0; i < DASH.run + DASH.skid; i++) hold(g, {});
  assert.ok(p.x === x0 && y0 - p.y > 13 && p.dir === -1, `up: ${x0 - p.x} along, ${y0 - p.y} across`);
  // it rests: a button mashed for a second and a half dashes three times, not ninety
  settle();
  let starts = 0;
  for (let i = 0; i < 90; i++) { const was = p.st; alone(); hold(g, {}, 'd'); if (p.st === 'dash' && was !== 'dash') starts++; }
  assert.equal(starts, 90 / DASH.rest);
  assert.ok(DASH.safe < DASH.run + DASH.skid && DASH.run + DASH.skid < DASH.rest, 'the dash is safe for part of itself and rests longer than it lasts');
  // not from the air, and it costs no chamber
  settle();
  const chambers = p.chambers;
  hold(g, {}, 'b'); hold(g, {}, 'd');
  assert.equal(p.st, 'jump');
  while (p.st !== 'free') hold(g, {});
  assert.equal(p.chambers, chambers);

  // the second escort's rush runs over a lead who stands in its row, and misses one who dashes out of it
  const B = g.BOSSES;
  const out = duel('second', (b, p2, n, h) => {
    if (b.st === 'rush' && b.t === 0) { h.In.bot = () => (p2.y > 185 ? { up: true } : { down: true }); h.In.press('d'); } else h.In.bot = null;
  });
  assert.ok(out.seen.has('rush'));
  assert.equal(out.hurt.rush, undefined, 'the rush caught a lead who dashed out of its row');
  // and one who dashes straight at it comes through, if the dash is timed to meet it
  const through = duel('second', (b, p2, n, h) => {
    h.In.bot = null;
    if (b.st === 'rush' && Math.abs(b.x - p2.x) < B.second.half + 10 + B.second.rush.speed + 1 && p2.st === 'free' && p2.dashT === 0) {
      h.In.bot = () => (b.x > p2.x ? { right: true } : { left: true }); h.In.press('d');
    }
  });
  assert.ok(through.seen.has('rush'));
  assert.equal(through.hurt.rush, undefined, 'the rush caught a lead who dashed through it');
  // once the safe steps are spent a hit lands as on anyone: a lead who dashes too soon is caught
  const early = duel('second', (b, p2, n, h) => {
    h.In.bot = null;
    if (b.st === 'rear' && b.t === 0) { h.In.bot = () => (b.x > p2.x ? { right: true } : { left: true }); h.In.press('d'); }
  });
  assert.equal(early.hurt.rush, B.second.rush.dmg, 'a dash spent before the rush did not cost the lead the rush');
  // and the die the lead stood behind is run through. The same dash out of the row, with the escort's
  // coworker in it: the lead is missed, and the die goes down the way of the rush with no pips left
  let die = null, fell = null;
  const behind = duel('second', (b, p2, n, h) => {
    if (b.st === 'rush' && b.t === 0) { h.In.bot = () => (p2.y > 185 ? { up: true } : { down: true }); h.In.press('d'); } else h.In.bot = null;
    if (!fell && die.st === 'fall') fell = { pips: die.pips, way: Math.sign(die.vx), rush: b.st === 'rush' ? b.dir : 0, kos: h.G.kos };
  }, (h) => { h.spawnMate(h.G.boss); die = h.G.foes[h.G.foes.length - 1]; die.kept = true; });
  assert.equal(behind.hurt.rush, undefined, 'the rush caught a lead who dashed out from behind the die');
  assert.ok(fell, 'the rush ran through a die and left it standing');
  assert.deepEqual(fell, { pips: 0, way: fell.rush, rush: fell.rush, kos: 1 }, 'the die behind which the lead stood');
  assert.ok(fell.rush !== 0, 'the die went down, and not under the rush');

  // the page has a button for a thumb, and the Lua carries the move
  assert.ok(buildPage().includes('data-k="d"'), 'the page has no Dash button');
  const lua = read('handheld/game.lua');
  for (const word of ["st == 'dash'", 'DASH.safe', 'DASH.rest', 'DASH.run', 'DASH.skid', 'DASH.slow', 'DASH.across', 'DASH.speed']) assert.ok(lua.includes(word), `handheld/game.lua has no ${word}`);
});

test('the second escort flattens its own: the rush puts out any die it runs through, and one comes with it to show it', () => {
  const B = load().BOSSES, M = B.second.mate;
  // the staging's numbers are one table, and only the escort that rushes brings anybody
  assert.deepEqual({ ...M }, { foe: 'r3', ahead: 40, keep: 0.8 });
  assert.ok(!B.first.mate && !B.clausen.mate, 'another of the three brings a coworker');

  // The rule, with dice that are nobody's coworker. The lead stands far down the row, so the rush
  // comes first. In its way: a Boxcar in its wind-up, which a blow does not move. Out of its way:
  // a Roller two rows over, and one lying on the floor of the row.
  let inRow, offRow, lying;
  const rule0 = {};
  const put = (f, x, y, st) => { if (f.pips > 0 && f.st !== 'fall') { f.x = x; f.y = y; f.st = st; f.t = 0; f.z = 0; } };
  const rule = duel('second', (b, p, n, g) => {
    const { G } = g;
    p.x = G.cam + 30; p.y = 186;
    put(inRow, G.cam + 130, b.y, 'wind'); put(offRow, G.cam + 150, b.y > 185 ? b.y - 30 : b.y + 30, 'hurt'); put(lying, G.cam + 110, b.y, 'down');
    if (b.st === 'rush' && !rule0.at && inRow.pips === 0) Object.assign(rule0, { at: n, kos: G.kos, way: Math.sign(inRow.vx), dir: b.dir, paint: G.drops.length + G.stains.length });
  }, (g) => {
    g.G.gore = true;
    for (const tok of ['b6', 'r3', 'r2']) g.spawnFoe(g.parseFoes(tok)[0], 0);
    [inRow, offRow, lying] = g.G.foes.slice(-3);
    for (const f of [inRow, offRow, lying]) f.kept = true;
  });
  assert.ok(rule0.at, 'the rush ran through a Boxcar and left it standing');
  assert.deepEqual([rule0.kos, rule0.way], [1, rule0.dir], 'a die the rush puts out is a knockout, and falls the way of the rush');
  assert.ok(rule0.paint > 0, 'with the gore on, the rush knocked no paint out of the die');
  assert.deepEqual([offRow.pips, lying.pips], [3, 2], 'the rush put out a die that was out of its row, or one already on the floor');
  assert.equal(rule.g.G.kos, 1, 'the rush counted more than the one die it ran through');
  // it leaves what any knockout leaves: a Boxcar's bill, and its heal
  const left = Array.from(rule.g.G.items, (it) => `${it.kind} ${it.val}`).sort();
  assert.deepEqual(left, ['bill ' + rule.g.LADDER[rule.g.FOES.boxcar.bill], 'chicken 0']);

  // The staging: where a lead meets the second escort, one Roller comes with it.
  const meet = (lead, each) => {
    const g = load({ calm: true }), { G, In } = g;
    const stage = meetings(g, lead).find(([, who]) => who === 'second')[0] - 1;
    g.startRun(lead); g.startStage(stage); G.mode = 'play';
    G.wave = G.waves.findIndex((w) => w.boss); G.cam = G.waves[G.wave].lock - 2; G.p.x = G.cam + 114;
    const queued = g.parseFoes(G.waves[G.wave].foes).length;
    In.poll(); g.update();
    assert.ok(G.locked && G.boss && G.boss.boss === 'second', `${lead}: the second escort is not at the lock`);
    const dice = G.foes.filter((f) => !f.boss), mate = dice[0], e = G.boss;
    assert.equal(dice.length, 1, `${lead}: ${dice.length} dice came with the escort`);
    assert.deepEqual([mate.kind, mate.pips, mate.wait, mate.x, mate.y], ['roller', 3, true, G.cam + g.W - 20 - M.ahead, e.y], `${lead}: the coworker as it comes`);
    const moves = [], kos = G.kos;
    let over = 0, out = null;
    for (let n = 1; n <= 900; n++) {
      G.p.hp = G.p.maxHp;
      if (each) each(g, e, mate, n);
      In.poll(); g.update();
      if (e.st !== 'walk' && e.st !== moves[moves.length - 1]) moves.push(e.st);
      const others = G.foes.filter((f) => !f.boss && f !== mate).length;
      if (mate.wait && mate.pips > 0) {
        // until the rush has found it or passed it, it keeps the row between the two, strikes nobody, and is the only die there
        assert.ok(mate.st !== 'wind' && mate.st !== 'strike', `${lead}: the coworker struck at step ${n}`);
        assert.equal(others, 0, `${lead}: another die came in at step ${n}, while the coworker waited`);
        assert.equal(G.queue.length, queued, `${lead}: the wave's dice did not wait`);
        if (mate.st === 'walk' && e.st !== 'rush') assert.ok((mate.x - e.x) * (G.p.x - mate.x) > 0 && Math.abs(mate.y - e.y) <= 1, `${lead}: the coworker left the row between the two at step ${n}`);
      } else if (!over && !mate.wait) over = n;
      if (!out && mate.pips === 0) out = { st: e.st, way: Math.sign(mate.vx), dir: e.dir, kos: G.kos - kos, n };
      if (over && others === queued) break;
    }
    return { g, e, mate, moves, over, out, others: G.foes.filter((f) => !f.boss && f !== mate && !f.wait).length, queued };
  };
  for (const lead of load().LEADS) {
    // a lead who stands and watches: the escort's first move is the rush, straight through its own die
    const watch = meet(lead);
    assert.deepEqual(watch.moves.slice(0, 2), ['rear', 'rush'], `${lead}: the escort did not open with its rush`);
    assert.deepEqual(watch.out && [watch.out.st, watch.out.way, watch.out.kos], ['rush', watch.out.dir, 1], `${lead}: the coworker was not put out under the rush`);
    assert.ok(watch.out.n < 60, `${lead}: the die went down ${watch.out.n} steps in`);
    // and then the wave's own dice come in, as many as it has
    assert.ok(watch.over && watch.others === watch.queued, `${lead}: ${watch.others} of the wave's ${watch.queued} dice came after the rush`);
  }
  // a coworker the rush misses is a Roller like any other from there: it stops waiting, and goes for the lead
  let struck = false;
  const missed = meet('ndg', (g, e, mate) => {
    if (mate.wait && e.st === 'rush' && e.t === 0) { mate.st = 'down'; mate.t = 0; }
    if (!mate.wait && mate.st === 'wind') struck = true;
  });
  assert.ok(missed.over && !missed.out && missed.mate.pips === 3, 'the rush put out a die that lay on the floor');
  const g = missed.g;
  for (let n = 0; n < 2500 && !struck; n++) {
    g.G.p.hp = g.G.p.maxHp; g.G.p.x = g.G.cam + 128; g.G.p.y = 186;
    for (const f of g.G.foes) if (!f.boss && f !== missed.mate) f.gone = true;
    g.In.poll(); g.update();
    if (missed.mate.st === 'wind') struck = true;
  }
  assert.ok(struck, 'a coworker the rush missed never went for the lead');
  // the Lua carries the rule and the staging
  const lua = read('handheld/game.lua');
  for (const word of ['local function spawnMate(e)', 'local function mateWaits()', 'local function mateSet(e)', 'local function waitBetween(f, d)',
    'damageFoe(o, o.pips, true, f.dir, true)', 'for i = 1, #G.foes do G.foes[i].wait = false end', 'and not mateWaits() then', 'if (f.cool <= 0 or set) and playerOpen() then']) {
    assert.ok(lua.includes(word), `handheld/game.lua has no ${word}`);
  }
});

// A lead in play on the skyway with nobody about, stood where there is room on both sides.
function ring(lead, opts = { calm: true }) {
  const g = load(opts);
  g.startRun(lead);
  for (let i = 0; i < 200 && g.G.mode !== 'play'; i++) press(g, 'a');
  assert.equal(g.G.mode, 'play');
  const p = g.G.p;
  while (p.st !== 'free') hold(g, {});
  p.x = g.G.cam + 100; p.dir = 1;
  // long enough for Mr. Kevin to come up beside Keith Man, and for a combo's count to run out
  for (let i = 0; i < 60; i++) hold(g, {});
  assert.deepEqual([p.st, p.combo, g.G.foes.length], ['free', 0, 0]);
  return g;
}
// A die stood on the lead's row, `at` along it and `dy` across, held still the
// way the thread holds one: it can be hit, and it does nothing. With `walk` it
// is on its feet instead, and not ready to swing.
function stand(g, at, { kind = 'roller', pips = 6, dy = 0, walk = false } = {}) {
  const { G } = g, p = G.p;
  const f = { id: G.nextId++, kind, pips, x: p.x + p.dir * at, y: p.y + dy, z: 0, vx: 0, vz: 0, dir: -p.dir, st: walk ? 'walk' : 'hurt', t: walk ? 0 : -4000,
    cool: 9999, side: 1, oy: 0, walkT: 0, flash: 0, stitched: 0, gone: false, hitP: false, bowl: false };
  G.foes.push(f);
  return f;
}
// The combo is one short of its end, so the next press is the last hit.
function lastHit(g) {
  const p = g.G.p, h = g.HEROES[p.kind];
  assert.equal(p.st, 'free');
  p.combo = h.combo.length - 1; p.comboT = 44; p.landed = true;
  hold(g, {}, 'a');
  assert.equal(p.atk, h.combo[h.combo.length - 1], 'that was not the last hit of the combo');
}
// Play on with no button down until the swing is over and every die is back on the floor.
// `each` sees every step: the dice as they were before it, as [pips, state] by id.
function settleDice(g, each = () => {}) {
  const { G } = g;
  for (let n = 0; n < 400; n++) {
    const was = new Map(G.foes.map((f) => [f.id, [f.boss ? f.hp : f.pips, f.st]]));
    hold(g, {});
    each(was, n);
    if (G.p.st === 'free' && !G.foes.some((f) => f.st === 'fall')) return;
  }
  assert.fail('the dice never came to rest');
}

test('the bowl: a combo\'s last hit throws a die into the next on its row, for one pip and a stagger, once', () => {
  const B = load().BOWL;
  // a pip or more, and a truer line than a punch asks for: a swing reaches 10 across the row
  assert.ok(B.pips >= 1 && B.row >= 4 && B.row < 10, JSON.stringify(B));

  // the whole combo, by its presses: two jabs and the hook. The hook throws the first die into the second, and not on into the third
  {
    const g = ring('ndg'), { G } = g, p = G.p;
    const a = stand(g, 22), b = stand(g, 60), c = stand(g, 74);
    const hits = [];
    let n = 0, bowled = null;
    while (n++ < 300) {
      const was = [a.pips, b.pips, b.t, a.bowl];
      hold(g, {}, ...(a.st === 'fall' || hits.length === 3 ? [] : ['a']));
      if (a.pips < was[0]) hits.push(p.atk.pose);
      // a die that bowls is one in the air, thrown by the last hit
      assert.ok(!a.bowl || (a.st === 'fall' && hits.length === 3), `the die bowls at step ${n}, in ${a.st}, after ${hits.length} hits`);
      if (b.pips < was[1]) {
        assert.equal(bowled, null, 'the second die was bowled into twice');
        bowled = { lost: was[1] - b.pips, held: was[2], st: b.st, t: b.t, vx: b.vx, thrower: [a.st, a.z > 0, was[3], a.bowl], kos: G.kos };
      }
      if (hits.length === 3 && p.st === 'free' && a.st !== 'fall') break;
    }
    assert.deepEqual(hits, ['jab1', 'jab2', 'hook']);
    assert.ok(bowled, 'the hook threw the die and it bowled into nobody');
    // one pip, staggered the way the blow went, and nobody is counted
    assert.deepEqual([bowled.lost, bowled.st, bowled.kos], [B.pips, 'hurt', 0]);
    assert.ok(bowled.held < -3000 && bowled.t >= 0 && bowled.t <= 1 && bowled.vx > 0, `the stagger: t ${bowled.held} to ${bowled.t}, going ${bowled.vx}`);
    // the thrown die was in the air, bowled, and bowls no more
    assert.deepEqual(bowled.thrower, ['fall', true, true, false]);
    assert.deepEqual([a.pips, b.pips, c.pips], [6 - 1 - 1 - 3, 6 - B.pips, 6], 'what the three dice have left');
    assert.ok(a.x > c.x - 14, `the thrown die went as far as the third (${a.x}, ${c.x}) and left it alone`);
    assert.equal(a.bowl, false);
  }

  // across the row: a die a few pixels off it is bowled into, and one further off is passed
  for (const [dy, lost] of [[B.row, B.pips], [-B.row, B.pips], [B.row + 1, 0], [-B.row - 1, 0]]) {
    const g = ring('ndg');
    stand(g, 22);
    const b = stand(g, 60, { dy });
    lastHit(g); settleDice(g);
    assert.equal(6 - b.pips, lost, `a die ${dy} off the row lost ${6 - b.pips}`);
  }
  // with nobody in its way it bowls nobody, and it is done bowling once it is down
  {
    const g = ring('ndg');
    const a = stand(g, 22);
    let flew = 0;
    lastHit(g); settleDice(g, () => { if (a.st === 'fall') { flew++; assert.equal(a.bowl, true); } });
    assert.ok(flew > 10);
    assert.deepEqual([a.st, a.bowl, a.pips], ['down', false, 3]);
  }
  // of two dice it touches at once it meets the nearer, wherever each stands in the list
  {
    const g = ring('ndg');
    const a = stand(g, 40), far = stand(g, 50), near = stand(g, 46, { dy: 3 });
    a.st = 'fall'; a.vz = 3.2; a.vx = 1.8; a.bowl = true;
    settleDice(g);
    assert.deepEqual([far.pips, near.pips], [6, 6 - B.pips]);
  }
  // only a die in its way: one behind the lead, on the row, is not met
  {
    const g = ring('ndg');
    stand(g, 22);
    const behind = stand(g, -30);
    lastHit(g); settleDice(g);
    assert.equal(behind.pips, 6);
  }
  // a die on its feet is staggered out of its walk
  {
    const g = ring('ndg');
    stand(g, 22);
    const b = stand(g, 56, { walk: true });
    let st = null;
    lastHit(g); settleDice(g, (was) => { if (b.pips < was.get(b.id)[0]) st = [was.get(b.id)[1], b.st]; });
    assert.deepEqual(st, ['walk', 'hurt']);
  }
  // a Boxcar mid swing keeps its swing, as under any light blow, and still loses the pip
  {
    const g = ring('ndg');
    stand(g, 22);
    const b = stand(g, 62, { kind: 'boxcar' });
    b.st = 'wind'; b.t = -4000;
    lastHit(g); settleDice(g);
    assert.deepEqual([b.pips, b.st], [6 - B.pips, 'wind']);
  }

  // a die put out by a bowl is a knockout like any other: it is counted, it drops its bill, and it bowls nobody
  {
    const g = ring('ndg'), { G } = g;
    const a = stand(g, 22), b = stand(g, 60, { kind: 'tosser', pips: B.pips }), c = stand(g, 80);
    let flew = false;
    lastHit(g); settleDice(g, () => { if (b.st === 'fall') { flew = true; assert.equal(b.bowl, false, 'the die bowled into bowls on'); } });
    assert.ok(flew && b.x > c.x, 'the die put out never flew past the third');
    assert.deepEqual([a.pips, b.pips, b.st, c.pips, G.kos], [3, 0, 'ko', 6, 1]);
    assert.deepEqual(Array.from(G.items, (it) => [it.kind, it.val]), [['bill', g.LADDER[g.FOES.tosser.bill]]]);
  }
  // and the die the last hit itself puts out bowls on its way down
  {
    const g = ring('ndg'), { G } = g;
    const a = stand(g, 22, { pips: 3 }), b = stand(g, 64);
    lastHit(g); settleDice(g);
    assert.deepEqual([a.pips, a.st, b.pips, G.kos], [0, 'ko', 6 - B.pips, 1]);
  }

  // nothing else bowls. A die a jab puts out flies over the next one
  {
    const g = ring('ndg'), { G } = g;
    const a = stand(g, 22, { pips: 1 }), b = stand(g, 60);
    hold(g, {}, 'a');
    settleDice(g, () => assert.equal(a.bowl, false));
    assert.ok(a.x > b.x, 'the die never passed the next one');
    assert.deepEqual([a.st, b.pips, G.kos], ['ko', 6, 1]);
  }
  // the jump kick throws a die, and that die does not bowl
  {
    const g = ring('ndg');
    const a = stand(g, 22), b = stand(g, 56);
    hold(g, {}, 'b'); hold(g, {}, 'a');
    let thrown = false;
    settleDice(g, () => { thrown = thrown || a.st === 'fall'; assert.equal(a.bowl, false); });
    assert.ok(thrown && a.x > b.x - 14, 'the kick threw nothing as far as the next die');
    assert.deepEqual([a.pips, b.pips], [6 - g.HEROES.ndg.jk.dmg, 6]);
  }
  // nor does a die a special throws: the slam, with a die standing past its reach
  {
    const g = ring('ndg');
    const a = stand(g, 60), b = stand(g, 96);
    hold(g, {}, 's');
    let thrown = false;
    settleDice(g, () => { thrown = thrown || a.st === 'fall'; assert.equal(a.bowl, false); });
    assert.ok(thrown && a.x > b.x - 14);
    assert.deepEqual([a.pips, b.pips], [3, 6]);
  }
  // Mr. Kevin's bolt goes out with Keith Man's last hit, and a die it puts out does not bowl: the swing's own die does
  {
    const g = ring('keith'), { G } = g;
    const a = stand(g, 22), far = stand(g, 80, { pips: 1 }), b = stand(g, 110);
    lastHit(g);
    assert.equal(G.shots.length, 0);
    let bolt = false;
    settleDice(g, () => { bolt = bolt || G.shots.some((sh) => sh.kind === 'bolt'); assert.equal(far.bowl, false); });
    assert.ok(bolt && G.shots.length === 0, 'no bolt went out with the last hit, or it is still in the air');
    assert.ok(far.x > b.x, 'the die the bolt put out never passed the next one');
    assert.deepEqual([a.pips, far.pips, far.st, b.pips, G.kos], [6 - 2, 0, 'ko', 6, 1]);
  }

  // the escorts and Clausen are not bowled into: the die goes by, and the next die past them is the one it meets
  for (const who of ['second', 'first', 'clausen']) {
    const g = ring('ndg'), { G } = g, p = G.p;
    const a = stand(g, 22);
    g.spawnBoss(who);
    const boss = G.boss, b = stand(g, 66);
    const keep = () => { boss.x = p.x + 54; boss.y = p.y; boss.st = 'walk'; boss.cool = 99; boss.stepT = 99; p.inv = 99; G.queue.length = 0; };
    keep(); lastHit(g);
    let passed = false;
    settleDice(g, () => { keep(); passed = passed || (a.st === 'fall' && a.x > boss.x); });
    assert.ok(passed, `the die never passed ${who}`);
    assert.deepEqual([boss.hp, b.pips], [boss.maxHp, 6 - B.pips], `${who}, and the die past them`);
  }

  // Stitch-Up Girl's thread lays its dice on one row, near enough to bowl along. A last hit that
  // reaches only the first of them throws it into the second, which stays in the thread's hold
  {
    const g = ring('sug'), { G } = g, p = G.p;
    const a = stand(g, 70, { walk: true }), b = stand(g, 100, { walk: true, dy: 8 });
    hold(g, {}, 's');
    while (p.st !== 'free') hold(g, {});
    assert.ok(a.stitched > 0 && b.stitched > 0 && Math.abs(a.y - b.y) <= B.row && b.x - a.x <= 14, `the thread's row: ${a.x}, ${a.y} and ${b.x}, ${b.y}`);
    p.x -= 32;
    const reach = g.HEROES.sug.combo.at(-1).x1 + 7;
    assert.ok(a.x - (p.x + 2) <= reach && b.x - (p.x + 2) > reach, 'the last hit would reach both or neither');
    lastHit(g);
    let held = null;
    settleDice(g, (was) => { if (b.pips < was.get(b.id)[0]) held = [b.st, b.stitched > 0, b.t < 0]; });
    assert.deepEqual(held, ['hurt', true, true]);
    assert.deepEqual([a.pips, b.pips], [6 - 1 - 2, 6 - 1 - B.pips]);
  }

  // a bowl is a blow, so with the gore on it throws a light blow's paint through the same door, and a pool lies under a die it puts out
  {
    const g = ring('ndg', {}), { G } = g;
    G.gore = true;
    stand(g, 22);
    const b = stand(g, 60), c = stand(g, 60, { pips: B.pips, dy: -B.row });
    const thrown = [];
    lastHit(g);
    settleDice(g, (was) => {
      for (const f of [b, c]) if (f.pips < was.get(f.id)[0]) thrown.push(G.drops.length);
      G.drops = [];
    });
    // the nearer of two that stand level is the first in the list, and the thrown die bowls into that one alone
    assert.deepEqual(thrown, [g.PAINT.light]);
    assert.deepEqual([b.pips, c.pips], [6 - B.pips, B.pips]);
  }

  // the Lua carries the rule, and the handheld file its table
  const lua = read('handheld/game.lua');
  for (const word of ['local BOWL = D.BOWL', 'BOWL.pips', 'BOWL.row', 'if f.bowl then bowl(f) end', "if last and not f.boss and f.st == 'fall' then f.bowl = true end"]) assert.ok(lua.includes(word), `handheld/game.lua has no ${word}`);
  assert.ok(/BOWL = \{[^}]*pips = \d+[^}]*\}/.test(built.find(([name]) => name === 'baked.lua')[1].toString('utf8')), 'baked.lua has no BOWL');
  // the rule draws nothing of its own and says nothing new: neither drawing reads it
  for (const f of ['src/55-draw.js', 'handheld/draw.lua']) assert.ok(!/bowl/i.test(read(f)), `${f} reads the bowl`);
});

// A lead on the skyway with an escort and nobody else.
function beside(lead, kind) {
  const g = load({ calm: true }), { G } = g;
  g.startRun(lead); G.mode = 'play';
  G.foes.length = 0; G.queue.length = 0;
  g.spawnBoss(kind);
  return g;
}
// The escort stands `gap` in front of the lead and `row` across from them, in
// `st`, `left` steps from the end of its wind, and the lead dashes the way
// held. Returns where the head was at each of the sixty steps after, what
// the rules had made of the lead and the escort at each, and what it cost.
function lateDodge(g, { left = 4, way = { up: true }, st = 'wind', gap = 40, row = 0, draw = null } = {}) {
  const { G, In } = g, p = G.p, b = G.boss, d = g.BOSSES[b.boss];
  p.x = G.cam + 120; p.y = 190; p.z = 0; p.vx = 0; p.vy = 0; p.dir = 1; p.st = 'free'; p.t = 0; p.atk = null; p.dashT = 0; p.inv = 0; p.hp = p.maxHp;
  b.x = p.x + gap; b.y = p.y + row; b.dir = -1; b.hp = b.maxHp; b.st = st; b.t = (d.wind || 0) - left;
  G.stop = 0;
  const from = { x: p.x, y: p.y, dir: p.dir }, seen = [], rules = [];
  In.bot = () => way; In.press('d');
  for (let i = 0; i < 60; i++) {
    for (const f of G.foes) if (!f.boss) f.gone = true;
    G.queue.length = 0;
    In.poll(); g.update(); In.bot = null;
    const hd = G.head;
    if (i === 0) assert.equal(p.st, 'dash');
    if (hd) assert.deepEqual({ x: hd.x, y: hd.y, dir: hd.dir }, from, 'the head hangs where she stood, facing as she faced');
    seen.push(hd ? hd.st : '-');
    rules.push([p.st, p.x, p.y, p.z, p.hp, p.inv, p.dashT, b.st, b.t, b.x, b.y, b.hp, G.stop, G.shake, G.fx.length, G.rnd()].join(' '));
    if (draw) g.render(draw);
  }
  // the head's places in the order it took them, each with how many steps it held
  const order = [];
  for (const st2 of seen) { if (order.length && order[order.length - 1][0] === st2) order[order.length - 1][1]++; else order.push([st2, 1]); }
  return { seen, order: order.map(([st2, n]) => `${st2} ${n}`).join(', '), rules, lost: p.maxHp - p.hp, moved: Math.hypot(p.x - from.x, p.y - from.y) };
}

test('Stitch-Up Girl walks out from under her own head: once a run, on a late dodge of an escort\'s swing, and no rule knows', () => {
  const { HEAD, DASH, BOSSES: B, POSES } = load();
  const quiet = (out, why) => assert.ok(out.seen.every((st) => st === '-'), `${why}: ${out.order}`);
  for (const kind of ['second', 'first']) {
    // the look, whole: the head hangs until the swing is spent and the dash is over, the stitch is held, the head is on, the bow after it
    const g = beside('sug', kind), { G } = g, cx = g.newCanvas(g.W, g.H)[1];
    assert.ok(!G.head && !G.parted);
    const whole = lateDodge(g, { draw: cx });
    const hung = Math.max(DASH.run + DASH.skid, 4 + B[kind].act);
    assert.equal(whole.order, `off ${hung}, taut ${HEAD.taut}, bow ${HEAD.bow}, - ${60 - hung - HEAD.taut - HEAD.bow}`, `against the ${kind} escort`);
    assert.equal(whole.lost, 0, 'the dodge cost her nothing');
    assert.ok(G.parted && whole.moved > 13, 'the body went, and the run has had its look');
    // once a run: the same dodge again shows nothing, and a new run has it again
    quiet(lateDodge(g), 'a second late dodge in the run');
    g.startRun('sug'); G.mode = 'play'; G.foes.length = 0; g.spawnBoss(kind);
    assert.ok(!G.parted);
    // only late: one step sooner than the last few and it is a dash like any other; at the last of them it is the look
    quiet(lateDodge(g, { left: HEAD.late + 1 }), 'a dash begun too soon');
    assert.ok(!G.parted);
    // only from inside the swing: past its reach, inside its near edge, or a row away
    quiet(lateDodge(g, { gap: B[kind].reach + 9 }), 'a dash from past the swing');
    quiet(lateDodge(g, { gap: B[kind].near - 1 }), 'a dash from inside the swing\'s near edge');
    quiet(lateDodge(g, { row: 14, way: { down: true } }), 'a dash from another row');
    quiet(lateDodge(g, { gap: -40 }), 'a dash from behind it');
    // only the swing: not the rush or the spin's wind, not the leap, and not the escort walking
    for (const st of kind === 'second' ? ['rear', 'walk', 'hurt'] : ['coil', 'crouch', 'walk', 'hurt']) quiet(lateDodge(g, { st }), `a dash while the escort is in ${st}`);
    assert.ok(!G.parted);
    // a swing that catches her all the same: the head is back at once, it costs what the swing costs, and the look is not spent
    const caught = lateDodge(g, { way: { left: true } });
    assert.equal(caught.order, `off ${DASH.safe}, - ${60 - DASH.safe}`, 'a dash that stays inside the swing');
    assert.equal(caught.lost, B[kind].dmg);
    assert.ok(!G.parted && !G.head);
    assert.equal(lateDodge(g, { left: HEAD.late }).seen.filter((st) => st === 'taut').length, HEAD.taut, 'the next dodge that works has the look');
    assert.ok(G.parted);
    // a new stage does not give it back, and takes the head off the screen if it is out
    G.head = { x: 0, y: 0, dir: 1, st: 'off', t: 0, of: G.boss };
    g.startStage(1);
    assert.ok(G.parted && !G.head);

    // no rule reads it: the same dodges with the look already spent go the same way, step for step
    for (const opts of [{}, { way: { left: true } }, { left: HEAD.late, way: { down: true } }, { way: {} }]) {
      const a = beside('sug', kind), b = beside('sug', kind);
      b.G.parted = true;
      const shown = lateDodge(a, opts), plain = lateDodge(b, opts);
      assert.ok(shown.seen.includes('off') && plain.seen.every((st) => st === '-'));
      assert.deepEqual(shown.rules, plain.rules, `the look moved a rule against the ${kind} escort`);
    }
    // the other leads keep their heads
    for (const lead of ['ndg', 'keith']) quiet(lateDodge(beside(lead, kind)), `${lead} against the ${kind} escort`);
  }
  // not Clausen's gate, and not a die's jab with an escort standing by
  quiet(lateDodge(beside('sug', 'clausen'), { st: 'mark' }), 'a dash from Clausen\'s mark');
  const g = beside('sug', 'second'), { G } = g;
  G.locked = true; G.spawnT = 0; G.queue.push({ kind: 'roller', pips: 3, left: false });
  for (let i = 0; i < 40 && G.foes.length < 2; i++) { G.boss.st = 'walk'; G.boss.cool = 99; g.In.poll(); g.update(); }
  const die = G.foes.find((f) => !f.boss), p = G.p;
  assert.ok(die, 'no die came');
  die.x = p.x + 16; die.y = p.y; die.dir = -1; die.st = 'wind'; die.t = g.FOES.roller.wind - 2;
  g.In.bot = () => ({ up: true }); g.In.press('d'); g.In.poll(); g.update();
  assert.ok(p.st === 'dash' && die.st !== 'walk' && !G.head && !G.parted, 'a die\'s jab took her head off');

  // under the monkey, in a fight with the dice about: a seed where the twitching stand-in dodges late, played
  // twice, once with the look already spent. The two runs are the same run, and one of them showed it.
  // Which seed dodges late is a fact about one tree, and moves whenever anything moves the game's dice
  // (seed 7 did it until the round, the machine and the bowl came in beside the head), so the seed is
  // asked for: the first under which the look runs whole.
  const seed = lateSeed();
  assert.ok(seed, 'under no seed of the first 400 does the monkey dodge late and see the look whole');
  const a = load(), b = load();
  for (const h of [a, b]) { h.G.gore = true; h.startRun('sug'); h.In.bot = monkey(h, seed, true); }
  let shown = 0;
  for (let n = 1; n <= 24000; n++) {
    b.G.parted = true;
    for (const h of [a, b]) { h.In.poll(); h.update(); }
    if (a.G.head) shown++;
    assert.ok(!b.G.head);
    const line = (h) => { const q = h.G.p; return [h.G.mode, h.G.stage, h.G.wave, q.x, q.y, q.z, q.hp, q.st, h.G.bills, h.G.kos, h.G.foes.length, h.G.frames, h.G.drops.length, h.G.stains.length].join(' '); };
    assert.equal(line(a), line(b), `the look moved the run at step ${n}`);
  }
  assert.ok(shown >= HEAD.taut + HEAD.bow, `seed ${seed} showed the look to the search and not to the run`);

  // the drawings: every frame she has on her feet, with no head and with no bow; the head and the bow on their own; all in ink, paper and the greys
  const d = load(), filled = (cv) => { let n = 0; for (let i = 3; i < cv.data.length; i += 4) if (cv.data[i]) n++; return n; };
  const top = (cv) => { for (let i = 3; i < cv.data.length; i += 4) if (cv.data[i]) return Math.floor(i / 4 / cv.width); return -1; };
  const grey = (cv) => { for (let i = 0; i < cv.data.length; i += 4) if (cv.data[i + 3] && !(cv.data[i] === cv.data[i + 1] && cv.data[i] === cv.data[i + 2])) return false; return true; };
  for (const pose of Object.keys(POSES)) {
    const [all, none, bare] = [0, 1, 2].map((v) => d.sprite('sug', pose, v).cv);
    assert.ok(filled(none) < filled(bare) && filled(bare) < filled(all), `${pose}: the frames without her head and without her bow`);
    assert.ok(grey(none) && grey(bare), `${pose} wears a spot colour`);
    // where the frame puts her head is where the handheld is told it is
    assert.ok(d.headAt(pose).every(Number.isInteger));
  }
  for (const pose of ['idle0', 'dash']) {
    const [all, none, bare] = [0, 1, 2].map((v) => d.sprite('sug', pose, v).cv);
    assert.ok(top(none) - top(all) >= 10 && top(bare) - top(all) >= 2 && top(none) > top(bare), `${pose}: ${top(all)}, ${top(bare)}, ${top(none)}`);
  }
  const [head, bow] = d.HEAD_PARTS.map((part) => d.headArt(part).cv);
  assert.ok(grey(head) && grey(bow) && filled(bow) > 0 && filled(bow) < filled(head) / 4 && head.width <= 24 && head.height <= 22);
  // the head on its own is the head her frames draw: laid on the frame without one, it gives the whole frame back, but for the two ends of thread
  const whole = d.sprite('sug', 'idle0', 0), none = d.sprite('sug', 'idle0', 1), part = d.headArt('head'), at = d.headAt('idle0');
  let off = 0;
  for (let y = 0; y < whole.cv.height; y++) for (let x = 0; x < whole.cv.width; x++) {
    const px = x - whole.ax - at[0] + part.ax, py = y - whole.ay - at[1] + part.ay;
    const inPart = px >= 0 && py >= 0 && px < part.cv.width && py < part.cv.height && part.cv.data[(py * part.cv.width + px) * 4 + 3];
    const o = (y * whole.cv.width + x) * 4, src = inPart ? part.cv.data[(py * part.cv.width + px) * 4] : none.cv.data[o + 3] ? none.cv.data[o] : -1;
    if (src !== (whole.cv.data[o + 3] ? whole.cv.data[o] : -1)) off++;
  }
  assert.ok(off <= 16, `the head on its own is ${off} pixels from the head on her shoulders`);
  // the other leads have no such frames: nothing of theirs changes with the number
  for (const skin of ['ndg', 'keith']) assert.deepEqual(Array.from(d.sprite(skin, 'dash', 1).cv.data), Array.from(d.sprite(skin, 'dash', 0).cv.data));

  // the Lua carries the look, and neither language lets a rule read it
  const lua = read('handheld/game.lua'), js = read('src/50-game.js');
  for (const word of ['leaveHead(p)', 'updHead()', 'HEAD.late', 'HEAD.taut', 'HEAD.bow', 'G.parted']) assert.ok(lua.includes(word), `handheld/game.lua has no ${word}`);
  assert.ok(read('handheld/draw.lua').includes('drawHead(G.head, cam)'));
  for (const [name, src, fns] of [['src/50-game.js', js, /function (leaveHead|updHead|setRun|startStage|streetQuiet)\b/], ['handheld/game.lua', lua, /function (leaveHead|updHead|setRun|streetQuiet)\b|^startStage = function/m]]) {
    // G.head and G.parted are named in the look's own two functions, where a run and a stage begin, and where the idle,
    // a look itself, waits for her head to be back, and nowhere else
    const lines = src.split('\n');
    let inside = false;
    lines.forEach((ln, i) => {
      if (/^(local )?function |^\w+ = function/.test(ln)) inside = fns.test(ln);
      if (/\bG\.(head|parted)\b/.test(ln) && !/^\s*(\/\/|--)/.test(ln)) assert.ok(inside, `${name}:${i + 1} reads or writes the head outside the look: ${ln.trim()}`);
    });
  }
});

// Every sound the rules ask for from here on, by its name.
function ears(g) {
  const heard = [];
  g.Sfx.play = (name) => { heard.push(name); };
  return heard;
}

test('the drum: Keith Man taps the dome for a tink, a tink and the buzz, and no number of the fight moves', () => {
  const { DRUM } = load();
  // Keith Man in play on the skyway, alone unless `dice` stands some by him, with a chamber for every special asked of him.
  const stand = (dice = []) => {
    const g = running({ calm: true, lead: 'keith' }), { G } = g;
    G.p.x = G.cam + 120; G.p.y = 190; G.p.chambers = g.CHAMBERS;
    for (const [dx, dy] of dice) {
      g.spawnFoe({ kind: 'roller', pips: 6, left: false }, 0);
      Object.assign(G.foes[G.foes.length - 1], { x: G.p.x + dx, y: G.p.y + dy, cool: 9999 });
    }
    return g;
  };
  const tinks = (heard) => heard.filter((name) => name === 'tink' || name === 'buzz');

  // the special's own steps: the dome goes up on its first and the gun leg fires on its fourteenth, and the taps lie between
  let g = stand(), { G } = g, p = G.p;
  press(g, 's');
  assert.equal(p.st, 'spec');
  let up = 0, fired = 0;
  for (let n = 1; n <= 20; n++) { hold(g, {}); if (G.dome > 0 && !up) up = p.t; if (G.shots.length && !fired) fired = p.t; }
  assert.deepEqual([up, fired], [1, 14], 'the dome goes up on step 1 and the gun leg fires on step 14');
  assert.ok(DRUM.from === up && DRUM.to < fired - 1 && DRUM.taps === 3, 'the taps lie between the dome and the shot, and the third is the buzz');

  // a tink, a tink, the buzz and its sparks; a fourth press is nothing; and a press before the dome is up is nothing
  g = stand(); ({ G } = g); p = G.p;
  let heard = ears(g);
  press(g, 's', 'a');
  assert.deepEqual([p.t, p.taps, tinks(heard).length], [1, 0, 0], 'a press on the step the dome goes up is too soon');
  press(g, 'a');
  assert.deepEqual([p.taps, p.tapT, G.rim, g.heroPose(p)], [1, DRUM.held, 0, 'drum1']);
  press(g, 'a');
  assert.deepEqual([p.taps, p.tapT, G.rim, g.heroPose(p)], [2, DRUM.held, 0, 'drum0'], 'the second tap is the other fist');
  press(g, 'a');
  assert.deepEqual([p.taps, G.rim, g.heroPose(p)], [3, DRUM.rim, 'drum1']);
  press(g, 'a');
  assert.deepEqual(tinks(heard), ['tink', 'tink', 'buzz'], 'three taps and no fourth');
  // the fist comes off the dome, the sparks go out, and the gun leg fires when it always did
  for (let n = 0; n < DRUM.held; n++) hold(g, {});
  assert.equal(g.heroPose(p), 'wind');
  while (!G.shots.length) hold(g, {});
  assert.equal(p.t, fired);
  for (let n = 0; n < DRUM.rim; n++) hold(g, {});
  assert.equal(G.rim, 0, 'the sparks are held and then gone');

  // the window: a press on the last step that counts is a tap, and the next is not
  g = stand(); ({ G } = g); p = G.p; heard = ears(g);
  press(g, 's');
  while (p.t < DRUM.to) hold(g, {});
  press(g, 'a', 'a', 'a');
  assert.deepEqual([tinks(heard), p.taps, heard.includes('shot')], [['tink'], 1, true], 'one tap before the shot, and none on it or after it');
  // taps start again with each special
  while (p.st !== 'free') hold(g, {});
  press(g, 's', 'a', 'a');
  assert.equal(p.taps, 1, 'a new special starts its taps again');

  // a press in the stop after the dome throws a die back still counts
  g = stand([[20, 0]]); ({ G } = g); p = G.p; heard = ears(g);
  press(g, 's'); hold(g, {});
  assert.ok(G.stop > 0 && p.t === 1, 'the dome pushed the die and the fight stopped on it');
  press(g, 'a');
  assert.deepEqual([p.t, p.taps, tinks(heard)], [1, 1, ['tink']], 'a tap in the stop');

  // No number of the fight moves, and no swing waits behind a tap. Two fights from the same place, a die in
  // the dome's push and a die in the gun leg's line: in one Hit is mashed through the special, stop and all.
  const line = (h) => {
    const q = h.G.p;
    return JSON.stringify([q.x, q.y, q.z, q.st, q.t, q.hp, q.inv, q.chambers, q.combo, q.comboT, q.buf, q.atk, h.G.stop, h.G.shake, h.G.dome, h.G.kos, h.G.bills,
      h.G.shots.map((sh) => [sh.x, sh.life]), h.G.foes.map((f) => [f.x, f.y, f.z, f.st, f.t, f.pips]), h.G.fx.length, h.G.items.length]);
  };
  const quiet = stand([[20, 0], [70, 2]]), loud = stand([[20, 0], [70, 2]]);
  heard = ears(loud);
  press(quiet, 's'); press(loud, 's');
  for (let n = 1; n <= 80; n++) {
    hold(quiet, {});
    if (loud.G.p.st === 'spec') press(loud, 'a'); else hold(loud, {});
    assert.equal(line(loud), line(quiet), `the fights part at step ${n}`);
    if (loud.G.p.st !== 'spec') assert.ok(loud.G.p.st === 'free' && loud.G.p.atk === null && !loud.G.p.buf, 'a tap left a swing behind it');
  }
  assert.deepEqual(tinks(heard), ['tink', 'tink', 'buzz']);
  assert.equal(quiet.G.rnd(), loud.G.rnd(), 'the taps threw the game\'s dice');

  // And a whole run. The stand-in plays Keith Man to the receipt twice, and in one of them Hit is pressed on
  // every step of every special: the same line every twentieth step, the same receipt, and a great many tinks.
  const play = (mash) => {
    const lines = [], got = [];
    const run = playThrough('keith', {
      listen: (h) => {
        h.Sfx.play = (name) => { got.push(name); };
        if (!mash) return;
        const poll = h.In.poll;
        h.In.poll = function () { if (h.G.mode === 'play' && h.G.p.st === 'spec') this.q.a = true; return poll.call(this); };
      },
      each: (h, n) => {
        if (n % 20) return;
        const q = h.G.p;
        lines.push([n, h.G.mode, h.G.stage, h.G.wave, q.x, q.y, q.z, q.hp, q.st, q.chambers, h.G.bills, h.G.kos, h.G.foes.length, h.G.shots.length, h.G.frames].join(' '));
      },
    });
    return { run, lines, got };
  };
  const plain = play(false), mashed = play(true);
  assert.deepEqual(mashed.run, plain.run, 'the receipt moved');
  assert.deepEqual(mashed.lines, plain.lines, 'the run moved');
  assert.ok(mashed.got.filter((name) => name === 'buzz').length >= 5 && mashed.got.filter((name) => name === 'tink').length >= 10, 'the mashed run did not drum');
  assert.deepEqual(mashed.got.filter((name) => name !== 'tink' && name !== 'buzz'), plain.got.filter((name) => name !== 'tink' && name !== 'buzz'), 'a tap moved another sound');

  // nobody else has a dome to knock on
  for (const lead of ['ndg', 'sug']) {
    const h = running({ calm: true, lead }), was = ears(h);
    press(h, 's');
    while (h.G.p.st === 'spec') press(h, 'a');
    assert.deepEqual(tinks(was), [], lead);
  }

  // The look: each fist's mark is on the dome and by the fist that pose holds up, the sparks are white and nothing
  // else, and they have two held shapes and no more.
  g = stand(); ({ G } = g); p = G.p;
  [0, 1].forEach((i) => {
    const [fx, fy] = DRUM.fist[i], k = g.skeleton(g.SKINS.keith, g.POSES['drum' + i]);
    assert.ok(Math.abs((fx / 32) ** 2 + ((fy + 2) / 52) ** 2 - 1) < 0.08, `mark ${i} is off the dome`);
    assert.ok(Math.hypot(k.fH[0] - g.OX - fx, g.OY - k.fH[1] - fy) < 8, `mark ${i} is far from the fist`);
  });
  assert.notDeepEqual(g.POSES.drum0, g.POSES.drum1);
  press(g, 's'); hold(g, {}); hold(g, {});
  const shot = () => { const [cv, cx] = g.newCanvas(g.W, g.H); g.render(cx); return cv.data; };
  const white = [1, 3, 5].map((i) => parseInt(g.C.w.slice(i, i + 2), 16));
  const bare = shot(), shapes = [];
  for (const rim of [DRUM.rim, 1]) {
    G.rim = rim;
    const lit = shot();
    let n = 0;
    for (let i = 0; i < lit.length; i += 4) {
      if (lit[i] === bare[i] && lit[i + 1] === bare[i + 1] && lit[i + 2] === bare[i + 2]) continue;
      assert.deepEqual([lit[i], lit[i + 1], lit[i + 2]], white, 'a spark that is not white');
      n++;
    }
    assert.ok(n >= 20, `the rim's sparks drew ${n} pixels`);
    shapes.push(n);
  }
  assert.notEqual(shapes[0], shapes[1], 'the burst and what it leaves are two shapes');
  G.rim = 0;

  // the Lua carries it, from the same table
  const rules = read('handheld/game.lua'), drawing = read('handheld/draw.lua');
  for (const word of ['DRUM.from', 'DRUM.to', 'DRUM.taps', 'DRUM.held', 'DRUM.rim']) assert.ok(rules.includes(word), `handheld/game.lua has no ${word}`);
  for (const word of ['DRUM.fist', 'DRUM.rim', "'drum'"]) assert.ok(drawing.includes(word), `handheld/draw.lua has no ${word}`);
  assert.ok(built.find(([name]) => name === 'baked.lua')[1].toString('utf8').includes('\n  DRUM = {'), 'the handheld file has no DRUM');
});

test('downstairs: the stairwell hears a heavy knockout a floor down and knocks three times at its clear, once a run, and it is sound alone', () => {
  const { BELOW, STAGES, RATES } = load();
  assert.deepEqual(Array.from(STAGES).filter((st) => st.downstairs).map((st) => st.name), ['The stairwell'], 'one stage has somebody under it');
  const at = STAGES.findIndex((st) => st.downstairs);

  // Never Die Guy in play at a stage's door with a chamber to slam with, and dice beside him: each is its pips and how far off it stands.
  const stand = (stage, dice = [], deaf = false) => {
    const g = load({ calm: true }), { G } = g;
    if (deaf) g.STAGES[at].downstairs = false;
    g.startRun('ndg'); g.startStage(stage); G.mode = 'play';
    G.p.x = 100; G.p.y = 190; G.p.chambers = g.CHAMBERS;
    for (const [pips, dx] of dice) {
      g.spawnFoe({ kind: 'roller', pips, left: false }, 0);
      Object.assign(G.foes[G.foes.length - 1], { x: G.p.x + dx, y: G.p.y, cool: 9999 });
    }
    return g;
  };
  const below = (heard) => heard.filter((name) => name === 'echo' || name === 'knocks');

  // The slam knocks, and a die of three pips is out by it: the thud comes again from below, BELOW.echo steps of the
  // fight on, the steps the blow stops the fight for not among them. Two dice out by one slam are one thud below.
  for (const dice of [[[3, 30]], [[3, 30], [2, -30], [1, 44]]]) {
    const g = stand(at, dice), { G } = g, heard = ears(g);
    press(g, 's');
    while (!heard.includes('ko')) hold(g, {});
    assert.deepEqual([heard.includes('heavy'), G.kos, G.echoT, below(heard)], [true, dice.length, BELOW.echo, []]);
    let moved = 0;
    for (let n = 0; n < 60 && !heard.includes('echo'); n++) { const stopped = G.stop > 0; hold(g, {}); if (!stopped) moved++; }
    assert.equal(moved, BELOW.echo, 'the thud from below is late or early');
    for (let n = 0; n < 120; n++) hold(g, {});
    assert.deepEqual(below(heard), ['echo'], 'one thud from below');
  }
  // a knocking blow that leaves the die in the fight is not heard below, and neither is a jab that puts one out
  let g = stand(at, [[6, 30]]), heard = ears(g);
  press(g, 's');
  for (let n = 0; n < 120; n++) hold(g, {});
  assert.deepEqual([heard.includes('heavy'), heard.includes('ko'), g.G.kos, below(heard)], [true, false, 0, []]);
  g = stand(at, [[1, 18]]); heard = ears(g);
  press(g, 'a');
  for (let n = 0; n < 120; n++) hold(g, {});
  assert.deepEqual([heard.includes('hit'), heard.includes('ko'), g.G.kos, below(heard)], [true, true, 1, []]);
  // and nobody lives under any other stage
  STAGES.forEach((st, i) => {
    if (i === at) return;
    const h = stand(i, [[3, 30]]), was = ears(h);
    press(h, 's');
    for (let n = 0; n < 120; n++) hold(h, {});
    assert.deepEqual([was.includes('ko'), below(was)], [true, []], st.name);
  });

  // The clear. The fanfare is over before the knocks at every speed the game has, and they come before a press can
  // leave the screen: here a button is pressed on every step of it.
  const fanfare = load({ sound: true });
  fanfare.Sfx.wake(); fanfare.rec.voices.length = 0; fanfare.Sfx.play('clear');
  const seconds = Math.max(...fanfare.rec.voices.map((v) => v.at + v.dur));
  assert.ok(seconds * 60 * Math.max(...RATES) < BELOW.knock, `the fanfare is ${seconds} seconds, and the knocks come ${BELOW.knock} steps in`);
  const clearing = (h) => { h.G.foes.length = 0; h.G.queue.length = 0; h.G.wave = h.G.waves.length; h.G.mode = 'play'; press(h, 'a'); assert.equal(h.G.mode, 'clear'); };
  const through = (h) => { let n = 0; while (h.G.mode === 'clear' && h.G.stage === at && n++ < 400) press(h, 'a'); return n; };
  g = stand(at); heard = ears(g);
  clearing(g);
  assert.deepEqual(heard.filter((name) => name === 'clear' || name === 'knocks'), ['clear']);
  for (let n = 1; n < BELOW.knock; n++) press(g, 'a');
  assert.deepEqual([g.G.mode, g.G.stage, g.G.clearT, below(heard)], ['clear', at, BELOW.knock - 1, []], 'the knocks came early, or the screen left before them');
  press(g, 'a');
  assert.deepEqual([g.G.mode, g.G.stage, below(heard)], ['clear', at, ['knocks']]);
  through(g);
  assert.deepEqual([g.G.stage, below(heard)], [at + 1, ['knocks']]);
  // once a run: the same stage cleared again in that run is not answered, and a new run is
  g.startStage(at); clearing(g); through(g);
  assert.deepEqual(below(heard), ['knocks'], 'they knocked twice in one run');
  g.startRun('ndg'); g.startStage(at); clearing(g); through(g);
  assert.deepEqual(below(heard), ['knocks', 'knocks'], 'a new run is not answered');
  // and no other stage's clear is
  STAGES.forEach((st, i) => {
    if (i === at) return;
    const h = stand(i), was = ears(h);
    h.G.foes.length = 0; h.G.wave = h.G.waves.length; press(h, 'a');
    for (let n = 0; n < BELOW.knock + 5 && h.G.mode === 'clear'; n++) hold(h, {});
    assert.deepEqual([was.includes('clear'), below(was)], [true, []], st.name);
  });

  // The two voices as they are written. The thud below is the blow's own voices again (the heavy blow's square, the
  // knockout's triangle, their noise): each an octave down or more, under half as loud, through a lower filter.
  const voicesOf = (name) => { fanfare.rec.voices.length = 0; fanfare.Sfx.play(name); return fanfare.rec.voices.map((v) => ({ ...v })); };
  const blow = [...voicesOf('heavy'), ...voicesOf('ko')], echo = voicesOf('echo');
  for (const kind of ['square', 'triangle', 'noise']) {
    const up = blow.filter((v) => v.kind === kind), down = echo.filter((v) => v.kind === kind);
    assert.ok(up.length && down.length === 1, `the thud below has no ${kind} of the blow's`);
    for (const v of up) {
      assert.ok(down[0].vol < v.vol / 2, `${kind}: as loud below as above`);
      if (kind === 'noise') assert.ok(down[0].cut < v.cut, 'the filter is no lower below');
      else assert.ok(down[0].f0 <= v.f0 / 2 && down[0].f1 < v.f1, `${kind}: no lower below`);
    }
  }
  assert.equal(echo.length, 3);
  const peak = (voices) => mix(voices, 1, false).reduce((m, x) => Math.max(m, Math.abs(x)), 0);
  assert.ok(peak(echo) < peak(blow) / 2, 'the thud below peaks over half the blow');
  // three knocks, the same bang three times and evenly, in the time and not the steps, so no speed squeezes them
  const bangs = voicesOf('knocks'), times = [...new Set(bangs.map((v) => v.at))];
  assert.equal(times.length, 3, 'three knocks');
  assert.ok(Math.abs((times[2] - times[1]) - (times[1] - times[0])) < 1e-9 && times[1] - times[0] >= 0.15, 'the knocks are uneven, or run together');
  const bang = (t) => JSON.stringify(bangs.filter((v) => v.at === t).map(({ at: _, dur, ...v }) => [v, Math.round(dur * 1e6)]));
  assert.ok(bang(times[0]) === bang(times[1]) && bang(times[1]) === bang(times[2]), 'the three knocks are not one bang');

  // Sound alone. Two fights from the same place, and in one nobody lives downstairs: every number is the same at
  // every step through the thud and through the knocks, the screen is the same picture, no word or mark is added,
  // and the game's dice have been thrown as often.
  const line = (h) => {
    const q = h.G.p;
    return JSON.stringify([h.G.mode, h.G.stage, h.G.clearT, q.x, q.y, q.z, q.st, q.t, q.hp, q.chambers, h.G.stop, h.G.shake, h.G.kos, h.G.bills,
      h.G.foes.map((f) => [f.x, f.y, f.z, f.st, f.t, f.pips]), h.G.fx.map((f) => [f.kind, f.str, f.x, f.y, f.t]), h.G.items.length]);
  };
  const shot = (h) => { const [cv, cx] = h.newCanvas(h.W, h.H); h.render(cx); return Buffer.from(cv.data.buffer); };
  const loud = stand(at, [[3, 30], [6, -30]]), deaf = stand(at, [[3, 30], [6, -30]], true);
  const was = ears(loud), not = ears(deaf);
  const both = (...names) => { press(loud, ...names); press(deaf, ...names); };
  const same = (when) => { assert.equal(line(loud), line(deaf), `the fights part ${when}`); assert.ok(shot(loud).equals(shot(deaf)), `something is drawn ${when}`); };
  both('s');
  for (let n = 1; n <= 70; n++) { hold(loud, {}); hold(deaf, {}); same(`${n} steps after the slam`); }
  for (const h of [loud, deaf]) clearing(h);
  for (let n = 1; n <= BELOW.knock + 20; n++) { hold(loud, {}); hold(deaf, {}); same(`${n} steps into the clear`); }
  assert.deepEqual([below(was), below(not)], [['echo', 'knocks'], []]);
  assert.deepEqual(was.filter((name) => name !== 'echo' && name !== 'knocks'), not, 'another sound moved');
  assert.equal(loud.G.rnd(), deaf.G.rnd(), 'downstairs threw the game\'s dice');

  // And a whole run with each lead, with somebody downstairs and with nobody: the same line every twentieth step and
  // the same receipt. The run that is heard has its thuds, all of them on the stairwell, and its three knocks once.
  for (const lead of ['ndg', 'sug', 'keith']) {
    const play = (nobody) => {
      const lines = [], got = [];
      const run = playThrough(lead, {
        listen: (h) => { if (nobody) h.STAGES[at].downstairs = false; h.Sfx.play = (name) => { got.push([name, h.G.stage, h.G.mode, h.G.clearT]); }; },
        each: (h, n) => {
          if (n % 20) return;
          const q = h.G.p;
          lines.push([n, h.G.mode, h.G.stage, h.G.wave, q.x, q.y, q.z, q.hp, q.st, q.chambers, h.G.bills, h.G.kos, h.G.foes.length, h.G.shots.length, h.G.frames].join(' '));
        },
      });
      return { run, lines, got };
    };
    const heardRun = play(false), quiet = play(true);
    assert.deepEqual(heardRun.run, quiet.run, `${lead}: the receipt moved`);
    assert.deepEqual(heardRun.lines, quiet.lines, `${lead}: the run moved`);
    const under = heardRun.got.filter(([name]) => name === 'echo' || name === 'knocks');
    assert.deepEqual(quiet.got.map(([name]) => name), heardRun.got.filter(([name]) => name !== 'echo' && name !== 'knocks').map(([name]) => name), `${lead}: another sound moved`);
    assert.ok(under.every(([, stage]) => stage === at), `${lead}: heard from below off the stairwell`);
    assert.ok(under.filter(([name]) => name === 'echo').length >= 3, `${lead}: no heavy knockout was heard below`);
    assert.deepEqual(under.filter(([name]) => name === 'knocks'), [['knocks', at, 'clear', BELOW.knock]], `${lead}: the knocks`);
  }

  // the Lua carries it, from the same table, and each form's file holds the two voices
  const rules = read('handheld/game.lua'), baked = built.find(([name]) => name === 'baked.lua')[1].toString('utf8');
  for (const word of ['BELOW.echo', 'BELOW.knock', '.downstairs', "Sfx.play('echo')", "Sfx.play('knocks')", 'G.knocked = false', 'G.echoT = 0']) assert.ok(rules.includes(word), `handheld/game.lua has no ${word}`);
  assert.ok(baked.includes('\n  BELOW = {'), 'the handheld file has no BELOW');
  assert.equal(baked.split('downstairs = true').length - 1, 1, 'the handheld file has one stage with somebody under it');
  for (const form of ['src/55-draw.js', 'handheld/draw.lua']) assert.ok(!/downstairs|BELOW|echoT|knocked/.test(read(form)), `${form} draws something of it`);
  const names = new Set(built.map(([name]) => name));
  assert.ok(names.has('snd/echo.wav') && names.has('snd/knocks.wav'));
});

// Who waits where, for each lead: the stage's number and who it is, in the order met.
// The bridge's wave that carries the round, locked, with all six of its dice on the floor and none of
// them minded to swing. `tick` is one step with the lead kept whole; `out` puts a die out with one heavy
// blow and waits for it to come to rest; `fists` is the lead's own blows on one die, the others stood aside.
function bridge(lead = 'ndg') {
  const g = load({ calm: true }), { G, In } = g, heard = [];
  const play = g.Sfx.play;
  g.Sfx.play = (name) => { heard.push(name); play(name); };
  g.startRun(lead); g.startStage(3); G.mode = 'play';
  G.wave = G.waves.findIndex((w) => w.round); G.cam = G.waves[G.wave].lock; G.p.x = G.cam + 100;
  G.maxOn = 6;
  const p = G.p;
  const tick = () => { for (const f of G.foes) f.cool = 99; p.hp = p.maxHp; In.poll(); g.update(); };
  for (let n = 0; n < 400 && (G.queue.length || G.foes.length < 6); n++) tick();
  assert.equal(G.foes.length, 6, 'the wave did not come on');
  const die = (face) => G.foes.find((f) => f.face === face);
  const rest = (f) => { for (let n = 0; n < 200 && f.st !== 'ko'; n++) tick(); assert.equal(f.st, 'ko'); return f; };
  const out = (f) => { g.damageFoe(f, f.pips, true, 1); return rest(f); };
  const fists = (f, blows = 99) => {
    for (let n = 0, pressed = 0; n < 900 && f.st !== 'ko'; n++) {
      for (const o of G.foes) if (o !== f && g.hittable(o)) { o.x = G.cam + 236; o.y = g.FLOOR_BOT; }
      if (g.hittable(f)) { f.x = p.x + 20; f.y = p.y; }
      p.dir = 1;
      if (n % 5 === 0 && pressed < blows) { In.press('a'); pressed++; }
      tick();
      if (pressed >= blows && p.st === 'free') return f;
    }
    return f;
  };
  // a payout from its first step to its last: when the sound came, and what it left
  const pays = () => {
    const o = G.payout, items = G.items.length, at = heard.length;
    let sound = -1, bill = null, steps = 0;
    while (G.payout && steps < 400) {
      tick(); steps++;
      if (sound < 0 && heard.slice(at).includes('chicken')) sound = steps;
      if (!bill && G.items.length > items) bill = { at: steps, ...G.items[G.items.length - 1] };
    }
    return { o, sound, bill, steps };
  };
  return { g, G, p, heard, tick, die, out, fists, pays };
}

test('one round of 4-5-6 on the bridge: put out in that order they pay, and in no other', () => {
  const g0 = load(), { ROUND, LADDER } = g0;
  // the table: three faces, and the bill is the ladder's ten, typed nowhere else
  assert.deepEqual([...ROUND.faces], [4, 5, 6]);
  assert.equal(LADDER[ROUND.bill], 10);
  assert.ok(read('src/50-game.js').includes("drop('bill', o.x + o.dir * 14, o.y + 4, LADDER[ROUND.bill])"), 'the payout is no longer a rung of the ladder');
  // one wave carries it, the bridge's second, and it brings one die of each face: the five was a four
  const marked = g0.STAGES.flatMap((st, i) => st.waves.map((w, j) => [i, j, w])).filter(([, , w]) => w.round);
  assert.deepEqual(Array.from(marked, ([i, j]) => [i, j]), [[3, 1]], 'the round is somewhere else, or twice');
  assert.equal(marked[0][2].foes, 'b6 t3 t3< r4 r5< s3');
  for (const face of ROUND.faces) assert.equal(marked[0][2].foes.split(' ').filter((tok) => +tok[1] === face).length, 1, `the wave brings not one ${face}`);

  // his own blows, for every lead: a stray jab at the five and at the six first, then four, five, six
  for (const lead of g0.LEADS) {
    const { g, G, p, heard, die, fists, pays, tick } = bridge(lead);
    const four = die(4), five = die(5), six = die(6), kos = G.kos;
    assert.equal(G.round, 0, 'the round is not on');
    fists(five, 1); fists(six, 1);
    assert.ok(five.pips === 4 && six.pips === 5 && five.face === 5 && six.face === 6, `${lead}: a jab changed a die's face, or did not land`);
    fists(four); assert.equal(G.round, 1);
    fists(five); assert.equal(G.round, 2);
    assert.ok(!G.payout && !heard.includes('chicken'));
    fists(six);
    assert.equal(G.kos, kos + 3, `${lead} did not put the three out`);
    assert.ok(G.payout, `${lead}: four, five, six did not pay`);
    assert.equal(G.round, -1, 'a round pays once');
    // the payout stands over the last one's spot, clear of the status bar and whole on the screen
    const o = G.payout, cx = g.newCanvas(g.W, g.H)[1], cv = cx.canvas;
    assert.ok(Math.abs(o.x - six.x) < 1e-9 && o.y === six.y);
    assert.ok(o.x - G.cam >= 20 && o.x - G.cam <= g.W - 20 && g.FLOOR_TOP - ROUND.up - 9 > g.HUD_H + 40);
    assert.ok(ROUND.up >= 60, 'the faces hang where a die on that row carries its head');
    // a face a beat, in the yellow that scores: 45, 44 and 43 pixels of it round four, five and six pips
    const yellow = () => {
      g.render(cx);
      let n = 0;
      for (let y = o.y - ROUND.up - 9; y <= o.y - ROUND.up; y++) for (let x = Math.round(o.x - G.cam) - 16; x <= Math.round(o.x - G.cam) + 16; x++) {
        const at = (y * cv.width + x) * 4;
        if (cv.data[at] === 255 && cv.data[at + 1] === 214 && cv.data[at + 2] === 10) n++;
      }
      return n;
    };
    const shown = [yellow()];
    for (let n = 1; n < ROUND.beat * 3; n++) { tick(); if (n % ROUND.beat === 0 || n % ROUND.beat === ROUND.beat - 1) shown.push(yellow()); }
    assert.deepEqual(shown, [45, 45, 45 + 44, 45 + 44, 45 + 44 + 43, 45 + 44 + 43], `${lead}: the faces did not come up one a beat`);
    assert.ok(!heard.includes('chicken') && !G.items.some((it) => it.val === 10), 'it paid before the third face had its beat');
    tick();
    // a beat after the third: the sound, once, and the ten on the floor beside the six's own bill
    assert.equal(heard.filter((name) => name === 'chicken').length, 1);
    const bill = G.items[G.items.length - 1];
    assert.ok(bill.kind === 'bill' && bill.val === 10, `${lead}: the round left ${bill.kind} ${bill.val}`);
    assert.equal(G.items.filter((it) => it.val === 10).length, 1);
    // held, then gone, and the bill is the lead's to take
    for (let n = 0; n < ROUND.hold - 1; n++) { tick(); assert.ok(G.payout, 'the faces left early'); }
    assert.equal(yellow(), 45 + 44 + 43);
    tick();
    assert.ok(!G.payout && yellow() === 0, 'the faces stayed');
    const had = G.bills;
    for (const f of G.foes) if (g.hittable(f)) { f.x = G.cam + 236; f.y = g.FLOOR_BOT; }
    // the three dice's own bills lie close by: clear them off, so what the lead takes is the round's
    G.items.length = 0; G.items.push(bill);
    p.st = 'free'; p.x = bill.x; p.y = bill.y; tick();
    assert.equal(G.bills, had + 10, `${lead} did not get the ten`);
    assert.equal(heard.filter((name) => name === 'chicken').length, 1, 'the round paid twice');
    assert.equal(pays().steps, 0);
  }

  // the payout's clock: three beats, then the sound and the bill at one step, then the hold
  {
    const b = bridge();
    b.out(b.die(4)); b.out(b.die(5)); b.out(b.die(6));
    const paid = b.pays();
    assert.equal(paid.sound, ROUND.beat * 3, 'the sound came off the beat');
    assert.equal(paid.bill.at, paid.sound);
    assert.ok(paid.bill.val === 10 && paid.bill.x === paid.o.x + paid.o.dir * 14 && paid.bill.y === paid.o.y + 4);
    assert.equal(paid.steps, ROUND.beat * 3 + ROUND.hold);
  }
  // the dice between are nothing to it: a tosser and the snake may go out anywhere in the order
  {
    const b = bridge(), others = b.G.foes.filter((f) => !ROUND.faces.includes(f.face));
    assert.equal(others.length, 3);
    b.out(others[0]); b.out(b.die(4)); b.out(others[1]); b.out(b.die(5)); b.out(others[2]);
    assert.equal(b.G.round, 2);
    b.out(b.die(6));
    assert.ok(b.G.payout);
  }
  // out of order: nothing happens, and nothing says so
  for (const order of [[4, 6, 5], [5, 4, 6], [6, 4, 5], [6, 5, 4], [5, 6, 4]]) {
    const b = bridge(), { G } = b;
    const marks = () => G.fx.filter((f) => f.kind !== 'word' && f.kind !== 'star').length;
    for (const face of order) { b.out(b.die(face)); assert.ok(!G.payout, `${order.join(', ')} paid`); }
    for (let n = 0; n < 200; n++) { b.tick(); assert.ok(!G.payout && marks() === 0); }
    assert.equal(G.round, -1);
    assert.ok(!b.heard.includes('chicken') && !G.items.some((it) => it.val === 10), `${order.join(', ')} left something`);
  }
  // the face a die came with is the count: a five knocked down to four pips is still the five
  {
    const b = bridge(), five = b.die(5);
    b.g.damageFoe(five, 1, false, 1);
    assert.ok(five.pips === 4 && five.face === 5);
    b.out(five); b.out(b.die(4)); b.out(b.die(6));
    assert.ok(!b.G.payout && !b.heard.includes('chicken'), 'a five that showed four was taken for the four');
  }
  // a continue in the middle of it leaves the count where it stood
  {
    const b = bridge('sug'), { G, p } = b;
    b.out(b.die(4));
    p.hp = 0; p.st = 'fall'; p.vz = 1;
    for (let n = 0; n < 200 && G.mode !== 'continue'; n++) { b.g.In.poll(); b.g.update(); }
    assert.equal(G.mode, 'continue');
    for (let n = 0; n < 200 && G.mode !== 'play'; n++) { b.g.In.press('a'); b.g.In.poll(); b.g.update(); }
    assert.ok(G.mode === 'play' && G.continues === 1 && G.round === 1);
    for (let n = 0; n < 120; n++) b.tick();
    b.out(b.die(5)); b.out(b.die(6));
    assert.ok(G.payout, 'a continue spoiled the round');
  }
  // no other wave pays: Jersey Avenue's fourth brings a four, a five and two sixes, and is not marked
  {
    const g = load({ calm: true }), { G } = g;
    g.startRun('keith'); g.startStage(2); G.mode = 'play';
    G.wave = 3; G.cam = G.waves[3].lock; G.p.x = G.cam + 100; G.maxOn = 7;
    const tick = () => { for (const f of G.foes) f.cool = 99; G.p.hp = G.p.maxHp; g.In.poll(); g.update(); };
    for (let n = 0; n < 500 && (G.queue.length || G.foes.length < 7); n++) tick();
    assert.equal(G.round, -1);
    for (const face of [4, 5, 6]) {
      const f = G.foes.find((o) => o.face === face && g.hittable(o));
      g.damageFoe(f, f.pips, true, 1);
      for (let n = 0; n < 200 && f.st !== 'ko'; n++) tick();
      assert.ok(f.st === 'ko' && !G.payout);
    }
    assert.ok(!G.items.some((it) => it.val === 10));
  }
  // a stage that opens has no round on and no payout up
  {
    const b = bridge();
    b.out(b.die(4)); b.out(b.die(5)); b.out(b.die(6));
    assert.ok(b.G.payout);
    b.g.startStage(4);
    assert.ok(b.G.round === -1 && b.G.payout === null);
  }
  // The stand-in is no player of dice: it hits whatever is nearest. On this task's own tree it never put the
  // three out in order, and this test held it to that. That was a fact about one tree and never a promise: with
  // the second escort's coworker in, the same night, the dice fall another way and Never Die Guy's run rolls the
  // round by luck. So the stand-in may roll it or not. What is held is that a round it rolls pays once.
  for (const lead of g0.LEADS) {
    let paid = 0, up = false;
    playThrough(lead, { each: (g) => { const on = !!g.G.payout; if (on && !up) paid++; up = on; } });
    assert.ok(paid <= 1, `the round paid ${paid} times in the stand-in's run with ${lead}`);
  }
  // both languages carry it: the Lua counts and pays where the JavaScript does
  const lua = read('handheld/game.lua');
  for (const word of ['roundTakes(f)', 'updRound()', 'G.round = wave.round and 0 or -1', 'LADDER[ROUND.bill + 1]', "M.Sfx.play('chicken')"]) assert.ok(lua.includes(word), `the Lua has no ${word}`);
  assert.ok(read('handheld/draw.lua').includes("quads['face|' .. D.ROUND.faces[i]]"), 'the handheld draws no faces');
});

function meetings(g, lead) {
  const out = [];
  g.STAGES.forEach((st, i) => {
    const there = st.waves.filter((w) => w.boss && g.MEETS[lead][w.boss]);
    assert.ok(there.length <= 1, `${lead} meets two on stage ${i + 1}`);
    if (there.length) out.push([i + 1, g.MEETS[lead][there[0].boss]]);
  });
  return out;
}

// A lead and Clausen on the stage where they meet, the dice sent away every
// step. `place` stands the lead where the test wants; with `fight` the stand-in plays.
function call(lead, { place = () => {}, fight = false, half = false, steps = 5000 } = {}) {
  const g = load({ calm: true }), { G, In } = g;
  const stage = meetings(g, lead).find(([, who]) => who === 'clausen')[0] - 1;
  g.startRun(lead); g.startStage(stage); G.mode = 'play';
  G.wave = G.waves.findIndex((w) => w.boss); G.cam = G.waves[G.wave].lock; G.p.x = G.cam + 100;
  if (fight) In.bot = g.botPlayer;
  const seen = new Set(), p = G.p;
  let lost = 0, gates = 0, last = null, kos = 0;
  for (let n = 0; n < steps && G.mode === 'play'; n++) {
    for (const f of G.foes) if (!f.boss) f.gone = true;
    G.queue.length = 0;
    const b = G.boss;
    if (b && half && b.hp > b.maxHp / 2) b.hp = b.maxHp / 2;
    if (b) place(b, p, g);
    p.hp = p.maxHp;
    In.poll(); g.update();
    if (G.boss) { seen.add(G.boss.st); kos = G.kos; }
    lost += p.maxHp - p.hp;
    if (G.gate && G.gate.on && !G.gate.stay && G.gate !== last) { gates++; last = G.gate; }
  }
  return { g, seen, lost, gates, kos, stage };
}

// A lead alone on a floor, a Tosser a throw away on their row, and its die just thrown. `clacks`
// counts the sound of a die punched back.
function thrown(lead, { row = 0 } = {}) {
  const g = load({ calm: true }), { G } = g;
  g.startRun(lead);
  for (let i = 0; i < 200 && G.mode !== 'play'; i++) press(g, 'a');
  assert.equal(G.mode, 'play');
  const p = G.p, out = { g, p, clacks: 0 };
  const play = g.Sfx.play;
  g.Sfx.play = (name) => { if (name === 'clack') out.clacks++; play.call(g.Sfx, name); };
  G.foes.length = 0; G.queue.length = 0; G.shots.length = 0;
  p.x = G.cam + 100; p.y = 186; p.dir = 1;
  g.spawnFoe(g.parseFoes('t3')[0], 0);
  const f = G.foes[0];
  f.x = p.x + 92; f.y = p.y + row; f.cool = 0; f.side = 1;
  // a lead off the Tosser's row is thrown at all the same: the Tosser has stood its ground
  for (let n = 0; n < 200 && !G.shots.length; n++) { if (row) { f.y = p.y + row; if (f.st === 'walk' && f.cool <= 0) { f.st = 'wind'; f.t = 0; } } hold(g, {}); }
  assert.equal(G.shots.length, 1, 'the Tosser did not throw');
  out.tosser = f; out.die = G.shots[0];
  assert.ok(out.die.kind === 'die' && !out.die.hero && out.die.vx < 0 && out.die.dmg === g.FOES.tosser.dmg);
  // how far in front of the lead the die is
  out.ahead = () => (out.die.x - p.x) * p.dir;
  // steps with nothing held until `done`, the die's last step included
  out.until = (done, each) => { for (let n = 0; n < 400; n++) { if (done()) return n; hold(g, {}); if (each) each(); } assert.fail('it never came to that'); };
  // the blow numbered `i` of the lead's combo, begun as the rules begin it after `i` that landed
  out.blow = (i) => { p.combo = i; p.comboT = i ? 44 : 0; p.landed = i > 0; hold(g, {}, 'a'); assert.equal(p.atk, g.HEROES[lead].combo[i]); };
  return out;
}

test("a Tosser's die, punched back: a blow of the combo timed to meet it sends it home", () => {
  const first = load(), { PUNCHED, FOES, HEROES, LEADS } = first;
  assert.deepEqual(Object.keys(PUNCHED), ['speed', 'pips', 'life'], 'the table is how fast it returns, what it costs and how long it flies');
  assert.ok(PUNCHED.speed > 0 && PUNCHED.pips >= 1 && PUNCHED.speed * PUNCHED.life >= first.W, 'a punched die would not cross the screen');
  assert.ok(first.Sfx.names.includes('clack'), 'the clack is not one of the sounds');

  // left alone, the die reaches the lead and costs what a Tosser's throw costs
  {
    const t = thrown('ndg'), { p, die } = t;
    t.until(() => die.gone);
    assert.ok(!die.hero && t.clacks === 0);
    assert.equal(p.maxHp - p.hp, FOES.tosser.dmg);
  }

  // every blow of every lead's combo turns it, inside the blow's own steps and nowhere else
  for (const lead of LEADS) {
    for (const [i, a] of HEROES[lead].combo.entries()) {
      const t = thrown(lead), { g, p, die, tosser } = t, { G } = g, who = `${lead}'s ${a.pose}`;
      // begun so that the blow opens with the die just inside its reach
      t.until(() => t.ahead() <= a.x1 + 4 + (a.pre + 1) * -die.vx);
      t.blow(i);
      let at = null;
      t.until(() => die.hero, () => { if (die.hero) at = { t: p.t, atk: p.atk, st: p.st, ahead: t.ahead() - die.vx, stop: G.stop }; });
      assert.ok(at.st === 'atk' && at.atk === g.HEROES[lead].combo[i] && at.t >= a.pre && at.t < a.pre + a.act, `${who}: the die turned at step ${at.t} of the blow`);
      assert.ok(at.ahead >= a.x0 - 4 && at.ahead <= a.x1 + 4, `${who}: the die turned ${at.ahead} ahead, outside the blow's reach`);
      assert.equal(die.vx, p.dir * PUNCHED.speed, `${who}: it does not go back the way it came`);
      assert.deepEqual([die.dmg, die.knock, !!die.pierce, t.clacks], [PUNCHED.pips, false, false, 1], `${who}: what the die carries home`);
      assert.ok(at.stop >= 3 && p.landed, `${who}: the blow did not land on it`);
      // it meets the Tosser that threw it, which takes a light blow and stays on its feet
      let pips = tosser.pips, took = null;
      const kos = G.kos;
      t.until(() => die.gone, () => { if (die.gone) took = pips - tosser.pips; pips = tosser.pips; });
      assert.equal(took, PUNCHED.pips, `${who}: the returned die cost the Tosser ${took}`);
      assert.ok(Math.abs(die.x - tosser.x) <= 12 + PUNCHED.speed && tosser.st === 'hurt' && G.kos === kos, `${who}: the Tosser is ${tosser.st}`);
      assert.equal(p.hp, p.maxHp, `${who}: the lead was hurt`);
      assert.equal(t.clacks, 1);
    }
  }

  // a Tosser on its last pip goes down to its own throw, and is counted
  {
    const t = thrown('ndg'), { g, die, tosser } = t, a = HEROES.ndg.combo[0];
    tosser.pips = PUNCHED.pips;
    t.until(() => t.ahead() <= a.x1 + 4 + (a.pre + 1) * -die.vx);
    t.blow(0);
    t.until(() => die.gone);
    assert.ok(die.hero && tosser.pips === 0 && tosser.st === 'fall' && g.G.kos === 1);
  }

  // the first die it meets takes it: one stood in the row between, and the Tosser behind it takes nothing
  {
    const t = thrown('ndg'), { g, p, die, tosser } = t, a = HEROES.ndg.combo[0];
    g.spawnFoe(g.parseFoes('r3')[0], 0);
    const between = g.G.foes[1];
    between.x = p.x + 60; between.y = p.y; between.st = 'hurt'; between.t = -400; between.vx = 0;
    t.until(() => t.ahead() <= a.x1 + 4 + (a.pre + 1) * -die.vx);
    t.blow(0);
    t.until(() => die.gone);
    assert.deepEqual([die.hero, between.pips, tosser.pips], [true, 3 - PUNCHED.pips, 3]);
  }

  // too soon: the blow is spent before the die is in reach, and the die lands
  {
    const t = thrown('ndg'), { p, die } = t, a = HEROES.ndg.combo[0];
    t.until(() => t.ahead() <= a.x1 + 4 + (a.pre + a.act + 2) * -die.vx + 2);
    t.blow(0);
    t.until(() => die.gone);
    assert.ok(!die.hero && t.clacks === 0, 'a blow already spent turned the die');
    assert.equal(p.maxHp - p.hp, FOES.tosser.dmg);
  }
  // too late: the blow has not opened when the die arrives
  {
    const t = thrown('ndg'), { p, die } = t;
    t.until(() => t.ahead() <= 8 + 3 * -die.vx);
    t.blow(0);
    t.until(() => die.gone);
    assert.ok(!die.hero && p.hp < p.maxHp, 'a blow that had not opened turned the die');
  }
  // a blow thrown the other way turns nothing
  {
    const t = thrown('ndg'), { p, die } = t, a = HEROES.ndg.combo[0];
    t.until(() => t.ahead() <= a.x1 + 4 + (a.pre + 1) * -die.vx);
    p.dir = -1;
    t.blow(0);
    t.until(() => die.gone);
    assert.ok(!die.hero && p.hp < p.maxHp, 'a blow thrown away from the die turned it');
  }
  // a die off the lead's row is not in the blow's reach, and flies on
  {
    const t = thrown('ndg', { row: 12 }), { p, die } = t, a = HEROES.ndg.combo[0];
    t.until(() => t.ahead() <= a.x1 + 4 + (a.pre + 1) * -die.vx);
    t.blow(0);
    t.until(() => die.gone || t.ahead() < -40);
    assert.ok(!die.hero && p.hp === p.maxHp && t.clacks === 0, 'a die on another row was turned');
  }
  // a first cut: a jump kick and a special turn nothing
  for (const move of ['kick', 'special']) {
    const t = thrown('ndg'), { g, p, die } = t;
    t.until(() => t.ahead() <= 40);
    if (move === 'kick') { hold(g, {}, 'b'); hold(g, {}, 'a'); assert.equal(p.st, 'jkick'); } else { hold(g, {}, 's'); assert.equal(p.st, 'spec'); }
    t.until(() => die.gone || t.ahead() < -40);
    assert.ok(!die.hero && t.clacks === 0, `the ${move} turned the die`);
  }
  // one of the lead's own shots is never turned, and a die already turned is not turned twice
  {
    const t = thrown('keith'), { g, p, die } = t, a = HEROES.keith.combo[0];
    t.until(() => t.ahead() <= a.x1 + 4 + (a.pre + 1) * -die.vx);
    t.blow(0);
    t.until(() => die.hero);
    // held in front of the next blow, with nobody left for it to land on
    const pin = () => { die.x = p.x + 12; die.life = 50; };
    g.G.foes.length = 0;
    t.until(() => p.st === 'free', pin);
    t.blow(0);
    t.until(() => p.st === 'free', pin);
    assert.ok(!die.gone && die.vx === p.dir * PUNCHED.speed && t.clacks === 1, 'a die already the lead\'s was turned again');
  }

  // the Lua carries the rule, and the handheld file the sound
  const lua = read('handheld/game.lua');
  for (const word of ['punchBack(p, a)', 'PUNCHED.speed', 'PUNCHED.pips', 'PUNCHED.life', "Sfx.play('clack')"]) assert.ok(lua.includes(word), `handheld/game.lua has no ${word}`);
  assert.ok(built.some(([name]) => name === 'snd/clack.wav'), 'the handheld file has no clack');
});

// A lead on the skyway between two Rollers: one in reach in front, with no mind to strike, and one
// coming up behind. `jabs` lands the combo's first two hits on the one in front and stops where the
// third Hit can be taken: a press while the game is held on a hit is lost, so it waits those out.
function between(lead = 'ndg') {
  const g = load({ calm: true }), { G } = g;
  g.startRun(lead); G.mode = 'play'; G.locked = true;
  const p = G.p;
  p.x = 120;
  const die = (x, cool) => {
    g.spawnFoe({ kind: 'roller', pips: 4, left: x < p.x }, 0);
    const f = G.foes[G.foes.length - 1];
    Object.assign(f, { x, y: p.y, oy: 0, cool });
    return f;
  };
  const front = die(p.x + 18, 999), behind = die(p.x - 34, 0);
  const spent = () => { for (let i = 0; i < 60 && (G.stop > 0 || p.t < p.atk.pre + p.atk.act); i++) hold(g, {}); };
  const jabs = () => { hold(g, {}, 'a'); spent(); hold(g, {}, 'a'); spent(); assert.deepEqual([p.atk.pose, p.landed, p.dir], ['jab2', true, 1]); };
  // the blow under way, to its end
  const through = (held = {}) => { for (let i = 0; i < 80 && p.st === 'atk'; i++) hold(g, held); assert.equal(p.st, 'free'); };
  return { g, G, p, front, behind, die, spent, jabs, through };
}

test('the back elbow: after his second jab, Never Die Guy can hit the die behind him and not turn round', () => {
  const H = load().HEROES, E = H.ndg.elbow, hook = H.ndg.combo[2];
  // he alone has it, it stands beside the hook with numbers of its own, and it is a last hit like the hook
  assert.deepEqual(Object.keys(H).filter((k) => H[k].elbow), ['ndg']);
  assert.equal(hook.pose, 'hook');
  assert.deepEqual(Object.keys(E).sort(), ['act', 'back', 'dmg', 'knock', 'pose', 'post', 'pre', 'wind', 'x0', 'x1']);
  assert.ok(E.back === true && E.knock === true && E.pose === 'elbow' && E.dmg > 0 && E.x0 >= 0 && E.x1 > E.x0, 'the elbow reaches behind him and knocks down');
  assert.ok(!H.ndg.combo.some((a) => a.back) && !H.sug.combo.some((a) => a.back) && !H.keith.combo.some((a) => a.back), 'a hit of a combo reaches behind');

  // two jabs on the one in front, then Hit with the way behind held: the elbow, in the hook's place
  let s = between(), { g, G, p, front, behind } = s;
  s.jabs();
  const x0 = p.x, pips = [front.pips, behind.pips];
  hold(g, { left: true }, 'a');
  assert.deepEqual([p.st, p.atk.pose, p.combo, p.dir, p.x], ['atk', 'elbow', H.ndg.combo.length, 1, x0], 'the third hit, held back: the elbow, and he neither turns nor steps into it');
  // its pose is drawn: the draw-back the hook has, then the elbow
  const cx = g.newCanvas(g.W, g.H)[1];
  g.render(cx);
  assert.ok(g.POSES.elbow && g.sprite('ndg', 'elbow', 0).cv.width > 0);
  let fell = null;
  for (let i = 0; i < 80 && p.st === 'atk'; i++) {
    hold(g, { left: true }, 'a');
    assert.deepEqual([p.atk.pose, p.dir, p.x], ['elbow', 1, x0], 'the elbow ends the combo: a Hit pressed through it starts nothing, and he stands where he was');
    if (!fell && behind.st === 'fall') fell = { t: p.t, way: Math.sign(behind.vx), pips: behind.pips };
  }
  // the one behind takes the elbow's own blow, at the step the blow is out, and goes down away from him; the one in front is not touched
  assert.deepEqual(fell, { t: E.pre, way: -1, pips: pips[1] - E.dmg });
  assert.equal(front.pips, pips[0], 'the elbow reached in front of him');
  assert.deepEqual([p.st, p.combo, p.dir], ['free', 0, 1]);
  // and the next Hit is the first jab again
  for (let i = 0; i < 4; i++) hold(g, {});
  hold(g, {}, 'a');
  assert.equal(p.atk.pose, 'jab1');

  // nothing held, or the way he faces: the hook, in front, as it always was
  for (const held of [{}, { right: true }]) {
    s = between(); ({ g, p, front, behind } = s);
    s.jabs();
    const was = [p.x, front.pips];
    hold(g, held, 'a');
    assert.deepEqual([p.atk.pose, p.dir, p.x], ['hook', 1, was[0] + 2]);
    s.through(held);
    assert.deepEqual([front.pips, behind.pips], [Math.max(0, was[1] - hook.dmg), 4], 'the hook');
  }

  // the elbow is for a second jab that landed: one that missed starts the combo again, turned the way held, as it always did
  s = between(); ({ g, p, front } = s);
  hold(g, {}, 'a'); s.spent();
  front.x += 150;
  hold(g, {}, 'a'); s.spent();
  assert.deepEqual([p.atk.pose, p.landed], ['jab2', false]);
  hold(g, { left: true }, 'a');
  assert.deepEqual([p.atk.pose, p.dir], ['jab1', -1]);

  // taken late, with the second jab over and the combo still open: the elbow, if the Hit comes with the
  // way behind at the same step. Held back a step sooner, he has turned round, and it is the hook that way
  for (const [early, want] of [[0, ['elbow', 1]], [1, ['hook', -1]]]) {
    s = between(); ({ g, p } = s);
    s.jabs(); s.through();
    assert.ok(p.comboT > 2 && p.combo === 2);
    for (let i = 0; i < early; i++) hold(g, { left: true });
    hold(g, { left: true }, 'a');
    assert.deepEqual([p.atk.pose, p.dir], want, early ? 'held back before the Hit' : 'held back with the Hit');
  }

  // a breakable behind him breaks under it, and its drop falls that way
  s = between(); ({ g, G, p, behind } = s);
  behind.gone = true;
  G.props.push({ kind: 'crate', x: p.x - 20, y: p.y, hp: 1, drop: 'chicken', flash: 0, gone: false });
  s.jabs();
  hold(g, { left: true }, 'a'); s.through({ left: true });
  assert.ok(G.props[G.props.length - 1].gone && G.items.some((it) => it.kind === 'chicken' && it.x < p.x - 20), 'the elbow left a crate behind him standing');

  // with the gore on, it throws its paint through the same door as every blow, and the paint goes the way of the blow
  s = between(); ({ g, G, p } = s);
  G.gore = true;
  s.jabs();
  const before = G.stains.length;
  hold(g, { left: true }, 'a'); s.through({ left: true });
  const slash = G.stains.slice(before).find((st) => st.kind === 'slash');
  assert.ok(slash && slash.len < 0 && slash.x < p.x, 'the elbow laid no slash of paint behind him');

  // the other two leads have none: the same presses turn them round, and their third hit is their own.
  // Nor at their own last hit, the fourth: held back, it is thrown the way held like every hit before it
  for (const lead of ['sug', 'keith']) {
    s = between(lead); ({ g, p } = s);
    s.jabs();
    hold(g, { left: true }, 'a');
    assert.deepEqual([p.atk.pose, p.dir], [H[lead].combo[2].pose, -1], lead);
    s = between(lead); ({ g, p } = s);
    s.jabs();
    hold(g, {}, 'a'); s.spent();
    assert.deepEqual([p.atk.pose, p.landed], [H[lead].combo[2].pose, true], lead);
    hold(g, { left: true }, 'a');
    assert.deepEqual([p.atk.pose, p.combo, p.dir], [H[lead].combo[3].pose, H[lead].combo.length, -1], lead);
    s.through({ left: true });
  }

  // Clausen steps out of a swing that would reach her, and the elbow is one: behind him, she steps as it starts
  s = between(); ({ g, G, p, behind } = s);
  behind.gone = true;
  g.spawnBoss('clausen');
  const c = G.boss;
  Object.assign(c, { x: p.x - 30, tx: p.x - 30, y: p.y, ty: p.y });
  s.jabs();
  assert.equal(c.st, 'walk');
  hold(g, { left: true }, 'a');
  assert.deepEqual([p.atk.pose, c.st], ['elbow', 'step']);
  s.through({ left: true });
  assert.equal(c.hp, c.maxHp, 'the elbow reached Clausen');
  // and in front of him she does not step for a blow that goes the other way
  s = between(); ({ g, G, p } = s);
  g.spawnBoss('clausen');
  Object.assign(G.boss, { x: p.x + 40, tx: p.x + 40, y: p.y, ty: p.y, stepT: 0 });
  s.jabs();
  G.boss.stepT = 0; G.boss.st = 'walk';
  hold(g, { left: true }, 'a');
  assert.deepEqual([p.atk.pose, G.boss.st], ['elbow', 'walk']);

  // the stand-in does not hold back to throw it, but it does hold the way to a target behind it to turn
  // round, and where that meets its third Hit the elbow is what it throws: where it would have turned and
  // hooked. On the tree the elbow was built on, its run with him ended on the receipt it had without the
  // elbow, and this test held it to that. That was a fact about one tree: once the rest of the second round
  // moved the dice, the one elbow it throws falls in another fight and the two runs end some steps apart.
  // What is a rule is held: with no elbow in his table none is thrown, an elbow the stand-in throws is the
  // combo's last hit and leaves him facing as he was, and its run reaches the receipt both ways
  const standIn = (elbow) => {
    const h = load();
    if (!elbow) delete h.HEROES.ndg.elbow;
    h.startRun('ndg'); h.In.bot = h.botPlayer;
    let n = 0, thrown = 0, inPlace = true;
    while (h.G.mode !== 'end' && h.G.mode !== 'title' && h.G.mode !== 'ready' && n < 60 * 60 * 30) {
      const faced = h.G.p.dir;
      h.In.poll(); h.update(); n++;
      const q = h.G.p;
      if (q.st === 'atk' && q.atk.back && q.t === 0 && h.G.stop === 0) {
        thrown++;
        if (q.combo !== h.HEROES.ndg.combo.length || q.dir !== faced) inPlace = false;
      }
    }
    return { thrown, inPlace, mode: h.G.mode };
  };
  const withIt = standIn(true), without = standIn(false);
  assert.equal(without.thrown, 0);
  assert.ok(withIt.inPlace, `of the ${withIt.thrown} elbows the stand-in threw, one was not the combo's last hit or turned him round`);
  assert.deepEqual([withIt.mode, without.mode], ['end', 'end'], 'the stand-in no longer reaches its receipt with Never Die Guy, with the elbow or without it');

  // the Lua carries it, from the same table
  const lua = read('handheld/game.lua');
  for (const word of ['h.elbow', 'a.back', 'wayOf(p, a)', 'wayOf(p, p.atk)', 'elbows(p, i, ax)']) assert.ok(lua.includes(word), `handheld/game.lua has no ${word}`);
  assert.ok(/elbow = \{[^}]*back = true/.test(built.find(([name]) => name === 'baked.lua')[1].toString('utf8')), 'the handheld file has no elbow in its table of leads');
});

// The second round's tasks were built apart and landed together, and three of them meet in the elbow:
// it is a last hit (the bowl's rule), a blow of the combo (the punched die's) and a blow that reaches
// behind him (its own). Each rule is held by its own test. This one holds them where they meet.
test('where the round meets in one blow: the elbow bowls behind him, turns a die thrown from behind, and reaches the machine there', () => {
  // it bowls: the die it throws goes down behind him and costs the next die on the row the bowl's pip
  const s = between(), { g, G, p } = s, { BOWL, HEROES } = g;
  const far = s.die(s.behind.x - 34, 999), pips = far.pips;
  s.jabs();
  hold(g, { left: true }, 'a');
  assert.equal(p.atk, HEROES.ndg.elbow);
  for (let i = 0; i < 120 && far.pips === pips; i++) { far.x = s.behind.st === 'fall' ? far.x : 120 - 34 - 34; hold(g, {}); }
  assert.deepEqual([s.behind.pips, far.pips, p.dir], [4 - HEROES.ndg.elbow.dmg, pips - BOWL.pips, 1], 'the die the elbow threw did not bowl into the next one behind him');

  // it turns a Tosser's die that comes from behind him, which goes back the way it came, and he does not turn
  const elbowAt = (dir, held) => {
    const t = thrown('ndg'), q = t.p, a = t.g.HEROES.ndg.elbow, v = Math.abs(t.die.vx), hp = q.hp;
    q.dir = dir;
    t.until(() => t.die.x - q.x <= a.x1 + 4 + (a.pre + 1) * v);
    q.combo = 2; q.comboT = 44; q.landed = true;
    hold(t.g, held, 'a');
    const pose = q.atk.pose;
    t.until(() => t.die.hero || !t.g.G.shots.includes(t.die));
    return { pose, turned: t.die.hero, vx: t.die.vx, dir: q.dir, clacks: t.clacks, hurt: hp - q.hp, speed: t.g.PUNCHED.speed };
  };
  const behind = elbowAt(-1, { right: true });
  assert.deepEqual([behind.pose, behind.turned, behind.vx, behind.dir, behind.clacks, behind.hurt], ['elbow', true, behind.speed, -1, 1, 0], 'the elbow did not send home a die thrown from behind him');
  // and not one in front of him, where it does not reach
  const front = elbowAt(1, { left: true });
  assert.deepEqual([front.pose, front.turned, front.clacks], ['elbow', false, 0], 'the elbow turned a die in front of him');
  assert.ok(front.hurt > 0, 'a die the elbow could not reach did not land');

  // it reaches the machine behind him, and not in front
  const hitsMachine = (side) => {
    const h = load({ calm: true });
    h.startRun('ndg'); h.startStage(h.MACHINE.stage); h.G.mode = 'play';
    const m = h.G.machine, q = h.G.p;
    // the screen that holds the machine, with the wave at the shop over, as the machine's own walk stands it
    h.G.wave = m.after; h.G.cam = h.G.waves[m.after - 1].lock; h.G.foes.length = 0; h.G.queue.length = 0;
    q.x = m.x + side * 18; q.y = m.y + 2; q.dir = 1; q.combo = 2; q.comboT = 44; q.landed = true;
    hold(h, { left: true }, 'a');
    assert.equal(q.atk, h.HEROES.ndg.elbow);
    let hit = false;
    for (let i = 0; i < 40 && q.st === 'atk'; i++) { h.G.foes.length = 0; h.G.queue.length = 0; hold(h, {}); if (m.flash > 0) hit = true; }
    return hit;
  };
  assert.deepEqual([hitsMachine(1), hitsMachine(-1)], [true, false], 'the elbow reached the machine in front of him, or not behind');

  // the Lua carries the three joins
  const lua = read('handheld/game.lua');
  for (const word of ['a == h.combo[#h.combo] or a == h.elbow', 's.vx * way < 0', 's.vx = way * PUNCHED.speed', 'hitMachine(m, way)']) assert.ok(lua.includes(word), `handheld/game.lua has no ${word}`);
});

test('every lead meets all three, one at a time, and Clausen on their own ground', () => {
  const g = load();
  assert.deepEqual(meetings(g, 'keith'), [[1, 'clausen'], [4, 'second'], [5, 'first']]);
  assert.deepEqual(meetings(g, 'ndg'), [[3, 'second'], [4, 'clausen'], [5, 'first']]);
  assert.deepEqual(meetings(g, 'sug'), [[3, 'second'], [4, 'first'], [5, 'clausen']]);
  assert.deepEqual(Array.from(g.STAGES, (st) => st.name), ['The skyway', 'The stairwell', 'Jersey Avenue', 'The waterfront bridge', 'The crater']);
  // the waves a lead does not have are not played: the stand-in's run meets exactly those three
  for (const lead of g.LEADS) {
    const met = [];
    let last = null;
    playThrough(lead, { each: (h) => { const b = h.G.boss; if (b && b !== last) { last = b; met.push([h.G.stage + 1, b.boss]); } } });
    assert.deepEqual(met, meetings(g, lead), lead);
  }
});

test('Clausen never swings: the call, the speaker, the gate, and she leaves on her feet', () => {
  const B = load().BOSSES.clausen;
  // on the call she costs a lead who stands and watches nothing at all
  const watch = call('keith');
  assert.ok(watch.seen.has('walk'), 'she never came');
  assert.equal(watch.lost, 0, 'she hurt a lead who did nothing while she was on the call');
  assert.ok(!watch.seen.has('mark') && !watch.seen.has('speaker'), 'her hands were free before half the call was gone');
  assert.equal(watch.g.G.gate, null);
  // at half the call the phone goes down, and the gate opens where the lead stands
  const stood = call('ndg', { half: true });
  for (const st of ['speaker', 'mark']) assert.ok(stood.seen.has(st), `she never reached ${st}`);
  assert.ok(stood.gates > 1, 'no gate opened');
  assert.equal(stood.lost, stood.gates * B.gate.dmg, 'every gate cost a lead who stood on it what the table says, once');
  assert.ok(stood.g.G.phone, 'the phone is not on the floor');
  // and a lead who walks off the rim while it sets is not caught
  const off = call('ndg', { half: true, place: (b, p, g) => {
    const gate = g.G.gate;
    if (gate && Math.abs(p.x - gate.x) <= B.gate.rx + 6) p.x = gate.x + (gate.x - g.G.cam > g.W / 2 ? -1 : 1) * (B.gate.rx + 8);
  } });
  assert.ok(off.gates > 1);
  assert.equal(off.lost, 0, 'a gate caught a lead who had left it');
  // fought, she steps out of a swing, and when the call is over she is not knocked out:
  // she takes the phone up and walks off, and nobody counts her
  for (const lead of ['keith', 'ndg', 'sug']) {
    const won = call(lead, { fight: true, steps: 20000 });
    for (const st of ['step', 'speaker', 'mark', 'leave']) assert.ok(won.seen.has(st), `${lead}: she never reached ${st}`);
    assert.ok(!won.seen.has('hit') && !won.seen.has('wind'), `${lead}: she swung`);
    assert.equal(won.g.G.mode, 'clear', `${lead}: the stage did not clear behind her`);
    assert.equal(won.kos, 0, `${lead}: she was counted as a knockout`);
    assert.equal(won.g.G.phone, null, `${lead}: she left her phone`);
    // at the crater, and only there, she files before she goes, and that gate stays
    const last = won.stage === won.g.STAGES.length - 1;
    assert.equal(won.seen.has('file'), last, `${lead}: filing on stage ${won.stage + 1}`);
    assert.equal(!!(won.g.G.gate && won.g.G.gate.stay), last, `${lead}: the gate left behind`);
  }
  // the receipt says so for every lead
  assert.ok(read('src/55-draw.js').includes("['Delivery', 'Filed']") && read('handheld/draw.lua').includes("{ 'Delivery', 'Filed' }"));
  // the Lua names the same states
  const lua = read('handheld/game.lua');
  for (const st of ['step', 'speaker', 'mark', 'file', 'leave']) assert.ok(lua.includes(`st == '${st}'`), `handheld/game.lua has no ${st}`);
});

// Clausen notices the pause (December 5, 2026, from the lists he passed on):
// the first time a run comes back from its pause while she is on her call,
// she tells whoever is on the other end. One line, once a run, and she keeps
// walking. The words are the list's, and his to keep or replace.
test('Clausen notices the pause: one line over her, once a run, and nothing about her changes', () => {
  // a lead who stands and watches her walk in, with the dice sent away at every step
  const onCall = (lead) => {
    const g = load({ calm: true }), { G, In } = g;
    const stage = meetings(g, lead).find(([, who]) => who === 'clausen')[0] - 1;
    g.startRun(lead); g.startStage(stage); G.mode = 'play';
    G.wave = G.waves.findIndex((w) => w.boss); G.cam = G.waves[G.wave].lock; G.p.x = G.cam + 100;
    const step = (key) => {
      for (const f of G.foes) if (!f.boss) f.gone = true;
      G.queue.length = 0; G.p.hp = G.p.maxHp;
      if (key) In.press(key);
      In.poll(); g.update();
    };
    for (let n = 0; n < 600 && !(G.boss && G.boss.x < G.cam + g.W - 60); n++) step();
    assert.equal(G.boss && G.boss.boss, 'clausen', `${lead}: she never came`);
    return { g, G, step, notes: () => G.fx.filter((f) => f.kind === 'note') };
  };
  const B = load().BOSSES.clausen;
  assert.equal(B.back, "They're back.");
  const hex = (d, o) => '#' + [d[o], d[o + 1], d[o + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');

  for (const lead of ['keith', 'ndg', 'sug']) {
    // two games from the same seed, and the second has been told it already: it says nothing
    const a = onCall(lead), quiet = onCall(lead);
    quiet.G.told = true;
    const her = (t) => JSON.stringify([t.G.boss, t.G.p, t.G.kos, t.G.bills, t.G.gate, t.G.phone, t.G.queue, t.G.items, t.G.frames]);
    for (const t of [a, quiet]) { t.step('start'); assert.ok(t.G.paused); }
    assert.deepEqual([a.G.told, a.notes().length], [false, 0], `${lead}: she spoke before the game came back`);
    for (const t of [a, quiet]) { t.step('start'); assert.ok(!t.G.paused); }
    assert.equal(a.G.told, true);
    assert.equal(quiet.notes().length, 0);
    let up = 0;
    for (let n = 0; n < 160; n++) {
      // the line and nothing else: she, the lead and the count are what they are in the game that said nothing
      assert.equal(her(a), her(quiet), `${lead}: the line changed the fight ${n} steps on`);
      const said = a.notes();
      if (said.length) {
        up++;
        const [note] = said, b = a.G.boss, half = a.g.textW(note.str) / 2;
        assert.equal(said.length, 1);
        assert.deepEqual([note.str, note.col], [B.back, a.g.C.w]);
        // over her head, above where her warning hangs, going where she goes, and whole on the screen
        assert.equal(note.y, b.y - B.top - 12, `${lead}: the line is not over her`);
        assert.ok(Math.abs(note.x - b.x) < 1 || note.x - half < a.G.cam + 8 || note.x + half > a.G.cam + a.g.W - 8, `${lead}: the line is at ${note.x} and she is at ${b.x}`);
        assert.ok(note.x - half >= a.G.cam + 2 && note.x + half <= a.G.cam + a.g.W - 2, `${lead}: the line runs off the screen`);
        if (n === 40) {
          // on the screen it is the small print in white on its ink edge, and nothing else is new
          const [cvA, cxA] = a.g.newCanvas(a.g.W, a.g.H), [cvB, cxB] = a.g.newCanvas(a.g.W, a.g.H);
          a.g.render(cxA); quiet.g.render(cxB);
          const added = new Set();
          let n2 = 0;
          for (let o = 0; o < cvA.data.length; o += 4) {
            if (hex(cvA.data, o) === hex(cvB.data, o)) continue;
            const px = (o / 4) % a.g.W, py = Math.floor(o / 4 / a.g.W);
            added.add(hex(cvA.data, o)); n2++;
            assert.ok(Math.abs(px - (note.x - a.G.cam)) <= half + 2 && py >= note.y - 2 && py <= note.y + 10, `${lead}: the line drew at ${px}, ${py}`);
          }
          assert.ok(n2 > 60 && [...added].every((c) => c === a.g.C.w || c === a.g.C.ink), `${lead}: ${n2} pixels in ${[...added]}`);
        }
      }
      // paused again while the line is up, and back: she does not say it twice
      if (n === 50) for (const t of [a, quiet]) { t.step('start'); t.step('start'); }
      else for (const t of [a, quiet]) t.step();
    }
    // held as long as "Filed" is held, which is long enough to read two words
    assert.ok(up >= 105 && up <= 111, `${lead}: the line was up for ${up} steps`);
    assert.equal(a.notes().length, 0);
    // and a third time, after it has gone: nothing
    a.step('start'); a.step('start');
    assert.equal(a.notes().length, 0, `${lead}: she said it again`);
  }

  // the Resume row brings the game back as Start does, and she says it there too
  const row = onCall('keith');
  row.step('start'); row.step('a');
  assert.deepEqual([row.G.paused, row.G.told, row.notes().length], [false, true, 1]);
  // at the screen's edge the line stays whole
  const edge = onCall('keith');
  edge.G.boss.x = edge.G.cam + 6; edge.G.boss.tx = edge.G.boss.x; edge.G.boss.ty = edge.G.boss.y;
  edge.step('start'); edge.step('start');
  assert.ok(edge.notes()[0].x - edge.g.textW(B.back) / 2 >= edge.G.cam + 2);
  // a new run, and she can say it again
  edge.g.startRun('keith');
  assert.equal(edge.G.told, false);

  // nothing when her call is over: filing, leaving, or gone
  for (const st of ['file', 'leave', 'dead']) {
    const t = onCall('sug');
    t.G.boss.hp = 0; t.G.boss.st = st; t.G.boss.t = 40;
    t.step('start'); t.step('start');
    assert.deepEqual([t.G.told, t.notes().filter((f) => f.str === B.back).length], [false, 0], `she said it while in ${st}`);
  }
  // nothing for a pause anywhere else: no escort on the stage, or one of the other two
  const plain = running({ calm: true });
  press(plain, 'start', 'start');
  for (const kind of ['second', 'first']) {
    plain.G.foes.length = 0; plain.spawnBoss(kind);
    press(plain, 'start', 'start');
  }
  assert.deepEqual([plain.G.told, plain.G.fx.filter((f) => f.kind === 'note').length], [false, 0]);

  // the one line is typed once: the Lua says what the table says, and the small face can set it
  const g = load();
  for (const ch of B.back) assert.ok(ch === ' ' || g.GLYPHS[ch], `the small face has no ${ch}`);
  const said = sourceFiles().map((f) => read(`src/${f}`)).join('\n') + read('handheld/game.lua') + read('handheld/draw.lua');
  assert.equal(said.split(B.back).length - 1, 1, 'the line is typed more than once');
  assert.ok(read('handheld/game.lua').includes('BOSSES.clausen.back') && built.find(([name]) => name === 'baked.lua')[1].toString('utf8').includes('back = "They\'re back."'));
});

// The things after his item boards (December 4, 2026): looks only. The boards
// lend subjects and never files, the palette and the size are a console's, and
// nothing a rule reads has moved.
// Keith Man and Mr. Kevin on the Avenue's long walk, the wave before it over, with the lead at `x`.
function onTheWalk(g, x) {
  const { G, TALK } = g;
  g.startRun('keith'); g.startStage(TALK.stage);
  G.mode = 'play'; G.wave = TALK.wave; G.cam = G.waves[TALK.wave - 1].lock;
  G.p.x = x; G.kev.x = x - 17;
}
// Who is saying something now, in the order they began.
const saying = (g) => g.G.fx.filter((f) => f.kind === 'said').map((f) => f.over).join();

test('one exchange: Mr. Kevin asks on the Avenue, and Keith Man answers after a beat, or after the fight that got in first', () => {
  const g = load(), { G, TALK, W } = g;
  // the two lines are the list's, and the walk is the Avenue's longest between two waves
  assert.equal(TALK.ask.join(' '), 'You still want anything from the store?');
  assert.equal(TALK.answer.join(' '), 'Coffee.');
  onTheWalk(g, TALK.mark - 60);
  let p = G.p;
  const locks = Array.from(G.waves, (w) => w.lock), walks = locks.map((at, i) => at - (i ? locks[i - 1] : 0));
  assert.equal(g.STAGES[TALK.stage].name, 'Jersey Avenue');
  assert.deepEqual([locks[TALK.wave - 1], locks[TALK.wave]], [520, 900]);
  assert.equal(walks[TALK.wave], Math.max(...walks), 'the Avenue has a longer walk than this one');
  assert.ok(TALK.mark > G.cam + 10 && TALK.mark < G.cam + W - 10, 'the mark is not on the screen the walk starts from');
  // each line is on long enough to read, and the question is off before the answer comes
  for (const [i, lines] of [TALK.ask, TALK.answer].entries()) assert.ok(TALK.held[i] >= 110 && TALK.held[i] >= 3 * lines.join(' ').length, `line ${i + 1} is on for ${TALK.held[i]} steps`);
  assert.ok(TALK.held[0] < TALK.beat);

  // short of the mark nothing is said, however long they stand there
  for (let i = 0; i < 400; i++) hold(g, {});
  assert.ok(!G.asked && !G.owed && !saying(g));
  // as the lead passes it Mr. Kevin asks, over his own head
  for (let i = 0; i < 200 && !G.asked; i++) hold(g, { right: true });
  assert.ok(G.asked && p.x >= TALK.mark && p.x < TALK.mark + 2, `asked at ${p.x}`);
  assert.deepEqual(Array.from(G.fx.filter((f) => f.kind === 'said'), (f) => [f.over, f.lines.join(' '), f.hold]), [['kev', TALK.ask.join(' '), TALK.held[0]]]);
  // on a quiet street: the question is on and then off, Keith Man answers at the beat, and that is on and then off
  for (let t = 1; t <= TALK.beat + TALK.held[1] + 30; t++) {
    hold(g, {});
    assert.equal(saying(g), t < TALK.held[0] ? 'kev' : t < TALK.beat ? '' : t < TALK.beat + TALK.held[1] ? 'lead' : '', `${t} steps after the question`);
  }
  assert.equal(G.owed, null);
  // once a run: back over the mark and past it again, and nobody says more
  for (let i = 0; i < 240; i++) { hold(g, { left: i < 120, right: i >= 120 }); assert.equal(saying(g), ''); }

  // a lead who has the next wave locked before the beat is out is not answered while a die of it stands
  onTheWalk(g, TALK.mark + 120); p = G.p;
  hold(g, {});
  assert.ok(G.asked && G.owed, 'a lead already past the mark when the walk opens is asked at once');
  let n = 1;
  for (; !G.locked && n < TALK.beat; n++) hold(g, { right: true });
  assert.ok(G.locked && n < TALK.beat, `the lock came ${n} steps after the question`);
  const fight = () => { p.inv = 99; hold(g, {}); };
  for (let i = 0; i < 2 * TALK.beat; i++) { fight(); assert.ok(!saying(g).includes('lead'), 'he answered in the middle of the fight'); }
  assert.ok(g.liveFoes() > 0 && G.owed && G.owed.cut);
  // the last die on the floor: at that step, and not before, "Coffee."
  G.queue.length = 0;
  for (const f of G.foes) { f.pips = 0; f.st = 'fall'; f.vz = 3.2; f.vx = 0; }
  for (let i = 0; i < 200 && G.locked; i++) { assert.equal(saying(g), ''); fight(); }
  assert.ok(!G.locked && g.liveFoes() === 0 && G.wave === TALK.wave + 1);
  assert.deepEqual(Array.from(G.fx.filter((f) => f.kind === 'said'), (f) => [f.over, f.lines.join(' '), f.t]), [['lead', TALK.answer.join(' '), 0]]);
  assert.equal(G.owed, null);
  // he answers on his feet: put down as the last die falls, he says it once he is up
  onTheWalk(g, TALK.mark + 120); p = G.p;
  for (let i = 0; i < TALK.beat && !G.locked; i++) hold(g, { right: true });
  G.queue.length = 0; G.foes.length = 0;
  p.st = 'down'; p.t = 0;
  for (let i = 0; i < 200 && p.st !== 'free'; i++) { hold(g, {}); if (p.st !== 'free') assert.ok(!saying(g).includes('lead'), 'he answered from the floor'); }
  hold(g, {});
  assert.ok(saying(g).endsWith('lead'));

  // wherever the two stand on the floor, a line is whole on the screen and well under the status bar and an escort's bar
  onTheWalk(g, TALK.mark); p = G.p;
  for (const [over, lines] of [['kev', TALK.ask], ['lead', TALK.answer]]) {
    const wide = Math.max(...lines.map((ln) => g.textW(ln)));
    for (const y of [g.FLOOR_TOP, g.FLOOR_BOT]) for (const x of [G.cam + 10, G.cam + 128, G.cam + W - 10]) {
      p.x = G.kev.x = x; p.y = G.kev.y = y;
      const [mid, top] = g.saidAt({ over, lines }, G.cam);
      assert.ok(mid - wide / 2 >= 1 && mid + wide / 2 <= W - 1, `${over} at ${x}: the line runs from ${mid - wide / 2} to ${mid + wide / 2}`);
      assert.ok(top - 1 >= 44 && top + lines.length * g.SAID.step < y - 46, `${over} on row ${y}: the line's top is at ${top}`);
    }
  }
});

test('the exchange is a look: the same run with it or without, and nothing is said with the other two leads', () => {
  const line = (g) => { const { G } = g, p = G.p; return [G.mode, G.stage, G.wave, G.cam, p.x, p.y, p.z, p.hp, p.st, p.chambers, G.bills, G.kos, G.foes.length, G.foes.reduce((n, f) => n + f.x + f.y, 0), G.items.length, G.shots.length, G.frames].join(' '); };
  const heard = [], spoken = [], mute = [];
  const seen = new Set();
  // the stand-in's run with Keith Man and Mr. Kevin: one question and one answer, in that order, on the Avenue
  const run = playThrough('keith', { each(g) {
    spoken.push(line(g));
    for (const f of g.G.fx) if (f.kind === 'said' && !seen.has(f)) { seen.add(f); heard.push([g.G.stage, f.over, f.lines.join(' ')]); }
  } });
  assert.deepEqual(heard, [[2, 'kev', 'You still want anything from the store?'], [2, 'lead', 'Coffee.']]);
  // the same run with the question never asked: the same steps and the same receipt
  const quiet = playThrough('keith', { each(g) { g.G.asked = true; mute.push(line(g)); assert.ok(!g.G.fx.some((f) => f.kind === 'said')); } });
  assert.deepEqual(quiet, run);
  assert.equal(mute.length, spoken.length);
  for (let i = 0; i < mute.length; i++) if (mute[i] !== spoken[i]) assert.fail(`the exchange changes step ${i + 1}: ${mute[i]} / ${spoken[i]}`);
  for (const lead of ['ndg', 'sug']) playThrough(lead, { each(g) { assert.ok(!g.G.asked && !g.G.owed && !g.G.fx.some((f) => f.kind === 'said'), `${lead} is part of a conversation`); } });
  // it throws no dice, the game's or its own, makes no sound, and the handheld types neither line: both come from the build
  const rules = read('src/50-game.js'), lua = read('handheld/game.lua');
  const talk = (text, from, to) => text.slice(text.indexOf(from), text.indexOf(to, text.indexOf(from)));
  for (const part of [talk(rules, '// ---- the talk', 'function updFx'), talk(lua, '-- ---- the talk', 'local FX_LIFE')]) {
    assert.ok(part.length > 600, 'the talk is no longer where this test reads it');
    assert.ok(!/rnd|rint|pickOf|rng|spill|Sfx|random/.test(part), 'the talk throws dice or makes a sound');
  }
  for (const f of ['game.lua', 'draw.lua']) assert.ok(!/Coffee|store\?/.test(read(`handheld/${f}`)), `${f} types a line of the exchange`);
  const baked = built.find(([name]) => name === 'baked.lua')[1].toString();
  assert.ok(baked.includes('"You still want anything", "from the store?"') && baked.includes('"Coffee."'));
});

test('the things: new drawings in the palette as it was, no larger than a console draws them', () => {
  const g = load();
  assert.deepEqual([...g.PAL], [null, '#000000', '#2a2a2a', '#4a4a4a', '#808080', '#b9b9b9', '#ffffff', '#ffd60a', '#E90441', '#30d158', '#2f8f46'], 'PAL moved');
  assert.deepEqual(JSON.parse(JSON.stringify(g.TONE)), { 11: [5, 6], 12: [4, 5], 13: [3, 4], 14: [2, 3], 15: [1, 2] }, 'TONE moved');
  // nothing on the floor is larger than the crate, and no pickup larger than the chicken
  const size = (name) => { const s = g.prop(name).cv; return [s.width, s.height]; };
  assert.deepEqual(size('crate'), [24, 22]);
  assert.deepEqual(size('chicken'), [20, 14]);
  // but for the one vending machine (December 5, 2026), which may stand as tall as a lead and no wider than the crate
  const lead = Math.max(...g.LEADS.map((id) => g.HEROES[id].h));
  for (const name of Object.keys(g.PROPS)) { const [w, h] = size(name); assert.ok(w <= 24 && h <= (name === 'machine' ? lead : 22), `${name} is ${w} by ${h}`); }
  assert.deepEqual(size('machine' + g.SOLD), size('machine'), 'the machine changes size when it is sold');
  assert.notDeepEqual(Array.from(g.PROPS.machine(true).g.d), Array.from(g.PROPS.machine(false).g.d), 'the machine does not show that it is sold');
  for (const sold of [false, true]) assert.equal(Array.from(g.PROPS.machine(sold).g.d).filter((c) => c >= 7 && c <= 10).length, 0, 'the machine wears a spot colour');
  for (const name of g.BREAKS) assert.deepEqual(size(name + g.CRACKED), size(name), `${name} changes size when it cracks`);
  for (const name of g.PICKUPS) { const [w, h] = size(name); assert.ok(w <= 20 && h <= 14, `${name} is ${w} by ${h}`); }
  // a plate for every stage, each a pickup on the chicken's dish
  assert.equal(g.PLATES.length, g.STAGES.length);
  assert.equal(g.PLATES[0], 'chicken');
  assert.equal(new Set(g.PLATES).size, g.PLATES.length, 'two stages wear one plate');
  const dishOf = (name) => { const d = g.PROPS[name]().g; return [[2, 11], [3, 11], [15, 11], [16, 11], [4, 12], [14, 12], [5, 13], [13, 13]].map(([x, y]) => d.get(x, y)).join(''); };
  for (const name of g.PLATES) {
    assert.ok(g.PICKUPS.includes(name), `${name} is not a pickup`);
    assert.deepEqual(size(name), [20, 14]);
    assert.equal(dishOf(name), dishOf('chicken'), `${name} is not on the chicken's dish`);
  }
  // the new things are ink, paper, greys and screentone: yellow is for what scores and red for what costs
  const spot = (grid) => Array.from(grid.d).filter((c) => c >= 7 && c <= 10).length;
  for (const name of [...g.PLATES, ...g.BREAKS]) for (const cracked of [false, true]) assert.equal(spot(g.PROPS[name](cracked).g), 0, `${name} wears a spot colour`);
  for (const [name, draw] of Object.entries(g.SCENERY)) assert.equal(spot(draw().g), 0, `${name} wears a spot colour`);
  // a cracked drawing is a different drawing
  for (const name of g.BREAKS) assert.notDeepEqual(Array.from(g.PROPS[name](true).g.d), Array.from(g.PROPS[name](false).g.d), `${name} does not show its first hit`);

  // no file of art: the folder holds no picture, and the sources read none
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === 'shots' ? [] : walk(path.join(dir, e.name))) : [path.join(dir, e.name)]));
  const all = walk(here);
  for (const f of all) assert.ok(!/\.(png|jpe?g|gif|webp|svg|bmp|avif|psd|fig)$/i.test(f), `${path.relative(here, f)} is a picture file`);
  for (const f of sourceFiles()) for (const word of ['new Image', 'createImageBitmap', '.png', '.svg', '.webp', '.jpg', 'assets/', 'data:image', 'figma']) {
    assert.ok(!read(`src/${f}`).toLowerCase().includes(word.toLowerCase()), `src/${f} names ${word}`);
  }
  // the scripts that build reach outside the folder for the face's drawings and the zip writer, and for nothing else
  for (const f of ['headless.mjs', 'build.mjs', 'handheld/build.mjs', 'sound-files.mjs']) {
    const out = [...read(f).matchAll(/['"`](\.\.\/\.\.\/[^'"`]+)['"`]/g)].map((m) => m[1]);
    for (const to of out) assert.ok(['../../scripts/fonts/ndg-pixel/glyphs.txt', '../../game-computer/zip.mjs'].includes(to), `${f} reads ${to}`);
    for (const word of ['apps/web', 'assets/items', 'figma', 'wiki/characters']) assert.ok(!read(f).includes(word), `${f} names ${word}`);
  }
  // the only pictures the handheld loads are the build's own sheets
  for (const m of read('handheld/draw.lua').matchAll(/newImage\('([^']+)'/g)) assert.ok(m[1].startsWith('art/'), m[1]);
});

test('the things: looks only, and nothing a rule reads has moved', () => {
  const g = load();
  // every stage is as long as it was, locks where it did, and stands its breakables where they stood, with the same drops
  const was = [
    [1100, [110, 440, 844, 844], [[330, 190, 'bill'], [690, 168, 'shell'], [760, 204, 'chicken']]],
    [1000, [100, 420, 744], [[280, 200, 'bill'], [610, 164, 'chicken'], [650, 204, 'shell']]],
    [1500, [140, 520, 900, 1244, 1244], [[240, 166, 'bill'], [470, 204, 'chicken'], [720, 164, 'bill'], [1000, 200, 'shell'], [1180, 166, 'chicken']]],
    [1400, [140, 560, 1144], [[300, 200, 'bill'], [700, 170, 'chicken'], [760, 204, 'shell'], [1100, 206, 'chicken']]],
    [900, [80, 644], [[200, 160, 'bill'], [250, 204, 'chicken'], [470, 172, 'shell'], [540, 206, 'chicken']]],
  ];
  g.STAGES.forEach((st, i) => {
    assert.equal(st.len, was[i][0], `stage ${i + 1} changed its length`);
    assert.deepEqual(Array.from(st.waves, (w) => w.lock), was[i][1], `stage ${i + 1} locks somewhere else`);
    assert.deepEqual(Array.from(st.props, ([, x, y, drop]) => [x, y, drop]), was[i][2], `stage ${i + 1} moved a breakable or changed a drop`);
    for (const [kind] of st.props) assert.ok(g.BREAKS.includes(kind), `${kind} is not something that breaks`);
  });
  const kinds = new Set(g.STAGES.flatMap((st) => st.props.map(([kind]) => kind)));
  for (const name of g.BREAKS) assert.ok(kinds.has(name), `no stage stands a ${name}`);
  // what is painted is behind the walk line, whole and on its stage, so it reads as nothing to hit or to take
  let painted = 0;
  g.STAGES.forEach((st, i) => {
    for (const [name, x, y] of st.painted || []) {
      const s = g.SCENERY[name]();
      assert.ok(y < g.WALL_Y, `${name} on stage ${i + 1} stands at ${y}, on the floor`);
      assert.ok(y - s.ay >= g.HUD_H && x - s.ax >= 0 && x - s.ax + s.g.w <= st.len, `${name} on stage ${i + 1} runs off its stage`);
      painted++;
    }
  });
  assert.ok(painted >= 8);
  for (const name of Object.keys(g.SCENERY)) assert.ok(g.STAGES.some((st) => (st.painted || []).some(([n]) => n === name)), `${name} is drawn and painted nowhere`);
  // the one window is on the skyway and nowhere else
  assert.deepEqual(Array.from(g.STAGES, (st) => (st.painted || []).filter(([n]) => n === 'office').length), [1, 0, 0, 0, 0]);
  // the rules know one heal and never read what a thing looks like; the drawing alone picks the plate and the crack
  const rules = read('src/50-game.js'), lua = read('handheld/game.lua');
  for (const word of ['PLATES', 'CRACKED', 'SCENERY', 'BREAKS', 'PICKUPS', 'painted']) assert.ok(!rules.includes(word) && !lua.includes(word), `the rules read ${word}`);
  // a breakable's kind is carried to the drawing and compared with nothing
  assert.ok(!rules.includes('pr.kind') && !/pr\.kind\s*[=~]=/.test(lua), 'the rules read what a breakable is');
  for (const plate of g.PLATES.slice(1)) assert.ok(!rules.includes(`'${plate}'`) && !lua.includes(`'${plate}'`), `the rules name ${plate}`);
  assert.ok(read('src/55-draw.js').includes("it.kind === 'chicken' ? PLATES[G.stage] : it.kind") && read('handheld/draw.lua').includes("o.kind == 'chicken' and D.PLATES[G.stage + 1] or o.kind"), 'the heal no longer wears the stage\'s plate in both drawings');
  assert.ok(read('src/55-draw.js').includes('e.pr.hp === 1 ? e.pr.kind + CRACKED : e.pr.kind') && read('handheld/draw.lua').includes('o.hp == 1 and (o.kind .. D.CRACKED) or o.kind'), 'a breakable no longer shows its first hit in both drawings');
  // nothing new draws from the game's dice, or every run after it changes
  const sprites = read('src/30-sprites.js'), stages = read('src/40-stages.js');
  assert.ok(!/rnd|rng\(|Math\.random/.test(sprites), 'a sprite draws from the dice');
  assert.ok(!/rnd|rng\(|Math\.random/.test(stages.slice(stages.indexOf('const SCENERY'), stages.indexOf('const STAGES'))), 'a painted thing draws from the dice');
  assert.equal(stages.split('rng(').length, 3, 'a stage draws from more dice than it did');
});

// The vending machine beside B's Hits (December 5, 2026): one thing, once a run.
// A lead stood at it on Jersey Avenue, with the wave at the shop over (`quiet`)
// or a step from locking, and so many bills in hand.
function atMachine(lead = 'ndg', { quiet = true, bills = 20 } = {}) {
  const g = load();
  const heard = [];
  const play = g.Sfx.play;
  g.Sfx.play = (name) => { heard.push(name); play(name); };
  g.startRun(lead); g.startStage(g.MACHINE.stage);
  const { G } = g, m = G.machine, p = G.p;
  G.mode = 'play';
  G.wave = quiet ? m.after : m.after - 1;
  G.cam = G.waves[m.after - 1].lock - (quiet ? 0 : 1);
  p.x = m.x - 18; p.y = m.y + 2; G.bills = bills;
  const step = (n = 1) => { for (let i = 0; i < n; i++) { g.In.poll(); g.update(); } };
  const count = (name) => heard.filter((h) => h === name).length;
  // one press of a button, and the steps it takes to land
  const hit = (button = 'a', n = 12) => { g.In.press(button); step(n); };
  return { g, G, m, p, step, hit, count };
}

test('the machine: one thing for five dollars, once a run, when the street is quiet', () => {
  const g = load();
  const { MACHINE } = g, st = g.STAGES[MACHINE.stage];
  // it stands on Jersey Avenue and nowhere else, on the floor, and sells the Avenue's plate for five dollars
  assert.equal(st.name, 'Jersey Avenue');
  assert.equal(MACHINE.price, 5);
  assert.equal(g.PLATES[MACHINE.stage], 'baguette');
  assert.equal(MACHINE.sign, 'Baguette $5', 'the sign is sentence case, the plate and the price');
  assert.ok(MACHINE.y >= g.FLOOR_TOP && MACHINE.y <= g.FLOOR_BOT, 'the machine is not on the floor');
  for (const lead of g.LEADS) {
    g.startRun(lead);
    for (let i = 0; i < g.STAGES.length; i++) { g.startStage(i); assert.equal(!!g.G.machine, i === MACHINE.stage, `stage ${i + 1}`); }
    // it opens once the two waves that lock before it are over, whoever leads
    g.startStage(MACHINE.stage);
    assert.equal(g.G.machine.after, 2);
    assert.equal(g.G.waves[1].lock, 520);
  }
  // beside the shop: past its shutter (512 to 600) and its sign's records (520 and 591), short of the lamp (706)
  // and the mailbox (724), and where no one swing reaches it and a breakable
  const art = g.prop('machine'), left = MACHINE.x - art.ax, right = left + art.cv.width;
  assert.ok(left > 600 && right < 706, `the machine stands from ${left} to ${right}`);
  for (const [kind, x] of st.props) assert.ok(Math.abs(x - MACHINE.x) > 50, `the ${kind} at ${x} is in reach of a swing at the machine`);
  // its sign is a board over the walk line, clear of the shop's own sign (which ends at 602) and of the lamp
  const half = (g.textW(MACHINE.sign) >> 1) + 4;
  assert.ok(MACHINE.board[1] < g.WALL_Y && MACHINE.board[1] - 13 > g.HUD_H, 'the sign is not on the wall');
  assert.ok(MACHINE.board[0] - half > 602 && MACHINE.board[0] + half < 706, 'the sign runs into the shop\'s sign or the lamp');
  assert.equal(MACHINE.board[0], MACHINE.x, 'the sign is not over the machine');

  // the hit that buys: the wave over, nobody standing, the price in hand. Five dollars go, the heal drops at
  // the lead's feet, and the bill's sound plays. Every lead can.
  for (const lead of g.LEADS) {
    const a = atMachine(lead);
    a.p.hp = a.p.maxHp - 50;
    a.hit();
    assert.equal(a.G.bought, true, `${lead} did not buy`);
    assert.equal(a.G.bills, 15);
    assert.deepEqual(Array.from(a.G.items, (it) => [it.kind, Math.round(it.x), Math.round(it.y)]), [['chicken', Math.round(a.p.x), Math.round(a.p.y) + 1]], 'the heal is not at the lead\'s feet');
    assert.deepEqual([a.count('bill'), a.count('land'), a.count('crack')], [1, 0, 0]);
    // it is the heal: taken where the lead stands, for what a heal gives
    a.step(20);
    assert.equal(a.G.items.length, 0);
    assert.equal(a.p.hp, a.p.maxHp - 5);
    assert.equal(a.count('chicken'), 1);
    // one purchase a run: the next hit thuds, with the price in hand again
    a.hit();
    assert.deepEqual([a.G.bills, a.G.items.length, a.count('bill'), a.count('land')], [15, 0, 1, 1], `${lead} bought twice`);
    // it is still sold on the next stage and after a continue, and for sale again on a new run
    a.g.startStage(MACHINE.stage);
    assert.equal(a.G.bought, true);
    a.g.startRun(lead);
    assert.equal(a.G.bought, false);
  }
  // a lead at full health may buy
  const full = atMachine('sug');
  full.hit();
  assert.deepEqual([full.p.hp, full.G.bought, full.G.bills], [full.p.maxHp, true, 15]);
  // exactly the price buys, and a dollar short thuds and nothing else happens
  const exact = atMachine('ndg', { bills: 5 });
  exact.hit();
  assert.deepEqual([exact.G.bought, exact.G.bills], [true, 0]);
  const short = atMachine('ndg', { bills: 4 });
  short.hit();
  assert.deepEqual([short.G.bought, short.G.bills, short.G.items.length, short.count('bill'), short.count('land')], [false, 4, 0, 0, 1]);
  // with a wave locked a hit thuds, money in hand or not
  const locked = atMachine('ndg', { quiet: false });
  locked.step(3);
  assert.equal(locked.G.locked, true);
  locked.hit();
  assert.deepEqual([locked.G.bought, locked.G.bills, locked.G.items.length, locked.count('land')], [false, 20, 0, 1]);
  // and so does one before the wave at the shop has locked at all
  const early = atMachine('ndg', { quiet: false });
  early.G.cam = 400;
  early.hit('a', 8);
  assert.equal(early.G.locked, false);
  assert.deepEqual([early.G.bought, early.G.bills, early.count('land')], [false, 20, 1]);
  // a hit lands on it as on a breakable: the frame it shows, the hold, and the swing counts as landed
  const lands = atMachine('ndg', { bills: 0 });
  lands.g.In.press('a'); lands.step(4);
  assert.ok(lands.m.flash > 0 && lands.G.stop > 0 && lands.p.landed, 'a hit does not land on the machine');
  // and it never breaks
  for (let i = 0; i < 40; i++) { lands.p.x = lands.m.x - 18; lands.hit('a', 30); } // a swing steps the lead forward: stand them back
  assert.ok(lands.G.machine === lands.m && lands.m.x === MACHINE.x && lands.m.y === MACHINE.y);
  assert.ok(lands.count('land') >= 40);
  assert.equal(lands.count('crack'), 0);
  // Never Die Guy's slam and the gun leg's slug land on it too, as they do on a breakable
  for (const lead of ['ndg', 'keith']) {
    const sp = atMachine(lead);
    sp.hit('s', 30);
    assert.equal(sp.G.bought, true, `${lead}'s special does not land on the machine`);
  }
  // out of reach is out of reach: a row too far down the pavement, or a swing from behind it
  const far = atMachine('ndg');
  far.p.y = far.m.y + 14;
  far.hit();
  assert.equal(far.G.bought, false);
  // it throws none of the game's dice and no paint: a run goes the same way with a hit on it or without
  const dice = [atMachine('ndg', { bills: 0 }), atMachine('ndg', { bills: 0 })];
  dice[0].G.gore = true;
  dice[0].hit(); dice[1].step(12);
  assert.equal(dice[0].G.rnd(), dice[1].G.rnd(), 'a hit on the machine throws the game\'s dice');
  assert.deepEqual([dice[0].G.drops.length, dice[0].G.stains.length], [0, 0], 'a hit on the machine throws paint');

  // the stand-in that buys does, once, with every lead, and finishes the game
  for (const lead of g.LEADS) {
    let at = null;
    const run = playThrough(lead, { shop: true, each(h) { if (h.G.bought && !at) at = [h.G.stage, h.G.wave, h.G.locked]; } });
    assert.equal(run.mode, 'end', `${lead}, buying, stopped in ${run.mode} on stage ${run.stage + 1}`);
    assert.deepEqual(at, [MACHINE.stage, 2, false], `${lead} did not buy between the waves at the shop`);
  }
});

test('the machine: lit with its sign until it is sold, then dark, in both drawings', () => {
  const frame = (bought) => {
    const a = atMachine('ndg');
    a.G.bought = bought;
    a.p.x -= 50; // out of the way of the machine's window
    const [cv, cx] = a.g.newCanvas(a.g.W, a.g.H);
    a.g.render(cx);
    return { a, cv };
  };
  const lit = frame(false), dark = frame(true);
  const { MACHINE, W, C } = lit.a.g, cam = Math.round(lit.a.G.cam);
  // the colours inside a box of the screen
  const inks = (cv, x0, y0, w, h) => {
    const seen = new Set();
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const o = (y * W + x) * 4; seen.add('#' + [0, 1, 2].map((i) => cv.data[o + i].toString(16).padStart(2, '0')).join('')); }
    return seen;
  };
  const tw = lit.a.g.textW(MACHINE.sign), bx = MACHINE.board[0] - cam - (tw >> 1) - 4, by = MACHINE.board[1] - 13;
  // the board: white words in a white frame on ink while the thing is for sale, and the one dark grey once it is sold
  assert.deepEqual([...inks(lit.cv, bx, by, tw + 8, 13)].sort(), [C.k, C.w].sort());
  assert.deepEqual([...inks(dark.cv, bx, by, tw + 8, 13)].sort(), [C.k, C.g1].sort());
  // the same words, lit or not: the same pixels are set
  const set = (cv) => { let n = ''; for (let y = by; y < by + 13; y++) for (let x = bx; x < bx + tw + 8; x++) n += cv.data[(y * W + x) * 4] > 20 ? '1' : '0'; return n; };
  assert.equal(set(lit.cv), set(dark.cv), 'the sign says something else once the thing is sold');
  // the machine's window is lit, then not
  const mx = MACHINE.x - cam - 12, my = MACHINE.y - 37;
  assert.ok(inks(lit.cv, mx + 4, my + 7, 11, 13).has(C.w) && !inks(dark.cv, mx + 4, my + 7, 11, 13).has(C.w), 'the machine does not go dark');
  // no spot colour on either: nothing here scores, and the price is on the sign in words
  for (const cv of [lit.cv, dark.cv]) for (const c of [C.y, C.r, C.gr, C.b]) assert.ok(!inks(cv, bx, by, tw + 8, 13 + 60).has(c), `the machine or its sign wears ${c}`);
  // the frame a hit lands, the machine is white as a breakable is
  const hitting = atMachine('ndg', { bills: 0 });
  hitting.g.In.press('a'); hitting.step(4);
  const [cv, cx] = hitting.g.newCanvas(W, hitting.g.H);
  hitting.g.render(cx);
  const side = (shot, camAt) => inks(shot, MACHINE.x - camAt + 5, MACHINE.y - 34, 5, 30);
  assert.ok(side(lit.cv, cam).has(C.g2) && side(cv, Math.round(hitting.G.cam)).has(C.w) && !side(cv, Math.round(hitting.G.cam)).has(C.g2), 'a hit does not show on the machine');
  // the Lua draws the same three things from the same table, and its rules read the same one
  const draw = read('handheld/draw.lua'), lua = read('handheld/game.lua');
  for (const piece of ['D.MACHINE.sign', 'D.MACHINE.board', "'machine' .. D.SOLD", 'G.bought and C.g1 or C.w']) assert.ok(draw.includes(piece), `handheld/draw.lua has no ${piece}`);
  for (const piece of ['MACHINE.price', 'MACHINE.stage', "drop('chicken', G.p.x, G.p.y + 1)"]) assert.ok(lua.includes(piece), `handheld/game.lua has no ${piece}`);
  const baked = built.find(([name]) => name === 'baked.lua')[1].toString('utf8');
  assert.ok(baked.includes('sign = "Baguette $5"') && baked.includes('price = 5'), 'the handheld file does not carry the machine');
  // nothing of it is kept between launches
  assert.deepEqual(Object.keys(lit.a.g.settingsOut()).sort(), ['buttons', 'gore', 'sound', 'speed']);
});

// A lead in the stairwell, in the service lift's doors, with the wave before it just over and nobody about.
// With `open`, the bell has rung and the doors stand open. What the game asks to have played is kept.
function atLift(lead = 'ndg', { open = true } = {}) {
  const g = load();
  const heard = [];
  const play = g.Sfx.play;
  g.Sfx.play = (name) => { heard.push(name); play(name); };
  g.startRun(lead); g.startStage(g.LIFT.stage);
  const { G, LIFT } = g, p = G.p, l = G.lift;
  G.mode = 'play'; G.wave = LIFT.after; G.cam = G.waves[LIFT.after - 1].lock;
  const stand = (x = LIFT.x, y = g.FLOOR_TOP + 2) => { p.x = x; p.y = y; p.z = 0; p.vx = p.vy = 0; p.dir = 1; p.st = 'free'; p.t = 0; p.atk = null; p.combo = 0; p.comboT = 0; };
  stand();
  const step = (n = 1) => { for (let i = 0; i < n; i++) { g.In.poll(); g.update(); } };
  const until = (done, most = 2000) => { let n = 0; while (!done() && n < most) { step(); n++; } assert.ok(done(), `${lead}: after ${most} steps the lift is ${l.st}`); return n; };
  const count = (name) => heard.filter((h) => h === name).length;
  const press = (button = 'a') => { g.In.press(button); step(); };
  const hall = () => G.items.filter((it) => it.hall);
  if (open) step(1 + LIFT.bell + LIFT.ajar);
  return { g, G, LIFT, p, l, stand, step, until, count, press, hall };
}

test('the lift: after the stairwell\'s first wave its doors open, one fresh press of Hit in them takes it, and the hall is the other way', () => {
  const g = load();
  const { LIFT, W } = g, st = g.STAGES[LIFT.stage];
  // one lift, in the stairwell and nowhere else, after its first wave, with a wave to skip and one to meet at
  assert.equal(st.name, 'The stairwell');
  assert.equal(LIFT.after, 1);
  assert.equal(LIFT.sign, 'Lift', 'the sign is one word, sentence case');
  assert.equal(st.waves.length, 3);
  for (const lead of g.LEADS) {
    g.startRun(lead);
    for (let i = 0; i < g.STAGES.length; i++) { g.startStage(i); assert.equal(!!g.G.lift, i === LIFT.stage, `stage ${i + 1}`); }
  }
  const [before, skipped, last] = st.waves.map((w) => w.lock);
  // its doors are on the screen the wave before it locks, and it lets out past the screen of the wave it skips
  // and short of where the last wave locks: both ways meet that wave, and leave by the stage's one door
  assert.ok(LIFT.x - 18 > before + 10 && LIFT.x + 18 < before + W - 10, 'the doors are not on the screen of the wave before them');
  assert.ok(LIFT.out - 112 > skipped && LIFT.out - 112 <= last, `it lets out with the screen at ${LIFT.out - 112}`);
  assert.ok(LIFT.out - 112 + 10 > skipped + W, 'a lead let out can walk back onto the screen of the wave it skipped');
  // the line is past anywhere a lead can stand when the wave before it ends, and short of the next lock
  assert.ok(LIFT.line > before + W - 10 && LIFT.line - 112 < skipped, `the line is at ${LIFT.line}`);
  // the hall's bills: three fives, past the line by more than a lead's reach, on the floor, short of the next
  // fight's screen, and on the screen of a lead who stands in the doors
  assert.deepEqual([LIFT.bills.length, g.LADDER[LIFT.bill]], [3, 5]);
  for (const [x, y] of LIFT.bills) {
    assert.ok(x - LIFT.line >= 13, `a lead short of the line can reach the bill at ${x}`);
    assert.ok(y >= g.FLOOR_TOP && y <= g.FLOOR_BOT && x < skipped, `the bill at ${x}, ${y} is not in the hall`);
    assert.ok(x + 6 < LIFT.x - 112 + W, `the bill at ${x} is not seen from the doors`);
  }
  // nothing a stage stands up is in the doors, where a swing at it would be a press in them
  for (const [kind, x, y] of st.props) assert.ok(Math.abs(x - LIFT.x) > LIFT.wide + 24 || y > g.FLOOR_TOP + LIFT.deep + 20, `the ${kind} at ${x} stands in the doors`);

  // the wave over: the hall's bills are laid on that step, lying flat, and the doors are still shut
  const a = atLift('ndg', { open: false });
  a.step();
  assert.equal(a.l.st, 'due');
  assert.deepEqual(Array.from(a.hall(), (it) => [it.kind, it.x, it.y, it.z, it.val]), Array.from(LIFT.bills, ([x, y]) => ['bill', x, y, 0, 5]));
  // a press before the bell is a punch
  a.press();
  assert.deepEqual([a.p.st, a.l.st], ['atk', 'due']);
  a.step(LIFT.bell - 2);
  assert.deepEqual([a.l.st, a.count('bell')], ['due', 0]);
  // the bell and the doors, a beat after the Go
  a.step();
  assert.deepEqual([a.l.st, a.l.t, a.count('bell')], ['open', 0, 1]);
  assert.deepEqual(Array.from(g.liftDoors(a.l)), [1, 0]);
  // while they are still opening, a press is a punch
  a.stand(); a.press();
  assert.deepEqual([a.p.st, a.l.st], ['atk', 'open']);
  a.step(LIFT.ajar);
  assert.deepEqual(Array.from(g.liftDoors(a.l)), [2, 0]);
  // the doors stay open for as long as the lead stays short of the line
  a.stand(); a.step(900);
  assert.deepEqual([a.l.st, a.hall().length, a.count('bell')], ['open', 3, 1]);

  // every lead takes it with one fresh press in the open doors
  for (const lead of g.LEADS) {
    const t = atLift(lead);
    const dice = atLift(lead);
    t.press();
    assert.deepEqual([t.p.st, t.l.st, t.p.x, t.p.y], ['ride', 'in', LIFT.x, g.FLOOR_TOP], `${lead} did not take the lift`);
    assert.equal(t.count('swing'), 0, 'the press that takes the lift is a punch too');
    // in the cab nothing is asked of them and no button does anything
    for (const b of ['a', 'b', 's', 'd']) { t.press(b); assert.equal(t.p.st, 'ride', `${b} in the cab`); }
    const cam = t.G.cam;
    // the doors shut on them, and it lets them out a wave on, with the bell, past everything that lay in the hall
    const n = 5 + t.until(() => t.l.st === 'out');
    assert.equal(n, LIFT.board + LIFT.ajar + LIFT.ride);
    assert.ok(cam < skipped, 'the ride began past the wave it skips');
    assert.deepEqual([t.G.wave, t.G.locked, t.G.cam, t.p.x, t.p.st, t.G.items.length, t.G.bills], [LIFT.after + 1, false, LIFT.out - 112, LIFT.out, 'ride', 0, 0]);
    assert.deepEqual([t.count('bell'), t.count('land'), t.count('bill')], [2, 1, 0]);
    assert.deepEqual(Array.from(g.liftDoors(t.l)), [0, 1]);
    // out of the cab once the doors are open, with the Go
    t.step(LIFT.ajar);
    assert.equal(t.p.st, 'free');
    assert.ok(t.G.go > 0, 'no Go where it lets out');
    assert.deepEqual(Array.from(g.liftDoors(t.l)), [0, 2]);
    // and the doors shut behind them for the rest of the stage
    t.until(() => t.l.st === 'gone');
    assert.equal(t.count('land'), 2);
    t.stand(LIFT.out); t.press();
    assert.deepEqual([t.p.st, t.l.st], ['atk', 'gone']);
    // the wave it skipped never locked, and the stage's last wave locks where it always did
    t.g.In.bot = () => ({ right: true });
    t.until(() => t.G.locked);
    assert.deepEqual([t.G.wave, t.G.cam], [LIFT.after + 1, last]);
    // it throws none of the game's dice: the same next throw as a lead who stood in the doors and let it be
    dice.step(1 + n + LIFT.ajar);
    const rode = atLift(lead);
    rode.press(); rode.step(n + LIFT.ajar);
    assert.equal(rode.G.rnd(), dice.G.rnd(), 'the lift throws the game\'s dice');
  }

  // a press that is held is not a fresh one: Hit held down since before the bell is one punch, and the doors open over it
  const held = atLift('ndg', { open: false });
  held.g.In.bot = () => ({ a: true });
  held.step(1 + LIFT.bell + LIFT.ajar + 30);
  assert.deepEqual([held.p.st, held.l.st, held.count('swing')], ['free', 'open', 1]);
  // let go and pressed again, it takes the lift
  held.g.In.bot = null; held.stand(); held.step(); held.press();
  assert.equal(held.p.st, 'ride');
  // standing in the doors is within their width and at the wall, and a step outside either is a punch
  for (const [dx, dy, takes] of [[LIFT.wide, 0, true], [-LIFT.wide, 0, true], [LIFT.wide + 1, 0, false], [-LIFT.wide - 1, 0, false], [0, LIFT.deep, true], [0, LIFT.deep + 1, false]]) {
    const at = atLift('sug');
    at.stand(LIFT.x + dx, g.FLOOR_TOP + dy); at.press();
    assert.equal(at.p.st, takes ? 'ride' : 'atk', `a press ${dx} along and ${dy} out from the doors`);
  }
  // with a die on the street the lift waits: the press is a punch, and the doors stay open
  const busy = atLift('keith');
  busy.g.spawnFoe(busy.g.parseFoes('r2')[0], 0);
  busy.press();
  assert.deepEqual([busy.p.st, busy.l.st], ['atk', 'open']);
  // a jump, a dash and a special in the doors are what they always are
  for (const [b, st1] of [['b', 'jump'], ['d', 'dash'], ['s', 'spec']]) {
    const at = atLift('ndg');
    at.p.chambers = 3; at.press(b);
    assert.deepEqual([at.p.st, at.l.st], [st1, 'open'], `${b} in the doors`);
  }

  // the hall: a lead who walks past the line has chosen it. The doors shut behind them, with the thud, and stay shut
  const h = atLift('ndg');
  h.g.In.bot = () => ({ right: true });
  h.until(() => h.l.st !== 'open');
  assert.ok(h.l.st === 'shut' && h.p.x > LIFT.line && h.p.x - h.g.HEROES.ndg.speed <= LIFT.line, 'the doors did not shut at the line');
  assert.deepEqual(Array.from(g.liftDoors(h.l)), [1, 0]);
  h.g.In.bot = null;
  h.step(LIFT.ajar);
  assert.deepEqual([h.l.st, h.count('land'), h.count('bell')], ['gone', 1, 1]);
  assert.deepEqual(Array.from(g.liftDoors(h.l)), [0, 0]);
  // the hall pays its three bills once, to whoever walks to them
  assert.equal(h.hall().length, 3);
  for (const [i, [x, y]] of LIFT.bills.entries()) { h.stand(x, y); h.step(2); assert.deepEqual([h.G.bills, h.hall().length], [5 * (i + 1), 2 - i]); }
  h.step(600);
  assert.deepEqual([h.G.bills, h.hall().length, h.count('bill'), h.l.st], [15, 0, 3, 'gone']);
  // and back at the doors a press is a punch
  h.stand(h.G.cam + 10); h.press();
  assert.deepEqual([h.p.st, h.l.st], ['atk', 'gone']);
  // a lead already past the line when the bell is due never hears it
  const past = atLift('ndg', { open: false });
  past.step(); past.G.cam = LIFT.line - 100; past.stand(LIFT.line + 1); past.step(LIFT.bell + 40);
  assert.deepEqual([past.l.st, past.count('bell'), past.count('land'), past.hall().length], ['gone', 0, 0, 3]);
  // a new stage, and a new run, start it again from the wave before it
  past.g.startStage(LIFT.stage);
  assert.deepEqual([past.G.lift.st, past.G.items.length], ['wait', 0]);
  // nothing of it is kept between launches
  assert.deepEqual(Object.keys(g.settingsOut()).sort(), ['buttons', 'gore', 'sound', 'speed']);
});

test('the lift: the stand-in walks the hall and a second one rides, both leave by the same door, and the ride has none of the hall\'s bills', () => {
  const g = load();
  const { LIFT } = g, st = g.STAGES[LIFT.stage];
  for (const lead of g.LEADS) {
    const went = (lift) => {
      const seen = [], locked = new Set();
      let hall = 0, bills = 0, picked = 0, left = 0, door = null, wave = -1;
      const run = playThrough(lead, {
        lift,
        each(h) {
          const { G } = h;
          if (G.stage !== LIFT.stage) return;
          const l = G.lift, now = G.items.filter((it) => it.hall).length;
          if (seen[seen.length - 1] !== l.st) seen.push(l.st);
          if (G.locked) locked.add(G.wave);
          // a hall bill gone from the floor was picked up, for its five dollars, or left behind by the lift
          if (now < hall) {
            if (l.st === 'out' && l.t === 0) { left += hall - now; assert.equal(G.bills, bills, `${lead}: the lift paid`); }
            else { picked += hall - now; assert.ok(G.bills >= bills + 5 * (hall - now), `${lead}: a bill of the hall's paid nothing`); }
          }
          hall = now; bills = G.bills;
          // the wave count at the step the lift lets out
          if (l.st === 'out' && l.t === 0) wave = G.wave;
          // the stage's one way out: all its waves over, the screen where the last of them locked
          if (G.mode === 'clear' && !door) door = [G.wave, G.cam];
        },
      });
      assert.equal(run.mode, 'end', `${lead}${lift ? ', riding,' : ''} stopped in ${run.mode} on stage ${run.stage + 1}`);
      return { run, seen, locked: [...locked], picked, left, door, wave };
    };
    const walked = went(false), rode = went(true);
    // the plain stand-in walks the hall: the doors shut behind it, it fights every wave and takes the three bills
    assert.ok(!walked.seen.includes('in') && walked.seen[walked.seen.length - 1] === 'gone', `${lead}'s stand-in: ${walked.seen}`);
    assert.deepEqual([walked.locked, walked.picked, walked.left], [[0, 1, 2], 3, 0]);
    // the other takes the lift: the wave it skips never locks, and the hall's bills are left where they lay
    assert.deepEqual(rode.seen, ['wait', 'due', 'open', 'in', 'out', 'gone'], `${lead}, riding`);
    assert.deepEqual([rode.locked, rode.picked, rode.left, rode.wave], [[0, 2], 0, 3, LIFT.after + 1]);
    // both leave the stairwell by its one door, and both reach the receipt
    assert.deepEqual(walked.door, [st.waves.length, st.waves[st.waves.length - 1].lock]);
    assert.deepEqual(rode.door, walked.door, `${lead}: the two ways out of the stairwell are not one`);
    assert.equal(rode.run.stage, walked.run.stage);
  }
});

test('the lift: greys alone, a sign lit while it is open or in use and dark otherwise, and a lead in the cab is behind its doors, in both drawings', () => {
  const g0 = load(), { LIFT, LIFT_BOX, W, C, WALL_Y } = g0;
  const hex = (d, o) => '#' + [0, 1, 2].map((i) => d[o + i].toString(16).padStart(2, '0')).join('');
  // the four drawings: one size, greys and ink and white, and nothing that scores, costs or moves the game on
  const greys = g0.PAL.slice(1, 7).map((c) => c.toLowerCase());
  for (const name of g0.LIFT_ART) {
    const art = g0.liftArt(name), d = art.cv.data;
    assert.deepEqual([art.cv.width, art.cv.height, art.ax, art.ay], [LIFT_BOX.w, LIFT_BOX.h, LIFT_BOX.w >> 1, LIFT_BOX.h - 1], name);
    for (let o = 0; o < d.length; o += 4) if (d[o + 3]) assert.ok(greys.includes(hex(d, o)), `the lift's ${name} wears ${hex(d, o)}`);
  }
  // the cab is filled, the open frame is empty in the middle, and the leaves cover more the further shut they are
  const holes = (name) => { const d = g0.liftArt(name).cv.data; let n = 0; for (let o = 3; o < d.length; o += 4) if (!d[o]) n++; return n; };
  assert.ok(holes('cab') < holes('shut') + 1 && holes('shut') < holes('ajar') && holes('ajar') < holes('open'), 'the doors do not close');
  // as wide as the stairwell's own door to the street, and under the ceiling's pipe
  assert.ok(WALL_Y - LIFT_BOX.h - 13 > g0.HUD_H + 8, 'the sign is in the ceiling');

  const frame = (a) => { const [cv, cx] = a.g.newCanvas(W, a.g.H); a.g.render(cx); return cv; };
  const inks = (cv, x0, y0, w, h) => { const seen = new Set(); for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) seen.add(hex(cv.data, (y * W + x) * 4)); return [...seen].sort(); };
  const box = (cv, x0, y0, w, h) => { let n = ''; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) n += hex(cv.data, (y * W + x) * 4); return n; };
  const tw = g0.textW(LIFT.sign) + 8, top = WALL_Y - LIFT_BOX.h;
  const sign = (a, at = LIFT.x) => [at - Math.round(a.G.cam) - (tw >> 1), top - 13, tw, 11];
  const doors = (a, at = LIFT.x) => [at - Math.round(a.G.cam) - (LIFT_BOX.w >> 1), top, LIFT_BOX.w, LIFT_BOX.h];
  const below = (a, at = LIFT.x) => [at - Math.round(a.G.cam) - 30, WALL_Y, 60, 20];
  const lower = (list) => list.map((c) => c.toLowerCase()).sort();

  // shut and waiting, its sign is the one dark grey on ink; open, white on ink; and the same word either way
  const dark = atLift('ndg', { open: false }), lit = atLift('ndg', { open: false });
  dark.step(2); dark.stand(dark.G.cam + 20, g0.FLOOR_BOT);
  lit.step(2); lit.l.st = 'open'; lit.l.t = LIFT.ajar; lit.stand(lit.G.cam + 20, g0.FLOOR_BOT);
  const cvDark = frame(dark), cvLit = frame(lit);
  assert.deepEqual(inks(cvDark, ...sign(dark)), lower([C.k, C.g1]));
  assert.deepEqual(inks(cvLit, ...sign(lit)), lower([C.k, C.w]));
  const set = (cv, [x0, y0, w, h]) => { let n = ''; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) n += cv.data[(y * W + x) * 4] > 20 ? '1' : '0'; return n; };
  assert.equal(set(cvDark, sign(dark)), set(cvLit, sign(lit)), 'the sign says something else once the doors open');
  assert.notEqual(box(cvDark, ...doors(dark)), box(cvLit, ...doors(lit)), 'the open doors look shut');
  // no spot colour on the lift or its sign, open or shut: nothing here scores or costs, and its bills lie down the hall
  for (const [a, cv] of [[dark, cvDark], [lit, cvLit]]) for (const c of [C.y, C.r, C.gr, C.b]) {
    assert.ok(!inks(cv, ...sign(a)).includes(c.toLowerCase()) && !inks(cv, ...doors(a)).includes(c.toLowerCase()), `the lift wears ${c}`);
  }
  // and the hall's bills are seen from the doors once the screen has come to the lead there
  const view = atLift('ndg');
  view.step(40);
  const green = (cv) => { let n = 0; for (let o = 0; o < cv.data.length; o += 4) if (hex(cv.data, o) === C.bill.toLowerCase()) n++; return n; };
  const one = (() => { const art = g0.prop('bill'), d = art.cv.data; let n = 0; for (let o = 0; o < d.length; o += 4) if (d[o + 3] && hex(d, o) === C.bill.toLowerCase()) n++; return n; })();
  assert.equal(green(frame(atLift('ndg', { open: false }))), 0);
  assert.equal(green(frame(view)), one * LIFT.bills.length, 'the hall\'s bills are not whole on the screen of a lead in the doors');

  // a lead in the cab, each of the three, with Mr. Kevin where there is one
  for (const lead of g0.LEADS) {
    const a = atLift(lead);
    const empty = frame(a);
    const stood = box(empty, ...below(a));
    a.press();
    assert.equal(a.p.st, 'ride');
    // doors open: somebody is in the cab, and nobody and no shadow is on the floor in front of it
    const inCab = frame(a);
    assert.notEqual(box(inCab, ...doors(a)), box(empty, ...doors(a)), `${lead} is not seen in the cab`);
    assert.notEqual(box(inCab, ...below(a)), stood, `${lead} still stands on the floor`);
    assert.deepEqual(inks(inCab, ...sign(a)), lower([C.k, C.w]));
    // doors shut: the cab is as a shut lift is, with nobody to be seen, and its sign is lit while somebody rides
    a.step(LIFT.board + LIFT.ajar + 2);
    assert.deepEqual(Array.from(g0.liftDoors(a.l)), [0, 0]);
    const riding = frame(a);
    const b = atLift(lead, { open: false });
    b.step(2); b.G.cam = a.G.cam; b.l.st = 'gone'; b.stand(b.G.cam + 236, g0.FLOOR_BOT);
    if (b.G.kev) { b.G.kev.x = b.p.x; b.G.kev.y = b.p.y; }
    b.G.items = a.G.items.map((it) => ({ ...it }));
    const shut = frame(b);
    assert.equal(box(riding, ...doors(a)), box(shut, ...doors(b)), `${lead} shows through the shut doors`);
    assert.equal(box(riding, ...below(a)), box(shut, ...below(b)), `${lead} leaves a shadow in front of the shut doors`);
    assert.deepEqual(inks(riding, ...sign(a)), lower([C.k, C.w]));
    assert.deepEqual(inks(shut, ...sign(b)), lower([C.k, C.g1]));
    // where it lets out: that pair's sign is lit, the other is far behind the screen, and the lead steps out
    a.until(() => a.l.st === 'out');
    a.step(LIFT.ajar + 1);
    const out = frame(a);
    assert.deepEqual(inks(out, ...sign(a, LIFT.out)), lower([C.k, C.w]));
    assert.equal(a.p.st, 'free');
    a.until(() => a.l.st === 'gone');
    a.stand(a.G.cam + 236, g0.FLOOR_BOT);
    assert.deepEqual(inks(frame(a), ...sign(a, LIFT.out)), lower([C.k, C.g1]));
  }

  // the Lua draws the same things from the same table, and its rules read the same one
  const draw = read('handheld/draw.lua'), lua = read('handheld/game.lua');
  for (const piece of ['D.LIFT, D.LIFT_BOX', "quads['lift|' .. name]", 'local function liftDoors(l)', 'local function drawLift(cam)', 'LIFT.sign', 'LIFT.sill', "st == 'ride'"]) assert.ok(draw.includes(piece), `handheld/draw.lua has no ${piece}`);
  for (const piece of ['local LIFT = D.LIFT', 'local function inLift(p)', 'local function takeLift(p)', 'local function letOut(l, p)', 'local function updLift()', 'LIFT.line', 'LIFT.bell', "M.Sfx.play('bell')", 'function M.botRider()', 'hall = true']) assert.ok(lua.includes(piece), `handheld/game.lua has no ${piece}`);
  const baked = built.find(([name]) => name === 'baked.lua')[1].toString('utf8');
  assert.ok(baked.includes('sign = "Lift"') && /\n  LIFT = \{/.test(baked) && /\n  LIFT_BOX = \{/.test(baked), 'the handheld file does not carry the lift');
  // its bell is a sound of the game's own, cut to a file for the handheld with the rest
  assert.ok(g0.Sfx.names.includes('bell'));
  assert.ok(built.some(([name]) => name === 'snd/bell.wav'), 'the handheld file has no bell');
});

// ---- the practice room and its cart --------------------------------------------
// A lead in the practice room with nobody coming until the test brings one: the lead `back` behind the
// cart's middle on its row, facing it. `heard` is every sound asked for since.
function inRoom(lead = 'ndg', back = 20) {
  const g = load();
  const heard = [];
  const play = g.Sfx.play;
  g.Sfx.play = (name) => { heard.push(name); play(name); };
  const { G, CART } = g;
  G.practice = true; g.startRun(lead); G.mode = 'play';
  G.queue = []; G.spawnT = 1e9;
  const p = G.p, c = G.cart;
  const stand = (x, y = c.y) => { p.x = x; p.y = y; p.z = 0; p.vx = p.vy = 0; p.dir = c.x >= x ? 1 : -1; p.st = 'free'; p.t = 0; p.atk = null; p.combo = 0; p.comboT = 0; p.inv = 0; p.dashT = 0; };
  stand(c.x - back);
  // `met` counts the times the cart has left a wall
  let met = 0;
  const step = (n = 1) => { for (let i = 0; i < n; i++) { const was = c.v; g.In.poll(); g.update(); if (was * c.v < 0 && CART.walls.includes(c.x)) met++; } };
  const until = (done, most = 2000, what = 'that') => { let n = 0; while (!done() && n < most) { step(); n++; } assert.ok(done(), `${lead}: after ${most} steps the room never came to ${what}`); return n; };
  const press = (button = 'a') => { g.In.press(button); step(); };
  // the cart stood somewhere at rest, or set rolling, with nobody hit yet this pass
  const put = (x, v = 0) => { c.x = x; c.v = v; c.hit = []; c.rest = CART.tick * CART.last; };
  // a die on the cart's row, a Roller unless the test says: its wait over, or with a long one still to go.
  // `rows` keeps it that many rows off the lead's
  const die = (x, cool = 0, rows = 0, kind = 'r3') => {
    g.spawnFoe(g.parseFoes(kind)[0], 0);
    const f = G.foes[G.foes.length - 1];
    f.x = x; f.y = c.y + rows; f.cool = cool; f.oy = rows; f.side = x >= p.x ? 1 : -1;
    return f;
  };
  const rests = () => until(() => c.v === 0, 2000, 'the cart at rest');
  // Hit every fourth step until the cart is sent as a combo's last hit sends it
  const combo = () => { for (let i = 0; i < 240 && Math.abs(c.v) < CART.far - CART.slow * 2; i++) { if (i % 4 === 0) g.In.press('a'); step(); } assert.ok(Math.abs(c.v) >= CART.far - CART.slow * 2, `${lead}: the combo never sent the cart`); };
  return { g, G, CART, p, c, heard, stand, step, until, press, put, die, rests, combo, met: () => met };
}

test('the practice room: first on a slot\'s practice list where the handheld file gives it one, a card, a room, and no bill, receipt or continue', () => {
  const g0 = load(), { ROOM, CART, PRACTICE } = g0;
  // the room is no stage of the run: one place past the last, with no wave, no breakable and no way on
  assert.equal(PRACTICE, g0.STAGES.length);
  assert.ok(g0.PLACES[PRACTICE] === ROOM && !g0.STAGES.includes(ROOM) && g0.G.last === g0.STAGES.length - 1);
  assert.deepEqual([ROOM.name, ROOM.row, ROOM.len, ROOM.waves.length, ROOM.props.length], ['Secure receiving', 'Practice', g0.W, 0, 0]);
  // two dice, from the far side
  assert.equal(JSON.stringify(g0.parseFoes(ROOM.dice).map((q) => [q.kind, q.left])), JSON.stringify([['roller', false], ['roller', false]]));

  // its door is one value, which the handheld's main file alone sets: the page has no way in
  assert.deepEqual([g0.G.rooms, g0.G.readyAt, g0.G.practice, g0.G.drill, g0.G.cart], [false, 0, false, PRACTICE, null]);
  for (const f of sourceFiles()) assert.ok(!/\.rooms\s*=[^=]/.test(read(`src/${f}`)), `${f} gives the page a way into the room`);
  assert.ok(read('handheld/main.lua').includes('Game.G.rooms = true'), 'handheld/main.lua no longer gives the practice list its room');
  const step = (g, n = 1) => { for (let i = 0; i < n; i++) { g.In.poll(); g.update(); } };
  const press = (g, k) => { g.In.press(k); step(g); };
  const picture = (g) => { const [cv, cx] = g.newCanvas(g.W, g.H); g.render(cx); return cv; };
  const same = (a, b) => Buffer.from(a.data.buffer).equals(Buffer.from(b.data.buffer));
  for (const rooms of [false, true]) {
    // on the page, and wherever no slot is open, Down and Up choose nothing at the title or at ready, neither
    // draws a row, and the press is the run's
    const g = load(), { G } = g;
    G.rooms = rooms;
    G.t = 40;
    const before = picture(g);
    press(g, 'down'); press(g, 'up'); press(g, 'down');
    G.t = 40;
    assert.ok(same(picture(g), before), 'the title changed');
    press(g, 'a');
    assert.deepEqual([G.mode, G.practice, g.readyRows()], ['ready', false, false]);
    step(g, 20);
    const ready = picture(g);
    press(g, 'down');
    assert.equal(G.readyAt, 0);
    G.t = 21; G.still = 0;
    assert.ok(same(picture(g), ready), 'ready changed');
    press(g, 'a');
    assert.deepEqual([G.mode, G.stage, G.cart], ['intro', 0, null]);
  }
  for (const lead of g0.LEADS) {
    // where a slot is open and the game has the room: ready has its Practice row, Down chooses it and Up Head out
    const g = load(), { G, In } = g;
    const heard = [];
    g.Sfx.play = (name) => { heard.push(name); };
    let told = 0;
    G.onSettings = () => { told++; };
    const store = slotStore();
    G.rooms = true; G.slots = store;
    press(g, 'a'); step(g, 13); press(g, 'a'); step(g, 13); press(g, 'a'); press(g, 'a'); press(g, 'a');
    assert.deepEqual([G.mode, G.slot.initials, G.readyAt, g.readyRows(), JSON.stringify(g.practiceRows())], ['ready', 'AAA', 0, true, `[${PRACTICE}]`]);
    while (g.LEADS[G.pick] !== lead) press(g, 'right');
    step(g, 20);
    heard.length = 0;
    G.still = 0;
    const plain = picture(g);
    press(g, 'down');
    assert.equal(G.readyAt, 1);
    G.still = 0;
    assert.ok(!same(picture(g), plain), 'ready does not show the row chosen');
    press(g, 'up'); assert.equal(G.readyAt, 0);
    press(g, 'up'); assert.equal(G.readyAt, 0);
    press(g, 'down'); press(g, 'down'); assert.equal(G.readyAt, 1);
    assert.deepEqual(heard, ['select', 'select', 'select']);
    // Hit opens the list, whose one place is the room for a slot that has cleared nothing, and Back under it
    press(g, 'a');
    assert.deepEqual([G.mode, G.listAt, G.practice], ['list', 0, false]);
    press(g, 'down'); assert.equal(G.listAt, 1);
    press(g, 'down'); assert.equal(G.listAt, 0);
    // Hit on it opens the room: its card, then the room with the cart at rest and nobody in it yet
    step(g, 13); press(g, 'a');
    assert.deepEqual([G.mode, G.stage, G.lead, G.practice, G.drill], ['intro', PRACTICE, lead, true, PRACTICE]);
    step(g, 30); press(g, 'a');
    assert.equal(G.mode, 'play');
    assert.deepEqual([G.cart.x, G.cart.y, G.cart.v, G.cart.hit.length, G.foes.length, G.props.length, G.waves.length, G.machine, G.lift], [CART.x, CART.y, 0, 0, 0, 0, 0, null, null]);
    assert.ok(Math.abs(G.p.y - CART.y) < 1 && G.p.x < CART.x, 'the lead does not open on the cart\'s row, behind it');
    // the stand-in works it for a while: two dice at a time come in at the far side, and nothing here is the run's
    In.bot = g.botCart;
    const modes = new Set();
    let most = 0, n = 0, came = 0, ids = new Set();
    while (G.mode !== 'list' && n < 9000) {
      step(g); n++;
      modes.add(G.mode);
      most = Math.max(most, G.foes.length);
      for (const f of G.foes) { if (!ids.has(f.id)) { ids.add(f.id); came++; assert.ok(f.x > G.cam + g.W, 'a die came in at the near side'); } }
      assert.ok(!G.items.some((it) => it.kind === 'bill'), `${lead}: a bill lies in the room`);
      assert.deepEqual([G.bills, G.continues, G.locked, G.cam, G.go], [0, 0, false, 0, 0]);
    }
    assert.ok(came >= 4 && came % 2 === 0 || G.mode === 'list', `${lead}: ${came} dice came`);
    assert.ok(most <= 2 && G.kos >= 2, `${lead}: ${most} dice at once, ${G.kos} put out`);
    // put out, the lead is handed back to the list: no continue, no game over, no receipt, and no setting was kept
    if (G.mode !== 'list') { const p = G.p; In.bot = null; p.hp = 0; p.st = 'dead'; p.t = 0; p.hookUsed = true; step(g, 54); }
    assert.equal(G.mode, 'list');
    assert.deepEqual([...modes].sort(), modes.has('list') ? ['list', 'play'] : ['play']);
    assert.deepEqual([told, G.bills, G.continues, G.listAt, G.readyAt], [0, 0, 0, 0, 1]);
    // the slot has its clock and nothing else of the room: no stage cleared, no receipt
    const kept = g.slotRead(store.files[0]);
    assert.deepEqual([kept.initials, kept.played > 0, kept.played === G.slot.played, JSON.stringify(kept.best), JSON.stringify(kept.cleared)], ['AAA', true, true, '{}', '{}']);
    // the room is still chosen, so one press is back in it; Jump is back at ready, and Up there and Hit is the run
    In.bot = null;
    step(g, 13); press(g, 'b');
    assert.deepEqual([G.mode, G.readyAt], ['ready', 1]);
    press(g, 'up'); step(g, 20); press(g, 'a');
    assert.deepEqual([G.mode, G.stage, G.cart, G.practice], ['intro', 0, null, false]);
  }
  {
    // the pause's Exit to menu is the way out, and Never Die Guy still gets up once in the room before it has him
    const a = inRoom('ndg');
    a.press('start'); a.press('down'); a.press('down'); a.press('a');
    assert.equal(a.G.mode, 'title');
    const b = inRoom('ndg');
    b.p.hp = 0; b.p.st = 'dead'; b.p.t = 0;
    b.step(54);
    assert.deepEqual([b.G.mode, b.p.st, b.p.hookUsed], ['play', 'getup', true]);
    b.p.hp = 0; b.p.st = 'dead'; b.p.t = 0;
    b.step(54);
    assert.equal(b.G.mode, 'title');
  }
  // no run has a cart, on any stage
  for (let i = 0; i < g0.STAGES.length; i++) { const g = load(); g.startRun('sug'); g.startStage(i); assert.equal(g.G.cart, null, `stage ${i + 1} has a cart`); }
});

test('the cart: a jab rolls it a short way, a combo\'s last hit a long one, the floor slows it, and it leaves a wall once, at one dull speed', () => {
  const g0 = load(), { CART, CART_TURNS } = g0;
  // how far a speed rolls on the open floor: each step its speed, less what the floor takes
  const rolls = (v) => { let d = 0; for (; v >= CART.slow / 2; v -= CART.slow) d += v; return d; };
  assert.ok(rolls(CART.jab) < 16 && rolls(CART.far) > 6 * rolls(CART.jab) && rolls(CART.back) > 3 * rolls(CART.jab), 'a jab is not short beside the others');
  // the numbers that make the rules true: a light blow and the wall's rebound hit nobody, the rebound
  // carries it clear of the wall, and at rest there a fighter at the wall has their width
  assert.ok(CART.jab < CART.hits && CART.off < CART.hits && CART.back >= CART.hits && CART.far >= CART.hits);
  assert.ok(rolls(CART.off) >= CART.clear && CART.jab >= CART.off);
  const widest = Math.max(...Object.values(g0.FOES).map((d) => d.wide || 7));
  assert.ok(CART.walls[0] + CART.clear - CART.half >= 10 + widest && g0.W - 10 - widest >= CART.walls[1] - CART.clear + CART.half, 'the cart at rest leaves no room at the wall');
  for (const lead of g0.LEADS) {
    // one jab: it flashes, rolls its short way and stops, and the wheels turn a quarter more
    const a = inRoom(lead);
    a.press();
    a.until(() => a.c.v !== 0, 20, 'a jab on the cart');
    assert.ok(Math.abs(a.c.v - (CART.jab - CART.slow)) < 1e-9 && a.c.flash > 0 && a.heard.includes('crack'), `${lead}: the jab sent it at ${a.c.v}`);
    let last = a.c.v;
    while (a.c.v !== 0) { a.step(); if (a.G.stop === 0 && a.c.v !== 0) { assert.ok(Math.abs(last - a.c.v - CART.slow) < 1e-9 || a.c.v === last, `${lead}: the floor took ${last - a.c.v}`); last = a.c.v; } }
    assert.ok(Math.abs(a.c.x - CART.x - rolls(CART.jab)) < 1e-6, `${lead}: a jab rolled it ${a.c.x - CART.x}`);
    const turn = a.c.turn, stopped = a.c.x, seen = [turn];
    for (let i = 0; i < CART.tick * CART.last + 20; i++) { a.step(); if (a.c.turn !== seen[seen.length - 1]) seen.push(a.c.turn); }
    assert.deepEqual(seen, Array.from({ length: CART.last + 1 }, (_, i) => (turn + i) % CART_TURNS), `${lead}: the wheels' last turn`);
    assert.equal(CART.last / CART_TURNS, 1 / 4);
    assert.equal(a.c.x, stopped, 'the deck moved after it stopped');

    // the whole combo: light blows walk it on, and the last sends it far, to the wall and off it once
    const b = inRoom(lead);
    const sent = [];
    let was = 0;
    for (let i = 0; i < 400; i++) {
      if (i < 100 && i % 4 === 0) b.g.In.press('a');
      b.step();
      if (Math.abs(b.c.v) > Math.abs(was)) sent.push(Math.round(Math.abs(b.c.v) * 100) / 100);
      was = b.c.v;
    }
    const light = g0.HEROES[lead].combo.length - 1;
    assert.deepEqual(sent.slice(0, light + 1), [...Array(light).fill(CART.jab - CART.slow), CART.far - CART.slow].map((v) => Math.round(v * 100) / 100), `${lead}: the combo sent it ${sent}`);
    assert.equal(b.met(), 1, `${lead}: the wall was met ${b.met()} times`);
    assert.equal(b.c.v, 0);
    assert.ok(Math.abs(CART.walls[1] - b.c.x - rolls(CART.off)) < 1e-6, `${lead}: it rests ${CART.walls[1] - b.c.x} from the wall`);
    assert.equal(b.p.hp, b.p.maxHp);

    // and the other way: from the far side the same combo sends it at the near wall. (From the room's middle,
    // so the bolt Mr. Kevin fires with Keith Man's last kick is spent before the cart is back off the wall.)
    const d = inRoom(lead);
    d.put(128); d.stand(128 + 20);
    assert.equal(d.p.dir, -1);
    d.combo();
    assert.ok(d.c.v < 0);
    d.rests();
    assert.ok(Math.abs(d.c.x - CART.walls[0] - rolls(CART.off)) < 1e-6 && d.met() === 1, `${lead}: it rests at ${d.c.x}, off the wall ${d.met()} times`);
  }
  // the wall: whatever speed it comes in at it leaves at the one dull speed, once, and that speed hits nobody on its way out
  for (const [x, v, wall] of [[200, CART.far, 1], [60, -CART.far, 0], [215, CART.hits, 1], [40, -CART.back, 0]]) {
    const a = inRoom('sug');
    a.put(x, v);
    a.stand(wall ? CART.walls[1] - 6 : CART.walls[0] + 6, CART.y + 30);
    a.until(() => a.c.v * v < 0, 200, 'the wall');
    assert.deepEqual([a.c.x, Math.abs(a.c.v)], [CART.walls[wall], CART.off]);
    a.stand(a.c.x + (wall ? -8 : 8));
    a.rests();
    assert.equal(a.p.hp, a.p.maxHp, 'the cart hit the lead on its way off the wall');
    assert.equal(a.heard.filter((h) => h === 'land').length, 1);
    assert.ok(Math.abs(Math.abs(a.c.x - CART.walls[wall]) - rolls(CART.off)) < 1e-6);
  }
  // wherever it is and however it is sent, it never comes to rest nearer a wall than `clear`, and meets a wall at most once a send
  const rnd = g0.rng(88);
  const a = inRoom('keith');
  a.stand(128, CART.y + 30);
  let near = 0;
  for (let i = 0; i < 300; i++) {
    const x = CART.walls[0] + CART.clear + rnd() * (CART.walls[1] - CART.walls[0] - CART.clear * 2), v = (rnd() * 2 - 1) * CART.far;
    if (Math.abs(v) < CART.slow) continue;
    a.put(x, v); a.heard.length = 0;
    a.rests();
    const gap = Math.min(a.c.x - CART.walls[0], CART.walls[1] - a.c.x);
    assert.ok(gap >= CART.clear, `sent from ${x} at ${v}, it rests ${gap} from a wall`);
    assert.ok(a.heard.filter((h) => h === 'land').length <= 1);
    if (a.heard.includes('land')) near++;
  }
  assert.ok(near > 40, `only ${near} of the sends met a wall`);
  // a blow the way it rolls never slows it, and one against it turns it and starts a new pass
  const b = inRoom('ndg');
  b.put(100, 2); b.c.hit = [7];
  b.g.sendCart(b.c, 1, CART.jab);
  assert.deepEqual([b.c.v, [...b.c.hit]], [2, [7]]);
  b.g.sendCart(b.c, -1, CART.jab);
  assert.deepEqual([b.c.v, [...b.c.hit]], [-CART.jab, []]);
});

test('the cart: it hits each one in its way once a pass, a die sends it back, and the lead catches it', () => {
  const g0 = load(), { CART } = g0;
  {
    // two dice on its row and one off it: the cart at speed takes a pip off each of the two, once, and goes on.
    // The two are Tossers, who swing at nothing, so the cart is not sent back
    const a = inRoom('ndg');
    a.stand(30);
    const f1 = a.die(140, 999, 0, 't3'), f2 = a.die(175, 999, 0, 't3'), off = a.die(150, 999, CART.row + 11);
    a.put(100, CART.far);
    const kos = a.G.kos;
    a.until(() => a.c.x > 200 || a.c.v <= 0, 200, 'the far side');
    assert.deepEqual([f1.pips, f2.pips, off.pips, a.c.hit.length], [2, 2, 3, 2]);
    assert.ok(a.c.x > 200 && a.c.v > 0, 'a hit stopped the cart');
    // back through them is a new pass: each is hit once more, and so is the lead past them
    a.rests();
    for (const f of [f1, f2]) { f.st = 'walk'; f.cool = 999; f.vx = 0; f.y = CART.y; f.z = 0; }
    f1.x = 150; f2.x = 180;
    a.stand(128);
    a.g.sendCart(a.c, -1, CART.far);
    a.rests();
    assert.deepEqual([f1.pips, f2.pips, off.pips, a.p.hp], [1, 1, 3, a.p.maxHp - CART.dmg]);
    // a wall ends a pass as well: a blow the way it rolls off the wall hits again whoever it hit on the way in
    for (const f of [f1, f2]) f.pips = 3;
    a.G.foes.splice(a.G.foes.indexOf(off), 1);
    f1.x = 200; f1.y = CART.y; f1.st = 'walk'; f1.cool = 999; f2.x = -400;
    a.stand(128, CART.y + 30);
    a.put(170, CART.far);
    a.until(() => a.c.v < 0, 60, 'the far wall');
    assert.deepEqual([f1.pips, a.c.hit.length, a.c.v], [2, 0, -CART.off]);
    f1.x = 200; f1.y = CART.y; f1.st = 'walk'; f1.z = 0; f1.vx = 0;
    a.g.sendCart(a.c, -1, CART.far);
    a.until(() => a.c.x < 180, 60, 'the way back');
    assert.equal(f1.pips, 1, 'the die was not hit again after the wall');
    // and it puts nobody out: a hit of the cart's is a light blow, and pays nothing
    assert.equal(a.G.kos, kos);
    assert.equal(a.G.bills, 0);
  }
  {
    // slower than `hits`, it hits nobody: a jab's roll goes under a die and under the lead
    const a = inRoom('sug');
    const f = a.die(CART.x + 8, 999);
    a.put(CART.x, CART.hits - 0.01);
    a.rests();
    assert.equal(f.pips, 3);
    a.G.foes.length = 0;
    a.stand(80); a.put(100, -(CART.hits - 0.01));
    a.rests();
    assert.equal(a.p.hp, a.p.maxHp);
  }
  for (const lead of g0.LEADS) {
    // the lead in its way is hit once, for its damage, and is not knocked down; in the air above it, not at all
    const a = inRoom(lead);
    a.stand(70); a.put(110, -CART.back);
    a.rests();
    assert.deepEqual([a.p.hp, [...a.c.hit]], [a.p.maxHp - CART.dmg, [0]]);
    assert.ok(a.c.x < 70, 'the hit stopped the cart');
    assert.ok(!['fall', 'down', 'dead'].includes(a.p.st));
    const b = inRoom(lead);
    b.stand(70); b.put(110, -CART.back);
    b.until(() => b.c.x - b.p.x <= CART.front + 16, 30, 'the cart near');
    b.press('b');
    b.rests();
    assert.equal(b.p.hp, b.p.maxHp, `${lead} jumped and was hit`);

    // a die whose wait is over, with the cart at rest between it and the lead: it winds up at the cart and sends it back
    const d = inRoom(lead, 30);
    const f = d.die(d.c.x + 30);
    d.until(() => f.st === 'wind', 60, 'the die\'s wind');
    assert.equal(f.dir, -1);
    d.until(() => d.c.v !== 0, 60, 'the die\'s swing');
    assert.ok(Math.abs(d.c.v + CART.back - CART.slow) < 1e-9 && d.c.hit.length === 0, `${lead}: the die sent it at ${d.c.v}`);
    // and the lead who stands there is hit by it
    d.rests();
    assert.equal(d.p.hp, d.p.maxHp - CART.dmg);

    // a die with a long wait still to go leaves a resting cart alone, and still sends back one that comes at it fast
    const e = inRoom(lead, 30);
    const slow = e.die(e.c.x + 30, 999);
    e.step(60);
    assert.deepEqual([slow.st, e.c.v], ['walk', 0]);
    e.G.foes.length = 0;
    const far = e.die(210, 999);
    e.put(60, CART.far); e.stand(30);
    e.until(() => e.c.v < 0, 120, 'the return');
    assert.ok(Math.abs(e.c.v + CART.back - CART.slow) < 1e-9 && far.pips === 3 && e.c.x < CART.walls[1], `${lead}: the die did not return the cart (${e.c.v}, ${far.pips})`);

    // the catch: the cart on its way back, and a blow in time sends it away again with nobody hit
    const k = inRoom(lead, 40);
    k.put(k.c.x, -CART.back);
    const reach = g0.HEROES[lead].combo[0].x1 + CART.half;
    k.until(() => k.c.x - k.p.x <= reach + 2, 60, 'the cart in reach');
    k.press();
    k.until(() => k.c.v > 0, 12, 'the catch');
    assert.deepEqual([k.p.hp, k.c.hit.length], [k.p.maxHp, 0]);
    assert.ok(Math.abs(k.c.v - (CART.jab - CART.slow)) < 1e-9);
    // a press too late is no catch
    const late = inRoom(lead, 40);
    late.put(late.c.x, -CART.back);
    late.until(() => late.c.x - late.p.x <= CART.front + 1, 60, 'the cart on the lead');
    late.press();
    late.rests();
    assert.equal(late.p.hp, late.p.maxHp - CART.dmg);
  }
  {
    // Never Die Guy's slam sends it as a last hit does, away from him; a shot that knocks does too, and Mr. Kevin's bolt as a jab
    const a = inRoom('ndg', 30);
    a.press('s');
    a.until(() => a.c.v !== 0, 30, 'the slam');
    assert.ok(Math.abs(a.c.v - (CART.far - CART.slow)) < 1e-9);
    const b = inRoom('keith', 60);
    b.press('s');
    b.until(() => b.c.v !== 0, 60, 'the gun leg');
    // (a shot moves after the cart does, so the floor has taken nothing from it yet)
    assert.ok(Math.abs(b.c.v - CART.far) < 1e-9, `the slug sent it at ${b.c.v}`);
    const k = inRoom('keith', 60);
    k.G.shots.push({ kind: 'bolt', x: k.p.x + 10, y: k.p.y, z: 20, vx: 4.2, dmg: 1, knock: false, hero: true, pierce: false, life: 34, hit: new Set() });
    k.until(() => k.c.v !== 0, 30, 'the bolt');
    assert.ok(Math.abs(k.c.v - CART.jab) < 1e-9 && k.G.shots.length === 0, `the bolt sent it at ${k.c.v}`);
  }
});

test('the room\'s stand-in works the cart: a jab, a combo\'s last hit, a die that sends it back, and the cart at rest clear of the wall', () => {
  const g0 = load(), { CART, PRACTICE } = g0;
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  for (const lead of g0.LEADS) {
    const ev = { jab: 0, far: 0, back: 0, wall: 0, die: 0, lead: 0, rests: 0 };
    let was = 0, hits = [], clear = 1e9;
    const run = playThrough(lead, {
      cart: true,
      limit: 6000,
      each(h) {
        const { G } = h, c = G.cart;
        if (G.mode !== 'play') return;
        assert.equal(G.stage, PRACTICE);
        const a = Math.abs(c.v), turned = c.v * was < 0;
        if (c.v !== was && a > 0 && (turned || !near(a, Math.abs(was) - CART.slow))) {
          if (near(a, CART.off) && CART.walls.includes(c.x)) ev.wall++;
          else if (near(a, CART.back - CART.slow)) ev.back++;
          else if (near(a, CART.far - CART.slow)) ev.far++;
          else if (near(a, CART.jab - CART.slow)) ev.jab++;
        }
        for (const id of c.hit) if (!hits.includes(id)) ev[id === 0 ? 'lead' : 'die']++;
        if (c.v === 0 && was !== 0) { ev.rests++; clear = Math.min(clear, c.x - CART.walls[0], CART.walls[1] - c.x); }
        was = c.v; hits = c.hit.slice();
      },
    });
    for (const what of ['jab', 'far', 'back', 'wall', 'die', 'lead']) assert.ok(ev[what] > 0, `${lead}'s stand-in in the room: no ${what} (${JSON.stringify(ev)})`);
    assert.ok(ev.rests > 10 && clear >= CART.clear, `${lead}: the cart came to rest ${clear} from a wall`);
    // the room hands back no receipt: the walk ends in the room, or at the title with the lead put out
    assert.ok(['play', 'title'].includes(run.mode), `${lead}'s stand-in left the room in ${run.mode}`);
    assert.deepEqual([run.bills, run.continues, run.bought], [0, 0, false]);
  }
  // outside the room it is the plain stand-in, step for step
  const plain = playThrough('sug', { limit: 3000 }), same = playThrough('sug', { limit: 3000, each: (h) => { h.In.bot = h.botCart; } });
  assert.deepEqual(same, plain);
});

test('the cart and its room: greys alone, no larger than the crate, and drawn by both drawings', () => {
  const g0 = load(), { CART, CART_TURNS, ROOM, PRACTICE, W, H, C } = g0;
  const hex = (d, o) => '#' + [0, 1, 2].map((i) => d[o + i].toString(16).padStart(2, '0')).join('');
  const greys = g0.PAL.slice(1, 7).map((c) => c.toLowerCase());
  // the cart: one drawing for every place its wheels stand at, each inside the crate's box, in greys, ink and paper
  const crate = g0.prop('crate').cv;
  const seen = new Set();
  let wheels = null;
  for (let n = 0; n < CART_TURNS; n++) {
    const art = g0.cartArt(n), d = art.cv.data;
    assert.ok(art.cv.width <= crate.width && art.cv.height <= crate.height, `the cart is ${art.cv.width} by ${art.cv.height}`);
    assert.deepEqual([art.ax, art.ay], [art.cv.width >> 1, art.cv.height - 1]);
    for (let o = 0; o < d.length; o += 4) if (d[o + 3]) assert.ok(greys.includes(hex(d, o)), `the cart wears ${hex(d, o)}`);
    seen.add(Buffer.from(d.buffer).toString('base64'));
    // only the wheels differ from one drawing to the next
    const rows = [];
    const first = g0.cartArt(0).cv.data;
    for (let y = 0; y < art.cv.height; y++) for (let x = 0; x < art.cv.width; x++) { const o = (y * art.cv.width + x) * 4; if (hex(d, o) !== hex(first, o) || d[o + 3] !== first[o + 3]) rows.push(y); }
    if (n) { assert.ok(rows.length > 0 && Math.min(...rows) >= 16, `drawing ${n} differs from the first above the wheels`); wheels = rows.length; }
  }
  assert.equal(seen.size, CART_TURNS);
  assert.ok(wheels > 0 && g0.CART_RIM.length === CART_TURNS);
  // half its length is the rule's
  assert.equal(CART.half, g0.cartArt(0).cv.width >> 1);

  // the room: one screen, and nothing on its wall or its floor scores, costs or moves the game on
  const art = g0.stageArt(PRACTICE).near;
  assert.deepEqual([art.width, art.height], [W, H]);
  const inks = new Set();
  for (let o = 0; o < art.data.length; o += 4) inks.add(hex(art.data, o));
  for (const c of [C.y, C.r, C.gr, C.b, C.bill]) assert.ok(!inks.has(c.toLowerCase()), `the room wears ${c}`);
  // the frame of the room: the cart is on it, the corner says Practice, and no dollar is drawn
  const a = inRoom('sug');
  a.step(2);
  const frame = () => { const [cv, cx] = a.g.newCanvas(W, H); a.g.render(cx); return cv; };
  const count = (cv, c, y0 = 0, y1 = H) => { let n = 0; for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) if (hex(cv.data, (y * W + x) * 4) === c.toLowerCase()) n++; return n; };
  const withCart = frame();
  assert.equal(count(withCart, C.gr), 0, 'the room\'s HUD shows a dollar');
  assert.equal(count(withCart, C.r) + count(withCart, C.y, g0.HUD_H), 0, 'the room at rest wears a spot colour under its HUD');
  const cart = a.G.cart;
  a.G.cart = null;
  const without = frame();
  a.G.cart = cart;
  let differs = [W, H, -1, -1];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4; if (hex(withCart.data, o) !== hex(without.data, o)) differs = [Math.min(differs[0], x), Math.min(differs[1], y), Math.max(differs[2], x), Math.max(differs[3], y)]; }
  assert.ok(differs[2] >= 0, 'the cart is not drawn');
  assert.ok(differs[0] >= CART.x - 14 && differs[2] <= CART.x + 14 && differs[1] >= CART.y - 22 && differs[3] <= CART.y + 2, `the cart is drawn at ${differs}`);
  // the frame a blow lands, it is white
  a.press(); a.until(() => a.c.flash > 0, 20, 'the jab'); a.G.fx.length = 0;
  assert.ok(count(frame(), C.w, CART.y - 22, CART.y + 1) > count(withCart, C.w, CART.y - 22, CART.y + 1) + 60, 'the cart does not flash');
  // the card before it
  const card = load();
  card.G.practice = true; card.startRun('ndg');
  assert.equal(card.G.mode, 'intro');
  const [cv, cx] = card.newCanvas(W, H); card.render(cx);
  const plain = load(); plain.startRun('ndg');
  const [cv0, cx0] = plain.newCanvas(W, H); plain.render(cx0);
  assert.ok(!Buffer.from(cv.data.buffer).equals(Buffer.from(cv0.data.buffer)), 'the room\'s card is the skyway\'s');

  // the Lua draws the same things from the same tables, and its rules read the same ones
  const draw = read('handheld/draw.lua'), lua = read('handheld/game.lua');
  for (const piece of ["quads['cart|' .. o.turn]", "lg.newImage('art/room.png')", 'local ROOM, PRACTICE = D.ROOM, #D.STAGES', 'local rows, r = Slot.readyList(), SLOTS.row', 'local at = rows[G.readyAt + 1] or rows[1]', "text(row == 'fresh' and RUN.fresh or ROOM.row, W / 2, y, on and C.w or C.g3, 2, 1)", "text((room or G.practice) and ROOM.row or ('Stage ' .. (G.stage + 1))"]) assert.ok(draw.includes(piece), `handheld/draw.lua has no ${piece}`);
  for (const piece of ['local CART, CART_TURNS, ROOM = D.CART, D.CART_TURNS, D.ROOM', 'local function sendCart(c, way, speed)', 'local function cartRolls(c, steps)', 'local function updCart()', 'local function batsCart(f, d, ready)', 'local function updRoom()', 'function M.botCart()', 'elseif G.practice or G.stage == PRACTICE then SLOT.endPractice()', "if kind == 'bill' and G.stage == PRACTICE then return end", 'if G.rooms then rows[1] = PRACTICE end', 'G.practice = true; G.drill = rows[G.listAt + 1]']) assert.ok(lua.includes(piece), `handheld/game.lua has no ${piece}`);
  const baked = built.find(([name]) => name === 'baked.lua')[1].toString('utf8');
  assert.ok(/\n  ROOM = \{/.test(baked) && /\n  CART = \{/.test(baked) && baked.includes(`CART_TURNS = ${CART_TURNS},`) && baked.includes('row = "Practice"') && baked.includes('name = "Secure receiving"'), 'the handheld file does not carry the room and its cart');
  for (let n = 0; n < CART_TURNS; n++) assert.ok(baked.includes(`["cart|${n}"] = {`), `the sheet has no cart ${n}`);
  assert.ok(built.some(([name]) => name === 'art/room.png') && !built.some(([name]) => name === `art/stage${PRACTICE + 1}.png`), 'the room\'s picture is not in the handheld file under its own name');
  // the run's stages are baked as they were: five, and the room is not one of them
  const stages = baked.slice(baked.indexOf('\n  STAGES = {'), baked.indexOf('\n  PLATES = '));
  assert.equal((stages.match(/\n      name = "/g) || []).length, g0.STAGES.length);
  assert.ok(!stages.includes(ROOM.name));
  // no new sound: the cart is heard with the crate's crack and a landing's thud
  for (const f of ['src/45-sfx.js']) assert.ok(!/cart/i.test(read(f)), `${f} has a sound for the cart`);
});

// ---- the die with a chipped corner ---------------------------------------------
// A lead on Jersey Avenue with the chipped die and nobody else: the third wave over, the screen where it
// locked, the lead `back` in front of the die and `row` off its row, facing it. `heard` is every sound
// asked for since, and `drew` how often the stage's dice were thrown.
function byTheChip(lead = 'ndg', { back = 100, row = 0 } = {}) {
  const g = load({ calm: true }), { G, CHIP } = g;
  const out = { g, G, heard: [], drew: 0 };
  const play = g.Sfx.play;
  g.Sfx.play = (name) => { out.heard.push(name); play.call(g.Sfx, name); };
  g.startRun(lead); g.startStage(CHIP.stage);
  G.mode = 'play'; G.wave = 3; G.cam = G.waves[2].lock;
  const rnd = G.rnd;
  G.rnd = () => { out.drew++; return rnd(); };
  const p = out.p = G.p;
  out.f = g.chipDie();
  out.stand = (b = back, r = row) => { p.x = CHIP.x - b; p.y = CHIP.y + r; p.z = 0; p.vx = p.vy = p.vz = 0; p.dir = 1; p.st = 'free'; };
  out.stand();
  out.step = (n = 1, each) => { for (let i = 0; i < n; i++) { hold(g, {}); if (each) each(); } };
  out.until = (done, limit = 600, what = 'that') => { for (let n = 0; n < limit; n++) { if (done()) return n; hold(g, {}); } assert.fail(`it never came to ${what}`); };
  // its dice in the air, and the one of them that is its first or its second
  out.dice = () => G.shots.filter((s) => s.chip);
  out.thrown = (which) => { out.until(() => G.shots.some((s) => s.chip === which), 400, `its die ${which}`); return G.shots.find((s) => s.chip === which); };
  // the lead's first jab, begun so that it opens with this die just inside its reach: whether it sent the die back
  out.send = (die) => {
    const a = g.HEROES[lead].combo[0];
    out.until(() => (die.x - p.x) * p.dir <= a.x1 + 4 + (a.pre + 1) * Math.abs(die.vx), 400, 'the die in reach');
    p.combo = 0; p.comboT = 0; p.landed = false;
    hold(g, {}, 'a');
    out.until(() => die.hero || die.gone, 60, 'the jab');
    return die.hero;
  };
  out.bills = () => Array.from(G.items).filter((it) => it.kind === 'bill').map((it) => it.val);
  // the lead walks over what lies on the floor
  out.collect = () => { for (const it of G.items.slice()) { p.x = it.x; p.y = it.y; p.st = 'free'; p.z = 0; out.step(20); } };
  // a stand-in at the buttons until `done`
  out.play = (bot, done, limit = 4000, each) => { g.In.bot = bot; let n = 0; for (; n < limit && !done(); n++) { g.In.poll(); g.update(); if (each) each(); } g.In.bot = null; return n; };
  return out;
}

test('the chipped die: one Tosser placed by hand on Jersey Avenue, off the route, that holds no wave and takes nothing from the dice around it', () => {
  const g0 = load(), { CHIP, STAGES, FOES, LADDER, LEADS, W, FLOOR_TOP, FLOOR_BOT } = g0;
  assert.deepEqual(Object.keys(CHIP), ['stage', 'x', 'y', 'pips', 'fast', 'slow', 'empty', 'back', 'cool', 'falls', 'returned', 'gone', 'hand'], 'the table is its place, its hits, its two dice, its waits, its two pickups and its hand');
  const st = STAGES[CHIP.stage];
  assert.equal(st.name, 'Jersey Avenue');
  // on the screen the avenue's third wave locks, clear of its edges, and on the screen of no other lock
  assert.deepEqual(Array.from(st.waves, (w) => CHIP.x > w.lock + 6 && CHIP.x < w.lock + W - 6), [false, false, true, false, false]);
  // a Tosser as that wave's own is, by its hits
  assert.equal(CHIP.pips, g0.parseFoes(st.waves[2].foes).find((q) => q.kind === 'tosser').pips);
  // its two dice go either side of a Tosser's, its reach behind its back is longer than a Tosser's wind, and its hand is empty a while
  const plain = Math.abs(thrown('ndg').die.vx);
  assert.ok(CHIP.slow < plain && plain < CHIP.fast && CHIP.back > FOES.tosser.wind && CHIP.empty > 0);
  // what it pays is bills, by their place on the ladder: more than a Tosser's own when it falls, and more again beside that
  assert.ok(CHIP.falls > FOES.tosser.bill && CHIP.returned > CHIP.falls && CHIP.returned < LADDER.length);

  // one of it, on that stage and on no other, the room included
  const g = load({ calm: true }), { G } = g;
  g.startRun('ndg');
  for (let i = 0; i < g.PLACES.length; i++) {
    g.startStage(i);
    assert.equal(G.foes.filter((f) => f.chip).length, i === CHIP.stage ? 1 : 0, `stage ${i + 1}`);
  }
  // at its place, in the road and off the line a lead walks, facing the way the lead comes
  const id = G.nextId;
  g.startStage(CHIP.stage);
  const f = g.chipDie();
  assert.deepEqual([f.kind, f.pips, f.face, f.x, f.y, f.dir, f.st], ['tosser', CHIP.pips, CHIP.pips, CHIP.x, CHIP.y, -1, 'walk']);
  assert.ok(CHIP.y > FLOOR_TOP && CHIP.y < FLOOR_BOT && Math.abs(CHIP.y - G.p.y) >= 6, 'it stands on the line the lead walks');
  // it takes no number from the count the wave's dice take theirs from, and no throw of the stage's dice
  assert.deepEqual([f.id, G.nextId], [-1, id]);
  assert.equal(G.rnd(), g.rng(1000 + CHIP.stage * 77)());

  // so the avenue is what it was until the screen comes to it: the stand-in's walk there, with it and without, step for step
  for (const lead of LEADS) {
    const walk = (withIt) => {
      const a = load(), lines = [];
      a.startRun(lead); a.startStage(CHIP.stage); a.G.mode = 'play';
      if (!withIt) a.G.foes.length = 0;
      a.In.bot = a.botPlayer;
      // a shot is let fly a little way past the screen's edge, so the walk is read to short of that
      for (let n = 0; n < 8000 && a.G.cam < CHIP.x - W - 30; n++) {
        a.In.poll(); a.update();
        const p = a.G.p;
        lines.push([p.x, p.y, p.z, p.hp, p.st, a.G.cam, a.G.wave, a.G.kos, a.G.bills, a.G.nextId, a.G.foes.filter((x) => !x.chip).map((x) => [x.id, x.kind, x.x, x.y, x.st, x.pips].join()).join(';')].join(' '));
      }
      assert.ok(a.G.cam >= CHIP.x - W - 30 && a.G.wave === 2, `${lead} did not reach the third wave's walk`);
      if (withIt) { const c = a.chipDie(); assert.deepEqual([c.x, c.y, c.pips, c.st, a.G.shots.filter((s) => s.chip).length], [CHIP.x, CHIP.y, CHIP.pips, 'walk', 0]); }
      return lines;
    };
    const withIt = walk(true), without = walk(false);
    assert.equal(withIt.length, without.length, `${lead}'s walk to the third wave took other steps`);
    for (let n = 0; n < withIt.length; n++) if (withIt[n] !== without[n]) assert.fail(`${lead}: step ${n + 1} is\n${withIt[n]}\nand without the chipped die\n${without[n]}`);
  }

  // it holds no wave: with it alone on the screen a wave is over, and of the dice in the air its own stay
  {
    const a = byTheChip('ndg', { row: -26 });
    a.G.wave = 2; a.G.locked = true; a.G.queue = [];
    assert.equal(a.g.liveFoes(), 0);
    const die = (chip, hero) => ({ kind: 'die', x: a.G.cam + 128, y: FLOOR_TOP + 2, z: 20, vx: hero ? 3 : -1, dmg: 1, knock: false, hero, life: 100, hit: new Set(), chip });
    a.G.shots.push(die(1, false), die(0, false), die(0, true));
    a.step();
    assert.deepEqual([a.G.locked, a.G.wave], [false, 3]);
    assert.deepEqual(Array.from(a.G.shots, (s) => [s.chip, s.hero]), [[1, false], [0, true]]);
  }
  // it has no place among the few that may swing at once: one more winds while it does, and it winds while one more does
  {
    const a = byTheChip('ndg'), { g: h } = a;
    a.G.maxAtk = 1;
    h.spawnFoe(h.parseFoes('r3')[0], 0);
    const r = a.G.foes.find((x) => !x.chip);
    r.x = a.p.x - FOES.roller.reach + 4; r.y = a.p.y; r.cool = 0; r.side = -1;
    let both = false;
    const swinging = (x) => x.st === 'wind' || x.st === 'strike';
    a.p.inv = 9999;
    a.step(80, () => { a.stand(); if (swinging(r) && swinging(a.f)) both = true; });
    assert.ok(both, 'the chipped die and a Roller did not swing at once');
  }
  // it keeps its place, and a die that walks through it is not moved by it
  {
    const a = byTheChip('ndg', { row: -26 }), { g: h } = a;
    h.spawnFoe(h.parseFoes('r3')[0], 0);
    const r = a.G.foes.find((x) => !x.chip);
    r.x = CHIP.x + 2; r.y = CHIP.y; r.cool = 999;
    const was = [r.x, r.y];
    a.step();
    assert.deepEqual([a.f.x, a.f.y], [CHIP.x, CHIP.y]);
    assert.ok(Math.abs(r.x - was[0]) <= FOES.roller.speed && Math.abs(r.y - was[1]) <= FOES.roller.speed, 'a Roller was pushed off the chipped die');
  }
  // the screen that has it is not a quiet street, and no lead idles beside it
  {
    const a = byTheChip('ndg', { row: -26 });
    assert.equal(a.g.streetQuiet(), false);
    a.f.gone = true;
    assert.equal(a.g.streetQuiet(), true);
  }
  // left behind once the screen has moved on, unpaid; there again when the stage is begun again
  {
    const a = byTheChip('ndg', { row: -26 });
    a.G.cam = CHIP.x + CHIP.gone - 2; a.p.x = a.G.cam + 100;
    a.step();
    assert.ok(a.g.chipDie() === a.f, 'it was left behind with the screen still on it');
    a.G.cam = CHIP.x + CHIP.gone + 1; a.p.x = a.G.cam + 100;
    a.step();
    assert.deepEqual([a.g.chipDie(), a.G.chipPaid, a.G.kos, a.G.items.length], [null, false, 0, 0]);
    a.g.startStage(CHIP.stage);
    assert.ok(a.g.chipDie());
  }
  // the stand-in walks on by: it aims no blow at it and is not thrown at, on its line. With no chamber, that is:
  // its special reaches all round, and one let off beside the die lands on it as on any other
  for (const lead of LEADS) {
    const a = byTheChip(lead, { back: 180, row: -26 });
    let thrownAt = 0;
    a.play(a.g.botPlayer, () => a.G.locked, 3000, () => { a.p.chambers = 0; thrownAt += a.dice().length; });
    assert.ok(a.G.locked && a.G.wave === 3, `${lead}'s stand-in did not walk on to the next wave`);
    assert.deepEqual([a.f.pips, a.f.gone, thrownAt, a.G.chipPaid, a.G.kos], [CHIP.pips, true, 0, false, 0], `${lead}'s stand-in and the chipped die`);
  }

  // the Lua carries the same die from the same table
  const lua = read('handheld/game.lua');
  for (const piece of ['local CHIP = D.CHIP', 'chipPaid = false,', 'local function chipDie()', 'if i == CHIP.stage and not G.chipPaid then spawnChip() end', 'id = -1, kind = \'tosser\', chip = true', 'local function chipStands(f, d)',
    'if not f.boss and not f.chip and (f.st == \'wind\' or f.st == \'strike\')', 'if not f.gone and not f.boss and not f.chip and not f.crate and f.st ~= \'ko\'', 'return s.hero or (s.chip or 0) > 0', 'if c and c.x > G.cam - CHIP.gone and c.x < G.cam + W + CHIP.gone then return false end',
    'if hittable(f) and not f.chip and not f.crate and not (f.x < G.cam + 4']) assert.ok(lua.includes(piece), `handheld/game.lua has no ${piece}`);
  const baked = built.find(([name]) => name === 'baked.lua')[1].toString('utf8');
  assert.ok(/\n  CHIP = \{/.test(baked) && baked.includes(`fast = ${CHIP.fast},`) && baked.includes(`slow = ${CHIP.slow},`), 'the handheld file does not carry the chipped die');
});

test('the chipped die throws two: one fast die, an empty hand, a reach behind its back, and a slower one', () => {
  const g0 = load(), { CHIP, FOES, HEROES, LEADS } = g0, d = FOES.tosser;

  // at a lead on its row, a throw away: the lead steps off the row once it winds, and the two dice go by
  {
    const a = byTheChip('ndg'), { f, p, G } = a;
    a.until(() => f.st === 'wind', 4, 'its wind');
    a.stand(100, -26);
    const seen = [], dice = [];
    for (let n = 0; n < 400 && f.st !== 'walk'; n++) {
      const k = `${f.st} ${f.shot}`;
      if (seen.length && seen[seen.length - 1][0] === k) seen[seen.length - 1][1]++; else seen.push([k, 1]);
      hold(a.g, {});
      for (const s of a.dice()) if (!dice.includes(s)) { dice.push(s); assert.deepEqual([s.x, s.y, s.hero], [f.x + f.dir * 10 + s.vx, f.y, false]); }
    }
    assert.deepEqual(seen, [['wind 0', d.wind], ['strike 0', d.act + CHIP.empty], ['wind 1', CHIP.back], ['strike 1', d.act + d.post]]);
    assert.deepEqual(dice.map((s) => [s.chip, s.vx, s.dmg, s.knock]), [[1, -CHIP.fast, d.dmg, false], [2, -CHIP.slow, d.dmg, false]]);
    // then its wait, counted from there, and a new throw of two at a lead still on its row
    assert.deepEqual([f.st, f.cool, f.shot], ['walk', CHIP.cool, 0]);
    G.shots.length = 0; a.stand();
    assert.equal(a.until(() => f.st === 'wind', 200, 'its next wind'), CHIP.cool);
    // heard as any throw is, and no throw of the stage's dice: nothing of it is chance
    assert.equal(a.heard.filter((name) => name === 'swing').length, 2);
    assert.deepEqual([a.drew, p.hp], [0, p.maxHp]);
  }
  // an ordinary Tosser throws once, as it did, and says its die is neither of the two
  {
    const t = thrown('ndg');
    assert.ok(t.die.chip === 0 && !t.tosser.chip);
    t.until(() => t.tosser.st === 'walk');
    assert.equal(t.g.G.shots.length + (t.die.gone ? 1 : 0), 1);
  }
  // a lead who stands there takes both
  {
    const a = byTheChip('ndg'), { f, p } = a;
    a.until(() => f.st === 'strike' && f.shot === 1, 300, 'its second throw');
    a.until(() => !a.dice().length, 300, 'the second die\'s end');
    assert.equal(p.maxHp - p.hp, 2 * d.dmg);
  }
  // it throws at nobody off its row, too near, too far, or put down; and it faces the lead wherever the lead is
  for (const [back, row] of [[100, 6], [100, -6], [100, -26], [56, 0], [150, 0]]) {
    const a = byTheChip('ndg', { back, row });
    a.p.inv = 0;
    a.step(240, () => a.stand());
    assert.deepEqual([a.f.st, a.G.shots.length, a.f.x, a.f.y], ['walk', 0, CHIP.x, CHIP.y], `a lead ${back} away and ${row} off its row`);
  }
  {
    const a = byTheChip('ndg', { back: -30, row: 8 });
    a.step();
    assert.equal(a.f.dir, 1);
    a.stand(30, 8); a.step();
    assert.equal(a.f.dir, -1);
    a.stand(100, 0); a.p.st = 'down'; a.step(200, () => { a.p.st = 'down'; a.p.t = 0; });
    assert.equal(a.f.st, 'walk', 'it threw at a lead on the floor');
  }

  // a blow that lands on it before the second throw ends the throw there: with the hand empty, and in the reach behind its back
  for (const when of ['strike', 'wind']) {
    const a = byTheChip('ndg'), { f, G } = a;
    a.until(() => f.st === when && f.shot === (when === 'wind' ? 1 : 0) && f.t === 10, 300, `its ${when}`);
    a.stand(100, -26);
    a.g.damageFoe(f, 1, false, 1, false);
    assert.deepEqual([f.st, f.pips], ['hurt', CHIP.pips - 1]);
    a.until(() => f.st === 'walk', 40, 'its feet');
    assert.ok(f.cool >= 24);
    // the blow moved it, and it goes back to its place
    assert.ok(f.x > CHIP.x + 1.5);
    a.until(() => Math.abs(f.x - CHIP.x) <= 1.5 && Math.abs(f.y - CHIP.y) <= 1.5, 200, 'its place');
    // one die was thrown, and the next throw is a whole one, the fast die first
    a.until(() => !a.dice().length, 200, 'the first die\'s end');
    a.stand();
    const next = a.thrown(1);
    assert.deepEqual([next.vx, f.shot, G.shots.filter((s) => s.chip === 2).length], [-CHIP.fast, 0, 0]);
  }

  // how long one fresh press of Hit, by a lead who stands on the die's row, has to send each die back: the fast die
  // asks for the sharper press, the slow one gives the longer, and an ordinary Tosser's is between
  for (const lead of LEADS) {
    const steps = (speed) => {
      const g = load({ calm: true }), { G } = g;
      g.startRun(lead); g.startStage(0); G.mode = 'play'; G.waves = [{ lock: 9999, foes: '' }]; G.wave = 0; G.props = [];
      const p = G.p;
      let good = 0;
      for (let wait = 0; wait < 100; wait++) {
        Object.assign(p, { x: 60, y: 186, z: 0, vx: 0, vy: 0, vz: 0, dir: 1, st: 'free', t: 0, hp: p.maxHp, inv: 0, combo: 0, comboT: 0, landed: false });
        G.stop = 0; G.fx.length = 0;
        const s = { kind: 'die', x: p.x + 110, y: p.y, z: 20, vx: -speed, dmg: d.dmg, knock: false, hero: false, life: 130, hit: new Set(), chip: 0 };
        G.shots = [s];
        for (let n = 0; n < 100 && !s.hero && !s.gone; n++) { if (n === wait) hold(g, {}, 'a'); else hold(g, {}); }
        if (s.hero) good++;
        // the lead is on their feet again before the next
        for (let n = 0; n < 200 && !(p.st === 'free' && p.z === 0 && G.stop === 0); n++) hold(g, {});
      }
      return good;
    };
    const fast = steps(CHIP.fast), plain = steps(Math.abs(thrown(lead).die.vx)), slow = steps(CHIP.slow);
    assert.ok(fast >= HEROES[lead].combo[0].act && fast < plain && plain < slow, `${lead} has ${fast}, ${plain} and ${slow} steps`);
    if (process.env.CHIP_WINDOWS) console.log(lead, fast, plain, slow);
  }

  // the Lua throws the same two
  const lua = read('handheld/game.lua');
  for (const piece of ['local function chipThrew(f, d)', 'if f.t >= d.act + CHIP.empty then f.st = \'wind\'; f.t = 0; f.shot = 1 end', 'elseif f.t >= d.act + d.post then f.st = \'walk\'; f.cool = CHIP.cool; f.shot = 0 end',
    'local second = f.chip and f.shot == 1', 'if f.t >= (second and CHIP.back or d.wind) then', 'f.chip and (second and CHIP.slow or CHIP.fast) or 2.3', "elseif st == 'strike' and f.chip then"]) assert.ok(lua.includes(piece), `handheld/game.lua has no ${piece}`);
});

test('the chipped die pays a test pickup when it falls, and a second when its own second die, punched back, puts it down', () => {
  const g0 = load(), { CHIP, LADDER, LEADS, PUNCHED, FOES } = g0;
  const falls = LADDER[CHIP.falls], more = LADDER[CHIP.returned];

  // put down by blows: one bill in the place of a Tosser's own, once it has come to rest, and the run has had it
  {
    const a = byTheChip('ndg', { row: -26 }), { f, G } = a;
    a.g.damageFoe(f, 1, false, 1, false);
    a.step(20);
    a.g.damageFoe(f, 1, false, 1, false);
    assert.deepEqual([f.st, G.kos, G.chipPaid, a.bills()], ['fall', 1, false, []]);
    a.until(() => f.st === 'ko', 200, 'the floor');
    assert.deepEqual([G.chipPaid, !!f.returned, a.bills()], [true, false, [falls]]);
    assert.ok(a.heard.includes('ko') && a.heard.includes('land'));
    a.collect();
    assert.deepEqual([G.bills, G.items.length], [falls, 0]);
    // the run has had it: it is not there if the stage is begun again, and a new run has it again
    a.g.startStage(CHIP.stage);
    assert.equal(a.g.chipDie(), null);
    a.g.startRun('ndg'); a.g.startStage(CHIP.stage);
    assert.ok(a.g.chipDie() && !G.chipPaid);
  }
  for (const lead of LEADS) {
    // its first die sent back: a hit as any punched die's is, and on its last hit the one bill
    {
      const a = byTheChip(lead), { f, G } = a;
      assert.ok(a.send(a.thrown(1)), `${lead} did not send the first die back`);
      a.until(() => f.st === 'hurt', 100, 'the die home');
      assert.deepEqual([f.pips, G.kos, a.bills()], [CHIP.pips - PUNCHED.pips, 0, []]);
    }
    {
      const a = byTheChip(lead), { f, G } = a;
      f.pips = 1;
      assert.ok(a.send(a.thrown(1)));
      a.until(() => f.st === 'ko', 300, 'the floor');
      assert.deepEqual([G.chipPaid, !!f.returned, a.bills()], [true, false, [falls]], `${lead}, its first die`);
    }
    // its second die sent back with more than one hit left on it: a hit, and it stands
    {
      const a = byTheChip(lead), { f, G } = a;
      a.until(() => f.st === 'wind', 4, 'its wind');
      a.stand(100, -26);
      const two = a.thrown(2);
      a.stand();
      assert.ok(a.send(two), `${lead} did not send the second die back`);
      a.until(() => two.gone, 200, 'the die home');
      assert.deepEqual([f.pips, f.st, !!f.returned, G.chipPaid, a.bills()], [CHIP.pips - PUNCHED.pips, 'hurt', false, false, []]);
    }
    // its second die sent back onto its last hit: both, the second beside the first, and the lead takes the two
    {
      const a = byTheChip(lead), { f, G } = a;
      f.pips = 1;
      a.until(() => f.st === 'wind', 4, 'its wind');
      a.stand(100, -26);
      const two = a.thrown(2);
      a.stand();
      assert.ok(a.send(two));
      a.until(() => f.st === 'ko', 300, 'the floor');
      assert.deepEqual([G.chipPaid, f.returned, G.kos, a.bills()], [true, true, 1, [falls, more]], `${lead}, its second die`);
      const [one, other] = G.items;
      // it fell past the screen's edge, and the two are on the screen and apart: the second on the side it faced, the lead's
      assert.ok(f.x > G.cam + g0.W && one.x === G.cam + g0.W - 12 && other.x === one.x + f.dir * 14 && f.dir === -1 && other.y === one.y + 4, `the two lie at ${one.x} and ${other.x}`);
      a.collect();
      assert.equal(G.bills, falls + more);
    }
  }
  // another Tosser's die sent back onto it is a blow like any other: the one bill
  {
    const a = byTheChip('ndg', { row: -26 }), { f, G } = a;
    f.pips = 1;
    G.shots.push({ kind: 'die', x: f.x - 30, y: f.y, z: 20, vx: PUNCHED.speed, dmg: PUNCHED.pips, knock: false, hero: true, life: PUNCHED.life, hit: new Set(), chip: 0 });
    a.until(() => f.st === 'ko', 200, 'the floor');
    assert.deepEqual([!!f.returned, a.bills()], [false, [falls]]);
  }
  // an ordinary Tosser pays what it paid
  {
    const t = thrown('ndg'), { g } = t;
    g.damageFoe(t.tosser, 9, false, 1, false);
    t.until(() => t.tosser.st === 'ko');
    assert.deepEqual([Array.from(g.G.items).filter((it) => it.kind === 'bill').map((it) => it.val), g.G.chipPaid], [[LADDER[FOES.tosser.bill]], false]);
  }

  // the stand-in that stays for it: with nobody else about it brings the die to one hit with a first die sent back,
  // lets the next first die go by overhead, sends the second back, and takes both
  for (const lead of LEADS) {
    const a = byTheChip(lead, { back: 200, row: -26 }), { f, G, p } = a;
    const sent = [];
    let jumped = false;
    a.play(a.g.botHunter, () => G.chipPaid, 4000, () => {
      for (const s of G.shots) if (s.chip && s.hero && !sent.includes(s)) sent.push(s);
      if (p.z > 0 && a.dice().some((s) => s.chip === 1 && !s.hero)) jumped = true;
    });
    assert.deepEqual([G.chipPaid, f.returned, sent.map((s) => s.chip), jumped, a.bills()], [true, true, [1, 2], true, [falls, more]], `${lead}'s stand-in`);
    assert.equal(G.continues, 0);
    a.play(a.g.botHunter, () => !a.bills().length, 600);
    assert.deepEqual([G.bills, G.kos], [falls + more, 1], `${lead}'s stand-in did not take the two`);
  }

  // the Lua pays the same two, by the same places on the ladder, and keeps the same stand-in
  const lua = read('handheld/game.lua');
  for (const piece of ['local function chipPays(f)', "drop('bill', x, f.y, LADDER[CHIP.falls + 1])", "if f.returned then drop('bill', x + f.dir * 14, f.y + 4, LADDER[CHIP.returned + 1]) end", 'if f.chip then chipPays(f) else',
    'if f.chip and s.chip == 2 and f.pips <= 0 then f.returned = true end', 'G.chipPaid = false', 'function M.botHunter()', 'local x = clamp(f.x, G.cam + 12, G.cam + W - 12)']) assert.ok(lua.includes(piece), `handheld/game.lua has no ${piece}`);
});

test('the chipped die on a whole run: the stand-in that stays for it ends with both pickups, with each lead', () => {
  const g0 = load(), { CHIP } = g0;
  for (const lead of g0.LEADS) {
    const seen = new Set();
    let second = false, returned = false, paidAt = null;
    const run = playThrough(lead, {
      chip: true,
      each(h) {
        const { G } = h;
        if (G.stage !== CHIP.stage) { assert.equal(G.foes.filter((f) => f.chip).length, 0, `${lead}: a chipped die on stage ${G.stage + 1}`); return; }
        const f = G.foes.find((x) => x.chip);
        if (!f) return;
        seen.add(f.st);
        if (f.st === 'wind' && f.shot === 1) second = true;
        if (f.returned) returned = true;
        if (G.chipPaid && paidAt === null) paidAt = [G.wave, G.locked];
      },
    });
    assert.equal(run.mode, 'end', `${lead}, staying for the chipped die, stopped in ${run.mode} on stage ${run.stage + 1}`);
    assert.ok(run.continues <= 3, `${lead} needed ${run.continues} continues`);
    assert.deepEqual([run.chipPaid, second, returned], [true, true, true], `${lead}'s run with the chipped die`);
    // it was fought on an open street, between two waves
    assert.equal(paidAt[1], false, `${lead} put it down in a wave`);
    for (const st of ['walk', 'wind', 'strike', 'hurt', 'fall', 'ko']) assert.ok(seen.has(st), `${lead} never saw it ${st}`);
  }
});

test('the chipped die is known by its look: a bite out of the upper front corner of its head, an empty hand held out, and the second die behind its back, in both drawings', () => {
  const g0 = load(), { CHIP, FOES, W, H, C } = g0, d = FOES.tosser;
  const hex = (data, o) => (data[o + 3] ? '#' + [0, 1, 2].map((i) => data[o + i].toString(16).padStart(2, '0')).join('') : '');
  const poses = ['idle0', 'idle1', 'walk0', 'walk1', 'walk2', 'walk3', 'wind', 'jab1', 'hook', 'hurt', 'crouch', 'lie'];
  const ink = g0.PAL[1].toLowerCase();
  // every frame is the Tosser's own with a bite taken out: where the two differ the chipped one is empty, or is the
  // ink line that follows the new edge, and nothing is added or coloured anew
  let bite = null;
  for (const pose of poses) for (let v = 0; v <= CHIP.pips; v++) {
    const a = g0.sprite('tosser', pose, v), b = g0.sprite('chipped', pose, v), w = a.cv.width, who = `${pose}, ${v}`;
    assert.deepEqual([b.cv.width, b.cv.height, b.ax, b.ay], [w, a.cv.height, a.ax, a.ay], who);
    let gone = 0, box = [w, a.cv.height, -1, -1];
    for (let y = 0; y < a.cv.height; y++) for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4, was = hex(a.cv.data, o), is = hex(b.cv.data, o);
      if (was === is) continue;
      assert.ok(was && (is === '' || is === ink), `${who}: at ${x}, ${y} the Tosser's ${was || 'nothing'} is ${is || 'nothing'}`);
      if (!is) gone++;
      box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)];
    }
    // a bite and not a mark: a piece of the silhouette is gone, wide enough to see at the game's own size, and no wider than a corner
    assert.ok(gone >= 9, `${who}: ${gone} pixels of the silhouette are gone`);
    assert.ok(box[2] - box[0] <= 6 && box[3] - box[1] <= 6, `${who}: the bite is ${box[2] - box[0] + 1} by ${box[3] - box[1] + 1}`);
    if (pose === 'idle0' && v === 0) bite = { box, gone };
    // the face shows its pips as the Tosser's does: the bite is clear of them
    if (v > 0) {
      const a0 = g0.sprite('tosser', pose, 0), b0 = g0.sprite('chipped', pose, 0);
      for (let o = 0; o < a.cv.data.length; o += 4) assert.equal(hex(a.cv.data, o) !== hex(a0.cv.data, o), hex(b.cv.data, o) !== hex(b0.cv.data, o), `${who}: a pip in the bite`);
    }
  }
  // standing, it is the head's upper corner on the side it faces: above the shoulders and in front of the mark it stands on
  const stood = g0.sprite('chipped', 'idle0', 0);
  let top = stood.cv.height;
  for (let y = 0; y < top; y++) for (let x = 0; x < stood.cv.width; x++) if (stood.cv.data[(y * stood.cv.width + x) * 4 + 3]) { top = y; break; }
  assert.ok(bite.box[1] <= top + 1 && bite.box[3] < top + 9, `the bite is at rows ${bite.box[1]} to ${bite.box[3]}, under a head whose top is ${top}`);
  assert.ok(bite.box[0] > stood.ax, 'the bite is not on the side it faces');

  // on the avenue, at the game's own size: the bite shows the street behind it
  const frame = (a) => { const [cv, cx] = a.g.newCanvas(W, H); a.g.render(cx); return cv; };
  const differs = (one, other) => { const at = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4; if (hex(one.data, o) !== hex(other.data, o)) at.push([x, y]); } return at; };
  const boxOf = (at) => at.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [W, H, -1, -1]);
  {
    const a = byTheChip('ndg', { back: 180, row: -26 }), { f, G } = a;
    a.step(2);
    const chipped = frame(a);
    f.chip = false;
    const plain = frame(a);
    f.chip = true;
    const foes = G.foes;
    G.foes = [];
    const street = frame(a);
    G.foes = foes;
    const at = differs(chipped, plain), box = boxOf(at);
    const through = at.filter(([x, y]) => hex(chipped.data, (y * W + x) * 4) === hex(street.data, (y * W + x) * 4)).length;
    for (const [x, y] of at) { const o = (y * W + x) * 4; assert.ok(hex(chipped.data, o) === hex(street.data, o) || hex(chipped.data, o) === ink, `at ${x}, ${y} the chipped die is ${hex(chipped.data, o)}`); }
    assert.ok(through >= 9 && through <= bite.gone, `the street shows through ${through} pixels of a bite of ${bite.gone}`);
    // it faces the lead, so the corner is on the lead's side of it: the sheet's bite, turned round, at the top of its head
    const x = f.x - Math.round(G.cam), s0 = g0.sprite('chipped', 'idle0', 0);
    assert.deepEqual(box, [x - (bite.box[2] - s0.ax) - 1, f.y - (s0.ay - bite.box[1]), x - (bite.box[0] - s0.ax) - 1, f.y - (s0.ay - bite.box[3])], 'the bite on the avenue is not where the sheet has it');
    assert.ok(box[2] < x, 'the bite is behind it');
  }
  // the empty hand: from its first die until it reaches for its second the arm is still out, where another Tosser's has dropped
  {
    const a = byTheChip('ndg', { row: -26 }), { f } = a;
    a.step(2);
    f.st = 'strike'; f.shot = 0; f.t = 1;
    const thrown1 = frame(a);
    f.t = d.act + CHIP.empty - 1;
    const empty = frame(a);
    assert.equal(differs(thrown1, empty).length, 0, 'the arm moved while the hand was empty');
    f.chip = false;
    const plain = frame(a);
    f.chip = true;
    assert.ok(differs(empty, plain).length > 20, 'the empty hand is not held out');
    // after the second die the arm drops as a Tosser's does
    f.shot = 1; f.t = d.act + 6;
    f.st = 'walk'; f.moving = false;
    const stands = frame(a);
    f.st = 'strike';
    assert.equal(differs(frame(a), stands).length, 0, 'the arm stays out after the second die');
  }
  // the reach behind its back: the second die is in its hand there, behind it, and nowhere in its first wind
  {
    const a = byTheChip('ndg', { row: -26 }), { f, G } = a;
    a.step(2);
    f.st = 'wind'; f.t = 5; f.shot = 0;
    const first = frame(a);
    f.shot = 1;
    const second = frame(a);
    const at = differs(first, second), box = boxOf(at), die = g0.prop('die'), x = f.x - Math.round(G.cam);
    assert.ok(at.length >= 12, 'no die is seen in its hand');
    // it faces left, so behind it is to its right
    assert.ok(box[0] > x && box[2] <= x + CHIP.hand[0] + die.cv.width && box[3] <= f.y - CHIP.hand[1] && box[1] >= f.y - CHIP.hand[1] - die.cv.height, `the die in its hand is drawn at ${box}`);
    // and a wind is marked as every die's is, both times
    const red = (cv) => { let n = 0; for (let o = 0; o < cv.data.length; o += 4) if (hex(cv.data, o) === C.r.toLowerCase()) n++; return n; };
    assert.ok(red(first) > 0 && red(first) === red(second));
  }

  // nothing of it is a new colour or a new sound
  const inks = (s) => { const seen = new Set(); for (let o = 0; o < s.cv.data.length; o += 4) seen.add(hex(s.cv.data, o)); return seen; };
  const own = inks(g0.sprite('tosser', 'idle0', CHIP.pips));
  for (const c of inks(g0.sprite('chipped', 'idle0', CHIP.pips))) assert.ok(own.has(c), `the chipped die wears ${c}`);
  assert.ok(!/chip/i.test(read('src/45-sfx.js')), 'src/45-sfx.js has a sound for the chipped die');

  // the Lua draws the same die from the same sheet
  const draw = read('handheld/draw.lua');
  for (const piece of ["sprite(f.chip and 'chipped' or f.kind, foePose(f), f.pips)", "if f.chip and f.st == 'wind' and f.shot == 1 then blit(prop('die'), x - f.dir * D.CHIP.hand[1], y - D.CHIP.hand[2], f.dir) end",
    "return (f.t <= d.act + 5 or (f.chip and f.shot == 0)) and d.strike or 'idle0'"]) assert.ok(draw.includes(piece), `handheld/draw.lua has no ${piece}`);
  const baked = built.find(([name]) => name === 'baked.lua')[1].toString('utf8');
  for (const pose of poses) for (let v = 0; v <= CHIP.pips; v++) assert.ok(baked.includes(`["chipped|${pose}|${v}"] = {`), `the sheet has no chipped ${pose} ${v}`);
});

// A lead stood on Jersey Avenue with nobody else about, the camera where the test wants it.
function onTheAvenue(cam, x) {
  const g = load({ calm: true }), { G } = g;
  g.startRun('ndg'); g.startStage(g.BUS.stage);
  G.mode = 'play'; G.cam = cam; G.p.x = x;
  return g;
}
// What each window of the bus shows in a frame: `empty`, or who is at it, in which drawing, facing which way.
function atTheWindows(g) {
  const { G, BUS } = g, wn = BUS.win, near = g.stageArt(BUS.stage).near;
  const [cv, cx] = g.newCanvas(g.W, g.H);
  g.render(cx);
  const same = (pane, x0) => {
    for (let y = 0; y < wn.h; y++) for (let x = 0; x < wn.w; x++) {
      const o = (y * wn.w + x) * 4, d = ((wn.y + y) * g.W + x0 + x) * 4;
      for (let k = 0; k < 3; k++) if (pane.data[o + k] !== cv.data[d + k]) return false;
    }
    return true;
  };
  const out = [];
  for (let i = 0; i < wn.n; i++) {
    const wx = BUS.x + wn.x + i * wn.step, found = [];
    // the window as the stage has it, and then with each passenger at it in each drawing, each way round
    const pane = (who, look, dir) => {
      const [c, pcx] = g.newCanvas(wn.w, wn.h);
      for (let y = 0; y < wn.h; y++) for (let x = 0; x < wn.w; x++) for (let k = 0; k < 4; k++) c.data[(y * wn.w + x) * 4 + k] = near.data[((wn.y + y) * near.width + wx + x) * 4 + k];
      if (look) g.blit(pcx, g.riderArt(who, look), wn.w >> 1, wn.h - 1, dir);
      return c;
    };
    if (same(pane(), wx - Math.round(G.cam))) found.push('empty');
    for (let who = 0; who < g.RIDERS.seats.length; who++) for (const look of g.RIDER_LOOKS) for (const dir of [1, -1]) {
      if (same(pane(who, look, dir), wx - Math.round(G.cam))) found.push(`${who} ${look} ${dir > 0 ? 'right' : 'left'}`);
    }
    assert.equal(found.length, 1, `window ${i} shows ${found.join(' and ') || 'something that is nobody'}`);
    out.push(found[0]);
  }
  return out;
}

test('the bus\'s passengers watch: a look on Jersey Avenue, and nothing a rule reads', () => {
  const { BUS, RIDERS } = load();
  const wn = BUS.win, last = RIDERS.seats[RIDERS.seats.length - 1];
  // three of them, on the bus as it is painted, and the last has an empty window to lean into
  assert.equal(load().STAGES[BUS.stage].name, 'Jersey Avenue');
  assert.equal(RIDERS.seats.length, 3);
  for (const seat of RIDERS.seats) assert.ok(Number.isInteger(seat) && seat >= 0 && seat < wn.n, `no window ${seat}`);
  assert.equal(new Set(RIDERS.seats).size, 3, 'two at one window');
  assert.ok(last + 1 < wn.n && !RIDERS.seats.includes(last + 1), 'the last passenger has no window to lean into');
  assert.ok(wn.x + (wn.n - 1) * wn.step + wn.w <= BUS.w, 'a window off the end of the bus');

  // the drawings: greys, no larger than a window, a different one for each of the three and for each look
  {
    const g = load(), greys = new Set(g.PAL.slice(1, 6).map((c) => c.toLowerCase())), seen = new Set();
    const hex = (d, o) => '#' + [d[o], d[o + 1], d[o + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
    assert.deepEqual([...g.RIDER_LOOKS], ['ahead', 'turn', 'lean']);
    for (let who = 0; who < 3; who++) for (const look of g.RIDER_LOOKS) {
      const s = g.riderArt(who, look).cv;
      assert.ok(s.width <= wn.w && s.height <= wn.h, `${who} ${look} is ${s.width} by ${s.height}`);
      let filled = 0;
      for (let o = 0; o < s.data.length; o += 4) if (s.data[o + 3]) { filled++; assert.ok(greys.has(hex(s.data, o)), `${who} ${look} wears ${hex(s.data, o)}`); }
      assert.ok(filled > 40, `${who} ${look} is ${filled} pixels`);
      seen.add(Buffer.from(s.data).toString('base64'));
    }
    assert.equal(seen.size, 9, 'two of the nine drawings are one drawing');
    // and every one is on the handheld's sheet
    const baked = built.find(([name]) => name === 'baked.lua')[1].toString('utf8');
    for (let who = 0; who < 3; who++) for (const look of g.RIDER_LOOKS) assert.ok(baked.includes(`["rider|${who}|${look}"] = {`), `rider ${who} ${look} is not on the sheet`);
  }

  // they face the lead: before the bus, under it, and each turns as the lead goes by
  const e = 'empty', centre = (seat) => BUS.x + wn.x + seat * wn.step + (wn.w >> 1);
  const g = onTheAvenue(BUS.x - 10, BUS.x - 40), { G } = g, p = G.p;
  assert.deepEqual(atTheWindows(g), ['0 turn left', e, '1 turn left', e, '2 turn left', e]);
  p.x = centre(RIDERS.seats[1]) + 6;
  assert.deepEqual(atTheWindows(g), ['0 turn right', e, '1 turn right', e, '2 turn left', e]);
  // a heavy blow turns all three to where it landed, for as long as the table says and no longer
  p.x = BUS.x - 40;
  G.blow = { x: BUS.x + BUS.w - 4, ends: G.frames + RIDERS.held };
  assert.deepEqual(atTheWindows(g), ['0 turn right', e, '1 turn right', e, '2 turn right', e]);
  G.frames += RIDERS.held - 1;
  assert.deepEqual(atTheWindows(g), ['0 turn right', e, '1 turn right', e, '2 turn right', e]);
  G.frames += 1;
  assert.deepEqual(atTheWindows(g), ['0 turn left', e, '1 turn left', e, '2 turn left', e]);
  // at the far end of the bus they still face the lead; a step past it, two sit back and the last is at the next window along
  G.blow = null;
  p.x = BUS.x + BUS.w;
  assert.deepEqual(atTheWindows(g), ['0 turn right', e, '1 turn right', e, '2 turn right', e]);
  p.x = BUS.x + BUS.w + 1;
  assert.deepEqual(atTheWindows(g), ['0 ahead right', e, '1 ahead right', e, e, '2 lean right']);
  // a heavy blow behind the lead turns the two back to it, and the last one looks from where they are
  G.blow = { x: centre(RIDERS.seats[0]) + 20, ends: G.frames + 1 };
  assert.deepEqual(atTheWindows(g), ['0 turn right', e, '1 turn left', e, e, '2 lean left']);
  // and the lead come back along the bus is faced again by all three, each at their own window
  G.blow = null;
  p.x = BUS.x + 4;
  assert.deepEqual(atTheWindows(g), ['0 turn left', e, '1 turn left', e, '2 turn left', e]);

  // what they add to a frame is inside the bus's windows, wherever the lead is; on every other stage it is nothing
  const frame = (h) => { const [cv, cx] = h.newCanvas(h.W, h.H); h.render(cx); return cv.data; };
  const without = (h) => { const kept = h.RIDERS.seats.splice(0); const d = frame(h); h.RIDERS.seats.push(...kept); return d; };
  for (const x of [BUS.x - 40, BUS.x + 60, BUS.x + BUS.w + 30]) for (const blow of [null, { x: BUS.x + 70, ends: 1e9 }]) {
    p.x = x; G.blow = blow;
    const a = frame(g), b = without(g);
    let n = 0;
    for (let o = 0; o < a.length; o += 4) {
      if (a[o] === b[o] && a[o + 1] === b[o + 1] && a[o + 2] === b[o + 2]) continue;
      const sx = (o / 4) % g.W + Math.round(G.cam) - BUS.x - wn.x, sy = Math.floor(o / 4 / g.W) - wn.y;
      assert.ok(sy >= 0 && sy < wn.h && sx >= 0 && sx % wn.step < wn.w && sx < wn.n * wn.step, `a passenger is drawn outside a window, at ${sx}, ${sy}`);
      n++;
    }
    assert.ok(n > 150, `the passengers are ${n} pixels of the frame`);
  }
  for (let i = 0; i < g.STAGES.length; i++) {
    if (i === BUS.stage) continue;
    g.startStage(i); G.mode = 'play'; G.cam = Math.min(BUS.x - 10, g.STAGES[i].len - g.W); G.p.x = G.cam + 100;
    G.blow = { x: BUS.x, ends: 1e9 };
    assert.ok(Buffer.from(frame(g)).equals(Buffer.from(without(g))), `stage ${i + 1} draws a passenger`);
  }

  // the mark is left by a blow that knocks and by no other, where it landed, and a new stage opens without one
  {
    const h = running({ calm: true }), H = h.G, q = H.p;
    assert.equal(H.blow, null);
    const die = () => ({ id: 900, kind: 'roller', pips: 6, x: q.x + 18, y: q.y, z: 0, vx: 0, vz: 0, dir: -1, st: 'hurt', t: -400, cool: 999, side: 1, oy: 0, walkT: 0, flash: 0, stitched: 0, gone: false, hitP: false });
    const alone = (f) => { H.foes.length = 0; H.foes.push(f); H.queue.length = 0; };
    // one jab lands and knocks nobody over
    let f = die();
    alone(f); press(h, 'a');
    for (let n = 0; n < 12; n++) { alone(f); h.In.poll(); h.update(); }
    assert.ok(f.pips < 6 && f.st !== 'fall', 'the jab did not land as a light blow');
    assert.equal(H.blow, null, 'a light blow is looked at');
    // the Slam does
    for (let n = 0; n < 40; n++) { h.In.poll(); h.update(); }
    f = die(); f.st = 'walk'; f.cool = 999;
    alone(f); press(h, 's');
    let at = null;
    for (let n = 0; n < 30 && !H.blow; n++) { alone(f); at = f.x; h.In.poll(); h.update(); }
    assert.ok(H.blow && f.st === 'fall', 'the Slam knocked nobody over');
    assert.deepEqual({ ...H.blow }, { x: at, ends: H.frames + h.RIDERS.held }, 'the mark is not where the blow landed, for as long as the table says');
    h.startStage(1);
    assert.equal(H.blow, null, 'a new stage opens with a blow still looked at');
  }

  // no rule reads the mark or knows who is on the bus, in either language, and the mark throws no dice
  const rules = read('src/50-game.js'), lua = read('handheld/game.lua');
  for (const [name, text] of [['src/50-game.js', rules], ['handheld/game.lua', lua]]) {
    assert.ok(text.includes('G.blow') && !/G\.blow(?!\s*=[^=])/.test(text), `${name} reads the mark`);
    assert.ok(!/\bBUS\b|riderArt|RIDERS\.seats|rider\|/.test(text), `${name} knows who is on the bus`);
    assert.ok(/RIDERS\.held/.test(text) && !/noted\([^)]*(rnd|rint|pickOf)/.test(text), `${name}: the mark is no longer a place and a length of time`);
  }
  assert.ok(rules.includes('if (knock) noted(f.x);') && lua.includes('if knock then noted(f.x) end'), 'a blow that knocks no longer leaves its mark in both languages');
  // both drawings put them over the stage and under everything else
  assert.ok(read('src/55-draw.js').includes('cx.drawImage(art.near, -cam, 0);\n  drawRiders(cx, cam);'), 'the web game no longer draws the passengers over the stage');
  assert.ok(read('handheld/draw.lua').includes('lg.draw(art.near, -cam, 0)\n  drawRiders(cam)') && read('handheld/draw.lua').includes("quads['rider|' .. (i - 1) .. '|' .. look]"), 'the handheld no longer draws the passengers over the stage');
});

test('a poster over the same poster: a look on Jersey Avenue, moved on by a blow that knocks and read by no rule', () => {
  const first = load(), { POSTER, STAGES, W, WALL_Y, FLOOR_TOP } = first;
  // the look's numbers, in one table
  assert.deepEqual(JSON.parse(JSON.stringify(POSTER)), { stage: 2, x: 176, y: 96, off: [3, 2], reach: 80, rest: 30, down: 3, drop: 49 });
  // one poster in the game, on Jersey Avenue's brick, and the first fight's screen holds both sheets whole in every state
  const hung = STAGES.flatMap((st, i) => (st.painted || []).filter(([n]) => n === 'poster').map(([, x, y]) => [i, x, y]));
  assert.deepEqual(JSON.parse(JSON.stringify(hung)), [[POSTER.stage, POSTER.x, POSTER.y]]);
  assert.equal(STAGES[POSTER.stage].name, 'Jersey Avenue');
  const lock = STAGES[POSTER.stage].waves[0].lock, face = first.SCENERY.poster(), old = face.g.toCanvas();
  assert.ok(POSTER.x - face.ax >= lock && POSTER.x - face.ax + old.width <= lock + W, 'the old sheet is off the first fight\'s screen');

  // the top sheet: four held states, in the greys, each a different drawing, each on the handheld's sheet
  const greys = new Set(first.PAL.slice(1, 7).map((c) => c.toLowerCase()));
  const hex = (d, o) => '#' + [d[o], d[o + 1], d[o + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
  const baked = built.find(([name]) => name === 'baked.lua')[1].toString('utf8');
  const seen = new Set(), rows = [];
  for (let n = 0; n <= POSTER.down; n++) {
    const s = first.sheetArt(n), cv = s.cv, left = POSTER.x + POSTER.off[0] - s.ax, top = POSTER.y + POSTER.off[1] - s.ay;
    let filled = 0, y0 = 1e9, y1 = -1, x0 = 1e9, x1 = -1;
    for (let o = 0; o < cv.data.length; o += 4) {
      if (!cv.data[o + 3]) continue;
      assert.ok(greys.has(hex(cv.data, o)), `state ${n} wears ${hex(cv.data, o)}`);
      const x = (o / 4) % cv.width, y = Math.floor(o / 4 / cv.width);
      filled++; y0 = Math.min(y0, y); y1 = Math.max(y1, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x);
    }
    assert.ok(filled > 30, `state ${n} is ${filled} pixels`);
    assert.ok(left + x0 >= lock && left + x1 < lock + W, `state ${n} is off the first fight's screen`);
    rows.push([top + y0, top + y1]);
    seen.add(Buffer.from(cv.data).toString('base64'));
    assert.ok(baked.includes(`["sheet|${n}"] = {`), `state ${n} is not on the handheld's sheet`);
  }
  assert.equal(seen.size, POSTER.down + 1, 'two of the states are one drawing');
  // on the wall until it is down, and then on the pavement behind the walk line and nowhere else
  for (let n = 0; n < POSTER.down; n++) assert.ok(rows[n][1] < WALL_Y, `state ${n} reaches the pavement`);
  assert.ok(rows[POSTER.down][0] >= WALL_Y && rows[POSTER.down][1] < FLOOR_TOP, `down, the sheet lies from ${rows[POSTER.down]}`);
  // flat, it is the same drawing as the sheet under it, pixel for pixel, with an edge of ink round it
  {
    const cv = first.sheetArt(0).cv, dx = first.sheetArt(0).ax - face.ax;
    let same = 0, more = 0;
    for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) {
      const o = (y * cv.width + x) * 4, ux = x - dx, on = ux >= 0 && ux < old.width && y < old.height && old.data[(y * old.width + ux) * 4 + 3];
      if (on) { assert.equal(hex(cv.data, o), hex(old.data, (y * old.width + ux) * 4), 'the top sheet is another drawing'); same++; }
      else if (cv.data[o + 3]) { assert.equal(hex(cv.data, o), '#000000', 'the top sheet has more than an edge of ink to it'); more++; }
    }
    assert.ok(same > 100 && more > 10);
  }

  // drawn over the stage, from the count alone: each state's frame is the stage's frame with that drawing on it
  const g = load({ calm: true }), { G } = g;
  g.startRun('ndg'); g.startStage(POSTER.stage);
  G.mode = 'play'; G.cam = lock; G.p.x = lock + 190;
  const frame = (then) => { const [cv, cx] = g.newCanvas(g.W, g.H); g.render(cx); if (then) then(cx); return cv.data; };
  const bare = () => { const at = g.POSTER.stage; g.POSTER.stage = -1; const d = frame(); g.POSTER.stage = at; return d; };
  const bareFrame = bare();
  let covers = 1e9;
  for (let n = 0; n <= POSTER.down; n++) {
    G.peel = n;
    const sheet = g.sheetArt(n);
    const a = frame(), b = frame((cx) => { g.POSTER.stage = -1; g.render(cx); g.POSTER.stage = POSTER.stage; g.blit(cx, sheet, POSTER.x + POSTER.off[0] - lock, POSTER.y + POSTER.off[1]); });
    assert.ok(Buffer.from(a).equals(Buffer.from(b)), `state ${n} is not drawn where the table hangs it`);
    assert.ok(!Buffer.from(a).equals(Buffer.from(bareFrame)), `state ${n} draws nothing`);
    // how much of the old sheet it covers: most of it flat, never more as it comes away, and none of it once it is down
    let over = 0;
    const dx = POSTER.off[0] - sheet.ax + face.ax, dy = POSTER.off[1] - sheet.ay + face.ay;
    for (let y = 0; y < old.height; y++) for (let x = 0; x < old.width; x++) {
      const sx = x - dx, sy = y - dy;
      if (old.data[(y * old.width + x) * 4 + 3] && sx >= 0 && sy >= 0 && sx < sheet.cv.width && sy < sheet.cv.height && sheet.cv.data[(sy * sheet.cv.width + sx) * 4 + 3]) over++;
    }
    assert.ok(over <= covers, `state ${n} covers ${over} pixels of the old sheet, after ${covers}`);
    if (n === 0) assert.ok(over > 60 && over < 110, `flat, the top sheet covers ${over} pixels of the old one: all of it, or too little to be over it`);
    covers = over;
  }
  assert.equal(covers, 0, 'down, the top sheet still covers the old one');
  // and on every other stage the count draws nothing
  for (let i = 0; i < g.STAGES.length; i++) {
    if (i === POSTER.stage) continue;
    g.startStage(i); G.mode = 'play'; G.cam = Math.min(lock, g.STAGES[i].len - g.W); G.p.x = G.cam + 190;
    G.peel = 0; const flat = frame();
    G.peel = 2;
    assert.ok(Buffer.from(frame()).equals(Buffer.from(flat)), `stage ${i + 1} draws the poster`);
  }

  // the count: a blow that knocks within reach moves it one on, once a blow, and three bring it down
  {
    const h = running({ calm: true }), H = h.G, q = H.p;
    const die = (x, i) => ({ id: 900 + i, kind: 'roller', pips: 6, x, y: q.y, z: 0, vx: 0, vz: 0, dir: -1, st: 'walk', t: -400, cool: 999, side: 1, oy: 0, walkT: 0, flash: 0, stitched: 0, gone: false, hitP: false });
    // Never Die Guy's Slam, from where the lead stands, with a die stood at each of these places
    const slam = (from, xs) => {
      for (let n = 0; n < 70; n++) { H.foes.length = 0; H.queue.length = 0; h.In.poll(); h.update(); }
      q.x = from; q.chambers = 3; q.hp = q.maxHp; H.blow = null;
      const dice = xs.map(die);
      h.In.press('s');
      for (let n = 0; n < 30 && !H.blow; n++) { H.foes.length = 0; H.foes.push(...dice); H.queue.length = 0; dice.forEach((f, i) => { f.x = xs[i]; }); q.x = from; h.In.poll(); h.update(); }
      assert.ok(H.blow && dice.every((f) => f.st === 'fall'), 'the Slam knocked nobody over');
    };
    const near = POSTER.x + 10;
    h.startStage(POSTER.stage); H.mode = 'play';
    assert.deepEqual([H.peel, H.peelRest], [0, 0]);
    // a jab lands and moves nothing
    {
      q.x = near;
      const f = die(near + 18, 0); f.st = 'hurt';
      H.foes.length = 0; H.foes.push(f); press(h, 'a');
      for (let n = 0; n < 12; n++) { H.foes.length = 0; H.foes.push(f); H.queue.length = 0; h.In.poll(); h.update(); }
      assert.ok(f.pips < 6 && H.blow === null && H.peel === 0, 'a light blow moved the poster');
    }
    // a Slam that knocks two over is one blow: one state on, and a rest before the next can count
    slam(near, [near + 18, near - 18]);
    assert.equal(H.peel, 1, 'one blow moved the sheet more or less than a state');
    assert.equal(H.peelRest, H.frames + POSTER.rest);
    // a blow that lands inside the rest moves nothing; the next one after it does
    H.peelRest = H.frames + 10000;
    slam(near, [near + 18]);
    assert.equal(H.peel, 1, 'a blow inside the rest moved the sheet');
    H.peelRest = 0;
    // out of reach on either side moves nothing, and the edge of the reach does
    slam(POSTER.x + POSTER.reach - 29, [POSTER.x + POSTER.reach + 1]);
    assert.equal(H.peel, 1, 'a blow out of reach moved the sheet');
    slam(POSTER.x - POSTER.reach + 29, [POSTER.x - POSTER.reach - 1]);
    assert.equal(H.peel, 1, 'a blow out of reach moved the sheet');
    slam(POSTER.x + POSTER.reach - 30, [POSTER.x + POSTER.reach]);
    assert.equal(H.peel, 2);
    H.peelRest = 0;
    slam(POSTER.x - POSTER.reach + 30, [POSTER.x - POSTER.reach]);
    assert.equal(H.peel, 3, 'the third did not bring it down');
    // down is where it stays
    H.peelRest = 0;
    slam(near, [near + 18]);
    assert.equal(H.peel, POSTER.down);
    // a blow on another stage moves nothing there, and a stage opens with the sheet flat
    h.startStage(1); H.mode = 'play';
    assert.deepEqual([H.peel, H.peelRest], [0, 0], 'a new stage opens with the sheet off the wall');
    slam(near, [near + 18]);
    assert.equal(H.peel, 0, 'a blow on the stairs moved the avenue\'s poster');
    H.peel = 2;
    h.startRun('sug');
    assert.equal(H.peel, 0, 'a new run opens with the sheet off the wall');
  }

  // no rule of the fight reads the count, in either language: it is set where a stage opens and moved in `noted`, which throws no dice
  const rules = read('src/50-game.js'), lua = read('handheld/game.lua');
  for (const [name, text, body] of [['src/50-game.js', rules, /function noted\(x\) \{\n([\s\S]*?)\n\}\n/], ['handheld/game.lua', lua, /local function noted\(x\)\n([\s\S]*?)\nend\n/]]) {
    const inside = body.exec(text);
    assert.ok(inside && /peel/.test(inside[1]) && !/rnd|rint|pickOf/.test(inside[1]), `${name}: the count is not moved where a blow is noted, or it throws the dice`);
    const rest = text.replace(inside[0], '').split('\n').filter((line) => /peel/.test(line) && !/^\s*(\/\/|--)/.test(line));
    assert.equal(rest.length, 2, `${name} reads the count in ${rest.length - 2} more places than where it is declared and where a stage opens`);
    for (const line of rest) assert.ok(/peel(:| =) 0[,;] ?(G\.)?peelRest(:| =) 0/.test(line), `${name} reads the count: ${line.trim()}`);
    assert.ok(!/sheetArt|sheet\||POSTER\.(off|drop|y)\b/.test(text), `${name} knows how the poster is drawn`);
  }
  // both drawings put it over the stage and under everybody on it
  assert.ok(read('src/55-draw.js').includes('drawRiders(cx, cam);\n  drawPoster(cx, cam);'), 'the web game no longer draws the poster over the stage');
  assert.ok(read('handheld/draw.lua').includes('drawRiders(cam)\n  drawPoster(cam)') && read('handheld/draw.lua').includes("quads['sheet|' .. G.peel]"), 'the handheld no longer draws the poster over the stage');
});

// ---- the taker -------------------------------------------------------------------
// A lead on the taker's stage as its wave opens: the screen locked, the dollar laid, nobody else on the stage,
// and of the wave's dice the taker alone still to come. `heard` is every sound asked for since.
function byTheTaker(lead = 'ndg') {
  const g = load({ calm: true }), { G, STAGES } = g;
  const out = { g, G, heard: [] };
  const play = g.Sfx.play;
  g.Sfx.play = (name) => { out.heard.push(name); play.call(g.Sfx, name); };
  out.stage = STAGES.findIndex((st) => st.waves.some((w) => (w.foes || '').includes('$')));
  out.wave = STAGES[out.stage].waves.findIndex((w) => (w.foes || '').includes('$'));
  g.startRun(lead); g.startStage(out.stage);
  G.mode = 'play'; G.props = []; G.foes.length = 0; G.wave = out.wave; G.cam = G.waves[out.wave].lock;
  const p = out.p = G.p;
  out.stand = (x, y, dir = 1) => { p.x = x; p.y = y; p.z = 0; p.vx = p.vy = p.vz = 0; p.dir = dir; p.st = 'free'; p.t = 0; p.atk = null; p.combo = 0; p.comboT = 0; p.dashT = 0; };
  out.stand(G.cam + 41, 190);
  hold(g, {});
  G.queue = G.queue.filter((q) => q.taker);
  out.step = (n = 1, each) => { for (let i = 0; i < n; i++) { hold(g, {}); if (each) each(); } };
  out.until = (done, limit = 900, what = 'that', each) => { for (let n = 0; n < limit; n++) { if (done()) return n; hold(g, {}); if (each) each(); } assert.fail(`it never came to ${what}`); };
  // the taker, once it is in: the same die whatever it has become since
  out.in = () => { out.until(() => G.foes.length, 200, 'the taker coming in'); out.f = G.foes[0]; return out.f; };
  out.floor = () => Array.from(G.items).filter((it) => !it.gone).map((it) => [it.kind, it.val]);
  out.lay = (kind, x, y, val = 0) => { const it = { kind, x, y, z: 0, vz: 0, val, t: 14, gone: false }; G.items.push(it); return it; };
  // the lead stood in the taker's way, facing it, and one jab
  out.jab = () => {
    const f = out.f;
    out.stand(f.x + f.dir * 20, f.y, -f.dir);
    hold(g, {}, 'a');
    out.until(() => p.st !== 'atk', 60, 'the end of the jab');
  };
  return out;
}

test('the taker: one Roller of one wave on Jersey Avenue, marked where the waves are written, and a dollar laid for it as its wave opens', () => {
  const g0 = load(), { TAKER, STAGES, PLACES, FOES, HEROES, LEADS, LADDER, W } = g0;
  assert.deepEqual(Object.keys(TAKER), ['bill', 'near', 'run', 'off', 'arm'], 'the table is the bill laid for it, how near it takes one, its pace with one, where it is gone, and its arm');
  // one in the whole game, the room included: a Roller of Jersey Avenue's first wave
  const marked = [];
  PLACES.forEach((st, i) => st.waves.forEach((w, k) => { for (const tok of (w.foes || '').split(' ')) if (tok.includes('$')) marked.push([st.name, k, tok]); }));
  assert.deepEqual(marked, [['Jersey Avenue', 0, 'r3$']]);
  assert.ok(PLACES[STAGES.findIndex((st) => st.name === 'Jersey Avenue')] === STAGES.find((st) => st.name === 'Jersey Avenue'));
  // the mark is read with the die's letter, its pips and its side, and a die without it is no taker
  assert.deepEqual(Array.from(g0.parseFoes('r3$ r3< s2$< t3'), (q) => [q.kind, q.pips, q.left, q.taker]), [['roller', 3, false, true], ['roller', 3, true, false], ['snake', 2, true, true], ['tosser', 3, false, false]]);
  // a single dollar; with it under its arm it is quicker than a Roller and slower than the slowest lead
  assert.equal(LADDER[TAKER.bill], 1);
  assert.ok(TAKER.run > FOES.roller.speed && TAKER.run < Math.min(...LEADS.map((l) => HEROES[l].speed)));

  for (const lead of LEADS) {
    const a = byTheTaker(lead), { G, p } = a;
    // the wave is locked, and one bill lies on the floor: a dollar, on the lead's row, halfway to the edge the die comes in by
    assert.deepEqual([G.locked, G.wave, G.queue.length], [true, a.wave, 1]);
    const it = G.items[0];
    assert.deepEqual([G.items.length, it.kind, it.val, it.x, it.y, it.z], [1, 'bill', 1, Math.round((p.x + G.cam + W) / 2), p.y, 0], lead);
    assert.ok(it.x > p.x + 13 && it.x < G.cam + W - 12, 'the dollar is not between the lead and the edge');
    // it comes in as a Roller with its mark and nothing under its arm
    const f = a.in();
    assert.deepEqual([f.kind, f.pips, f.taker, f.holds, f.x > it.x], ['roller', 3, true, 0, true]);
  }

  // laying the dollar throws no dice: the step that opens the wave draws as many with the mark as without it
  const draws = (mark) => {
    const g = load({ calm: true }), { G } = g;
    const st = g.STAGES.findIndex((s) => s.name === 'Jersey Avenue');
    if (!mark) g.STAGES[st].waves[0].foes = g.STAGES[st].waves[0].foes.replace('$', '');
    g.startRun('ndg'); g.startStage(st); G.mode = 'play'; G.foes.length = 0; G.cam = G.waves[0].lock;
    let n = 0;
    const rnd = G.rnd;
    G.rnd = () => { n++; return rnd(); };
    hold(g, {});
    assert.deepEqual([G.locked, G.items.length], [true, mark ? 1 : 0]);
    return n;
  };
  assert.equal(draws(true), draws(false));

  // the Lua carries the same die from the same table
  const lua = read('handheld/game.lua');
  for (const piece of ['local TAKER = D.TAKER', "taker = tok:find('$', 1, true) ~= nil", 'f.taker = q.taker and true or false; f.holds = 0', 'local function layBill(q)', 'val = LADDER[TAKER.bill + 1], t = 14',
    'local function letFall(f)', 'if f.taker then f.taker = false; letFall(f) end', 'local function takerWalks(f, d)', 'if not (f.taker and takerWalks(f, d)) then', 'if G.queue[n].taker then layBill(G.queue[n]) end']) assert.ok(lua.includes(piece), `handheld/game.lua has no ${piece}`);
  const baked = built.find(([name]) => name === 'baked.lua')[1].toString('utf8');
  assert.ok(/\n  TAKER = \{/.test(baked) && baked.includes(`run = ${TAKER.run},`) && baked.includes('foes = "r3$ r3< r3 s2 s2<"'), 'the handheld file does not carry the taker');
});

test('the taker walks to the nearest bill and not to the lead, folds it under its arm, and leaves by the nearer edge: no knockout, and its wave ends', () => {
  const { TAKER, FOES, LEADS, W } = load();
  for (const lead of LEADS) {
    // the lead stands in a Roller's reach of the dollar, and a heal and a shell lie nearer the die than the dollar does
    const a = byTheTaker(lead), { G, p } = a, bill = G.items[0];
    a.stand(bill.x - FOES.roller.reach + 2, bill.y + 8);
    const full = p.hp;
    a.lay('chicken', bill.x + 30, bill.y); a.lay('shell', bill.x + 50, bill.y - 4);
    const f = a.in();
    const states = new Set();
    a.until(() => f.holds, 900, 'the bill under its arm', () => states.add(f.st));
    // it took the bill and nothing else, and never raised a hand on the way
    assert.deepEqual([f.holds, f.taker, a.floor(), [...states]], [1, true, [['chicken', 0], ['shell', 0]], ['walk']], lead);
    assert.ok(Math.abs(f.x - bill.x) <= TAKER.near[0] && Math.abs(f.y - bill.y) <= TAKER.near[1], 'it took the bill from too far off');
    assert.deepEqual(a.heard.filter((name) => name !== 'go'), ['select']);
    // then the nearer edge, along its row, at its own pace, and gone past it
    const way = f.x < G.cam + W / 2 ? -1 : 1, row = f.y;
    let x = f.x;
    a.until(() => f.gone, 600, 'the edge', () => {
      if (f.gone) return;
      assert.ok(Math.abs((f.x - x) * way - TAKER.run) < 1e-9 && f.y === row && f.st === 'walk' && f.dir === way, `${lead}: with the bill it went ${f.x - x} along and to row ${f.y}`);
      x = f.x;
    });
    assert.ok(way > 0 ? f.x > G.cam + W + TAKER.off : f.x < G.cam - TAKER.off, 'it was gone while still on the screen');
    a.step(2);
    // nobody put it out: no knockout, nothing in hand, the lead untouched, and the wave is over without it
    assert.deepEqual([G.kos, G.bills, p.hp, G.foes.length, G.locked, G.wave, a.floor()], [0, 0, full, 0, false, a.wave + 1, [['chicken', 0], ['shell', 0]]], lead);
    assert.ok(!a.heard.includes('ko') && !a.heard.includes('bill'));
  }

  // the nearest of two: a five laid nearer the die goes first, and the dollar stays for whoever comes
  {
    const a = byTheTaker(), { G } = a, bill = G.items[0];
    a.lay('bill', bill.x + 60, bill.y - 10, 5);
    const f = a.in();
    a.until(() => f.holds, 900, 'the bill under its arm');
    assert.deepEqual([f.holds, a.floor()], [5, [['bill', 1]]]);
    // it carries one at a time, past the other
    a.until(() => f.gone, 600, 'the edge');
    assert.deepEqual([a.floor(), G.kos], [[['bill', 1]], 0]);
  }
  // one still in the air is nobody's yet
  {
    const a = byTheTaker(), { G } = a;
    G.items.length = 0;
    const f = a.in();
    const it = a.lay('bill', f.x - 2, f.y, 5);
    it.z = 6; it.vz = 2.6; it.t = 0;
    a.step();
    assert.equal(f.holds, 0);
    a.until(() => f.holds, 200, 'the bill landing');
    assert.equal(it.z, 0);
  }
  // with no bill on the floor it is a Roller, and comes for the lead; a bill that falls later has its eye again
  {
    const a = byTheTaker(), { G, p } = a;
    G.items.length = 0;
    const f = a.in();
    p.inv = 1e9;
    a.until(() => f.st === 'wind', 900, 'its swing at the lead');
    assert.deepEqual([f.taker, f.holds], [true, 0]);
    a.until(() => f.st === 'walk', 200, 'the end of its swing');
    const it = a.lay('bill', f.x + 40, f.y, 2);
    a.until(() => f.holds, 400, 'the bill under its arm', () => assert.equal(f.st, 'walk'));
    assert.deepEqual([f.holds, it.gone], [2, true]);
  }
  // the lead who walks to the dollar first has it, as any bill
  {
    const a = byTheTaker(), { G, p } = a, bill = G.items[0];
    a.stand(bill.x, bill.y);
    a.step();
    assert.deepEqual([G.bills, a.floor()], [1, []]);
  }
});

test('a hit that lands makes the taker drop the bill where it stands, at the bill\'s own value, and from then on it is a Roller like any other', () => {
  const { TAKER, FOES, LADDER, LEADS } = load();
  for (const lead of LEADS) {
    const a = byTheTaker(lead), { G, p } = a, bill = G.items[0];
    // a five nearer the die, so the value is the bill's and not the table's
    a.lay('bill', bill.x + 40, bill.y, 5);
    const f = a.in();
    a.until(() => f.holds, 900, 'the bill under its arm');
    a.step(8);
    const pips = f.pips;
    // the lead in its way, and a jab: where the die stood on the step the blow landed
    a.stand(f.x + f.dir * 20, f.y, -f.dir);
    hold(a.g, {}, 'a');
    let at = [f.x, f.y];
    a.until(() => !f.taker, 60, 'the jab landing', () => { if (f.taker) at = [f.x, f.y]; });
    assert.ok(f.pips < pips && f.pips > 0, `${lead}'s jab took ${pips - f.pips} of its ${pips}`);
    assert.deepEqual([f.taker, f.holds, a.floor()], [false, 0, [['bill', 1], ['bill', 5]]], lead);
    const fell = Array.from(G.items).find((it) => it.val === 5);
    assert.ok(Math.abs(fell.x - at[0]) <= TAKER.run + 1e-9 && fell.y === at[1], `the bill fell at ${fell.x}, ${fell.y} and the die stood at ${at}`);
    // the five lies there, and the die has no more eyes for it: it comes for the lead, who stands well off both bills
    p.inv = 1e9;
    a.until(() => fell.z === 0 && f.st === 'walk', 200, 'the bill on the floor and the die on its feet');
    a.stand(G.cam + 30, 200);
    a.until(() => f.st === 'wind', 900, 'its swing at the lead', () => a.stand(G.cam + 30, 200));
    assert.deepEqual([f.holds, a.floor()], [0, [['bill', 1], ['bill', 5]]], lead);
    // put down, it is a knockout and pays a Roller's own bill
    p.inv = 0;
    a.g.damageFoe(f, 9, true, 1);
    a.until(() => f.st === 'ko', 200, 'the floor');
    assert.deepEqual([G.kos, a.floor().map(([, val]) => val).sort()], [1, [1, 5, LADDER[FOES.roller.bill]].sort()]);
  }

  // a blow before it has a bill ends its interest all the same
  {
    const a = byTheTaker(), { G, p } = a;
    const f = a.in();
    a.jab();
    assert.deepEqual([f.taker, f.holds], [false, 0]);
    p.inv = 1e9;
    a.step(700, () => a.stand(G.cam + 30, 200));
    assert.deepEqual([f.holds, a.floor(), G.kos], [0, [['bill', 1]], 0]);
  }
  // put down in one blow with the bill under its arm: what it carried and its own are both on the floor
  {
    const a = byTheTaker(), { G } = a;
    const f = a.in();
    a.until(() => f.holds, 900, 'the bill under its arm');
    a.g.damageFoe(f, 9, true, 1);
    assert.deepEqual([f.holds, f.taker, a.floor()], [0, false, [['bill', 1]]]);
    a.until(() => f.st === 'ko', 200, 'the floor');
    assert.deepEqual([G.kos, a.floor()], [1, [['bill', 1], ['bill', LADDER[FOES.roller.bill]]]]);
    a.until(() => !G.locked, 300, 'the end of its wave');
  }
});

test('the taker on a whole run: one, on Jersey Avenue, and the stand-in ends the game with each lead', () => {
  const g0 = load();
  const avenue = g0.STAGES.findIndex((st) => st.name === 'Jersey Avenue');
  for (const lead of g0.LEADS) {
    let most = 0;
    const run = playThrough(lead, {
      each(h) {
        const { G } = h;
        const takers = G.foes.filter((f) => f.taker || f.holds);
        if (takers.length) assert.deepEqual([G.stage, G.wave], [avenue, 0], `${lead}: a taker on stage ${G.stage + 1}, wave ${G.wave + 1}`);
        most = Math.max(most, takers.length);
      },
    });
    assert.equal(run.mode, 'end', `${lead} stopped in ${run.mode} on stage ${run.stage + 1}`);
    assert.ok(run.continues <= 3, `${lead} needed ${run.continues} continues`);
    assert.equal(most, 1, `${lead} saw ${most} takers at once`);
  }
});

test('the taker carries the bill under its arm: the bill\'s own drawing, behind its mark, in both drawings', () => {
  const g0 = load(), { TAKER, W, H } = g0;
  const hex = (data, o) => (data[o + 3] ? '#' + [0, 1, 2].map((i) => data[o + i].toString(16).padStart(2, '0')).join('') : '');
  const frame = (a) => { const [cv, cx] = a.g.newCanvas(W, H); a.g.render(cx); return cv; };
  const a = byTheTaker(), { G } = a;
  const f = a.in();
  a.until(() => f.holds, 900, 'the bill under its arm');
  a.step(6);
  const withIt = frame(a);
  const held = f.holds;
  f.holds = 0;
  const without = frame(a);
  f.holds = held;
  // what differs is the bill and nothing more: its colours, in a box no larger than its drawing, at the arm
  const bill = g0.prop('bill'), inks = new Set();
  for (let o = 0; o < bill.cv.data.length; o += 4) if (bill.cv.data[o + 3]) inks.add(hex(bill.cv.data, o));
  let box = [W, H, -1, -1], n = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 4;
    if (hex(withIt.data, o) === hex(without.data, o)) continue;
    assert.ok(inks.has(hex(withIt.data, o)), `at ${x}, ${y} the die with a bill is ${hex(withIt.data, o)}`);
    box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)]; n++;
  }
  assert.ok(n >= 12, `the bill shows in ${n} pixels`);
  assert.ok(box[2] - box[0] < bill.cv.width && box[3] - box[1] < bill.cv.height, 'more than a bill was drawn');
  const x = f.x - Math.round(G.cam);
  assert.ok(box[1] >= f.y - TAKER.arm[1] - bill.ay && box[3] <= f.y - TAKER.arm[1] + bill.cv.height - bill.ay, `the bill is at rows ${box[1]} to ${box[3]}, and the die stands on ${f.y}`);
  assert.ok(Math.abs((box[0] + box[2]) / 2 - (x - f.dir * TAKER.arm[0])) <= bill.cv.width / 2 + 1, 'the bill is not at its arm');
  assert.ok(read('src/55-draw.js').includes("if (f.holds) blit(cx, prop('bill'), x - f.dir * TAKER.arm[0], y - TAKER.arm[1], f.dir);"), 'the web game no longer draws the bill under its arm');
  assert.ok(read('handheld/draw.lua').includes("if (f.holds or 0) > 0 then blit(prop('bill'), x - f.dir * D.TAKER.arm[1], y - D.TAKER.arm[2], f.dir) end"), 'the handheld no longer draws the bill under its arm');
});

// ---- the die under a crate ---------------------------------------------------------
// A lead in the stairwell's hall with the first wave over and nothing else on the floor, a little short of
// the crate with a die under it and off its row. `heard` is every sound asked for since.
function byTheCrate(lead = 'ndg') {
  const g = load({ calm: true }), { G, CRATE } = g;
  const out = { g, G, heard: [] };
  const play = g.Sfx.play;
  g.Sfx.play = (name) => { out.heard.push(name); play.call(g.Sfx, name); };
  g.startRun(lead); g.startStage(CRATE.stage);
  G.mode = 'play'; G.props = []; G.wave = 1; G.cam = CRATE.x - 150; G.lift = null;
  const p = out.p = G.p, f = out.f = g.crateDie();
  out.stand = (x, y, dir = 1) => { p.x = x; p.y = y; p.z = 0; p.vx = p.vy = p.vz = 0; p.dir = dir; p.st = 'free'; p.t = 0; p.atk = null; p.combo = 0; p.comboT = 0; p.dashT = 0; };
  out.stand(CRATE.x - 16, CRATE.y + 14);
  out.step = (n = 1, each) => { for (let i = 0; i < n; i++) { hold(g, {}); if (each) each(); } };
  out.until = (done, limit = 900, what = 'that', each) => { for (let n = 0; n < limit; n++) { if (done()) return n; hold(g, {}); if (each) each(); } assert.fail(`it never came to ${what}`); };
  // the way held for so many steps
  out.walk = (way, n, each) => { for (let i = 0; i < n; i++) { hold(g, { [way]: true }); if (each) each(); } };
  // the lead walked past it, as far on as `far`, and left facing on
  out.pass = (far = 50) => { while (p.x < f.x + far) hold(g, { right: true }); };
  // the lead stood beside it, facing it, and one jab landed or missed
  out.jab = () => { out.stand(f.x - 20, f.y, 1); hold(g, {}, 'a'); out.until(() => p.st !== 'atk', 60, 'the end of the jab'); };
  out.words = () => Array.from(G.fx).filter((o) => o.kind === 'word').map((o) => o.str);
  return out;
}

test('the die under a crate: one, in the stairwell\'s hall, clear of the three breakables, in no wave and of no number', () => {
  const g0 = load(), { CRATE, STAGES, PLACES, FOES, LIFT, W, FLOOR_TOP, FLOOR_BOT } = g0;
  assert.deepEqual(Object.keys(CRATE), ['stage', 'x', 'y', 'pips', 'past', 'near', 'stood', 'cool'], 'the table is its place, its hits, when it first gets up, how near it comes, and its two waits');
  const st = STAGES[CRATE.stage];
  assert.equal(st.name, 'The stairwell');
  // on the floor, well clear of the stage's three breakables, past the lift's line and the hall's bills
  assert.ok(CRATE.y > FLOOR_TOP + 8 && CRATE.y < FLOOR_BOT - 8);
  assert.equal(st.props.length, 3);
  for (const [kind, x, y] of st.props) assert.ok(Math.abs(x - CRATE.x) > 100, `it lies ${Math.abs(x - CRATE.x)} from the ${kind}`);
  assert.ok(CRATE.x > LIFT.line + 24);
  // off the first wave's screen, and off the widest screen a lead who takes the lift ever has
  assert.ok(CRATE.x - 12 > st.waves[0].lock + W && CRATE.x - 12 > LIFT.x - 112 + W, 'it can be seen from the first wave or from the lift');
  // and on the walk to the second wave's lock, with room behind the lead for it to be seen following
  assert.ok(st.waves[1].lock + 112 - CRATE.x > 100);

  // one of it, on that stage and on no other, the room included
  const g = load({ calm: true }), { G } = g;
  g.startRun('ndg');
  for (let i = 0; i < PLACES.length; i++) {
    g.startStage(i);
    assert.equal(G.foes.filter((f) => f.crate).length, i === CRATE.stage ? 1 : 0, `stage ${i + 1}`);
  }
  // a Roller under it, at its place, flat and asleep
  const id = G.nextId;
  g.startStage(CRATE.stage);
  const f = g.crateDie();
  assert.deepEqual([f.kind, f.pips, f.face, f.x, f.y, f.st, f.crate, f.woke, f.up], ['roller', CRATE.pips, CRATE.pips, CRATE.x, CRATE.y, 'walk', true, false, false]);
  // it takes no number from the count, and no throw of the stage's dice; its own is a multiple of three, so both
  // languages read the same place from it once it is a Roller that waits its turn
  assert.deepEqual([f.id < 0, f.id % 3 === 0, G.nextId], [true, true, id]);
  assert.equal(G.rnd(), g.rng(1000 + CRATE.stage * 77)());

  // it holds no wave: with it alone a locked wave is over, and it is still a crate
  {
    const a = byTheCrate();
    a.G.locked = true; a.G.queue = [];
    assert.equal(a.g.liveFoes(), 0);
    a.step();
    assert.deepEqual([a.G.locked, a.G.wave, a.f.crate], [false, 2, true]);
  }
  // the stage clears with it unbroken, and up on its feet at that
  {
    const a = byTheCrate();
    a.pass();
    a.G.wave = a.G.waves.length;
    a.step();
    assert.deepEqual([a.G.mode, a.f.crate, a.f.up, a.g.crateDie() === a.f], ['clear', true, true, true]);
  }
  // the street with it on the screen is a quiet one
  {
    const a = byTheCrate();
    a.step();
    assert.equal(a.g.streetQuiet(), true);
  }
  // a die that walks through it is not moved by it, and it is not moved either
  {
    const a = byTheCrate(), { g: h } = a;
    h.spawnFoe(h.parseFoes('r3')[0], 0);
    const r = a.G.foes.find((x) => !x.crate);
    r.x = CRATE.x + 2; r.y = CRATE.y; r.cool = 999;
    const was = [r.x, r.y];
    a.step();
    assert.deepEqual([a.f.x, a.f.y], [CRATE.x, CRATE.y]);
    assert.ok(Math.abs(r.x - was[0]) <= FOES.roller.speed + 1e-9 && Math.abs(r.y - was[1]) <= FOES.roller.speed + 1e-9, 'a Roller was pushed off the crate');
  }
  // off the screen it is not there to be hit: a blow that reaches past the edge leaves it be
  {
    const a = byTheCrate();
    a.G.cam = CRATE.x - W - 13; a.p.x = a.G.cam + 100;
    assert.equal(a.g.hittable(a.f), false);
    a.G.cam = CRATE.x - W - 11;
    assert.equal(a.g.hittable(a.f), true);
    a.G.cam = CRATE.x + 13;
    assert.equal(a.g.hittable(a.f), false);
  }
  // the stand-in walks on by: it aims no blow at it, and reaches the next wave with the crate whole behind it
  for (const lead of g0.LEADS) {
    const a = byTheCrate(lead), { g: h } = a;
    h.In.bot = h.botPlayer;
    let up = false;
    for (let n = 0; n < 3000 && !a.G.locked; n++) { a.p.chambers = 0; h.In.poll(); h.update(); if (a.f.up) up = true; }
    h.In.bot = null;
    assert.deepEqual([a.G.locked, a.G.wave, a.f.crate, up], [true, 1, true, true], `${lead}'s stand-in and the crate`);
  }

  // the Lua carries the same die from the same table
  const lua = read('handheld/game.lua');
  for (const piece of ['local CRATE = D.CRATE', 'local function spawnCrate()', "id = -3, kind = 'roller', crate = true, woke = false, up = false", 'if i == CRATE.stage then spawnCrate() end', 'local function breakCrate(f)', 'local function crateWalks(f, d)',
    'if f.crate then breakCrate(f); return end', "elseif st == 'walk' and f.crate then", "elseif st == 'stand' then", 'if not f.gone and not f.boss and not f.chip and not f.crate and f.st ~= \'ko\'', 'and not a.crate and not b.crate',
    'if not o.boss and not o.crate and hittable(o) then o.pips = 0', 'if not f.boss and not f.crate and hittable(f) and abs(f.x - p.x) < 70', 'if hittable(f) and not f.chip and not f.crate and not (f.x < G.cam + 4',
    'if f.crate and (f.x < G.cam - 12 or f.x > G.cam + W + 12) then return false end']) assert.ok(lua.includes(piece), `handheld/game.lua has no ${piece}`);
  const js = read('src/50-game.js');
  for (const piece of ['if (!o.boss && !o.crate && hittable(o)) { o.pips = 0;', 'if (!f.boss && !f.crate && hittable(f) && Math.abs(f.x - p.x) < 70)', 'if (f.crate && (f.x < G.cam - 12 || f.x > G.cam + W + 12)) return false;']) assert.ok(js.includes(piece), `src/50-game.js has no ${piece}`);
  const baked = built.find(([name]) => name === 'baked.lua')[1].toString('utf8');
  assert.ok(/\n  CRATE = \{/.test(baked) && baked.includes(`stood = ${CRATE.stood},`) && baked.includes(`near = ${CRATE.near},`), 'the handheld file does not carry the crate');
});

test('the die under a crate is a crate until the lead has passed it, walks after a lead who faces away, and drops flat when the lead turns round', () => {
  const { CRATE, FOES, LEADS } = load();
  for (const lead of LEADS) {
    const a = byTheCrate(lead), { G, p, f } = a, full = p.hp;
    const flat = (what) => assert.deepEqual([f.crate, f.up, f.moving, f.st], [true, false, false, 'walk'], `${lead}: ${what}`);
    // short of it: a crate, whether the lead looks at it or away
    a.step(40, () => flat('before the lead came by'));
    a.stand(p.x, p.y, -1);
    a.step(40, () => flat('with the lead short of it and facing away'));
    assert.deepEqual([f.x, f.y, f.woke], [CRATE.x, CRATE.y, false]);
    // the lead walks past: not up until the lead is `past` it, and then up and after the lead
    a.stand(p.x, p.y, 1);
    while (p.x < CRATE.x + 100) a.walk('right', 1, () => { if (p.x <= CRATE.x + CRATE.past) flat('before the lead was past it'); });
    assert.deepEqual([f.woke, f.up, f.moving], [true, true, true], lead);
    assert.ok(f.x > CRATE.x && p.x - f.x > CRATE.near, `${lead} did not leave it behind`);
    // a Roller's pace, toward the lead and onto the lead's row, and no nearer than `near`
    let x = f.x, y = f.y;
    a.until(() => !f.moving, 2000, 'the lead\'s back', () => {
      assert.ok(Math.abs(f.x - x) <= FOES.roller.speed + 1e-9 && f.x >= x && Math.abs(f.y - y) <= FOES.roller.speed, `${lead}: it went ${f.x - x} and ${f.y - y} in a step`);
      assert.equal(f.st, 'walk');
      x = f.x; y = f.y;
    });
    assert.ok(p.x - f.x <= CRATE.near && p.x - f.x > CRATE.near - FOES.roller.speed && Math.abs(f.y - p.y) <= 1.5, `${lead}: it stopped ${p.x - f.x} behind and ${f.y - p.y} off the row`);
    // there it stands, up and still, and never raises a hand
    a.step(300, () => assert.deepEqual([f.up, f.moving, f.st, f.x, f.y], [true, false, 'walk', x, y]));
    // the lead turns round: flat, and the feet are gone, for as long as the lead looks
    a.walk('left', 1);
    assert.equal(p.dir, -1);
    const at = [f.x, f.y];
    a.step(120, () => { flat('with the lead facing it'); assert.deepEqual([f.x, f.y], at); });
    // and away again: up
    a.walk('right', 1);
    assert.deepEqual([p.dir, f.up], [1, true]);
    // a wave locked: flat, though the lead faces away, until the wave is over
    G.locked = true; G.queue = a.g.parseFoes('r3'); G.spawnT = 1e9;
    a.walk('right', 30, () => flat('in a lock'));
    G.queue = [];
    a.step();
    assert.equal(G.locked, false);
    a.step();
    assert.deepEqual([f.up, f.moving], [true, true]);
    // none of it made a sound, cost the lead anything, or was a knockout
    assert.deepEqual([a.heard.filter((name) => name !== 'go'), p.hp, G.kos, G.items.length], [[], full, 0, 0], lead);
  }
});

test('the first blow that lands breaks the crate, with the breakables\' sound and word, and leaves a Roller with its pips, a Roller like any other', () => {
  const g0 = load(), { CRATE, FOES, LADDER, LEADS, C } = g0;
  for (const lead of LEADS) {
    const a = byTheCrate(lead), { G, p, f } = a;
    a.pass();
    a.until(() => !f.moving, 600, 'the lead\'s back');
    a.jab();
    // the crate's blow: the breakables' crack and word in white, no hit, nothing dropped, nobody put out, and every pip kept
    assert.deepEqual([f.crate, f.up, f.pips, f.st, G.kos, G.items.length], [false, false, CRATE.pips, 'stand', 0, 0], lead);
    assert.deepEqual(a.heard.filter((name) => name !== 'swing'), ['crack']);
    const said = Array.from(G.fx).filter((o) => o.kind === 'word');
    assert.deepEqual(said.map((o) => [o.str, o.col]), [['KRAK', C.w]]);
    assert.equal(a.g.crateDie(), null);
    // it stands there, facing the lead, for `stood` steps, and can be hit while it does
    assert.equal(f.dir, -1);
    const at = [f.x, f.y];
    let stood = 0;
    a.stand(G.cam + 30, 200);
    a.until(() => f.st !== 'stand', 200, 'the end of its standing', () => { if (f.st === 'stand') { stood++; assert.deepEqual([f.x, f.y, f.moving], [...at, false]); } });
    assert.ok(stood >= CRATE.stood - 12 && stood < CRATE.stood, `${lead}: it stood ${stood} more steps`);
    // then it is a Roller: it holds a wave, comes for the lead, and swings
    assert.deepEqual([f.st, a.g.liveFoes(), a.g.hittable(f)], ['walk', 1, true]);
    G.locked = true; G.queue = [];
    p.inv = 1e9;
    a.until(() => f.st === 'wind', 900, 'its swing at the lead', () => a.stand(G.cam + 30, 200));
    assert.equal(G.locked, true, 'the wave ended with the Roller on its feet');
    // a second blow costs it a pip as it costs any Roller, and the last one is a knockout that pays a Roller's bill
    a.until(() => f.st === 'walk', 200, 'the end of its swing');
    a.jab();
    assert.ok(f.pips < CRATE.pips && a.heard.includes('hit'), `${lead}'s second blow`);
    a.g.damageFoe(f, 9, true, 1);
    a.until(() => f.st === 'ko', 200, 'the floor');
    assert.deepEqual([G.kos, Array.from(G.items, (it) => [it.kind, it.val])], [1, [['bill', LADDER[FOES.roller.bill]]]], lead);
    a.until(() => !G.locked, 300, 'the end of the wave');
  }
  // any blow is the crate's: one that knocks breaks it and no more, and it is not thrown
  {
    const a = byTheCrate(), { f } = a;
    a.g.damageFoe(f, 3, true, 1, true);
    assert.deepEqual([f.crate, f.pips, f.st, f.z, a.G.kos], [false, CRATE.pips, 'stand', 0, 0]);
  }
  // flat or up, asleep or awake: the first blow breaks it
  {
    const a = byTheCrate(), { f } = a;
    a.jab();
    assert.deepEqual([f.crate, f.woke, f.pips], [false, false, CRATE.pips]);
  }
});

test('the die under a crate on a whole run: the stand-in that walks the hall has it follow, the one that rides never sees it, and both end the game', () => {
  const g0 = load(), { CRATE } = g0;
  for (const lead of g0.LEADS) for (const lift of [false, true]) {
    let up = false, woke = false, locked = false;
    const run = playThrough(lead, {
      lift,
      each(h) {
        const { G } = h;
        const f = G.foes.find((x) => x.crate);
        // a lock that was there a step ago: the step a wave locks on, the die has already had its turn
        const was = locked;
        locked = G.locked;
        if (!f) return;
        assert.equal(G.stage, CRATE.stage, `${lead}: a crate with a die under it on stage ${G.stage + 1}`);
        if (f.up) { up = true; assert.ok(!(was && G.locked), `${lead}: it was up in a lock`); }
        if (f.woke) woke = true;
      },
    });
    assert.equal(run.mode, 'end', `${lead}${lift ? ', riding,' : ''} stopped in ${run.mode} on stage ${run.stage + 1}`);
    assert.ok(run.continues <= 3, `${lead} needed ${run.continues} continues`);
    assert.deepEqual([woke, up], [!lift, !lift], `${lead}${lift ? ', riding' : ''}`);
  }
});

test('the crate on its feet: the crate\'s own drawing, lifted, over a Roller\'s two boots, at a step\'s two places, in both drawings', () => {
  const g0 = load(), { CRATE, CRATE_UP, W, H } = g0;
  const hex = (data, o) => (data[o + 3] ? '#' + [0, 1, 2].map((i) => data[o + i].toString(16).padStart(2, '0')).join('') : '');
  const flat = g0.prop('crate'), fw = flat.cv.width, fh = flat.cv.height;
  const roller = g0.sprite('roller', 'idle0', 0);
  const boots = new Set();
  for (let o = 0; o < roller.cv.data.length; o += 4) if (roller.cv.data[o + 3]) boots.add(hex(roller.cv.data, o));
  const feet = [];
  for (const step of [0, 1]) {
    const s = g0.crateArt(step), cv = s.cv;
    // the crate's own box, a few rows taller for the feet, on the same mark
    assert.deepEqual([cv.width, cv.height, s.ax, s.ay], [fw, fh + CRATE_UP, flat.ax, flat.ay + CRATE_UP], `step ${step}`);
    assert.ok(CRATE_UP >= 2 && CRATE_UP <= 4);
    // above the crate's last line it is the crate, line for line
    for (let y = 0; y < fh - 2; y++) for (let x = 0; x < fw; x++) assert.equal(hex(cv.data, (y * fw + x) * 4), hex(flat.cv.data, (y * fw + x) * 4), `step ${step}: at ${x}, ${y} it is not the crate`);
    // under it, two boots in a Roller's own colours and nothing else
    const runs = [];
    const row = fh;
    for (let x = 0; x < fw; x++) {
      const on = hex(cv.data, (row * fw + x) * 4) !== '' && hex(cv.data, (row * fw + x) * 4) !== g0.PAL[1].toLowerCase();
      if (on && (!runs.length || runs[runs.length - 1][1] !== x - 1)) runs.push([x, x]); else if (on) runs[runs.length - 1][1] = x;
    }
    assert.equal(runs.length, 2, `step ${step} has ${runs.length} boots`);
    for (let y = fh - 1; y < cv.height; y++) for (let x = 0; x < fw; x++) { const c = hex(cv.data, (y * fw + x) * 4); assert.ok(c === '' || boots.has(c) || y < fh, `step ${step}: at ${x}, ${y} is ${c}`); }
    feet.push(runs);
  }
  // the two places of a step: together, and apart, inside the crate's width
  assert.ok(feet[1][0][0] < feet[0][0][0] && feet[1][1][1] > feet[0][1][1] && feet[1][0][0] >= 2 && feet[1][1][1] <= fw - 4, `the boots stand at ${JSON.stringify(feet)}`);

  // on the stage, flat, it is the breakable crate pixel for pixel: the same drawing and the same shadow
  const frame = (a) => { const [cv, cx] = a.g.newCanvas(W, H); a.g.render(cx); return cv; };
  const same = (one, other) => { for (let o = 0; o < one.data.length; o += 4) if (hex(one.data, o) !== hex(other.data, o)) return false; return true; };
  const a = byTheCrate(), { G, f } = a;
  a.step(2);
  const asDie = frame(a);
  const foes = G.foes;
  G.foes = []; G.props = [{ kind: 'crate', x: f.x, y: f.y, hp: 2, flash: 0, gone: false, drop: 'bill' }];
  const asProp = frame(a);
  G.foes = foes; G.props = [];
  assert.ok(same(asDie, asProp), 'flat on the floor it is not the crate');
  // up, it differs from that only about the crate: lifted, with the boots under it; and its two steps are two drawings
  a.pass();
  a.until(() => f.up && f.moving && ((f.walkT >> 3) & 1) === 0, 200, 'a step with the boots together');
  const together = frame(a);
  f.up = false;
  const down = frame(a);
  f.up = true;
  let box = [W, H, -1, -1];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (hex(together.data, (y * W + x) * 4) !== hex(down.data, (y * W + x) * 4)) box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)];
  const fx = Math.round(f.x) - Math.round(G.cam);
  assert.ok(box[2] >= 0 && box[0] >= fx - flat.ax - 1 && box[2] <= fx - flat.ax + fw && box[1] >= Math.round(f.y) - flat.ay - CRATE_UP - 1 && box[3] <= Math.round(f.y), `up, it differs from the crate over ${box}`);
  a.until(() => f.moving && ((f.walkT >> 3) & 1) === 1, 200, 'a step with the boots apart');
  const apart = frame(a);
  assert.ok(!same(together, apart));
  // both drawings: the web game's line, the handheld's, and the two drawings on the handheld's sheet
  assert.ok(read('src/55-draw.js').includes("if (f.crate) { blit(cx, f.up ? crateArt(f.moving ? (f.walkT >> 3) & 1 : 0) : prop('crate'), x, y, 1, f.flash > 0); continue; }"), 'the web game no longer draws the crate with a die under it');
  assert.ok(read('handheld/draw.lua').includes("blit(f.up and quads['crate|' .. (f.moving and bit(f.walkT, 3) or 0)] or prop('crate'), x, y, 1, f.flash > 0)"), 'the handheld no longer draws the crate with a die under it');
  const baked = built.find(([name]) => name === 'baked.lua')[1].toString('utf8');
  for (const n of [0, 1]) assert.ok(baked.includes(`["crate|${n}"] = {`), `the sheet has no crate on its feet, ${n}`);
});

// ---- the wind on the bridge -----------------------------------------------------------
// A lead on the waterfront bridge with the first wave over and nothing on the floor, the screen inside the
// stretch the wind crosses and short of the next lock. `heard` is every sound asked for since.
function onTheBridge(lead = 'ndg', opt = { calm: true }) {
  const g = load(opt), { G } = g;
  const out = { g, G, heard: [] };
  const play = g.Sfx.play;
  g.Sfx.play = (name) => { out.heard.push(name); play.call(g.Sfx, name); };
  const stage = out.stage = g.PLACES.findIndex((st) => st.wind), span = out.span = g.PLACES[stage].wind;
  g.startRun(lead); g.startStage(stage);
  G.mode = 'play'; G.props = []; G.items = []; G.wave = 1; G.cam = span[0] + 4;
  const p = out.p = G.p;
  out.stand = (x, y, dir = 1) => { p.x = x; p.y = y; p.z = 0; p.vx = p.vy = p.vz = 0; p.dir = dir; p.st = 'free'; p.t = 0; p.atk = null; p.combo = 0; p.comboT = 0; p.dashT = 0; };
  out.stand(G.cam + 100, 200);
  // a thing lying on the floor there, or with `up`, dropped there and still in the air
  out.lay = (kind, x, y, val = kind === 'bill' ? 1 : 0, up = false) => { const it = { kind, x, y, z: up ? 6 : 0, vz: up ? 2.6 : 0, val, t: up ? 0 : 14, gone: false }; G.items.push(it); return it; };
  // the next gust on the next step, and no other until asked for
  out.gust = () => { G.windAt = G.t + 1; };
  out.never = () => { G.windAt = 1e9; };
  out.step = (n = 1, each) => { for (let i = 0; i < n; i++) { hold(g, {}); if (each) each(i); } };
  out.until = (done, limit = 900, what = 'that', each) => { for (let n = 0; n < limit; n++) { if (done()) return n; hold(g, {}); if (each) each(); } assert.fail(`it never came to ${what}`); };
  return out;
}

test('the wind: one stretch of the bridge, named where its stage is written, on the game\'s clock and of no number from the dice', () => {
  const g = load(), { WIND, PLACES, STAGES, W, FLOOR_TOP, FLOOR_BOT } = g;
  // one stage has a stretch, and it is the bridge
  const windy = PLACES.filter((st) => st.wind);
  assert.equal(windy.length, 1);
  const st = windy[0], [x0, x1] = Array.from(st.wind);
  assert.equal(st.name, 'The waterfront bridge');
  assert.ok(STAGES.includes(st), 'the practice room has no wind');
  assert.match(read('src/40-stages.js'), /name: 'The waterfront bridge'[^\n]*\n[^\n]*\n\s+wind: \[\d+, \d+\],/, 'the stretch is not written where its stage is');
  // a stretch and not the bridge: wider than a screen and well short of the stage, between the second tower and the third
  assert.ok(x0 > 0 && x1 > x0 + W && x1 - x0 < st.len / 3, `the stretch is ${x0} to ${x1} of ${st.len}`);
  assert.deepEqual([x0, x1], [448 + 28, 768 - 10], 'the stretch is not the deck between the second tower and the third');
  // the round of 4-5-6 is fought in it: most of that wave's screen is in the stretch
  const round = st.waves.find((w) => w.round);
  assert.ok(round.lock >= x0 && round.lock + W * 0.75 <= x1, `the round locks at ${round.lock}`);
  // the stage's own breakables are not in the wind's way: what they drop there is a heal, and a heal does not move
  for (const [, x, , drop] of st.props) assert.ok(x < x0 || x > x1 || drop !== 'bill', `the crate at ${x} drops a bill into the wind`);
  // one table, whole numbers of steps, and its numbers hang together: the scrap is still on the deck when the bills
  // start, a bill is at the rail before the next gust, and a gust does not come before a lead has seen the bridge
  for (const k of ['first', 'every', 'beat']) assert.ok(Number.isInteger(WIND[k]) && WIND[k] > 0, k);
  assert.ok(WIND.scrap > 0 && WIND.slide > 0 && WIND.short >= 0 && WIND.short < 8);
  assert.ok((WIND.near - WIND.far) / WIND.scrap > WIND.beat, 'the scrap is gone before the bills start');
  assert.ok(WIND.near >= FLOOR_BOT && WIND.far < FLOOR_TOP, 'the scrap does not cross the whole deck');
  assert.ok(WIND.beat >= 15 && WIND.beat <= 60, `a beat of ${WIND.beat} steps`);
  assert.ok(WIND.every > WIND.beat + (FLOOR_BOT - FLOOR_TOP) / WIND.slide + 60, 'the gusts run into one another');
  assert.equal(g.windRail(), FLOOR_TOP + WIND.short);
  // the rule reads the clock and never the dice, in both languages
  const js = read('src/50-game.js'), lua = read('handheld/game.lua');
  const body = js.slice(js.indexOf('function updWind()'), js.indexOf('// ---- the leads'));
  const luaBody = lua.slice(lua.indexOf('local function updWind()'), lua.indexOf('local function updItems()'));
  for (const [name, text] of [['the web game', body], ['the handheld', luaBody]]) {
    assert.ok(text.length > 400, `${name} has no step of the wind`);
    assert.ok(text.includes('G.t >= G.windAt'), `${name}: the gust is not on the clock`);
    assert.ok(!/G\.rnd|rint\(|rnd\(|random/.test(text), `${name}: the wind throws the dice`);
    assert.ok(!/Sfx/.test(text), `${name}: the wind has a sound`);
  }
  // the handheld carries the table and the stretch, baked from the web game's
  assert.ok(lua.includes('local WIND = D.WIND'));
  const baked = built.find(([name]) => name === 'baked.lua')[1].toString('utf8');
  assert.match(baked, new RegExp(`wind = \\{\\s*${x0},\\s*${x1},?\\s*\\}`), 'the handheld has no stretch');
  for (const k of Object.keys(WIND)) assert.match(baked, new RegExp(`WIND = \\{[^}]*\\b${k} = ${String(WIND[k]).replace('.', '\\.')}\\b`), `the handheld's table has no ${k}`);
});

test('a gust: the scrap first, a beat later every bill lying in the stretch slides to the rail\'s edge of the floor and stays, and nothing else moves', () => {
  for (const lead of ['ndg', 'sug', 'keith']) {
    const a = onTheBridge(lead), { g, G, p, span } = a, { WIND, FLOOR_TOP, FLOOR_BOT, W } = g;
    const rail = g.windRail();
    a.never();
    const inIt = [a.lay('bill', 600, 200, 1), a.lay('bill', span[0], 160, 2), a.lay('bill', span[1], FLOOR_BOT, 5), a.lay('bill', 650, FLOOR_TOP + 4, 10)];
    const atRail = a.lay('bill', 630, rail, 1);
    const out = [a.lay('bill', span[0] - 1, 190), a.lay('bill', span[1] + 1, 190)];
    const others = [a.lay('chicken', 620, 204), a.lay('shell', 640, 180)];
    const late = a.lay('bill', 700, 200, 1, true);
    // a breakable, and a die that stands where it is
    G.props.push({ kind: 'crate', x: 560, y: 180, hp: 2, drop: 'chicken', flash: 0, gone: false });
    g.spawnFoe(g.parseFoes('r3')[0], 0);
    const die = G.foes[G.foes.length - 1];
    die.x = 690; die.y = 170; die.st = 'stand'; die.t = -1e6; die.oy = 0;
    const was = (list) => list.map((it) => [it.x, it.y]);
    const fixed = () => JSON.stringify([was(out), was(others), [atRail.x, atRail.y], G.props.map((pr) => [pr.x, pr.y]), [die.x, die.y, die.st], [p.x, p.y, p.st]]);
    const before = fixed(), places = was(inIt);
    a.step(40);
    assert.equal(G.gust, null, `${lead}: a gust nobody asked for`);
    assert.deepEqual(was(inIt), places);
    // the gust: the scrap sets out at the near edge of the deck, in the stretch and on the screen
    a.gust();
    a.step();
    const w = G.gust;
    assert.ok(w, `${lead}: no gust`);
    assert.deepEqual([w.t, w.y], [1, WIND.near - WIND.scrap]);
    assert.ok(w.x >= span[0] + WIND.edge && w.x <= span[1] - WIND.edge && w.x >= G.cam + WIND.edge && w.x <= G.cam + W - WIND.edge, `${lead}: the scrap crosses at ${w.x}`);
    const x = w.x;
    // its start: the scrap goes toward the rail and no bill has moved
    late.vz = 2.6; late.z = 6;
    for (let t = 2; t < WIND.beat; t++) {
      late.vz = Math.max(late.vz, 0.5);
      a.step();
      assert.deepEqual([G.gust.t, G.gust.x, G.gust.y], [t, x, WIND.near - WIND.scrap * t], `${lead}: the scrap at step ${t}`);
      assert.deepEqual(was(inIt), places, `${lead}: a bill moved at step ${t}, before the beat`);
      assert.ok(!Array.from(G.items).some((it) => it.blown));
    }
    assert.ok(late.z > 0, 'the late dollar came down too soon for the test');
    // the beat: every bill lying in the stretch, and nothing else
    a.step();
    assert.deepEqual(Array.from(G.items).filter((it) => it.blown), inIt, `${lead}: the wind has the wrong things`);
    assert.deepEqual(was(inIt), places.map(([bx, by]) => [bx, Math.max(rail, by - WIND.slide)]));
    // they slide the same way, a `slide` to a step, straight, and stop at the rail's edge; the scrap is gone under the rail
    let steps = 0, gone = 0;
    while (inIt.some((it) => it.blown)) {
      const at = was(inIt);
      a.step(); steps++;
      inIt.forEach((it, i) => assert.deepEqual([it.x, it.y], [at[i][0], Math.max(rail, at[i][1] - WIND.slide)], `${lead}: bill ${i} at step ${steps}`));
      if (!G.gust && !gone) gone = steps;
      assert.ok(steps < 200, 'the bills never stopped');
    }
    assert.ok(gone > 0 && gone <= (WIND.near - WIND.far) / WIND.scrap - WIND.beat + 1, `${lead}: the scrap was gone after ${gone}`);
    assert.equal(steps, Math.ceil((FLOOR_BOT - rail) / WIND.slide) - 1, `${lead}: the furthest bill took ${steps} steps`);
    assert.deepEqual(was(inIt), places.map(([bx]) => [bx, rail]));
    // and there they stay, worth what they were, with everything else where it was and nothing heard
    a.step(120);
    assert.deepEqual(was(inIt), places.map(([bx]) => [bx, rail]));
    assert.deepEqual(inIt.map((it) => it.val), [1, 2, 5, 10]);
    assert.equal(fixed(), before, `${lead}: the wind moved something that is not a bill in its stretch`);
    assert.ok(Array.from(G.items).every((it) => !it.gone) && G.items.length === 10 && G.bills === 0);
    assert.deepEqual(a.heard, [], `${lead}: the wind was heard`);
    // the dollar that was in the air at the beat lies where it came down, and the next gust has it
    assert.deepEqual([late.x, late.y, late.z, !!late.blown], [700, 200, 0, false]);
    a.gust();
    a.until(() => late.blown, WIND.beat + 2, 'the second gust\'s beat');
    assert.deepEqual(Array.from(G.items).filter((it) => it.blown), [late], `${lead}: a bill at the rail was blown again`);
    a.until(() => !late.blown, 200, 'the rail');
    assert.deepEqual([late.x, late.y], [700, rail]);
    assert.equal(fixed(), before);
  }
});

test('a blown bill is a bill: the lead has it as it slides past or from the rail, for what it was worth', () => {
  const a = onTheBridge(), { g, G, p } = a, { WIND, FLOOR_TOP } = g;
  // in its way
  a.lay('bill', 600, 206, 5);
  a.stand(600, 186);
  a.gust();
  a.until(() => G.bills > 0, WIND.beat + 40, 'the dollar sliding into the lead');
  assert.equal(G.bills, 5);
  assert.equal(G.items.length, 0);
  assert.ok(a.heard.includes('bill'));
  // from the rail: the lead can stand at the rail's edge of the floor, and the bill is in reach there
  const it = a.lay('bill', 640, 200, 10);
  a.stand(540, 200);
  a.gust();
  a.until(() => !it.blown && it.y === g.windRail(), WIND.beat + 80, 'the rail');
  assert.equal(G.bills, 5);
  a.never();
  for (let i = 0; i < 200 && G.bills === 5; i++) hold(g, { right: p.x < 640, up: true });
  assert.equal(G.bills, 15, 'the lead could not pick the bill up from the rail');
  assert.ok(p.y >= FLOOR_TOP);
});

test('the gusts come on the game\'s clock: the first so long after the stage starts, one so often after, held frames lose none, and the dice are never thrown', () => {
  const a = onTheBridge(), { g, G, span } = a, { WIND, W } = g;
  // from the stage's start, with nobody at the buttons
  const starts = [];
  let last = null;
  a.step(WIND.first + WIND.every * 2 + 5, (i) => { if (G.gust && G.gust !== last) { last = G.gust; starts.push(i + 1); } });
  assert.deepEqual(starts, [WIND.first, WIND.first + WIND.every, WIND.first + WIND.every * 2]);
  assert.equal(G.gusts, 3);
  // where each scrap crosses is counted from the gusts so far, inside the stretch and on the screen
  const b = onTheBridge(), xs = [];
  const lo = Math.max(span[0], Math.floor(b.G.cam)) + WIND.edge, hi = Math.min(span[1], Math.floor(b.G.cam) + W) - WIND.edge;
  for (let n = 0; n < 6; n++) { b.gust(); b.until(() => b.G.gust, 5, 'a gust'); xs.push(b.G.gust.x); b.until(() => !b.G.gust, 200, 'its end'); }
  assert.deepEqual(xs, [0, 1, 2, 3, 4, 5].map((n) => lo + (n * WIND.along) % (hi - lo + 1)));
  assert.ok(new Set(xs).size === 6 && xs.every((x) => x >= lo && x <= hi), `the scraps crossed at ${xs}`);
  // with none of the stretch on the screen it blows all the same, somewhere in the stretch
  const c = onTheBridge();
  c.G.cam = 0; c.stand(40, 200); c.G.wave = 0; c.G.locked = true; c.G.queue = []; c.G.foes = [];
  const far = c.lay('bill', span[0] + 30, 200);
  c.gust(); c.until(() => c.G.gust, 5, 'a gust');
  assert.ok(c.G.gust.x >= span[0] + WIND.edge && c.G.gust.x <= span[1] - WIND.edge);
  c.until(() => far.y === g.windRail(), 200, 'the rail');
  // a held frame holds the gust and loses none of it: the blow's stop, and the pause
  const d = onTheBridge(), bill = d.lay('bill', 600, 200);
  d.gust(); d.step(5);
  const t = d.G.gust.t;
  d.G.stop = 12; d.step(12);
  assert.equal(d.G.gust.t, t, 'the gust went on through a held frame');
  d.step(WIND.beat - t);
  assert.ok(bill.blown);
  d.until(() => !bill.blown, 200, 'the rail');
  d.G.windAt = d.G.t + 3; d.G.stop = 10; d.step(10);
  assert.equal(d.G.gust, null);
  d.step();
  assert.ok(d.G.gust, 'a gust due in a held frame was lost');
  // the dice: a stage with its gusts and one with none throw the same numbers after
  const dice = (wind) => { const e = onTheBridge(); if (!wind) e.never(); e.lay('bill', 600, 200); e.step(WIND.first + WIND.every + 100); return [e.G.gusts, [0, 1, 2, 3, 4].map(() => e.G.rnd())]; };
  const [n1, with1] = dice(true), [n0, with0] = dice(false);
  assert.deepEqual([n1, n0], [2, 0]);
  assert.deepEqual(with1, with0, 'the wind threw the game\'s dice');
  // every other stage, and the room: no gust, ever, and a bill lies where it fell
  for (let i = 0; i < g.PLACES.length; i++) {
    if (g.PLACES[i].wind) continue;
    const h = load({ calm: true }), H = h.G;
    h.startRun('ndg'); h.startStage(i);
    H.mode = 'play'; H.wave = H.waves.length ? 0 : 0; H.locked = true; H.queue = []; H.foes = []; H.spawnT = 1e9;
    const it = { kind: 'bill', x: H.p.x + 60, y: 200, z: 0, vz: 0, val: 1, t: 14, gone: false };
    H.items.push(it);
    for (let n = 0; n < WIND.first + WIND.every + 50; n++) { hold(h, {}); assert.equal(H.gust, null, `a gust on stage ${i + 1}`); }
    assert.deepEqual([it.y, !!it.blown, H.gusts], [200, false, 0], `stage ${i + 1}`);
  }
});

test('the wind on a whole run: gusts on the bridge alone, only bills in the stretch go, they go to the rail, and every lead ends the game', () => {
  const g0 = load(), { WIND } = g0;
  const stage = g0.PLACES.findIndex((st) => st.wind), span = Array.from(g0.PLACES[stage].wind), rail = g0.windRail();
  let blownInAll = 0;
  for (const lead of g0.LEADS) {
    let gusts = 0, last = null, blown = 0;
    const ys = new Map(), had = new Set();
    const run = playThrough(lead, {
      each(h) {
        const { G } = h;
        if (G.stage !== stage) { assert.equal(G.gust, null, `${lead}: a gust on stage ${G.stage + 1}`); ys.clear(); return; }
        if (G.gust && G.gust !== last) { last = G.gust; gusts++; }
        for (const it of G.items) {
          if (it.blown) {
            assert.equal(it.kind, 'bill', `${lead}: the wind has a ${it.kind}`);
            assert.ok(it.x >= span[0] && it.x <= span[1], `${lead}: the wind has a bill at ${it.x}`);
            if (!had.has(it)) { had.add(it); blown++; }
          }
          // a thing on the floor goes nowhere but a bill the wind has, and that one toward the rail
          if (it.z === 0 && ys.has(it) && ys.get(it) !== it.y) assert.ok(it.kind === 'bill' && it.y < ys.get(it) && it.y >= rail && ys.get(it) - it.y <= WIND.slide + 1e-9, `${lead}: a ${it.kind} went from ${ys.get(it)} to ${it.y}`);
          if (it.z === 0) ys.set(it, it.y);
        }
      },
    });
    assert.equal(run.mode, 'end', `${lead} stopped in ${run.mode} on stage ${run.stage + 1}`);
    assert.ok(run.continues <= 3, `${lead} needed ${run.continues} continues`);
    assert.ok(gusts >= 4, `${lead} saw ${gusts} gusts on the bridge`);
    blownInAll += blown;
  }
  // the stand-in is quick with its money, and the wind still gets some of it
  assert.ok(blownInAll >= 1, 'no run had a bill blown');
});

test('the scrap: a torn sheet in paper white and grey, no larger than a bill, in two drawings, on the floor with no shadow, in both drawings', () => {
  const g0 = load(), { W, H, WIND } = g0;
  const hex = (data, o) => (data[o + 3] ? '#' + [0, 1, 2].map((i) => data[o + i].toString(16).padStart(2, '0')).join('') : '');
  const bill = g0.prop('bill');
  const inks = new Set([g0.PAL[1], g0.PAL[4], g0.PAL[6]].map((c) => c.toLowerCase()));
  const arts = [0, 1].map((n) => g0.scrapArt(n));
  for (const [n, s] of arts.entries()) {
    assert.ok(s.cv.width <= bill.cv.width && s.cv.height <= bill.cv.height, `drawing ${n} is ${s.cv.width} by ${s.cv.height}`);
    let paper = 0;
    for (let o = 0; o < s.cv.data.length; o += 4) { const c = hex(s.cv.data, o); if (!c) continue; assert.ok(inks.has(c), `drawing ${n} has ${c}`); if (c === '#ffffff') paper++; }
    assert.ok(paper >= 8, `drawing ${n} has ${paper} pixels of paper`);
  }
  assert.notDeepEqual(Array.from(arts[0].cv.data), Array.from(arts[1].cv.data));
  // on the stage: the frame with the scrap differs from the frame without it only about the scrap, a little above the floor's row it is on
  const a = onTheBridge('ndg', {}), { g, G } = a;
  const frame = () => { const [cv, cx] = g.newCanvas(W, H); g.render(cx); return cv; };
  a.gust(); a.step(12);
  const w = G.gust;
  const seen = new Set();
  for (let n = 0; n < 8; n++) {
    const withIt = frame();
    G.gust = null;
    const without = frame();
    G.gust = w;
    let box = [W, H, -1, -1], k = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4;
      if (hex(withIt.data, o) === hex(without.data, o)) continue;
      assert.ok(inks.has(hex(withIt.data, o)), `at ${x}, ${y} the scrap is ${hex(withIt.data, o)}`);
      box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)]; k++;
    }
    const s = arts[(w.t >> 2) & 1], sx = Math.round(w.x - G.cam);
    assert.ok(k >= 8, `the scrap shows in ${k} pixels`);
    assert.ok(box[0] >= sx - s.ax && box[2] < sx - s.ax + s.cv.width && box[1] >= w.y - s.ay && box[3] <= w.y, `the scrap is drawn over ${box}, and is at ${sx}, ${w.y}`);
    seen.add((w.t >> 2) & 1);
    a.step();
  }
  assert.equal(seen.size, 2, 'the scrap never turned over');
  // where things hold still it goes flat, and the two drawings are the web game's line, the handheld's, and on the handheld's sheet
  assert.ok(read('src/55-draw.js').includes('if (e.w) { blit(cx, scrapArt(CALM ? 0 : (e.w.t >> 2) & 1), e.w.x - cam, e.w.y, 1); continue; }'), 'the web game no longer draws the scrap');
  assert.ok(read('handheld/draw.lua').includes("elseif e.kind == 'w' then blit(quads['scrap|' .. (Game.CALM and 0 or bit(o.t, 2))], o.x - cam, o.y, 1)"), 'the handheld no longer draws the scrap');
  const baked = built.find(([name]) => name === 'baked.lua')[1].toString('utf8');
  for (const n of [0, 1]) assert.ok(baked.includes(`["scrap|${n}"] = {`), `the sheet has no scrap, ${n}`);
  assert.ok(WIND.near > WIND.far);
});

// His requirements of December 4, 2026 for the Play route, "The first screen": the lead pick is
// his ready screen. One lead at a time, and Head out, the one filled action, chosen from the
// first frame; left and right change the lead where it stands; and a run comes back to it.
test('ready: one lead at a time and Head out, the one filled action, chosen from the first frame', () => {
  const g = load(), { G, READY } = g, b = READY.btn;
  assert.equal(G.mode, 'title', 'the bare game no longer opens on its title');
  press(g, 'a');
  assert.deepEqual([G.mode, G.pick], ['ready', 0], 'the title does not lead to ready with Never Die Guy chosen');
  assert.equal(READY.go, 'Head out');
  // the control is filled from the first frame and framed as a chosen row is, with every lead
  const screen = () => { const [cv, cx] = g.newCanvas(g.W, g.H); g.render(cx); return cv; };
  const hexAt = (cv, x, y) => { const o = (y * g.W + x) * 4; return '#' + [0, 1, 2].map((i) => cv.data[o + i].toString(16).padStart(2, '0')).join(''); };
  const pictures = [];
  for (let i = 0; i < 3; i++) {
    const cv = screen();
    assert.equal(hexAt(cv, b.x + 1, b.y + 1), g.C.gr, `Head out is not filled with ${g.LEADS[G.pick]} chosen`);
    assert.equal(hexAt(cv, b.x - 2, b.y - 2), g.C.w.toLowerCase(), 'Head out is not framed as the chosen control');
    // the place for Roll dice and Shop, under the control, is left empty
    assert.ok(READY.rows.y > b.y + b.h + 2 && READY.rows.y + 2 * READY.rows.h + READY.rows.gap <= g.H, 'the two rows to come have no room under the control');
    for (let y = b.y + b.h + 2; y < g.H; y++) for (let x = 0; x < g.W; x++) assert.equal(hexAt(cv, x, y), g.C.k, `something is drawn under Head out at ${x},${y}`);
    pictures.push(Buffer.from(cv.data.buffer).toString('base64'));
    press(g, 'right');
  }
  assert.equal(new Set(pictures).size, 3, 'the three leads do not each have their own ready screen');
  // left and right go round the three, in place
  assert.equal(G.pick, 0);
  press(g, 'left');
  assert.deepEqual([G.mode, G.pick], ['ready', 2]);
  press(g, 'right', 'right');
  assert.deepEqual([G.mode, G.pick], ['ready', 1]);
  // up, down and the other buttons do nothing here; the hit button and Start both head out
  for (let i = 0; i < 12; i++) press(g, 'up', 'down', 'b', 's', 'd');
  assert.deepEqual([G.mode, G.pick], ['ready', 1]);
  press(g, 'a');
  assert.deepEqual([G.mode, G.lead], ['intro', 'sug'], 'the hit button on Head out did not start Stitch-Up Girl');
  // the receipt's way on comes back to ready with the same lead chosen, and so does a game over's
  for (const [mode, wait] of [['end', 100], ['over', 60]]) {
    G.mode = mode; G.endT = 0;
    for (let i = 0; i < wait; i++) { g.In.poll(); g.update(); }
    press(g, 'a');
    assert.deepEqual([G.mode, G.pick], ['ready', 1], `the way on from ${mode} does not come back to ready with her chosen`);
    for (let i = 0; i < 13; i++) { g.In.poll(); g.update(); }
    press(g, 'start');
    assert.deepEqual([G.mode, G.lead], ['intro', 'sug'], 'Start on Head out did not start her again');
  }
  // a run begun any other way leaves its lead chosen too
  g.startRun('keith');
  assert.equal(G.pick, 2);
  // on touch: a tap on Head out heads out, a tap to either side of the lead changes it, and a tap on the lead does nothing
  const h = load(), H = h.G, tap = (x, y) => { H.tap = { x, y }; h.In.press('a'); h.In.poll(); h.update(); };
  h.toReady();
  for (let i = 0; i < 13; i++) { h.In.poll(); h.update(); }
  tap(READY.x - READY.side - 10, READY.y - 20);
  assert.deepEqual([H.mode, H.pick], ['ready', 2], 'a tap to the left of the lead did not change the lead');
  tap(READY.x + READY.side + 10, READY.y - 20); tap(g.W - 4, 10);
  assert.deepEqual([H.mode, H.pick], ['ready', 1], 'a tap to the right of the lead did not change the lead');
  tap(READY.x, READY.y - 20);
  assert.deepEqual([H.mode, H.pick], ['ready', 1], 'a tap on the lead did something');
  tap(4, g.H - 4);
  assert.deepEqual([H.mode, H.pick], ['ready', 1], 'a tap under the control did something');
  tap(b.x + b.w / 2, b.y + b.h / 2);
  assert.deepEqual([H.mode, H.lead], ['intro', 'sug'], 'a tap on Head out did not head out');
  // the handheld carries the screen: its rules have the same road, and its drawing reads the one table
  const lua = read('handheld/game.lua'), draw = read('handheld/draw.lua');
  assert.ok(lua.includes("if any then if G.slots then SLOT.toSlots() else toReady() end; Sfx.play('start') end") && lua.includes("elseif mode == 'ready' then") && (lua.match(/and any then toReady\(\) end/g) || []).length === 2, 'the Lua rules do not go to ready as the web game does');
  assert.ok(draw.includes("elseif mode == 'ready' then drawReady()") && draw.includes('text(kept and RUN.go or READY.go, W / 2, by + 4, C.k, 2, 1)') && !draw.includes("'Head out'"), 'the Lua drawing does not draw ready from the one table');
  assert.ok(!/'pick'/.test(lua + draw + sourceFiles().map((f) => read(`src/${f}`)).join('\n')), 'something still names the old pick screen');
});

// The cloud queue's task 79, part 2: the seam. A page that is not the game's own can own the
// frame around it: no title, a pause with no card of the game's own, a run that ends where the
// host says, the host's answers on sound and motion, and the receipt's figures handed over.
// A host's game, what the host was told, and frames a step apart to give it.
function hosted(host = {}) {
  const g = load(), told = [], screen = g.page.screen();
  const handle = g.run(screen, { on: (state, more) => told.push([state, more]), ...host });
  let now = 0;
  const frames = (n = 1) => { for (let i = 0; i < n; i++) { now += 1000 / 60 + 0.001; g.page.frame(now); } };
  const states = () => told.map(([state, more]) => `${state} ${more.lead}`);
  return { g, told, states, handle, frames, screen };
}
test('a host runs the game: ready with no title, a run, a pause with no card of the game\'s own, and the receipt', () => {
  let sound = true, calm = false, touches = 0;
  const { g, told, states, handle, frames, screen } = hosted({ title: false, menu: false, lastStage: 0, sound: () => sound, calm: () => calm, onTouch: () => touches++ });
  const { G, In } = g, picture = () => Buffer.from(screen.data).toString('base64');
  // it starts at ready and is told so at once
  assert.deepEqual(states(), ['ready ndg']);
  assert.deepEqual([G.mode, handle.state(), handle.lead()], ['ready', 'ready', 'ndg']);
  frames(20);
  // the host chooses a lead, the player does, and the host hears of both
  assert.equal(handle.choose('nobody'), false);
  assert.equal(handle.choose('sug'), true);
  In.press('right'); frames(1);
  In.press('left'); frames(1);
  assert.deepEqual(states(), ['ready ndg', 'ready sug', 'ready keith', 'ready sug']);
  // the host's pause holds ready too, and nothing is read under it
  handle.pause();
  const t = G.t;
  In.press('right'); In.press('a'); frames(20);
  assert.deepEqual([handle.state(), G.mode, G.pick, G.t], ['pause', 'ready', 1, t]);
  handle.resume();
  frames(2);
  assert.deepEqual([handle.state(), G.mode, G.pick], ['ready', 'ready', 1], 'a press made under the host\'s pause was kept for after it');
  // a button of the host's own heads out
  handle.button('a', true); frames(1); handle.button('a', false);
  assert.deepEqual([handle.state(), G.lead], ['street', 'sug']);
  assert.equal(handle.choose('ndg'), false, 'a lead was chosen in the middle of a run');
  frames(200);
  assert.equal(G.mode, 'play');
  // Start asks for the pause, and it is the host's: nothing of the game's own is drawn over the fight
  In.press('start'); frames(1);
  assert.deepEqual([handle.state(), G.paused, G.bare], ['pause', true, true]);
  const bare = picture();
  G.paused = false; frames(1);
  assert.equal(picture(), bare, 'something is drawn over the fight under the host\'s pause');
  G.paused = true; G.bare = false; g.render(screen.getContext('2d'));
  assert.notEqual(picture(), bare, 'the game\'s own card would not show in this comparison');
  G.bare = true;
  // nothing moves and no button is read; every key is the host's
  const was = JSON.stringify([G.t, G.frames, G.at, G.menu, G.p.x]);
  for (const k of ['a', 'start', 'down', 'up', 'b']) { In.press(k); frames(3); }
  assert.equal(JSON.stringify([G.t, G.frames, G.at, G.menu, G.p.x]), was);
  assert.equal(handle.state(), 'pause', 'a button closed the host\'s pause');
  let taken = 0;
  const key = (name, code, target) => g.page.fire('window', name, { code, target, preventDefault() { taken++; } });
  key('keydown', 'Enter'); key('keydown', 'Escape'); key('keydown', 'ArrowDown'); key('keyup', 'Enter');
  assert.equal(taken, 0, 'the game took a key under the host\'s pause');
  frames(2);
  assert.equal(handle.state(), 'pause');
  // his rule for a held button: the pause closes with A held on a controller, and no punch is thrown until it is let go
  In.bot = () => ({ a: true });
  handle.resume();
  for (let i = 0; i < 40; i++) { frames(1); assert.equal(G.p.st, 'free', `a held button was a press ${i + 1} steps after the pause closed`); }
  assert.equal(handle.state(), 'street');
  In.bot = () => ({}); frames(1);
  In.bot = () => ({ a: true }); frames(1);
  assert.equal(G.p.st, 'atk', 'the button let go and pressed again was not a press');
  In.bot = null;
  for (let i = 0; i < 60 && G.p.st !== 'free'; i++) frames(1);
  // the same for a key, for Start itself, and after a pause the host asked for; a way held goes on walking
  handle.pause();
  assert.deepEqual([handle.state(), G.bare], ['pause', true]);
  In.kb.s = true; In.kb.start = true; In.kb.right = true;
  const x = G.p.x, chambers = G.p.chambers;
  handle.resume();
  frames(30);
  assert.deepEqual([handle.state(), G.p.chambers], ['street', chambers], 'a key held through the pause paused again or spent a chamber');
  assert.ok(G.p.x > x + 10, 'a way held through the pause did not go on walking');
  In.kb = {}; frames(1);
  // a key after it is the game's again, but for Enter or Space on a button of the host's own, and anything typed in a field
  const button = { closest: (sel) => (sel.includes('button') ? {} : null) }, field = { closest: (sel) => (sel.startsWith('input') ? {} : null) };
  key('keydown', 'Enter', button); key('keydown', 'KeyZ', field);
  assert.equal(taken, 0, 'the game took a key that was the host\'s button\'s or its field\'s');
  key('keydown', 'ArrowLeft', button); key('keyup', 'ArrowLeft', button);
  assert.equal(taken, 2);
  // looking away pauses, with no card
  frames(2);
  g.page.document.hidden = true; g.page.fire('document', 'visibilitychange');
  assert.deepEqual([handle.state(), G.bare], ['pause', true]);
  g.page.document.hidden = false;
  handle.resume();
  // the host answers for the sound and for reduced motion, and may change them as it goes
  frames(1);
  assert.deepEqual([g.Sfx.muted, g.blinkOn(8)], [false, false]);
  sound = false; calm = true; frames(1);
  assert.deepEqual([g.Sfx.muted, g.blinkOn(8)], [true, true], 'the host\'s answers did not reach the game');
  // and the handle says what the game heard, so a host's own test can read it
  assert.deepEqual([handle.settings().sound, handle.calm()], [false, true]);
  sound = true; calm = false; frames(1);
  assert.deepEqual([g.Sfx.muted, g.blinkOn(8)], [false, false]);
  assert.deepEqual([handle.settings().sound, handle.calm()], [true, false]);
  // and reads and sets the four settings, which are kept as the game's own Settings keeps them
  let kept = 0;
  G.onSettings = () => kept++;
  handle.set({ speed: 1, gore: true, buttons: 2 });
  assert.deepEqual({ ...handle.settings() }, { sound: true, speed: 1, buttons: 2, gore: true });
  assert.equal(kept, 1);
  handle.set({ speed: 0, gore: false, buttons: 0 });
  // a touch on the screen is told once
  g.page.fire('screen', 'pointerdown', { pointerType: 'touch', clientX: 10, clientY: 10 }); g.page.fire('screen', 'pointerdown', { pointerType: 'touch', clientX: 10, clientY: 10 });
  assert.deepEqual([touches, G.touch], [1, true]);
  // the run ends where the host said: the skyway cleared is the receipt, with the game's own figures
  In.bot = g.botPlayer;
  for (let i = 0; i < 20000 && handle.state() !== 'receipt'; i++) frames(1);
  In.bot = null;
  assert.deepEqual([G.mode, G.stage], ['end', 0], 'the run did not end at the skyway');
  // (the game's objects come from the sandbox it runs in, so they are copied before they are compared)
  const figures = JSON.parse(JSON.stringify(told[told.length - 1]));
  assert.deepEqual(figures, ['receipt', { lead: 'sug', name: 'Stitch-Up Girl', cleared: true, stage: 0, bills: G.bills, knockouts: G.kos, frames: G.frames, time: figures[1].time, continues: G.continues }]);
  assert.ok(figures[1].knockouts > 5 && /^\d+:\d\d$/.test(figures[1].time) && figures[1].frames > 600, JSON.stringify(figures[1]));
  assert.deepEqual({ ...handle.receipt() }, figures[1]);
  // the host sends it back to ready, with the same lead chosen
  handle.ready();
  assert.deepEqual([G.mode, G.pick, states().pop()], ['ready', 1, 'ready sug']);
  // a run that is lost is a receipt too, and the game's own way on from it is ready
  frames(14); In.press('start'); frames(1);
  assert.equal(handle.state(), 'street');
  G.mode = 'over'; G.endT = 0; frames(1);
  assert.deepEqual([told[told.length - 1][0], told[told.length - 1][1].cleared], ['receipt', false]);
  frames(60); In.press('a'); frames(1);
  assert.deepEqual([G.mode, G.pick], ['ready', 1]);
  // from the middle of a fight under its pause, ready drops the run and closes the pause
  frames(14); In.press('a'); frames(200);
  handle.pause(); handle.ready();
  assert.deepEqual([G.mode, G.paused, G.bare, handle.state()], ['ready', false, false, 'ready']);
  // it was never shown a title, and the game's own card never came up
  assert.ok(!states().some((line) => line.startsWith('title')), states().join(', '));
  // leaving: the loop ends and nothing is listened to
  handle.stop();
  const heardOf = told.length;
  assert.equal(g.page.frame(99999), 0, 'a frame is still asked for after the host left');
  assert.equal(g.page.heard.length, 0, `still listening for ${g.page.heard.map((h) => h.name).join(', ')}`);
  In.press('a'); assert.equal(told.length, heardOf);
});

// The cloud queue's task 80: the two things the site's cabinet needed of the seam. A host
// with menus of its own keeps the controller for them, so one press is never the menu's and
// the game's both; and a host that takes the game away is left with nothing ticking.
test('a host keeps the controller for its own menus, and hands it back with nothing held', () => {
  let mine = false;
  const { g, handle, frames } = hosted({ title: false, menu: false, lastStage: 0, pad: () => mine }), { G, In } = g;
  // a controller with its hit button (Type A: the one printed Y, the third) held down
  const down = new Set();
  g.page.navigator.getGamepads = () => [{ buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: down.has(i) })), axes: [0, 0] }];
  frames(20);
  // at ready the menu is the host's: the controller's hit button and its Start do not head out, and its d-pad changes nobody
  down.add(2); frames(2); down.delete(2); down.add(9); frames(2); down.delete(9); down.add(15); frames(2); down.delete(15); frames(2);
  assert.deepEqual([G.mode, G.pick, In.lent], ['ready', 0, true], 'the game read a controller that was the host\'s');
  // the host's own button still heads out
  handle.button('a', true); handle.button('a', false); frames(1);
  assert.equal(handle.state(), 'street');
  while (G.mode !== 'play') frames(1);
  // handed back while the button that chose is still held: it is no press until it has been let go
  down.add(2); mine = true; frames(3);
  assert.deepEqual([G.p.st, In.held.a, In.lent], ['free', false, false], 'a button held in the host\'s menu threw a punch');
  down.delete(2); frames(2); down.add(2); frames(2);
  assert.equal(G.p.st, 'atk', 'the controller was not handed back');
  down.delete(2);
  // nobody answering, as on the bare page: the controller is the game's from the first frame
  const bare = hosted({ title: false });
  let start = false;
  bare.g.page.navigator.getGamepads = () => [{ buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: start && i === 9 })), axes: [0, 0] }];
  bare.frames(20); start = true; bare.frames(2);
  assert.equal(bare.handle.state(), 'street', 'the bare page lost its controller');
  // and a host that leaves takes its answer with it
  handle.stop();
  assert.equal(In.own, null);
});

test('a host that takes the game away is left with no clock running', () => {
  const g = load({ sound: true }), screen = g.page.screen();
  const handle = g.run(screen, { title: false, menu: false, lastStage: 0 });
  let now = 0;
  const frames = (n) => { for (let i = 0; i < n; i++) { now += 1000 / 60 + 0.001; g.page.frame(now); } };
  const running = () => g.ticks.length - g.page.stopped;
  frames(20);
  assert.equal(running(), 0, 'a clock runs at ready, where there is no tune');
  g.In.press('a'); frames(200);
  assert.deepEqual([g.G.mode, running()], ['play', 1], 'the stage\'s tune has no clock');
  handle.stop();
  assert.equal(running(), 0, 'the tune\'s clock outlived the game');
  // and the tune comes back with the game
  const again = g.run(screen, { title: false, menu: false, lastStage: 0 });
  again.ready(); frames(20); g.In.press('a'); frames(200);
  assert.deepEqual([g.G.mode, running()], ['play', 1]);
  again.stop();
  assert.equal(running(), 0);
});

// The loop and a slow screen (December 5, 2026). A frame runs five steps at
// most; what it could not run used to be kept, so a screen that came back from
// eleven frames a second ran five steps a frame until it had caught up.
test('a screen too slow for the steps plays slower, and is not run fast to catch up when it recovers', () => {
  const g = load(), { G } = g;
  g.run(g.page.screen(), { title: false, menu: false, lastStage: 0 });
  let now = 0;
  const frame = (ms) => { const t = G.t; now += ms; g.page.frame(now); return G.t - t; };
  frame(1000 / 60);
  // eleven frames a second: five steps each, the most a frame runs
  for (let i = 0; i < 30; i++) assert.equal(frame(90), 5, `slow frame ${i}`);
  // sixty again: one step a frame from the first
  for (let i = 0; i < 30; i++) assert.equal(frame(1000 / 60 + 0.001), 1, `the screen ran fast to catch up, at frame ${i} after it recovered`);
  // the handheld's loop drops the same
  assert.ok(read('handheld/main.lua').includes('if acc >= STEP then acc = 0 end'), 'handheld/main.lua keeps the steps it could not run');
});

// The site's cabinet as a host (the cloud queue's task 80): no title, the pause its own, and a
// run that ends at the Stairs door. From ready one confirm heads out with the lead that
// stands there, the first time with Never Die Guy, and each of the three clears the skyway.
test("the site's skyway: one confirm starts the lead who stands at ready, and each of the three reaches the Stairs door", () => {
  const { g, told, handle, frames } = hosted({ title: false, menu: false, lastStage: 0 }), { G, LEADS, HEROES } = g;
  assert.deepEqual([handle.state(), handle.lead()], ['ready', 'ndg'], 'the default lead is not Never Die Guy');
  for (const lead of LEADS) {
    assert.equal(handle.choose(lead), true);
    // one confirm: the host's own button, down and up again
    frames(14); handle.button('a', true); handle.button('a', false); frames(1);
    assert.deepEqual([handle.state(), G.lead], ['street', lead], `${lead} did not head out on one confirm`);
    handle.standIn(true);
    for (let i = 0; i < 20000 && handle.state() !== 'receipt'; i++) frames(1);
    handle.standIn(false);
    const figures = JSON.parse(JSON.stringify(told[told.length - 1][1]));
    assert.deepEqual([figures.lead, figures.name, figures.cleared, figures.stage], [lead, HEROES[lead].name, true, 0], `${lead} did not clear the skyway`);
    // and the way on from the receipt is ready, with the same lead
    handle.ready();
    assert.deepEqual([handle.state(), handle.lead()], ['ready', lead]);
  }
  // the stand-in is gone with the host
  handle.standIn(true); handle.stop();
  assert.equal(g.In.bot, null, 'the stand-in outlived the host');
});

// The site builds the game in with its own script, as a module: strict code, where the
// page's script is not. Nothing may run when the module is read, since the site reads it on
// pages that never show the game, and the stricter reading must play the same game.
test('the game as a module: nothing runs until it is asked, the bare page is left out, and strict code plays the same run', () => {
  const code = buildModule();
  assert.ok(code.startsWith('let game = null;\nexport function boot() {\n  if (game) return game;\n'), 'the module does not open on boot()');
  assert.ok(/\n {2}game = \{ run, W, H, READY, LEADS, HEROES, LAYOUTS, RATE_NAMES \};\n {2}return game;\n\}\n$/.test(code), 'the module does not end by handing back the seam and its tables');
  // one export, and it is the function: every line of the sources is inside it
  assert.deepEqual(code.match(/^export .*$/gm), ['export function boot() {']);
  assert.ok(!code.includes("getElementById('screen')"), 'the bare page\'s own host is in the module');
  assert.ok(code.includes('function run(screen, host = {})'), 'the seam is not in the module');
  // read as strictly as a module is read, the sources still parse
  assert.doesNotThrow(() => new vm.Script("'use strict';" + code.replace('export function', 'function')));
  const loose = playThrough('keith', { limit: 6000 }), strict = playThrough('keith', { limit: 6000, strict: true });
  assert.deepEqual(strict, loose);
  assert.ok(strict.steps === 6000 && strict.kos > 5, JSON.stringify(strict));
});

test('the bare page is a host like any other, and the handheld has no host', () => {
  // with nothing said, the game is what it was: a title, its own pause card, all five stages
  const { g, states, handle, frames } = hosted(), { G, In } = g;
  assert.deepEqual(states(), ['title ndg']);
  assert.deepEqual([G.title, G.cards, G.last], [true, true, g.STAGES.length - 1]);
  In.press('a'); frames(15); In.press('a'); frames(200);
  assert.equal(handle.state(), 'street');
  In.press('start'); frames(1);
  assert.deepEqual([handle.state(), G.paused, G.bare, G.menu], ['pause', true, false, 'pause']);
  // Exit to menu is the title's
  In.press('down'); frames(1); In.press('down'); frames(1); In.press('a'); frames(1);
  assert.deepEqual([G.mode, states().pop()], ['title', 'title ndg']);
  handle.stop();
  // a host with no title and the game's own card: Exit to menu comes to ready
  const b = hosted({ title: false });
  b.g.In.press('a'); b.frames(15); b.g.In.press('a'); b.frames(200);
  b.g.In.press('start'); b.frames(1); b.g.In.press('down'); b.frames(1); b.g.In.press('down'); b.frames(1); b.g.In.press('a'); b.frames(1);
  assert.deepEqual([b.g.G.mode, b.handle.state()], ['ready', 'ready']);
  // his rule for a held button holds for the game's own card, in both forms: Resume taken with the hit button throws no punch
  const r = running(), p = r.G.p;
  press(r, 'start');
  r.In.bot = () => ({ a: true });
  r.In.poll(); r.update();
  assert.ok(!r.G.paused, 'the hit button did not take Resume');
  for (let i = 0; i < 30; i++) { r.In.poll(); r.update(); assert.equal(p.st, 'free', 'Resume threw a punch'); }
  r.In.bot = () => ({}); r.In.poll(); r.update();
  r.In.bot = () => ({ a: true }); r.In.poll(); r.update();
  assert.equal(p.st, 'atk');
  // the page's own file is a host and nothing else: it runs the seam, and binds no key and no loop of its own
  const main = read('src/70-main.js'), input = read('src/60-input.js'), seam = read('src/68-host.js');
  assert.ok(main.includes('const game = run(screenEl, {') && !/requestAnimationFrame|'keydown'|'visibilitychange'|In\.tp|In\.q\b/.test(main), 'the bare page goes round the seam');
  assert.ok(!/document\.|window\.|addEventListener/.test(input), 'the buttons know of a page');
  assert.ok(!/getElementById|querySelector|document\.body/.test(seam), 'the seam knows the bare page\'s own parts');
  // the Lua carries the rule for a held button, and none of the host
  const lua = read('handheld/game.lua');
  assert.ok(lua.includes('if back then backFromPause(); In.letGo() end') && lua.includes('function In.letGo()'), 'the Lua does not carry the rule for a held button');
  assert.ok(!/G\.bare|G\.cards|G\.last|hostState/.test(lua + read('handheld/draw.lua')), 'the handheld carries a host');
});

// The cloud queue's task 79, part 3: the idles. With nothing asked for about four seconds, at
// ready or on a quiet stretch of street, the lead idles. An idle is a look: an input ends it
// on the step it is pressed, with the asked-for action on that frame, and no rule reads it.
test('the leads idle when nothing is asked: each idle starts, an input cuts it on its first frame, and the receipts did not move', () => {
  // Boots comes in with the first idle and is the next test's: these pictures are taken without him
  const picture = (g) => { const [cv, cx] = g.newCanvas(g.W, g.H), cat = g.G.cat; g.G.cat = null; g.render(cx); g.G.cat = cat; return Buffer.from(cv.data.buffer).toString('base64'); };
  const step = (g, n = 1) => { for (let i = 0; i < n; i++) { g.In.poll(); g.update(); } };
  const line = (g) => { const { G } = g, p = G.p; return [G.mode, G.pick, G.t, G.stage, G.wave, G.cam, p ? [p.x, p.y, p.z, p.hp, p.st, p.t, p.dir, p.chambers] : '', G.bills, G.kos, G.foes.length, G.foes.reduce((n, f) => n + f.x + f.y, 0), G.items.length, G.fx.length, G.frames].join(' '); };
  // two games for every script: one idles, and one whose wait never ends
  const two = (set) => { const a = load(), b = load(); b.IDLE.wait = Infinity; set(a); set(b); return [a, b]; };
  const both = (a, b, fn) => { fn(a); fn(b); };
  const { IDLE, LEADS } = load();
  assert.equal(IDLE.wait, 240, 'about four seconds at sixty steps a second');

  for (const [i, lead] of LEADS.entries()) {
    // ---- at ready ----
    const [a, b] = two((g) => { g.toReady(); g.G.pick = i; });
    both(a, b, (g) => step(g, IDLE.wait - 1));
    assert.equal(a.G.idle, null, `${lead} idles before the wait is up`);
    assert.equal(picture(a), picture(b));
    both(a, b, (g) => step(g));
    assert.equal(a.G.idle && a.G.idle.kind, lead, `${lead} does not idle at ready after ${IDLE.wait} steps of nothing`);
    assert.equal(b.G.idle, null);
    // the idle is seen, and through all of it the screen under it is the screen it would be
    const seen = new Set();
    for (let n = 0; n < 700; n++) {
      both(a, b, (g) => step(g));
      assert.equal(line(a), line(b), `${lead}'s idle moved ready at step ${n}`);
      if (n % 10 === 0) { const pa = picture(a); assert.notEqual(pa, picture(b), `${lead}'s idle is not drawn at step ${n}`); seen.add(pa); }
    }
    assert.ok(seen.size >= (lead === 'ndg' ? 2 : 3), `${lead}'s idle holds ${seen.size} pictures`);
    assert.ok(a.G.idle.turns >= 1, `${lead}'s idle never comes round`);
    // a way pressed: the other lead stands there on that frame, as if nobody had idled
    both(a, b, (g) => press(g, 'right'));
    assert.deepEqual([a.G.idle, a.G.still, a.G.pick], [null, 0, (i + 1) % 3], `${lead}'s idle outlived a press`);
    assert.equal(picture(a), picture(b), `the frame after ${lead}'s idle is not the frame asked for`);
    // and Head out through an idle: the run starts on the step it is pressed, at any point of it
    for (const at of [1, 17, 45, 100, 200, 395, 520]) {
      const [c, d] = two((g) => { g.toReady(); g.G.pick = i; });
      both(c, d, (g) => step(g, IDLE.wait + at));
      assert.ok(c.G.idle, `${lead} is not idling ${at} steps in`);
      both(c, d, (g) => press(g, at % 2 ? 'a' : 'start'));
      assert.deepEqual([c.G.mode, c.G.lead, c.G.idle], ['intro', lead, null], `Head out waited on ${lead}'s idle, ${at} steps in`);
      assert.equal(picture(c), picture(d));
    }

    // ---- on the street ----
    const [s, t] = two((g) => { g.startRun(lead); for (let n = 0; n < 200 && g.G.mode !== 'play'; n++) press(g, 'a'); step(g, 30); });
    assert.equal(s.streetQuiet(), true, 'the street before the first die is not quiet');
    both(s, t, (g) => step(g, IDLE.wait + 2));
    assert.equal(s.G.idle && s.G.idle.kind, lead, `${lead} does not idle on a quiet street`);
    const bills = s.G.bills;
    for (let n = 0; n < 500; n++) {
      both(s, t, (g) => step(g));
      assert.equal(line(s), line(t), `${lead}'s idle moved the street at step ${n}`);
    }
    assert.notEqual(picture(s), picture(t), `${lead}'s idle is not drawn on the street`);
    assert.equal(s.G.bills, bills, 'the idle moved the bills');
    // the hit button: the punch is out on that step and drawn on that frame
    both(s, t, (g) => press(g, 'a'));
    assert.deepEqual([s.G.idle, s.G.p.st], [null, 'atk'], `${lead}'s idle outlived the hit button`);
    assert.equal(line(s), line(t));
    assert.equal(picture(s), picture(t), `the frame of ${lead}'s punch is not the punch`);
    // the game's dice are where they would be: the idle threw its own
    both(s, t, (g) => step(g, 40));
    assert.equal(s.G.rnd(), t.G.rnd(), `${lead}'s idle threw the game's dice`);
    assert.equal(s.G.spill(), t.G.spill(), `${lead}'s idle threw the paint's dice`);
    // a die standing, and nobody idles
    both(s, t, (g) => { g.In.bot = () => ({ right: true }); });
    for (let n = 0; n < 2000 && !s.liveFoes(); n++) both(s, t, (g) => step(g));
    assert.ok(s.liveFoes() > 0, 'the walk met nobody');
    both(s, t, (g) => { g.In.bot = null; });
    for (let n = 0; n < IDLE.wait + 60 && s.liveFoes() > 0; n++) { step(s); assert.equal(s.G.idle, null, `${lead} idles with a die standing`); }
  }

  // The receipts. A stand-in that lets go of everything for seven seconds, twice a minute, plays every lead
  // twice: once where the leads idle and once where they never do. The same run, step for step.
  for (const lead of LEADS) {
    const runs = [240, Infinity].map((wait) => {
      const g = load(), { G, In } = g;
      g.IDLE.wait = wait;
      g.startRun(lead);
      let n = 0, idled = 0;
      In.bot = () => (n % 1800 < 420 ? {} : g.botPlayer());
      const lines = [];
      while (G.mode !== 'end' && G.mode !== 'ready' && n < 60 * 60 * 40) { In.poll(); g.update(); n++; lines.push(line(g)); if (G.idle) idled++; }
      return { lines, idled, begun: G.mused, run: [G.mode, n, G.stage, G.kos, G.bills, G.continues, G.frames] };
    });
    // how often a let-go falls on a quiet street is the run's luck: twice at the least, and at ready besides
    assert.ok(runs[0].begun >= 2 && runs[0].idled > 200, `${lead}: the run idled ${runs[0].begun} times, for ${runs[0].idled} steps`);
    assert.equal(runs[1].begun, 0);
    assert.deepEqual(runs[0].run, runs[1].run, `${lead}: the receipt moved`);
    assert.equal(runs[0].run[0], 'end', `${lead}: the stand-in that lets go did not reach its receipt`);
    for (let n = 0; n < runs[0].lines.length; n++) if (runs[0].lines[n] !== runs[1].lines[n]) assert.fail(`${lead}: the idle changes step ${n + 1}`);
  }

  // What is drawn: every frame of every idle is on the sheet's list, with no red, and no yellow of its own
  // (nothing here scores): a lead's frame has no more of it than the lead's fighting frames have, where
  // Keith Man's leg carries its one or two pixels, and the pot and the dice have none
  const d = load(), hex = (v) => v.toString(16).padStart(2, '0');
  const tally = (art) => {
    const px = art.cv.data, n = { inked: 0, yellow: 0, red: 0 };
    for (let o = 0; o < px.length; o += 4) if (px[o + 3]) {
      const col = '#' + hex(px[o]) + hex(px[o + 1]) + hex(px[o + 2]);
      n.inked++; if (col === d.C.y.toLowerCase()) n.yellow++; if (col === d.C.r.toLowerCase()) n.red++;
    }
    return n;
  };
  for (const name of d.IDLE_ART) {
    const art = d.idleArt(name), n = tally(art), skin = name.includes('.') ? name.split('.')[0] : null;
    const own = skin && d.SKINS[skin] ? Math.max(...Object.keys(d.POSES).map((pose) => tally(d.sprite(skin, pose, 0)).yellow)) : 0;
    assert.ok(n.inked > 8, `${name} is not drawn`);
    assert.equal(n.red, 0, `${name} has the red in it`);
    assert.ok(n.yellow <= own, `${name} has ${n.yellow} pixels of yellow, and the lead's own frames at most ${own}`);
    assert.equal(d.idleArt(name), art, `${name} is drawn again every frame`);
  }
  assert.ok(read('handheld/build.mjs').includes('for (const name of g.IDLE_ART) list.push([`idle|${name}`, g.idleArt(name)]);') && read('handheld/build.mjs').includes('IDLE: g.IDLE'), 'the handheld build leaves the idles out');
  // Never Die Guy's back is the black shirt: more ink of the darkest tone than his front has
  const dark = (name) => { const px = d.idleArt(name).cv.data; let n = 0; for (let o = 0; o < px.length; o += 4) if (px[o + 3] && px[o] < 0x30) n++; return n; };
  assert.ok(dark('ndg.back') > dark('ndg.pockets'), 'the back of the shirt is not darker than the front');

  // No rule reads it, in either language: the three things the idle keeps are named where G is made and in
  // the idle's own step, and the idle's own functions name neither the game's dice, the paint's, nor the bills
  // (and where the cat, a look himself, waits for the first idle before he comes in)
  for (const [name, mark, fns] of [['src/50-game.js', '//', /^function (updIdle|updBoots)\b/], ['handheld/game.lua', '--', /^local function (updIdle|updBoots)\b/]]) {
    const lines = read(name).split('\n');
    let inside = false, made = 0, body = '';
    lines.forEach((ln, n) => {
      if (/^(local )?function |^\w+ = function|^const \w+ = \{$|^local \w+ = \{$/.test(ln)) inside = fns.test(ln);
      const code = ln.includes(mark) ? ln.slice(0, ln.indexOf(mark)) : ln;
      if (/^(local )?function (updIdle|idleRoll|streetQuiet)\b/.test(ln)) body += '\n';
      if (/\b(G\.)?(still|idle|mused)\b\s*(:|=)\s*(0|null|nil),/.test(code) && /still\b.*idle\b.*mused\b/.test(code)) { made++; return; }
      if (/\bG\.(still|idle|mused)\b/.test(code)) assert.ok(inside, `${name}:${n + 1} reads or writes the idle outside its own step: ${ln.trim()}`);
      if (inside) body += code + '\n';
    });
    assert.equal(made, 1, `${name} does not make the idle's three in one place`);
    assert.ok(body.length > 400 && !/G\.rnd|G\.spill|G\.bills|G\.kos|G\.dice/.test(body), `${name}: the idle's step touches the game's dice or the bills`);
    assert.ok(/rng\(6000 \+ 53 \* G\.mused\)/.test(body), `${name}: the idle has no dice of its own`);
  }
  const draw = read('handheld/draw.lua');
  for (const word of ['local function drawIdle(o, x, y, dir)', 'local function idleKev(o)', "quads['idle|' .. name]", 'if G.idle then drawIdle(G.idle, x, y, p.dir)', 'drawIdle(o, kx, y, 1)']) assert.ok(draw.includes(word), `handheld/draw.lua has no ${word}`);
  assert.ok(/\n  updIdle\(\)\n(  updBoots\(\)\n)?end\n/.test(read('handheld/game.lua')), 'the Lua does not step the idle after every screen');
});

// The cloud queue's task 79, part 4: Boots. The black cat walks in at ready once the first idle
// has begun. He is a look: no rule reads him, he throws no dice, and Head out never waits.
test('Boots walks in at ready after the first idle, and Head out stays chosen through an idle and through him', () => {
  const canvas = (g) => { const [cv, cx] = g.newCanvas(g.W, g.H); g.render(cx); return cv; };
  const picture = (g) => Buffer.from(canvas(g).data.buffer).toString('base64');
  const hexAt = (g, cv, x, y) => { const o = (y * g.W + x) * 4; return '#' + [0, 1, 2].map((i) => cv.data[o + i].toString(16).padStart(2, '0')).join(''); };
  const step = (g, n = 1) => { for (let i = 0; i < n; i++) { g.In.poll(); g.update(); } };
  const ready = (pick) => { const g = load(); g.toReady(); g.G.pick = pick; return g; };
  const { IDLE, BOOTS, READY, LEADS } = load();

  // ---- with Never Die Guy: in from the side, along the boot, round behind him once, and sat beside him ----
  const g = ready(0), { G } = g;
  step(g, IDLE.wait - 1);
  assert.equal(G.cat, null, 'the cat is there before the first idle');
  const before = picture(g);
  step(g);
  assert.ok(G.idle && G.cat, 'the cat does not come in as the first idle begins');
  assert.ok(G.cat.x < 0 && G.cat.dir === 1, `he does not come in from the side: he is at ${G.cat.x}`);
  const legs = [], frames = new Set(), sides = new Set();
  let n = 0, lastX = G.cat.x;
  for (; n < 1200 && G.cat.st === 'walk'; n++) {
    step(g);
    const c = G.cat, f = g.bootsFrame(c);
    frames.add(f);
    if (legs[legs.length - 1] !== c.leg) legs.push(c.leg);
    // on his way in he only ever comes on, a pixel at the most a step
    if (c.leg === 0) { assert.ok(c.x >= lastX && c.x - lastX <= 1, `he jumps from ${lastX} to ${c.x}`); lastX = c.x; }
    // his tail is up only along the boot
    assert.equal(f.startsWith('brush'), c.st === 'walk' && c.leg === 0 && Math.abs(c.x - READY.x) <= BOOTS.brush, `step ${n}: ${f} at ${c.x}`);
    sides.add(c.y < READY.y ? 'behind' : 'front');
    assert.equal(G.mode, 'ready');
  }
  assert.deepEqual(legs, [0, 1, 2, 3, 4], 'he does not go along the boot, round behind and back');
  assert.deepEqual([...sides].sort(), ['behind', 'front'], 'he does not circle Never Die Guy');
  for (const f of ['walk0', 'walk1', 'brush0', 'brush1']) assert.ok(frames.has(f), `his walk never shows ${f}`);
  assert.ok(n > 120 && n < 400, `his walk takes ${n} steps`);
  assert.deepEqual([G.cat.st, G.cat.x, G.cat.y, G.cat.dir], ['sit', READY.x + BOOTS.seat[0], READY.y + BOOTS.seat[1], 1], 'he does not sit beside Never Die Guy, facing the way he faces');
  // seen from behind while Never Die Guy's back is turned, and side on while he stands side on
  const sat = new Set();
  for (let i = 0; i < IDLE.ndg.back + IDLE.ndg.front + 40; i++) {
    step(g);
    const back = G.idle.t >= IDLE.ndg.turn && G.idle.t < IDLE.ndg.turn + IDLE.ndg.back;
    assert.equal(g.bootsFrame(G.cat).startsWith('back'), back, 'the two do not look the same way');
    sat.add(g.bootsFrame(G.cat));
  }
  for (const f of ['sit0', 'back0', 'back1']) assert.ok(sat.has(f), `sat, he never shows ${f}`);
  // he is on the picture, and off it he changes nothing else
  const withHim = canvas(g), cat = G.cat;
  G.cat = null;
  const without = canvas(g);
  G.cat = cat;
  let changed = 0, far = 0;
  for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) if (hexAt(g, withHim, x, y) !== hexAt(g, without, x, y)) { changed++; if (Math.abs(x - cat.x) > 12 || y > cat.y + 2 || y < cat.y - 12) far++; }
  assert.ok(changed > 30 && far === 0, `the cat changes ${changed} pixels, ${far} of them away from him`);
  assert.notEqual(before, picture(g));
  // and his white paws read at the game's own size: white on the floor under him, where there was none
  let paws = 0;
  for (let x = cat.x - 8; x <= cat.x + 8; x++) if (hexAt(g, withHim, x, cat.y) === g.C.w.toLowerCase() && hexAt(g, without, x, cat.y) !== g.C.w.toLowerCase()) paws++;
  assert.ok(paws >= 2, `${paws} white pixels of paw are on the screen`);

  // ---- with the others: a quiet place at the edge, away from them ----
  for (const pick of [1, 2]) {
    const h = ready(pick), H = h.G;
    step(h, IDLE.wait + 400);
    assert.deepEqual([H.cat.st, H.cat.x, H.cat.y, H.cat.dir], ['sit', BOOTS.edge[0], READY.y + BOOTS.edge[1], 1], `with ${LEADS[pick]} he does not sit at the edge`);
    assert.ok(H.cat.x < 48 && READY.x - H.cat.x > 70, 'the edge is not at the edge');
    assert.ok(h.bootsFrame(H.cat).startsWith('sit'));
    // another lead, and he gets up and goes to where he sits with them; back, and he comes back
    press(h, pick === 1 ? 'left' : 'right');
    assert.deepEqual([H.pick, H.cat.st, H.cat.plan], [0, 'walk', 'ndg'], 'he stays at the edge with Never Die Guy chosen');
    step(h, 400);
    assert.deepEqual([H.cat.st, H.cat.x], ['sit', READY.x + BOOTS.seat[0]]);
    press(h, 'right');
    step(h, 300);
    assert.deepEqual([H.pick, H.cat.st, H.cat.x], [1, 'sit', BOOTS.edge[0]]);
  }

  // ---- Head out stays the one chosen thing, and never waits: through an idle and through all of his walk ----
  const b = READY.btn;
  for (const [pick, lead] of LEADS.entries()) {
    for (let at = 0; at <= 420; at += 12) {
      const h = ready(pick), H = h.G;
      step(h, IDLE.wait - 6 + at);
      const cv = canvas(h);
      assert.equal(hexAt(h, cv, b.x + 1, b.y + 1), h.C.gr, `${lead}, ${at} steps in: Head out is not filled`);
      assert.equal(hexAt(h, cv, b.x - 2, b.y - 2), h.C.w.toLowerCase(), `${lead}, ${at} steps in: Head out is not the chosen control`);
      for (let y = b.y + b.h + 2; y < h.H; y += 3) for (let x = 0; x < h.W; x += 3) assert.equal(hexAt(h, cv, x, y), h.C.k, 'something is drawn under Head out');
      if (at > 12) assert.ok(H.idle && H.cat, `${lead}: nobody idles and no cat walks ${at} steps in`);
      press(h, (at / 12) % 2 ? 'a' : 'start');
      assert.deepEqual([H.mode, H.lead], ['intro', lead], `${lead}: Head out waited, ${at} steps into the idle and the cat's walk`);
    }
  }

  // ---- a look ----
  // He is drawn at ready and nowhere else, he waits where he sat while a run is out, and the run is the
  // run it would have been: the stand-in's receipt with him seated is its receipt without him
  for (const [pick, lead] of LEADS.entries()) {
    // two games wait at ready as long as each other, and in one of them nobody idles, so no cat comes
    const h = ready(pick), H = h.G, q = ready(pick);
    q.IDLE.wait = Infinity;
    step(h, IDLE.wait + 400); step(q, IDLE.wait + 400);
    assert.ok(H.cat && !q.G.cat);
    const seat = { ...H.cat };
    const run = (v) => {
      v.startRun(lead);
      v.In.bot = v.botPlayer;
      let steps = 0;
      while (v.G.mode !== 'end' && v.G.mode !== 'ready' && steps < 60 * 60 * 30) {
        v.In.poll(); v.update(); steps++;
        if (steps === 400 && v === h) { const one = picture(h), c = H.cat; H.cat = null; assert.equal(picture(h), one, 'the cat is drawn on the street'); H.cat = c; }
      }
      return [v.G.mode, steps, v.G.stage, v.G.kos, v.G.bills, v.G.continues, v.G.frames];
    };
    const his = run(h);
    assert.deepEqual(his, run(q), `${lead}: the receipt moved`);
    assert.equal(his[0], 'end');
    assert.deepEqual({ ...H.cat }, seat, 'he moved while the run was out');
    h.In.bot = null;
    step(h, 100); press(h, 'a');
    assert.deepEqual([H.mode, H.cat.st, H.cat.x], ['ready', 'sit', seat.x], 'he is not where he sat when the run comes back');
  }
  // every frame of him: black, his white paws on the floor, one pale eye where his face shows, and nothing else
  const d = load();
  for (const name of d.BOOTS_ART) {
    const art = d.bootsArt(name), px = art.cv.data, w = art.cv.width, tally = {};
    let paws = 0;
    for (let o = 0; o < px.length; o += 4) if (px[o + 3]) {
      const col = '#' + [0, 1, 2].map((i) => px[o + i].toString(16).padStart(2, '0')).join('');
      tally[col] = (tally[col] || 0) + 1;
      if (col === '#ffffff') { paws++; assert.equal(Math.floor(o / 4 / w), art.ay, `${name} has white off the floor`); }
    }
    assert.ok(paws >= 2 && paws <= 8, `${name} has ${paws} pixels of paw`);
    assert.ok(tally['#000000'] > 40 && tally['#000000'] > 8 * paws, `${name} is not a black cat`);
    assert.deepEqual(Object.keys(tally).filter((c) => !['#000000', '#ffffff', d.C.g3].includes(c)), [], `${name} has another colour`);
    assert.equal(tally[d.C.g3] || 0, name.startsWith('back') ? 0 : 1, `${name}: the eye`);
    assert.equal(d.bootsArt(name), art);
  }
  const build = read('handheld/build.mjs');
  assert.ok(build.includes('for (const name of g.BOOTS_ART) list.push([`boots|${name}`, g.bootsArt(name)]);') && build.includes('BOOTS: g.BOOTS'), 'the handheld build leaves the cat out');
  // No rule reads him, in either language: the cat is named where G is made and in his own step, which
  // throws no dice, makes no sound and moves no screen
  for (const [name, mark, fns] of [['src/50-game.js', '//', /^function updBoots\b/], ['handheld/game.lua', '--', /^local function updBoots\b/]]) {
    let inside = false, made = 0, body = '';
    read(name).split('\n').forEach((ln, i) => {
      if (/^(local )?function |^\w+ = function|^const \w+ = \{$|^local \w+ = \{$/.test(ln)) inside = fns.test(ln);
      const code = ln.includes(mark) ? ln.slice(0, ln.indexOf(mark)) : ln;
      if (/^\s*cat(:| =) (null|nil),$/.test(code)) { made++; return; }
      if (/\bG\.cat\b/.test(code)) assert.ok(inside, `${name}:${i + 1} reads or writes the cat outside his own step: ${ln.trim()}`);
      if (inside) body += code + '\n';
    });
    assert.equal(made, 1, `${name} does not make the cat in one place`);
    assert.ok(body.length > 400 && !/rnd|rng|Sfx|G\.mode\s*=[^=]|startRun|G\.bills|G\.t\b\s*=[^=]|In\./.test(body), `${name}: the cat's step does more than walk him`);
  }
  const draw = read('handheld/draw.lua');
  for (const word of ['local function bootsFrame(c)', 'local function drawBoots(behind)', "quads['boots|' .. name]", 'drawBoots(true)', 'drawBoots(false)']) assert.ok(draw.includes(word), `handheld/draw.lua has no ${word}`);
  assert.ok(read('handheld/game.lua').includes('  updIdle()\n  updBoots()\nend\n'), 'the Lua does not step the cat after every screen');
  // and he has no word on any screen
  const said = sourceFiles().map((f) => read(`src/${f}`)).concat(['game.lua', 'draw.lua'].map((f) => read(`handheld/${f}`))).join('\n');
  assert.ok(!/['"`][^'"`\n]*\bBoots\b[^'"`\n]*['"`]/.test(said.split('\n').filter((ln) => !/^\s*(\/\/|--)/.test(ln)).map((ln) => ln.replace(/(\/\/|--).*$/, '')).join('\n')), 'a string names the cat');
});

// Cloud task 85, December 5, 2026: left alone on its title, the handheld file plays a little of a
// stage by itself, as a cabinet left alone shows its game. One value opens it, which
// handheld/main.lua alone sets: the page's title stays the title, and the site's cabinet has no
// title. The stand-in plays, the lead and the stage are the count's and never the dice's, and it
// is no run: nothing of it is kept, scored or carried into the run that follows.
test('the title plays itself: where the handheld file says so, after twenty seconds untouched, a lead and a stage by the count, with no tune and nothing kept', () => {
  const g0 = load(), { DEMO, LEADS, STAGES } = g0;
  assert.deepEqual([DEMO.wait, DEMO.most, DEMO.word], [1200, 2400, 'Demo']);
  // its door is one value, which the handheld's main file alone sets
  assert.deepEqual([g0.G.demos, g0.G.alone, g0.G.demo, g0.G.played], [false, 0, null, 0]);
  for (const f of sourceFiles()) assert.ok(!/\.demos\s*=[^=]/.test(read(`src/${f}`)), `${f} lets the page play itself`);
  assert.ok(read('handheld/main.lua').includes('Game.G.demos = true'), 'handheld/main.lua no longer lets the title play itself');
  const step = (g, n = 1) => { for (let i = 0; i < n; i++) { g.In.poll(); g.update(); } };
  {
    // the page, left for five minutes, is still its title and has counted nothing
    const g = load();
    step(g, 18000);
    assert.deepEqual([g.G.mode, g.G.demo, g.G.played, g.G.alone], ['title', null, 0, 0]);
  }
  {
    // and where it is set, only a title is left: ready waits as long as it is left
    const g = load();
    g.G.demos = true; g.toReady();
    step(g, 6000);
    assert.deepEqual([g.G.mode, g.G.demo, g.G.played, g.G.alone], ['ready', null, 0, 0]);
  }

  // where it is set: fifteen plays, one after another, on a title nobody touches, with the gore on
  const kept = shelf();
  const g = load({ storage: kept }), { G } = g;
  G.demos = true; G.gore = true;
  const heard = ears(g), tunes = [], music = g.Sfx.music;
  g.Sfx.music = (name) => { tunes.push(name); music(name); };
  const dice = () => { throw new Error('the title asked the game\'s dice for something'); };
  const wrote = kept.writes.length, mused = G.mused, id = G.nextId, pick = G.pick, lead = G.lead;
  const pairs = new Set(), cleared = [];
  let painted = 0;
  for (let n = 0; n < LEADS.length * STAGES.length; n++) {
    const who = `play ${n + 1}`;
    // the wait, to its last step but one: the title, and the dice in nobody's hand
    G.rnd = dice;
    step(g, DEMO.wait - 1);
    assert.deepEqual([G.mode, G.demo, G.alone, G.played], ['title', null, DEMO.wait - 1, n], who);
    // the 1,200th step opens it on the street, with no card before it: the lead and the stage are the count's
    step(g);
    assert.deepEqual([G.mode, G.lead, G.stage, G.played, G.practice, G.paused, G.alone], ['play', LEADS[n % LEADS.length], n % STAGES.length, n + 1, false, false, 0], who);
    assert.ok(G.demo && G.rnd !== dice, `${who} has the title's dice`);
    assert.deepEqual([G.bills, G.kos, G.continues, G.frames, G.cam, G.p.kind], [0, 0, 0, 0, 0, G.lead], who);
    pairs.add(G.lead + ' ' + G.stage);
    let len = 0, last = 'play', won = false;
    while (G.demo) {
      last = G.mode;
      assert.ok(G.mode === 'play' || G.mode === 'clear', `${who} is in ${G.mode}`);
      if (G.mode === 'clear' && G.clearT > 24) won = true;
      // nobody idles in it, no tune is its own, and the paint is as Settings has it
      assert.deepEqual([G.idle, G.tune, G.paused], [null, null, false], who);
      painted = Math.max(painted, G.stains.length + G.drops.length);
      step(g); len++;
      assert.ok(len <= DEMO.most + 1, `${who} went past forty seconds`);
    }
    // forty seconds, or a stage cleared inside them, which has its clear and is not cut short
    if (len <= DEMO.most) { assert.ok(won && last === 'clear', `${who} ended in ${last} after ${len} steps`); cleared.push(`${LEADS[n % LEADS.length]} ${n % STAGES.length}`); }
    else assert.equal(last, 'play', `${who}: the forty seconds cut a clear short`);
    // back at the title, with what a run does not set for itself as it was
    assert.deepEqual([G.mode, G.t, G.alone, G.paused, G.pick, G.lead, G.nextId, G.mused, kept.writes.length], ['title', 0, 0, false, pick, lead, id, mused, wrote], who);
  }
  assert.equal(pairs.size, LEADS.length * STAGES.length, 'fifteen plays did not show every lead on every stage');
  // the stand-in clears four of them inside the forty seconds, today
  assert.deepEqual(cleared, ['sug 1', 'sug 0', 'keith 1', 'keith 4']);
  // the effects are heard and no tune is asked for: every word to the music is to stop it
  assert.ok(tunes.length > 0 && tunes.every((name) => name === null), `a tune was asked for: ${[...new Set(tunes)]}`);
  for (const name of ['hit', 'ko', 'bill', 'clear']) assert.ok(heard.includes(name), `no ${name} was heard`);
  for (const name of ['start', 'pause', 'tick', 'over']) assert.ok(!heard.includes(name), `a ${name} was heard`);
  assert.ok(painted > 0 && G.gore === true, 'the gore was on and nothing was painted');
  {
    // and with the gore off, as Settings has it, nothing is
    const h = load();
    h.G.gore = false;
    h.G.demos = true;
    step(h, DEMO.wait);
    while (h.G.demo) { step(h); assert.equal(h.G.stains.length + h.G.drops.length, 0); }
    assert.equal(h.G.gore, false);
  }

  // the run that follows is the run it was: after two plays, each lead's receipt is a fresh game's
  for (const who of LEADS) {
    const h = load(), fresh = playThrough(who);
    h.G.demos = true;
    step(h, (DEMO.wait + DEMO.most + 1) * 2);
    assert.deepEqual([h.G.mode, h.G.played], ['title', 2]);
    press(h, 'a');
    assert.equal(h.G.mode, 'ready');
    h.G.t = 0;
    h.startRun(who);
    h.In.bot = h.botPlayer;
    let n = 0, tuned = null;
    while (h.G.mode !== 'end' && n < 60 * 60 * 30) { h.In.poll(); h.update(); n++; if (n === 400) tuned = h.G.tune; }
    assert.deepEqual([h.G.mode, n, h.G.stage, h.G.kos, h.G.bills, h.G.continues, h.G.frames], [fresh.mode, fresh.steps, fresh.stage, fresh.kos, fresh.bills, fresh.continues, fresh.frames], `${who}'s receipt moved`);
    // and it has its tune again
    assert.equal(tuned, STAGES[0].music, `${who}'s run has no tune`);
  }

  // the Lua carries it, function for function, and the handheld's file its numbers and its word
  const lua = read('handheld/game.lua'), baked = built.find(([name]) => name === 'baked.lua')[1].toString('utf8');
  for (const word of ['local DEMO = D.DEMO', 'function DEMO.asked()', 'function DEMO.start()', 'function DEMO.over()', 'function DEMO.hands(d)', 'if G.demos and not any then', "if G.demo and G.mode ~= 'play' and G.mode ~= 'clear' then DEMO.over() end"]) assert.ok(lua.includes(word), `handheld/game.lua has no ${word}`);
  assert.ok(/DEMO = \{[^}]*most = 2400[^}]*\}/.test(baked) && /DEMO = \{[^}]*wait = 1200[^}]*\}/.test(baked) && /DEMO = \{[^}]*word = "Demo"[^}]*\}/.test(baked), 'baked.lua has no DEMO');
});

test('the title\'s own play ends at the title on any button, a tap or the lead\'s fall, and the press that ends it starts nothing', () => {
  const { DEMO, W } = load();
  const step = (g, n = 1) => { for (let i = 0; i < n; i++) { g.In.poll(); g.update(); } };
  // a play under way on a title with the slots and the practice room, a hundred steps in, and every sound from here on
  const begun = () => {
    const kept = shelf(), g = load({ storage: kept }), slots = slotStore();
    g.G.demos = true; g.G.rooms = true; g.G.slots = slots;
    step(g, DEMO.wait + 100);
    assert.ok(g.G.demo && g.G.mode === 'play');
    return { g, G: g.G, In: g.In, kept, slots, heard: ears(g) };
  };
  for (const k of ['left', 'right', 'up', 'down', 'a', 'b', 's', 'd', 'start', 'mute']) {
    const { g, G, kept, slots, heard } = begun();
    const muted = g.Sfx.muted, wrote = kept.writes.length;
    press(g, k);
    // the title, on that step: no card, no row moved, no slot open, the sound as it was, nothing kept and nothing heard
    assert.deepEqual([G.mode, G.demo, G.t, G.alone, G.readyAt, G.slotAt, G.slot, G.practice, G.paused, g.Sfx.muted, kept.writes.length, slots.writes, heard.join()],
      ['title', null, 0, 0, 0, 0, null, false, false, muted, wrote, 0, ''], k);
    // and nothing follows it
    step(g, 60);
    assert.deepEqual([G.mode, G.slotAt, G.alone, heard.join()], ['title', 0, 60, ''], k);
    // the title is the title again: its own press opens the slots, and a play wrote nothing in them
    press(g, 'a');
    assert.deepEqual([G.mode, G.practice, slots.sum(), heard.join()], ['slots', false, slotStore().sum(), 'start'], k);
  }
  {
    // a button held down ends it, starts nothing while it is held, and the wait begins when it is let go
    const { g, G, In } = begun();
    In.bot = () => ({ a: true });
    step(g);
    assert.deepEqual([G.mode, G.demo], ['title', null]);
    step(g, 200);
    assert.deepEqual([G.mode, G.alone], ['title', 0]);
    In.bot = null;
    step(g, DEMO.wait - 1);
    assert.deepEqual([G.mode, G.demo], ['title', null]);
    step(g);
    assert.deepEqual([G.mode, G.played, !!G.demo], ['play', 2, true]);
  }
  {
    // a tap is a press
    const { g, G } = begun();
    G.tap = { x: W / 2, y: 100 };
    step(g);
    assert.deepEqual([G.mode, G.demo, G.tap], ['title', null, null]);
    step(g, 30);
    assert.equal(G.mode, 'title');
  }
  {
    // the lead's fall ends it: there is no count to continue, and nobody is asked
    const { g, G, heard } = begun();
    Object.assign(G.p, { hp: 0, st: 'dead', t: 0, hookUsed: true });
    let n = 0;
    while (G.demo && n < 200) { step(g); n++; assert.notEqual(G.mode, 'continue'); }
    assert.ok(n < 200, 'the fall did not end it');
    assert.deepEqual([G.mode, G.continues, G.alone, heard.includes('tick'), heard.includes('over')], ['title', 0, 0, false, false]);
  }
  {
    // on the title, a way pressed is a touch: it chooses nothing, the wait begins again, and the play that
    // comes is a stage of the run, whatever a slot's practice was left at
    const g = load(), { G } = g;
    G.demos = true; G.rooms = true; G.slots = slotStore(); G.drill = g.PRACTICE; G.readyAt = 1;
    step(g, 1000);
    press(g, 'down');
    assert.deepEqual([G.alone, G.mode], [0, 'title']);
    step(g, DEMO.wait - 1);
    assert.equal(G.mode, 'title');
    step(g);
    assert.deepEqual([G.mode, G.stage, G.practice, G.cart, !!G.demo], ['play', 0, false, null, true]);
    press(g, 'b');
    assert.deepEqual([G.mode, G.practice, G.slot], ['title', false, null]);
    press(g, 'a');
    assert.deepEqual([G.mode, G.practice], ['slots', false]);
  }
  {
    // the drawing: the street with no status bar, the title's words over it, and the word that says nobody is playing
    const { g, G } = begun(), { C, H } = g;
    const frame = () => { const [cv, cx] = g.newCanvas(W, H); g.render(cx); return Buffer.from(cv.data); };
    const lit = (pic, draw, [r, gr, b], what) => {
      const [cv, cx] = g.newCanvas(W, H);
      draw(cx);
      let n = 0;
      for (let i = 0; i < cv.data.length; i += 4) if (cv.data[i + 3]) { n++; assert.ok(pic[i] === r && pic[i + 1] === gr && pic[i + 2] === b, `${what} is not whole at ${(i / 4) % W}, ${Math.floor(i / 4 / W)}`); }
      assert.ok(n > 20, `${what} drew nothing`);
    };
    const white = [255, 255, 255], yellow = [0xff, 0xd6, 0x0a], green = [0x30, 0xd1, 0x58];
    while (!g.blinkOn(G.t, 4)) G.t++;
    const shown = frame();
    // a run's bills are in its status bar, and the play has none
    G.bills = 77;
    assert.ok(frame().equals(shown), 'the play shows a status bar');
    const d = G.demo;
    G.demo = null;
    const bar = frame();
    G.bills = 0;
    assert.ok(!frame().equals(bar) && !bar.equals(shown), 'a run shows no status bar');
    G.demo = d;
    lit(shown, (cx) => g.text(cx, DEMO.word, 4, 3, C.w, 1), white, 'the word');
    lit(shown, (cx) => g.text(cx, 'through JC', W / 2, 66, C.w, 2, 1), white, 'the title\'s second line');
    lit(shown, (cx) => g.text(cx, '-Crew', Math.floor((W - g.textW('K-Crew', 5)) / 2) + g.textW('K', 5) + 2 * g.BIG[5], 20, C.w, 5), white, 'the title\'s name');
    lit(shown, (cx) => g.text(cx, g.say().start, W / 2, 206, C.gr, 1, 1), green, 'the way in');
    // a stage cleared inside the play says so under the title's words, where a run says it higher
    G.mode = 'clear'; G.clearT = 30;
    lit(frame(), (cx) => g.text(cx, 'Stage clear', W / 2, 92, C.y, 2, 1), yellow, 'the clear');
    G.demo = null;
    lit(frame(), (cx) => g.text(cx, 'Stage clear', W / 2, 62, C.y, 2, 1), yellow, 'a run\'s clear');
  }
  // the Lua draws the same, and a handheld that loses the screen's focus leaves the play be
  const draw = read('handheld/draw.lua');
  for (const word of ['local function titleName()', 'local function titleStart()', 'local function drawDemo()', 'inked(D.DEMO.word, 4, 3, C.w, 1)', 'if G.demo then drawDemo() else drawHud() end', 'G.demo and 92 or 62']) assert.ok(draw.includes(word), `handheld/draw.lua has no ${word}`);
  assert.ok(read('handheld/main.lua').includes("if G.mode == 'play' and not G.paused and not G.demo then Game.setPause(true) end"), 'a handheld that looks away pauses the title\'s play');
});

// The same task: Settings has a row that plays any sound or tune in the game by its name,
// where somebody gave it one. The handheld's main file does, and the page's card is the
// card it was. It is no setting: nothing is kept, nobody is told, and the fight is the same.
test('the sound test: a row above Back where the handheld file gives Settings one, every sound and tune by its name, and no setting', () => {
  const g0 = load(), { TEST_ROW, W, H } = g0;
  assert.equal(TEST_ROW, 'Sound test');
  assert.deepEqual([g0.G.soundTest, g0.G.testAt, g0.G.testing, g0.G.tune], [false, 0, false, null]);
  for (const f of sourceFiles()) assert.ok(!/\.soundTest\s*=[^=]/.test(read(`src/${f}`)), `${f} gives the page a sound test`);
  assert.ok(read('handheld/main.lua').includes('Game.G.soundTest = true'), 'handheld/main.lua no longer gives Settings its sound test');
  const settings = (h) => { press(h, 'start', 'down', 'a'); assert.equal(h.G.menu, 'settings'); };
  const frame = (h) => { const [cv, cx] = h.newCanvas(W, H); h.render(cx); return Buffer.from(cv.data); };
  {
    // the page: five rows, where they were
    const g = running();
    settings(g);
    assert.deepEqual([...g.menuRows()], ['Sound', 'Speed', 'Buttons', 'Gore', 'Back']);
    assert.deepEqual([...g.menuAt()], [g.MENU_Y, g.MENU_STEP]);
  }

  // the list is the game's own: every sound in the order the game has them, then every tune
  const names = [...g0.soundList()].map(([kind, name]) => kind + ' ' + name);
  assert.deepEqual(names, [...[...g0.Sfx.names].map((name) => 'sound ' + name), ...Object.keys(g0.Sfx.songs).map((name) => 'tune ' + name)]);
  assert.equal(names.length, 34);
  assert.deepEqual([g0.soundName(0), g0.soundName(1), g0.soundName(30), g0.soundName(31), g0.soundName(32), g0.soundName(33)], ['Swing', 'Hit', 'Over', 'Tune a', 'Tune b', 'Tune boss']);
  // each name in the small face's letters, and whole on the row beside the row's own name
  for (let i = 0; i < names.length; i++) {
    const str = g0.soundName(i);
    for (const ch of str) assert.ok(ch === ' ' || g0.GLYPHS[ch], `the small face has no ${ch}`);
    assert.ok(g0.textW(TEST_ROW, 2) + 8 + g0.textW(str) <= g0.MENU_W - 16, `${str} does not fit its row`);
  }

  // where Settings has the row: a run on Jersey Avenue, with its tune, and every word to the sound written down
  const kept = shelf();
  const g = running({ storage: kept }), { G } = g;
  G.soundTest = true;
  assert.equal(G.tune, g.STAGES[0].music);
  const log = [], music = g.Sfx.music, hush = g.Sfx.hush;
  g.Sfx.play = (name) => { log.push('play ' + name); };
  g.Sfx.music = (name) => { log.push('music ' + name); music(name); };
  g.Sfx.hush = (on) => { log.push('hush ' + on); hush(on); };
  const since = () => log.splice(0).join(', ');
  const wrote = kept.writes.length, out = JSON.stringify(g.settingsOut());
  press(g, 'start');
  assert.equal(since(), 'hush true, play pause');
  // the pause card is where it was, and Settings has six rows, closer set, with the row above Back
  assert.deepEqual([...g.menuAt()], [g.MENU_Y, g.MENU_STEP]);
  press(g, 'down', 'a');
  assert.deepEqual([...g.menuRows()], ['Sound', 'Speed', 'Buttons', 'Gore', TEST_ROW, 'Back']);
  assert.deepEqual([...g.menuAt()], [64, 20]);
  press(g, 'down', 'down', 'down');
  assert.deepEqual([G.at, G.testing], [3, false]);
  since();
  // on the row, the room comes up to its whole level and the stage's tune stops, so that what is played is all there is to hear
  press(g, 'down');
  assert.deepEqual([G.at, g.menuRows()[G.at], G.testing, g.valueOf(TEST_ROW)], [4, TEST_ROW, true, 'Swing']);
  assert.equal(since(), 'play select, hush false, music null');
  // right goes through the whole list and round, with the card's blip; the hit button plays what is named and nothing else
  for (let i = 0; i < names.length; i++) {
    const [kind, name] = g.soundList()[i];
    assert.deepEqual([G.testAt, g.valueOf(TEST_ROW)], [i, g.soundName(i)]);
    press(g, 'a');
    assert.equal(since(), kind === 'tune' ? `music null, music ${name}` : `play ${name}`);
    // again, and a tune starts again from its top
    press(g, 'a');
    assert.equal(since(), kind === 'tune' ? `music null, music ${name}` : `play ${name}`);
    press(g, 'right');
    assert.equal(since(), 'music null, play select');
  }
  assert.equal(G.testAt, 0);
  // left from the first is the last
  press(g, 'left');
  assert.deepEqual([G.testAt, g.valueOf(TEST_ROW)], [33, 'Tune boss']);
  since();
  // no setting moved, nothing was kept, and the fight under the card did not go on
  assert.deepEqual([kept.writes.length, JSON.stringify(g.settingsOut()), G.paused, G.menu, G.tune], [wrote, out, true, 'settings', g.STAGES[0].music]);
  assert.ok(!('testAt' in g.settingsOut()) && !out.includes('33'));

  // leaving the row, by any way out, gives the stage its tune again and turns the room down as a pause has it
  press(g, 'a');
  assert.equal(since(), 'music null, music boss');
  press(g, 'up');
  assert.deepEqual([G.at, G.testing], [3, false]);
  assert.equal(since(), 'play select, music a, hush true');
  press(g, 'down');
  assert.equal(since(), 'play select, hush false, music null');
  press(g, 'down');
  assert.deepEqual([g.menuRows()[G.at], G.testing], ['Back', false]);
  assert.equal(since(), 'play select, music a, hush true');
  press(g, 'a');
  assert.deepEqual([G.menu, G.testing], ['pause', false]);
  press(g, 'a', 'down', 'down', 'down', 'down');
  assert.deepEqual([G.menu, g.menuRows()[G.at], G.testing], ['settings', TEST_ROW, true]);
  since();
  // Start closes the card from the row: the tune is back and the room is up
  press(g, 'start');
  assert.deepEqual([G.paused, G.testing, G.testAt], [false, false, 33]);
  assert.equal(since(), 'hush false, music a, hush false, play pause');
  assert.equal(kept.writes.length, wrote);

  {
    // the card with six rows keeps its small print on the screen, with a line about the keeping under it
    const h = running();
    h.G.soundTest = true;
    settings(h);
    const bare = frame(h);
    h.G.kept = ['Kept on the card'];
    const said = frame(h);
    let top = H, bottom = -1;
    for (let i = 0; i < said.length; i += 4) if (said[i] !== bare[i] || said[i + 1] !== bare[i + 1] || said[i + 2] !== bare[i + 2]) { const y = Math.floor(i / 4 / W); top = Math.min(top, y); bottom = Math.max(bottom, y); }
    assert.ok(top >= 64 + 6 * 20 + 4 + 22 - 2 && bottom < H, `the line is drawn from ${top} to ${bottom}, over the card or off the screen`);
    // and the row shows the name chosen: another name is another picture
    h.G.kept = null;
    press(h, 'down', 'down', 'down', 'down');
    const first = frame(h);
    press(h, 'right');
    assert.ok(!frame(h).equals(first), 'the row does not show the name');
  }

  // the fight is the same fight: a card where every sound was tried, and one that was only looked at for as long
  const fight = (tried) => {
    const h = running({ lead: 'sug' });
    h.G.soundTest = true;
    h.In.bot = h.botPlayer;
    const lines = [];
    let n = 0;
    const go = (steps) => { for (let i = 0; i < steps; i++) { h.In.poll(); h.update(); lines.push(stateLine(h, ++n)); } };
    go(300);
    h.In.bot = null;
    press(h, 'start', 'down', 'a', 'down', 'down', 'down', 'down');
    for (let i = 0; i < 40; i++) { if (tried) h.In.press(i % 2 ? 'a' : 'right'); h.In.poll(); h.update(); }
    press(h, 'down', 'a', 'up', 'a');
    assert.deepEqual([h.G.paused, h.G.testAt], [false, tried ? 20 : 0]);
    h.In.bot = h.botPlayer;
    go(3000);
    return lines.join('\n');
  };
  assert.ok(fight(true) === fight(false), 'the sound test moved the fight');

  // no rule speaks to the music but through the one that remembers the tune, and the sound test's two
  const asks = sourceFiles().filter((f) => f !== '45-sfx.js').flatMap((f) => read(`src/${f}`).split('\n').filter((ln) => ln.includes('Sfx.music(')).map((ln) => ln.trim()));
  assert.equal(asks.length, 4, asks.join('\n'));
  assert.equal(asks[0], 'function tune(name) { G.tune = G.demo ? null : name; Sfx.music(G.tune); }');
  assert.ok(asks[1].includes('Sfx.hush(G.paused)') && asks[2].includes('G.testAt') && asks[3].includes("kind === 'tune'"));
  // the Lua carries it, function for function
  const lua = read('handheld/game.lua'), draw = read('handheld/draw.lua');
  for (const word of ['local TEST_ROW = D.TEST_ROW', "local TEST_ROWS = { 'Sound', 'Speed', 'Buttons', 'Gore', TEST_ROW, 'Back' }", 'M.MENU_SIX = { 64, 20 }', 'function M.menuAt()', 'function TEST.list()', 'function TEST.name(i)', 'function TEST.room()', 'function TEST.play(way)', 'local function tune(name)']) assert.ok(lua.includes(word), `handheld/game.lua has no ${word}`);
  assert.equal(lua.split('\n').filter((ln) => ln.includes('Sfx.music(')).length, 4, 'a rule in the Lua speaks to the music itself');
  for (const word of ['local Y, STEP = Game.menuAt()', 'elseif row == D.TEST_ROW then']) assert.ok(draw.includes(word), `handheld/draw.lua has no ${word}`);
  assert.ok(built.find(([name]) => name === 'baked.lua')[1].toString('utf8').includes('TEST_ROW = "Sound test"'), 'baked.lua has no TEST_ROW');
});

// His ask of December 5, 2026: save slots for a profile, three of them, on the handheld alone
// (cloud task 82). The rules are the web game's first and the Lua's after them; test/parity.sh
// walks the slots through both and compares their files line for line, and test/kept.sh plays
// the files under LÖVE through each of the store's three places.
// A step, a press, and a new slot made and opened at ready with the initials AAA.
function slotted({ files = {}, rooms = false } = {}) {
  const g = load(), { G, In } = g, store = slotStore(files);
  const step = (n = 1) => { for (let i = 0; i < n; i++) { In.poll(); g.update(); } };
  const tap = (...keys) => { for (const k of keys) { In.press(k); step(); } };
  // a press a screen takes only after its short wait
  const take = (k = 'a') => { step(13); tap(k); };
  G.slots = store; G.rooms = rooms;
  return { g, G, In, store, step, tap, take, heard: ears(g) };
}

test('a slot\'s file: its form in a first line, a fact a line, a line no build knows kept and written back, and a file that cannot be read is damaged', () => {
  const g = load(), { SLOTS, slotRead, slotText } = g;
  assert.deepEqual([SLOTS.count, SLOTS.form, SLOTS.last, SLOTS.letters, g.PAIRS], [3, 'K-Crew through JC, slot, form 1', 'end=1', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 15]);
  // a new slot's file, and a full one's
  const fresh = { initials: 'KEV', played: 0, best: {}, cleared: {}, bills: 0, marks: {}, post: [], run: null, more: [] };
  assert.equal(slotText(fresh), 'K-Crew through JC, slot, form 1\ninitials=KEV\nplayed=0\nbills=0\nend=1\n');
  const full = [SLOTS.form, 'initials=KEV', 'played=262800', 'best.ndg=2 21 20100 80', 'best.sug=0 38 16924 92', 'cleared.ndg=1 2 3', 'cleared.sug=1 2 3 4 5', 'cleared.keith=4', 'bills=0', SLOTS.last].join('\n') + '\n';
  const got = slotRead(full);
  assert.equal(JSON.stringify([got.initials, got.played, got.best, got.cleared, got.more]),
    JSON.stringify(['KEV', 262800, { ndg: [2, 21, 20100, 80], sug: [0, 38, 16924, 92] }, { ndg: [true, true, true, false, false], sug: [true, true, true, true, true], keith: [false, false, false, true, false] }, []]));
  assert.equal(slotText(got), full);
  assert.equal(g.clearedIn(got), 9);
  // a file from before the slots banked bills has no line for them: it reads as none banked, and is written with the line
  assert.equal(slotText(slotRead(full.replace('bills=0\n', ''))), full);
  // the line break that ends the file may be missing, and nothing else may
  assert.equal(slotText(slotRead(full.slice(0, -1))), full);
  // lines no build knows, wherever they stand, are kept as they were and written back after the ones it does; so are
  // a fact about a lead it does not have and one with no equals sign
  const later = [SLOTS.form, 'theme=dark', 'initials=KEV', 'best.boots=0 1 2 3', 'played=5', 'a line with no equals sign', 'cleared.sug=2', 'cleared.clausen=1', SLOTS.last].join('\n') + '\n';
  const kept = slotRead(later);
  assert.equal(kept.more.join('|'), 'theme=dark|best.boots=0 1 2 3|a line with no equals sign|cleared.clausen=1');
  assert.equal(slotText(kept), [SLOTS.form, 'initials=KEV', 'played=5', 'cleared.sug=2', 'bills=0', 'theme=dark', 'best.boots=0 1 2 3', 'a line with no equals sign', 'cleared.clausen=1', SLOTS.last].join('\n') + '\n');
  assert.equal(slotText(slotRead(slotText(kept))), slotText(kept));
  // cut off anywhere, the file is damaged: only the whole file, or the whole file less its last line break, reads
  for (let n = 0; n < full.length - 1; n++) assert.equal(slotRead(full.slice(0, n)), null, `cut off after ${n} characters, the file still read`);
  // and so is one with another form, no initials, or a fact of its own it cannot read
  const bad = (lines) => [SLOTS.form, ...lines, SLOTS.last].join('\n') + '\n';
  for (const [why, text] of [
    ['nothing', ''], ['not a text', null], ['nonsense', '\u0000ÿ nonsense'], ['another form', full.replace('form 1', 'form 2')], ['the settings\' file', 'sound=0\nspeed=1\nbuttons=2\ngore=0\n'],
    ['no initials', bad(['played=5'])], ['two initials', bad(['initials=KE'])], ['four initials', bad(['initials=KEVN'])], ['small letters', bad(['initials=kev'])], ['a digit', bad(['initials=K3V'])],
    ['a clock below nothing', bad(['initials=KEV', 'played=-5'])], ['a clock in parts', bad(['initials=KEV', 'played=5.5'])], ['a clock of thirteen digits', bad(['initials=KEV', 'played=1234567890123'])], ['a clock of words', bad(['initials=KEV', 'played=long'])],
    ['a best of three', bad(['initials=KEV', 'best.ndg=0 1 2'])], ['a best of five', bad(['initials=KEV', 'best.ndg=0 1 2 3 4'])], ['a best of words', bad(['initials=KEV', 'best.ndg=0 many 2 3'])],
    ['a stage before the first', bad(['initials=KEV', 'cleared.ndg=0'])], ['a stage after the last', bad(['initials=KEV', 'cleared.ndg=6'])], ['a stage of words', bad(['initials=KEV', 'cleared.ndg=one'])],
  ]) assert.equal(slotRead(text), null, `a file with ${why} was read`);
  // the best receipt: fewest continues, then most bills, then the fastest, and one the same is no better
  const { better } = g;
  assert.deepEqual([better([0, 1, 9, 0], [1, 99, 1, 0]), better([1, 99, 1, 0], [0, 1, 9, 0]), better([1, 40, 9, 0], [1, 39, 1, 0]), better([1, 39, 1, 0], [1, 40, 9, 0]), better([1, 40, 8, 0], [1, 40, 9, 0]), better([1, 40, 9, 0], [1, 40, 8, 0]), better([1, 40, 9, 0], [1, 40, 9, 5])],
    [true, false, true, false, true, false, false]);
  // what the screens say of one
  assert.deepEqual([g.bestLine([0, 38, 5400, 41]), g.bestLine([1, 7, 1, 1]), g.bestLine([2, 0, 1, 1])], ['Best: $38 / 0 continues', 'Best: $7 / 1 continue', 'Best: $0 / 2 continues']);
  assert.deepEqual([g.hmm(0), g.hmm(3599), g.hmm(3600), g.hmm(3600 * 59), g.hmm(3600 * 60), g.hmm(262800), g.hmm(3600 * 60 * 100)], ['0:00', '0:00', '0:01', '0:59', '1:00', '1:13', '100:00']);
  // every word a slot's screens show is in the small face, and the Lua has the table and the functions
  const words = (o) => Object.values(o).flatMap((v) => (typeof v === 'string' ? [v] : v && typeof v === 'object' && !Array.isArray(v) ? words(v) : []));
  for (const str of [...words({ ...SLOTS, form: 0, last: 0 }), g.bestLine([0, 38, 1, 1])]) for (const ch of str) assert.ok(ch === ' ' || g.GLYPHS[ch], `the small face has no ${ch}`);
  const lua = read('handheld/game.lua'), baked = built.find(([name]) => name === 'baked.lua')[1].toString('utf8');
  assert.ok(baked.includes('form = "K-Crew through JC, slot, form 1"') && baked.includes('last = "end=1"'), 'baked.lua has no SLOTS');
  for (const word of ['local SLOT, SLOTS = {}, D.SLOTS', 'function SLOT.read(text)', 'function SLOT.text(s)', 'function SLOT.better(a, b)', 'function SLOT.bestLine(b)', 'function SLOT.hmm(steps)', 'function SLOT.keep()', 'function SLOT.stageCleared()', 'function SLOT.settle(cleared)', 'function SLOT.upd()', 'function SLOT.updName()', 'function SLOT.updList()']) {
    assert.ok(lua.includes(word), `handheld/game.lua has no ${word}`);
  }
});

test('the slots: three between the title and ready where the handheld file keeps them, initials once, a card before one is erased, and the page has none', () => {
  // the door is one value, which the handheld's main file alone sets: the page goes from its title to ready
  const g0 = load();
  assert.deepEqual([g0.G.slots, g0.G.slot, g0.G.slotAt, g0.G.erasing, g0.G.naming, g0.G.ask], [null, null, 0, false, null, null]);
  for (const f of sourceFiles()) assert.ok(!/\.slots\s*=[^=]/.test(read(`src/${f}`)), `${f} gives the page its slots`);
  assert.ok(read('handheld/main.lua').includes('Game.G.slots = Slots'), 'handheld/main.lua no longer gives the title its slots');
  press(g0, 'a');
  assert.equal(g0.G.mode, 'ready');
  const picture = (g) => { const [cv, cx] = g.newCanvas(g.W, g.H); g.render(cx); return cv; };
  const same = (a, b) => Buffer.from(a.data.buffer).equals(Buffer.from(b.data.buffer));
  const { SLOTS } = g0, form = SLOTS.form;
  {
    // three empty slots, no Erase row, and the records board's row under them: Down goes round in four. Jump is back at the title
    const { g, G, store, step, tap, take, heard } = slotted();
    tap('a');
    assert.deepEqual([G.mode, G.slotAt, JSON.stringify(G.shelf), heard.join()], ['slots', 0, '[null,null,null]', 'start']);
    const first = picture(g);
    tap('down'); assert.ok(!same(picture(g), first), 'the slot screen does not show which row is chosen');
    tap('down', 'down'); assert.deepEqual([G.slotAt, g.slotRows(), g.eraseRow()], [3, 4, -1]);
    tap('down'); assert.equal(G.slotAt, 0);
    tap('up', 'up'); assert.equal(G.slotAt, 2);
    tap('b'); assert.equal(G.mode, 'title');
    // the press that opened the screen takes nothing on it: a row is taken only after the short wait
    tap('a', 'a'); assert.equal(G.mode, 'slots');
    // an empty slot asks for three initials: up and down change the letter and go round, Hit goes on, Jump back
    take();
    assert.deepEqual([G.mode, G.naming.n, G.naming.at, G.naming.letters.join()], ['name', 2, 0, '0,0,0']);
    const asked = picture(g);
    tap('down'); assert.equal(G.naming.letters[0], 25);
    assert.ok(!same(picture(g), asked), 'the initials do not show the letter');
    tap('up', 'up'); assert.equal(G.naming.letters[0], 1);
    tap('a'); assert.equal(G.mode, 'name', 'Hit took the initials on their first frames');
    take(); assert.equal(G.naming.at, 1);
    tap('right'); assert.equal(G.naming.at, 2);
    tap('right'); assert.equal(G.naming.at, 2);
    tap('left', 'left', 'left'); assert.equal(G.naming.at, 0);
    tap('a', 'up', 'up', 'a', 'b'); assert.deepEqual([G.naming.at, G.naming.letters.join()], [1, '1,2,0']);
    tap('b', 'b'); assert.deepEqual([G.mode, G.naming, store.writes], ['slots', null, 0]);
    // and Start takes them from any letter. The slot is written as it is made, and ready opens with it
    take(); tap('up', 'up', 'up');
    heard.length = 0;
    take('start');
    assert.deepEqual([G.mode, G.slot.n, G.slot.initials, G.readyAt, heard.join()], ['ready', 2, 'DAA', 0, 'start']);
    assert.deepEqual([store.writes, Object.keys(store.files).join(), store.files[2]], [1, '2', `${form}\ninitials=DAA\nplayed=0\nbills=0\nend=1\n`]);
    // a slot with nothing cleared and no room has no practice list, so ready has no second row
    tap('down'); assert.deepEqual([G.readyAt, g.readyRows()], [0, false]);
    // a run, written at its first door, and out by the pause: the slot is shut and its clock written
    step(20); tap('a'); step(30); tap('a');
    assert.equal(G.mode, 'play');
    step(100); tap('start', 'down', 'down', 'a');
    assert.deepEqual([G.mode, G.slot, store.writes, g.slotRead(store.files[2]).played], ['title', null, 3, 100]);
    // the slot is there the next time, with a fourth row that erases and the records board's under it; it opens with no initials asked
    tap('a');
    assert.deepEqual([G.mode, G.slotAt, G.shelf[2].initials, G.shelf[2].played], ['slots', 2, 'DAA', 100]);
    tap('down'); assert.deepEqual([G.slotAt, g.eraseRow()], [3, 3]);
    tap('down'); assert.deepEqual([G.slotAt, g.slotRows()], [4, 5]);
    tap('down'); assert.equal(G.slotAt, 0);
    tap('up', 'up', 'up'); take();
    // it opens on ready with the run its first door kept, and the opening writes nothing
    assert.deepEqual([G.mode, G.slot.initials, store.writes, G.slot.run.stage, g.readyList().join()], ['ready', 'DAA', 3, 1, 'resume,fresh']);
  }
  {
    // the card that asks first. The Erase row asks which, and only a slot that holds something can be chosen
    const whole = `${form}\ninitials=KEV\nplayed=7300\ncleared.sug=1 3\nend=1\n`, cut = `${form}\ninitials=CUT\nplayed=12`;
    const { g, G, store, tap, take } = slotted({ files: { 0: whole, 2: cut } });
    tap('a');
    assert.deepEqual([G.shelf[0].initials, G.shelf[1], G.shelf[2]], ['KEV', null, 'damaged']);
    tap('up', 'up'); assert.equal(G.slotAt, 3);
    take();
    assert.deepEqual([G.mode, G.erasing, G.slotAt], ['slots', true, 0]);
    const which = picture(g);
    tap('down'); assert.equal(G.slotAt, 2);
    tap('down'); assert.equal(G.slotAt, 0);
    tap('up'); assert.equal(G.slotAt, 2);
    tap('up');
    // Jump backs out to the Erase row
    tap('b'); assert.deepEqual([G.erasing, G.slotAt], [false, 3]);
    take(); take();
    assert.deepEqual([G.ask.what, G.ask.n, G.ask.at], ['erase', 0, 0]);
    assert.ok(!same(picture(g), which), 'the card is not drawn');
    // its first row keeps, and is the one chosen: Hit there loses nothing, and so does Jump from the other row
    take();
    assert.deepEqual([G.ask, G.erasing, store.files[0], store.asides.length], [null, true, whole, 0]);
    take(); tap('down', 'b');
    assert.deepEqual([G.ask, store.files[0]], [null, whole]);
    // the press that opens the card takes nothing on it
    take(); tap('down', 'a'); assert.ok(G.ask && store.files[0] === whole, 'the card took a press on its first frames');
    // the second row erases: the file is gone, and the screen is back on that slot's row, now empty
    take();
    assert.deepEqual([G.ask, G.erasing, G.slotAt, 0 in store.files, G.shelf[0], store.asides.length], [null, false, 0, false, null, 0]);
    // a damaged slot is erased the same way, and its file is not deleted: it is set aside whole
    tap('up', 'up'); take(); assert.deepEqual([G.erasing, G.slotAt], [true, 2]);
    take(); tap('down'); take();
    assert.deepEqual([2 in store.files, store.asides.join('|'), G.shelf.join(), G.slotAt], [false, cut, ',,', 2]);
    // with nothing left the Erase row is gone, and the records board's row stands where it stood
    tap('down'); assert.deepEqual([G.slotAt, g.eraseRow(), g.slotRows()], [3, -1, 4]);
    tap('down'); assert.equal(G.slotAt, 0);
  }
  {
    // a damaged slot taken for a new one: the initials, and the file set aside before the new one is written
    const cut = `${form}\ninitials=CUT\nplayed=12`;
    const { G, store, tap, take } = slotted({ files: { 1: cut } });
    tap('a', 'down'); take();
    assert.equal(G.mode, 'name');
    tap('a'); take(); tap('a', 'a');
    assert.deepEqual([G.mode, G.slot.n, store.asides.join('|'), store.files[1]], ['ready', 1, cut, `${form}\ninitials=AAA\nplayed=0\nbills=0\nend=1\n`]);
  }
  {
    // where it cannot be set aside, nothing is written where it stands, and the slots are as they were
    const cut = 'not a slot';
    const { G, store, tap, take } = slotted({ files: { 1: cut } });
    store.aside = () => false;
    tap('a', 'down'); take(); take(); tap('a', 'a');
    assert.deepEqual([G.mode, G.slot, G.shelf[1], store.files[1], store.writes], ['slots', null, 'damaged', cut, 0]);
    // and erasing it leaves it there too
    tap('down', 'down'); take(); take(); tap('down'); take();
    assert.deepEqual([G.shelf[1], store.files[1]], ['damaged', cut]);
  }
  {
    // a store that keeps nothing costs the game nothing: the slot is this visit's, and the run goes on
    const { G, store, step, tap, take } = slotted();
    store.write = () => false;
    tap('a'); take(); take(); tap('a', 'a');
    assert.deepEqual([G.mode, G.slot.initials], ['ready', 'AAA']);
    step(20); tap('a'); step(30); tap('a'); step(50);
    assert.deepEqual([G.mode, G.slot.played], ['play', 50]);
  }
  // a host is told nothing new: the slots and the initials are its title, the list its ready
  const { g, G, tap, take } = slotted();
  tap('a'); assert.equal(g.hostState().split(' ')[0], 'title');
  take(); assert.deepEqual([G.mode, g.hostState().split(' ')[0]], ['name', 'title']);
});

test('a slot keeps each lead\'s best receipt, the stages cleared in a run and the street\'s time; a practice keeps the clock alone, and no rule of a fight reads any of it', () => {
  const g0 = load(), { SLOTS, LEADS, STAGES, PRACTICE } = g0, form = SLOTS.form;
  const blank = () => ({ n: 0, initials: 'AAA', played: 0, best: {}, cleared: {}, bills: 0, marks: {}, post: [], run: null, more: [], dirty: false });
  for (const lead of LEADS) {
    // the stand-in's whole run with a slot open is its run with none, figure for figure
    const g = load(), { G, In } = g, store = slotStore();
    G.slots = store; G.slot = blank();
    g.startRun(lead);
    In.bot = g.botPlayer;
    let n = 0, was = '', paused = 0;
    const wrote = [];
    while (G.mode !== 'end' && n < 60 * 60 * 30) {
      In.poll(); g.update(); n++;
      // a stage is the slot's from the step of its clear, written then
      if (G.mode === 'clear' && was !== 'clear') wrote.push(g.slotRead(store.files[0]).cleared[lead].filter(Boolean).length);
      was = G.mode;
    }
    const plain = playThrough(lead);
    assert.deepEqual([G.mode, G.continues, G.bills, G.frames, G.kos, n], ['end', plain.continues, plain.bills, plain.frames, plain.kos, plain.steps], `${lead}: a slot changed the run`);
    assert.deepEqual(wrote, [1, 2, 3, 4, 5], lead);
    // the receipt is the lead's best, and the clock is the street's steps: the cards between add nothing
    const kept = g.slotRead(store.files[0]);
    assert.deepEqual([kept.best[lead].join(), kept.cleared[lead].join(), kept.played, Object.keys(kept.best).join(), store.writes], [[G.continues, G.bills, G.frames, G.kos].join(), 'true,true,true,true,true', G.frames, lead, 12], lead);
    // twelve writes: the five clears, the four doors after the first (this run began without ready, so its first door was not written), the receipt,
    // and the two that take the clear from the slot onto the records board: the board's, and the slot's with its waiting line gone
    assert.ok(n > G.frames, `${lead}: the clock counted the cards`);
  }
  // a receipt that is no better leaves the best as it was, and a better one takes its place: the run's last clear, by hand
  const last = (best, now) => {
    const g = load(), { G, In } = g, store = slotStore();
    G.slots = store; G.slot = { ...blank(), best: { sug: best } };
    g.startRun('sug'); g.startStage(G.last);
    G.mode = 'clear'; G.clearT = 190; [G.continues, G.bills, G.frames, G.kos] = now;
    In.poll(); g.update();
    assert.equal(G.mode, 'end');
    return [...g.slotRead(store.files[0]).best.sug];
  };
  assert.deepEqual(last([0, 50, 9000, 40], [1, 99, 100, 99]), [0, 50, 9000, 40]);
  assert.deepEqual(last([0, 50, 9000, 40], [0, 49, 100, 99]), [0, 50, 9000, 40]);
  // the clear's own step is one more on the clock
  assert.deepEqual(last([0, 50, 9000, 40], [0, 50, 9000, 99]), [0, 50, 9000, 40]);
  assert.deepEqual(last([0, 50, 9000, 40], [0, 50, 8000, 1]), [0, 50, 8001, 1]);
  assert.deepEqual(last([0, 50, 9000, 40], [0, 51, 99999, 1]), [0, 51, 100000, 1]);
  assert.deepEqual(last([2, 50, 9000, 40], [1, 0, 99999, 0]), [1, 0, 100000, 0]);
  {
    // the clock is the street alone: the pause, its cards, ready and the stage's card add nothing, and Turbo
    // does not stretch it. A game over writes it
    const { g, G, store, step, tap, take } = slotted();
    tap('a'); take(); take(); tap('a', 'a');
    step(200); tap('right', 'left'); step(20); tap('a'); step(30);
    assert.deepEqual([G.mode, G.slot.played], ['intro', 0]);
    tap('a'); step(60);
    assert.equal(G.slot.played, 60);
    tap('start'); step(300); tap('down', 'a'); step(100); tap('down', 'a', 'a');
    assert.deepEqual([G.paused, G.speed, G.slot.played], [true, 2, 60]);
    // the step that closes the pause is the street's again
    tap('start'); step(40);
    assert.deepEqual([G.paused, G.slot.played, G.frames], [false, 101, 101]);
    const p = G.p;
    Object.assign(p, { hp: 0, st: 'dead', t: 0, hookUsed: true });
    let n = 0;
    while (G.mode !== 'continue' && n < 200) { step(); n++; }
    const fell = G.slot.played;
    assert.equal(G.mode, 'continue');
    while (G.mode !== 'over' && n < 2000) { step(); n++; }
    assert.deepEqual([G.mode, G.slot.played, g.slotRead(store.files[0]).played], ['over', fell, fell]);
  }
  {
    // the practice list: the room, where the game has one, and each stage this lead has cleared, by its own name.
    // Another lead's stages are not on it, and a lead with none has no list
    const whole = `${form}\ninitials=KEV\nplayed=7300\nbest.sug=1 30 9000 40\ncleared.sug=1 3\nlater=a line no build knows\nend=1\n`;
    const { g, G, In, store, step, tap, take, heard } = slotted({ files: { 0: whole } });
    const picture = () => { const [cv, cx] = g.newCanvas(g.W, g.H); G.still = 0; g.render(cx); return Buffer.from(cv.data.buffer); };
    tap('a'); take();
    assert.deepEqual([G.mode, LEADS[G.pick], g.readyRows(), JSON.stringify(g.practiceRows())], ['ready', 'ndg', false, '[]']);
    const none = picture();
    tap('right');
    assert.deepEqual([LEADS[G.pick], g.readyRows(), JSON.stringify(g.practiceRows())], ['sug', true, '[0,2]']);
    // ready says her best in a line of its own, which Never Die Guy, with none, does not have
    G.slot.best = {};
    const bare = picture();
    G.slot.best = { sug: [1, 30, 9000, 40] };
    assert.ok(!picture().equals(bare), 'ready does not show the best');
    G.rooms = true;
    assert.equal(JSON.stringify(g.practiceRows()), `[${PRACTICE},0,2]`);
    G.rooms = false;
    // the row is hers: chosen, and then the lead changed to one with no list, Head out is chosen again
    tap('down'); assert.equal(G.readyAt, 1);
    tap('right'); assert.deepEqual([LEADS[G.pick], G.readyAt], ['keith', 0]);
    tap('left', 'down'); step(20); tap('a');
    assert.deepEqual([G.mode, G.listAt], ['list', 0]);
    const listed = picture();
    // two stages and Back: Down goes round in three, and Back, or Jump from anywhere, is ready
    tap('down', 'down'); assert.equal(G.listAt, 2);
    assert.ok(!picture().equals(listed), 'the list does not show which row is chosen');
    take(); assert.deepEqual([G.mode, G.readyAt], ['ready', 1]);
    step(20); tap('a', 'down', 'b'); assert.equal(G.mode, 'ready');
    step(20); tap('a'); assert.deepEqual([G.mode, G.listAt], ['list', 0]);
    // the second place is the third stage: its card, and the stage as a run opens it, on full health with three chambers
    tap('down');
    heard.length = 0;
    take();
    assert.deepEqual([G.mode, G.stage, G.lead, G.practice, G.drill, heard.join()], ['intro', 2, 'sug', true, 2, 'start']);
    step(30); tap('a');
    assert.deepEqual([G.mode, G.p.hp, G.p.chambers, G.bills, G.continues, G.kos], ['play', G.p.maxHp, 3, 0, 0, 0]);
    // put out, she is back at the list: no continue is asked and nothing is over
    step(50);
    Object.assign(G.p, { hp: 0, st: 'dead', t: 0, hookUsed: true });
    const modes = new Set();
    for (let i = 0; i < 80 && G.mode !== 'list'; i++) { step(); modes.add(G.mode); }
    assert.deepEqual([G.mode, [...modes].sort().join(), G.listAt, G.continues], ['list', 'list,play', 1, 0]);
    // the first place, to its clear: the clear's card, and then the list. No receipt, and the next stage is not begun
    tap('up'); take(); step(30); tap('a');
    assert.deepEqual([G.mode, G.stage], ['play', 0]);
    In.bot = g.botPlayer;
    modes.clear();
    for (let i = 0; i < 60 * 60 * 10 && G.mode !== 'list'; i++) { step(); modes.add(G.mode); }
    In.bot = null;
    assert.deepEqual([G.mode, [...modes].sort().join(), G.stage], ['list', 'clear,list,play', 0]);
    // a practice wrote the clock and nothing else: what she has cleared and her best are as they were, and so is the line no build knows
    const kept = g.slotRead(store.files[0]);
    assert.deepEqual([kept.cleared.sug.join(), kept.best.sug.join(), Object.keys(kept.cleared).join(), kept.more.join(), kept.played > 7300, kept.played === G.slot.played],
      ['true,false,true,false,false', '1,30,9000,40', 'sug', 'later=a line no build knows', true, true]);
    // and the run after it is a run: the skyway, with no word of the practice left
    tap('b', 'up'); step(20); tap('a');
    assert.deepEqual([G.mode, G.stage, G.practice, G.bills, G.kos], ['intro', 0, false, 0, 0]);
    // the pause's Exit to menu leaves a practice for the title, the slot shut
    step(30); tap('a', 'start', 'down', 'down', 'a');
    assert.deepEqual([G.mode, G.slot], ['title', null]);
    void none;
  }
});

// Cloud task 83. The game saves by itself at each stage's door, where the handheld file keeps slots: the run
// as it stands there, into the open slot's file, in one write. Ready gives a kept run back from its door, and
// the proof is the stand-in: stopped at every door and brought back by a game that has only the file, it plays
// the unbroken run step for step and ends with the unbroken receipt.
test('a slot keeps the run at each stage door: its facts in the file, and the stand-in stopped and resumed at every door ends with the unbroken receipt', () => {
  const g0 = load(), { SLOTS, RUN, LEADS, STAGES, HEROES, runRead, slotRead, slotText } = g0, form = SLOTS.form;
  const blank = () => ({ n: 0, initials: 'AAA', played: 0, best: {}, cleared: {}, bills: 0, marks: {}, post: [], run: null, more: [], dirty: false });
  // the facts, a line each, between the slot's own and the line that says the file is whole
  const lines = ['run.lead=sug', 'run.stage=3', 'run.seed=1000', 'run.health=77', 'run.chambers=2', 'run.gross=43', 'run.spent=5', 'run.knockouts=31', 'run.steps=6100', 'run.continues=1', 'run.turbo=1', 'run.clock=61', 'run.dice=40', 'run.rules=1', 'run.paid=machine', 'run.had=talk head'];
  const file = (run, more = []) => [form, 'initials=KEV', 'played=7000', 'cleared.sug=1 2', 'bills=12', ...run, ...more, SLOTS.last].join('\n') + '\n';
  const got = slotRead(file(lines));
  assert.equal(JSON.stringify(got.run), JSON.stringify({ rules: g0.RULES, paid: ['machine'], had: ['talk', 'head'], more: [], lead: 'sug', stage: 3, seed: 1000, health: 77, chambers: 2, gross: 43, spent: 5, knockouts: 31, steps: 6100, continues: 1, turbo: 1, clock: 61, dice: 40 }));
  assert.equal(slotText(got), file(lines));
  assert.equal(g0.runLine(got.run), 'Stage 3: ' + STAGES[2].name);
  assert.deepEqual([...RUN.facts], ['stage', 'seed', 'health', 'chambers', 'gross', 'spent', 'knockouts', 'steps', 'continues', 'turbo', 'clock', 'dice']);
  // and the number of the rules it is played under, which a file from before it was kept does not have
  assert.equal(g0.runFits(got.run), true);
  // a line of the run's that no build knows is kept with the run and written back after its own; a name no build knows too
  const later = slotRead(file([...lines.slice(0, 14), 'run.paid=machine toll', 'run.had=talk head', 'run.later=7'], ['later=a line no build knows']));
  assert.deepEqual([[...later.run.paid], [...later.run.more], [...later.more]], [['machine', 'toll'], ['run.later=7'], ['later=a line no build knows']]);
  assert.equal(slotText(later), file([...lines.slice(0, 14), 'run.paid=machine toll', 'run.had=talk head', 'run.later=7'], ['later=a line no build knows']));
  // a slot with no run has no line of one, and a run that does not read is a file that does not read, so a damaged slot: never half a run
  assert.equal(slotRead(file([])).run, null);
  const swap = (name, v) => lines.map((ln) => (ln.startsWith(`run.${name}=`) ? `run.${name}=${v}` : ln));
  for (const [why, bad] of [
    ['no lead', lines.slice(1)], ['a lead nobody is', swap('lead', 'boots')], ['a fact short', lines.filter((ln) => !ln.startsWith('run.clock='))],
    ['a fact twice', [...lines, 'run.stage=3']], ['no stage 0', swap('stage', 0)], ['a fact that is no number', swap('gross', '4x')],
    ['put out at the door', swap('health', 0)], ['rules with no number', swap('rules', 0)], ['rules that are no number', swap('rules', 'new')], ['the rules twice', [...lines, 'run.rules=1']],
    ['more spent than picked up', swap('spent', 44)], ['a claim that is neither', swap('turbo', 2)], ['a name that is no name', swap('paid', 'machine $5')],
    // a name every object has is a fact no build knows, and only that, so a fact twice is still told
    ['a fact no build knows, twice', [...lines, 'run.constructor=1', 'run.constructor=1']],
  ]) assert.equal(slotRead(file(bad)), null, why);
  assert.deepEqual([...slotRead(file([...lines, 'run.constructor=1', 'run.toString=2', 'run.__proto__=3'])).run.more], ['run.constructor=1', 'run.toString=2', 'run.__proto__=3']);
  // a run that reads and that this build cannot take up is closed, and the slot stays: its bills are banked as a fall banks them,
  // $43 less the $5 spent on the $12 the slot had, and what the slot has to write is the slot with no run in it. A run kept under
  // another number of the rules is one; so is one with more health or chambers than the game has now, or a stage past its last
  for (const [why, late] of [
    ['other rules', swap('rules', g0.RULES + 1)], ['a stage past the last', swap('stage', STAGES.length + 1)],
    ['more health than the lead has', swap('health', HEROES.sug.hp + 1)], ['more chambers than the drum', swap('chambers', g0.CHAMBERS + 1)],
  ]) {
    const s = slotRead(file(late));
    assert.deepEqual([s.run, s.bills, s.closed, s.initials, [...s.cleared.sug].join()], [null, 50, true, 'KEV', 'true,true,false,false,false'], why);
    assert.equal(slotText(s), file([]).replace('bills=12', 'bills=50'), why);
    // on the shelf it has that to write, and a slot read whole has nothing
    const g = load(); g.G.slots = slotStore({ 0: file(late), 1: file(lines) });
    g.toSlots();
    assert.deepEqual([g.G.shelf[0].dirty, g.G.shelf[0].run, g.G.shelf[1].dirty, g.G.shelf[1].run.stage, g.G.slots.writes], [true, null, false, 3, 0], why);
    // opened, it is ready as a slot with no run is, and its first write is the slot without the run: banked once, however often it was read
    g.openSlot(0);
    assert.deepEqual([[...g.readyList()][0], g.keepSlot(), g.G.slots.files[0]], ['go', true, file([]).replace('bills=12', 'bills=50')], why);
    assert.equal(slotRead(g.G.slots.files[0]).bills, 50, why);
  }
  // a run kept before the number of the rules was is one kept under the first, and its next door writes the number
  const before = slotRead(file(lines.filter((ln) => !ln.startsWith('run.rules='))));
  assert.deepEqual([before.run.rules, before.run.stage, before.closed], [1, 3, undefined]);
  assert.equal(slotText(before), file(lines));

  // one signature of a step: where the game is and everything a receipt is made of
  const sig = (g) => { const { G } = g, p = G.p; return [G.mode, G.stage, G.t, G.bills, G.spent, G.kos, G.frames, G.continues, Math.round(p.x * 1000), Math.round(p.y * 1000), p.hp, p.chambers, G.foes.length, G.items.length, G.bought, G.chipPaid].join(' '); };
  // the unbroken run with a slot open, then the same run in a new game at every door, each given the file alone
  const stopped = (lead, bot) => {
    const a = load(); a.G.slots = slotStore(); a.G.slot = blank();
    a.startRun(lead); a.keepDoor(); a.In.bot = a[bot];
    const whole = [];
    while (a.G.mode !== 'end' && whole.length < 60 * 60 * 30) { a.In.poll(); a.update(); whole.push(sig(a)); }
    assert.equal(a.G.mode, 'end', `${lead}, ${bot}: the unbroken run did not end`);
    let text = null, at = 0, launches = 0, last = null;
    const doors = [];
    for (; launches < 6; launches++) {
      const g = load(), { G, In } = g, store = slotStore(text ? { 0: text } : {});
      G.slots = store;
      if (text) { G.slot = Object.assign(g.slotRead(text), { n: 0, dirty: false }); doors.push(G.slot.run.stage); g.resumeRun(); }
      else { G.slot = blank(); g.startRun(lead); g.keepDoor(); }
      // the door's word: written, in one write, and what the write holds is the run
      assert.deepEqual([G.door, store.writes, g.slotRead(store.files[0]).run.stage], [true, 1, G.stage + 1], `${lead}, ${bot}: the door of stage ${G.stage + 1}`);
      In.bot = g[bot];
      const from = G.stage;
      while (G.mode !== 'end' && !(G.mode === 'intro' && G.stage !== from)) {
        In.poll(); g.update();
        if (sig(g) !== whole[at]) assert.fail(`${lead}, ${bot}: launch ${launches + 1} parts from the unbroken run at step ${at + 1}: ${sig(g)} for ${whole[at]}`);
        at++;
      }
      text = store.files[0]; last = g;
      if (G.mode === 'end') break;
    }
    assert.deepEqual([doors, at], [[2, 3, 4, 5], whole.length], `${lead}, ${bot}`);
    // the receipt is the unbroken one, banked once, and the slot's file is the unbroken slot's but for its clock's start
    const { G } = last, b = a.G;
    assert.deepEqual([G.continues, G.bills, G.spent, G.frames, G.kos], [b.continues, b.bills, b.spent, b.frames, b.kos], `${lead}, ${bot}: the receipt`);
    const kept = slotRead(text), plain = slotRead(a.G.slots.files[0]);
    assert.deepEqual([kept.run, kept.bills, kept.best[lead].join(), kept.cleared[lead].join()], [null, G.bills, plain.best[lead].join(), plain.cleared[lead].join()], `${lead}, ${bot}: the slot`);
    assert.equal(plain.bills, kept.bills);
    return { bills: G.bills, spent: G.spent, bought: G.bought, chipPaid: G.chipPaid, best: kept.best[lead] };
  };
  for (const lead of LEADS) {
    const r = stopped(lead, 'botPlayer');
    // nothing was sold, so the gross is the take-home, and it is the score
    assert.deepEqual([r.spent, r.best[1]], [0, r.bills], lead);
  }
  // what the outing has paid, by name, comes through every door after it: the machine sells once, and the chipped die pays once
  const shop = stopped('ndg', 'botShopper');
  assert.deepEqual([shop.bought, shop.spent, shop.best[1]], [true, g0.MACHINE.price, shop.bills + g0.MACHINE.price], 'the stand-in that buys');
  const chip = stopped('sug', 'botHunter');
  assert.equal(chip.chipPaid, true, 'the stand-in that stays for the chipped die');

  // a console switched off mid stage costs the run nothing: the file is the door's, and the stage opens as the stage does
  {
    const g = load(), { G, In } = g, store = slotStore();
    G.slots = store; G.slot = blank();
    g.startRun('keith'); g.keepDoor(); In.bot = g.botPlayer;
    while (!(G.mode === 'play' && G.stage === 1 && G.frames > 4000)) { In.poll(); g.update(); }
    const door = g.slotRead(store.files[0]).run;
    assert.ok(door.stage === 2 && G.bills > door.gross && G.kos > door.knockouts, 'the walk is not past its second door');
    const h = load(); h.G.slots = slotStore({ 0: store.files[0] });
    h.G.slot = Object.assign(h.slotRead(store.files[0]), { n: 0, dirty: false });
    h.resumeRun();
    const opens = load(); opens.startRun('keith'); opens.startStage(1);
    assert.deepEqual([h.G.mode, h.G.stage, h.G.lead, h.G.bills, h.G.kos, h.G.frames, h.G.p.hp, h.G.p.chambers, h.G.wave, h.G.foes.length, h.G.cam, h.G.p.x, h.G.p.y],
      ['intro', 1, 'keith', door.gross, door.knockouts, door.steps, door.health, door.chambers, opens.G.wave, opens.G.foes.length, opens.G.cam, opens.G.p.x, opens.G.p.y]);
    // a name a later build wrote into the run is carried to the next door as it was
    h.G.slot.run.paid.push('toll'); h.G.slot.run.more.push('run.later=7');
    h.G.mode = 'clear'; h.G.clearT = 190; h.In.poll(); h.update();
    assert.deepEqual([h.G.mode, h.G.stage, [...h.G.slot.run.paid], [...h.G.slot.run.more]], ['intro', 2, ['toll'], ['run.later=7']]);
  }
  // a store that does not hold the write says so at the door, and the run goes on
  {
    const g = load(), { G } = g, store = slotStore();
    store.write = () => false;
    G.slots = store; G.slot = blank();
    g.startRun('ndg'); g.keepDoor();
    assert.deepEqual([G.door, G.mode], [false, 'intro']);
  }
  // a practice keeps no run, and nor does the title's own play; the page, which has no slots, has no door at all
  {
    const g = load(), { G } = g, store = slotStore();
    G.slots = store; G.slot = blank(); G.practice = true; G.drill = 0;
    g.startRun('ndg'); g.keepDoor();
    assert.deepEqual([G.door, store.writes, G.slot.run], [null, 0, null]);
    const page = running();
    page.keepDoor();
    assert.deepEqual([page.G.door, page.G.slots, page.G.slot], [null, null, null]);
  }
  // the Lua carries it, a function for a function
  const lua = read('handheld/game.lua');
  for (const word of ['local RUN = D.RUN', 'local function setRun(lead)', 'function SLOT.claims()', 'function SLOT.runRead(lines)', 'function SLOT.runLines(r)', 'function SLOT.runLine(r)', 'function SLOT.keepDoor()', 'function SLOT.resumeRun()', 'function SLOT.dropRun()', 'function SLOT.settle(cleared)', 'function SLOT.readyList()']) {
    assert.ok(lua.includes(word), `handheld/game.lua has no ${word}`);
  }
  assert.ok(read('handheld/build.mjs').includes('RUN: g.RUN'), 'the handheld build no longer bakes the run\'s table');
});

// The other half of task 83: the receipt banks the bills, once. The score is the gross, the slot takes the gross
// less what the street sold, and a fall with no continue banks too. One write settles a run: the bills, the
// result and the run's close. And three marks nothing shows yet: a lead's clear at a Turbo speed.
test('the receipt banks the bills once and closes the run, a fall banks too, New run asks first, and a Turbo clear is marked', () => {
  const g0 = load(), { RUN, SLOTS, MACHINE } = g0;
  const blank = () => ({ n: 0, initials: 'AAA', played: 0, best: {}, cleared: {}, bills: 0, marks: {}, post: [], run: null, more: [], dirty: false });
  const picture = (g) => { const [cv, cx] = g.newCanvas(g.W, g.H); g.render(cx); return Buffer.from(cv.data.buffer); };
  // a run at its last clear, by hand: $40 picked up, $5 of it spent at the machine
  const last = (over = {}) => {
    const g = load(), { G, In } = g, store = slotStore();
    G.slots = store; G.slot = Object.assign(blank(), { bills: 100 }, over.slot);
    G.speed = over.speed || 0;
    g.startRun('sug'); g.keepDoor(); g.startStage(G.last); g.keepDoor();
    G.bills = 35; G.spent = 5; G.bought = true; G.kos = 60; G.frames = 9000;
    const step = (n = 1) => { for (let i = 0; i < n; i++) { In.poll(); g.update(); } };
    return { g, G, In, store, step };
  };
  {
    const { g, G, In, store, step } = last();
    const before = store.writes;
    assert.ok(g.slotRead(store.files[0]).run, 'the last door kept no run');
    G.mode = 'clear'; G.clearT = 190; step();
    assert.equal(G.mode, 'end');
    // one write settles it: the take-home banked, the gross as the score, and no run. Two more take the clear onto the records board
    const kept = g.slotRead(store.files[0]);
    assert.deepEqual([store.writes - before, kept.bills, kept.best.sug.join(), kept.run, G.settled], [3, 135, '0,40,9001,60', null, true]);
    assert.ok(!store.files[0].includes('run.'), 'the settled file still holds a line of the run');
    // the receipt says it in three lines, and it stays up without banking again
    assert.equal(g.moneyRows().map((r) => r.slice(0, 2).join(' ')).join(), 'Gross $40,Expenses $5,Take-home $35');
    step(200); g.settle(true);
    assert.deepEqual([store.writes - before, G.slot.bills], [3, 135]);
    In.press('a'); step();
    assert.deepEqual([G.mode, g.readyList().join(), G.slot.bills], ['ready', 'go', 135]);
  }
  {
    // the receipt's three lines are drawn only where a slot banks: the page's receipt is the one line it was
    const { g, G, step } = last();
    G.mode = 'clear'; G.clearT = 190; step(); step(200);
    const banked = picture(g);
    G.slot = null;
    assert.ok(!banked.equals(picture(g)), 'the receipt draws no gross, expenses and take-home');
  }
  {
    // a fall with no continue: the count runs out, the bills in hand are banked, the run is closed, and no best is set
    const { g, G, store, step } = last();
    const before = store.writes;
    G.mode = 'play';
    Object.assign(G.p, { hp: 0, st: 'dead', t: 0, hookUsed: true });
    let n = 0;
    while (G.mode !== 'continue' && n++ < 300) step();
    assert.deepEqual([G.mode, G.slot.bills, !!G.slot.run], ['continue', 100, true]);
    while (G.mode !== 'over' && n++ < 2000) step();
    const kept = g.slotRead(store.files[0]);
    assert.deepEqual([G.mode, kept.bills, kept.run, Object.keys(kept.best).length, G.settled], ['over', 135, null, 0, true]);
    const fell = picture(g);
    G.slot = null;
    assert.ok(!fell.equals(picture(g)), 'the game over draws no gross, expenses and take-home');
    G.slot = kept; Object.assign(kept, { n: 0, dirty: false });
    step(60); g.In.press('a'); step();
    assert.deepEqual([G.mode, g.readyList().join(), kept.bills], ['ready', 'go', 135]);
    // the fall's steps on the clock and the banking are the same write or the one before it: nothing more is written at ready
    assert.ok(store.writes - before <= 2);
  }
  {
    // a continue taken banks nothing: the run goes on
    const { G, store, step, In } = last();
    G.mode = 'play';
    Object.assign(G.p, { hp: 0, st: 'dead', t: 0, hookUsed: true });
    let n = 0;
    while (G.mode !== 'continue' && n++ < 300) step();
    step(40); In.press('a'); step();
    assert.deepEqual([G.mode, G.continues, G.slot.bills, !!G.slot.run, G.settled], ['play', 1, 100, true, false]);
    assert.ok(store.files[0].includes('run.stage=5'));
  }
  {
    // a practice banks nothing and closes nothing
    const { g, G, store } = last();
    const before = store.writes;
    G.practice = true;
    g.settle(true); g.settle(false);
    assert.deepEqual([G.slot.bills, !!G.slot.run, store.writes - before], [100, true, 0]);
  }

  // ready, with a kept run: the lead is the run's and no other, the line is its stage, the button is Resume, and
  // New run is the row under it, behind a card that asks. Keep is first and chosen, and Jump is Keep
  {
    const text = `${SLOTS.form}\ninitials=KEV\nplayed=7300\nbest.sug=0 38 16924 92\ncleared.sug=1 2 3 4 5\nbills=12\nrun.lead=sug\nrun.stage=3\nrun.seed=1000\nrun.health=77\nrun.chambers=2\nrun.gross=43\nrun.spent=5\nrun.knockouts=31\nrun.steps=6100\nrun.continues=1\nrun.turbo=0\nrun.clock=61\nrun.dice=40\nrun.paid=machine\nrun.had=\nend=1\n`;
    const { g, G, store, step, tap, take, heard } = slotted({ files: { 0: text }, rooms: true });
    tap('a'); take();
    assert.deepEqual([G.mode, g.LEADS[G.pick], g.readyList().join(), G.readyAt, store.writes], ['ready', 'sug', 'resume,fresh,list', 0, 0]);
    const first = picture(g);
    tap('left'); assert.equal(g.LEADS[G.pick], 'sug', 'ready let the kept run change its lead');
    tap('right'); assert.equal(g.LEADS[G.pick], 'sug');
    assert.ok(first.equals(picture(g)) || G.idle, 'ready moved');
    tap('down'); assert.equal(G.readyAt, 1);
    assert.ok(!first.equals(picture(g)), 'ready does not show the New run row chosen');
    // the rows do not go round: Down stops at the last, the practice list's, and Up at Resume
    tap('down', 'down'); assert.equal(G.readyAt, 2);
    tap('up', 'up', 'up'); assert.equal(G.readyAt, 0);
    tap('down'); assert.equal(G.readyAt, 1);
    // the card: what is lost, with the kept take-home in it
    take();
    assert.deepEqual([G.mode, G.ask.what, G.ask.at], ['ready', 'fresh', 0]);
    assert.deepEqual([SLOTS.asks.fresh.no, SLOTS.asks.fresh.yes, SLOTS.asks.fresh.head, SLOTS.asks.fresh.note, SLOTS.asks.fresh.bills.join('38')], ['Keep', 'New run', 'Start a new run?', 'The kept run is lost', 'The kept run and its $38 are lost']);
    const asked = picture(g);
    assert.ok(!asked.equals(first));
    // the press that opened it takes nothing on it, and Keep keeps
    tap('a'); assert.ok(G.ask, 'the press that opened the card took its first row');
    take();
    assert.deepEqual([G.ask, !!G.slot.run, store.writes], [null, true, 0]);
    take(); tap('down'); assert.equal(G.ask.at, 1);
    tap('b');
    assert.deepEqual([G.ask, !!G.slot.run, store.writes], [null, true, 0]);
    // New run: the kept run leaves the slot in one write, its bills with it, and ready is ready as it always was
    take(); tap('down'); take();
    const kept = g.slotRead(store.files[0]);
    assert.deepEqual([G.mode, G.ask, G.slot.run, kept.run, kept.bills, store.writes, g.readyList().join(), G.readyAt], ['ready', null, null, null, 12, 1, 'go,list', 0]);
    assert.equal(kept.best.sug.join(), '0,38,16924,92');
    tap('right'); assert.equal(g.LEADS[G.pick], 'keith', 'ready does not give the leads back');
    // and Resume: the run from its door, the bills in hand the gross less the expenses, the machine sold
    const again = slotted({ files: { 0: text } });
    again.tap('a'); again.take(); again.take();
    const H = again.G;
    assert.deepEqual([H.mode, H.lead, H.stage, H.bills, H.spent, H.kos, H.frames, H.continues, H.p.hp, H.p.chambers, H.bought, H.chipPaid, H.door, again.store.writes],
      ['intro', 'sug', 2, 38, 5, 31, 6100, 1, 77, 2, true, false, true, 1]);
    assert.deepEqual([again.heard.filter((h) => h === 'start').length], [3]);
    void heard; void step;
  }
  {
    // the door's small word, on the stage's card: Saved where the write held, Not saved where it did not, and none on the page
    const { g, G, tap, take, store } = slotted();
    tap('a'); take(); take('start'); take();
    assert.deepEqual([G.mode, G.door, RUN.kept, RUN.lost], ['intro', true, 'Saved', 'Not saved']);
    const said = picture(g);
    G.door = null; const bare = picture(g);
    G.door = false; const failed = picture(g);
    assert.ok(!said.equals(bare) && !failed.equals(bare) && !said.equals(failed), 'the stage\'s card does not say whether the run was written');
    void store;
    const page = running();
    assert.equal(page.G.door, null);
  }

  // the Turbo marks. A run that starts at either Turbo speed can earn its lead's mark, and a clear earns it, once
  for (const speed of [1, 2]) {
    const { g, G, store, step } = last({ speed });
    assert.equal(G.turbo, true, `a run at ${g.RATE_NAMES[speed]} cannot earn the mark`);
    G.mode = 'clear'; G.clearT = 190; step();
    const kept = g.slotRead(store.files[0]);
    assert.deepEqual([Object.keys(kept.marks).join(), store.files[0].includes('\nturbo=sug\n')], ['sug', true]);
    // nothing shows it: the slot's row and ready are drawn as they are without it
    const shown = picture(g);
    G.slot.marks = {};
    assert.ok(shown.equals(picture(g)), 'something draws the Turbo mark');
  }
  {
    // a run at Normal earns none; a step played at Normal ends the claim and Turbo does not bring it back; a pass through Normal in the pause's Settings, with no step played, ends nothing
    const normal = last();
    assert.equal(normal.G.turbo, false);
    normal.G.mode = 'clear'; normal.G.clearT = 190; normal.step();
    assert.ok(!normal.store.files[0].includes('turbo='));
    const { g, G, In, step, store } = last({ speed: 2 });
    G.mode = 'play'; step(5);
    assert.equal(G.turbo, true);
    g.setPause(true); G.speed = 0; step(3); G.speed = 1; g.setPause(false); step(2);
    assert.equal(G.turbo, true, 'a look at Normal in Settings ended the claim');
    G.speed = 0; step();
    assert.equal(G.turbo, false);
    G.speed = 2; step(5);
    assert.equal(G.turbo, false, 'Turbo brought the claim back');
    G.mode = 'clear'; G.clearT = 190; step();
    assert.deepEqual([G.mode, store.files[0].includes('turbo=')], ['end', false]);
    void In;
  }
  {
    // a run kept at Turbo comes back with its claim only at a Turbo speed, and a mark already earned stays through anything
    const { g, G, store } = last({ speed: 1, slot: { marks: { ndg: true } } });
    assert.equal(g.slotRead(store.files[0]).run.turbo, 1);
    const text = store.files[0];
    for (const [speed, claim] of [[0, false], [1, true], [2, true]]) {
      const h = load(); h.G.slots = slotStore({ 0: text }); h.G.speed = speed;
      h.G.slot = Object.assign(h.slotRead(text), { n: 0, dirty: false });
      h.resumeRun();
      assert.deepEqual([h.G.turbo, h.slotRead(h.G.slots.files[0]).run.turbo, Object.keys(h.G.slot.marks).join()], [claim, claim ? 1 : 0, 'ndg'], `resumed at ${speed}`);
    }
    void G;
  }
  // nothing spends the banked bills: no rule but the settlement, the banking of a run closed as it is read, and the file's own reading and writing names them
  const js = read('src/50-game.js');
  assert.deepEqual([...js.matchAll(/\bs\.bills\b[^;\n]*/g)].map((m) => m[0].trim()), ['s.bills = n', 's.bills += r.gross - r.spent', 's.bills)', 's.bills += G.bills'], 'something else reads or moves a slot\'s banked bills');
  void MACHINE;
});

// His requirements: "Keep ten full clears per lead and starting kit class, Standard or Equipped. Compare initials,
// bills, continues, and simulation time." One board for the three slots, on the handheld alone (cloud task 84). His
// answers of December 6, 2026: the receipt says where a clear placed, and the title shows the board in turns with
// its own play. test/parity.sh walks the board through both languages, and test/kept.sh plays its file under LÖVE.
test('the records board\'s file: its form in a first line, a clear a line, ten to a lead under one number of the rules, and a file that cannot be read is damaged', () => {
  const g = load(), { BOARD, SLOTS, RULES, boardRead, boardText, boardAdd, boardLines, clearRead, clearText } = g;
  assert.deepEqual([BOARD.n, BOARD.form, BOARD.last, BOARD.kit, BOARD.keep, RULES], [SLOTS.count, 'K-Crew through JC, records, form 1', 'end=1', 'standard', 10, 1]);
  // the number of the rules is one constant beside the rules, typed once
  assert.equal(sourceFiles().map((f) => read(`src/${f}`)).join('\n').split('const RULES = ').length, 2);
  // a clear in its nine words, there and back
  const one = clearRead('sug standard 1 KEV 0 38 5400 41 9120');
  assert.equal(JSON.stringify(one), JSON.stringify({ lead: 'sug', kit: 'standard', rules: 1, initials: 'KEV', fig: [0, 38, 5400, 41], at: 9120 }));
  assert.equal(clearText(one), 'sug standard 1 KEV 0 38 5400 41 9120');
  for (const [why, v] of [['eight words', 'sug standard 1 KEV 0 38 5400 41'], ['ten words', 'sug standard 1 KEV 0 38 5400 41 9120 7'], ['a lead in capitals', 'SUG standard 1 KEV 0 38 5400 41 9120'],
    ['a kit of digits', 'sug 2 1 KEV 0 38 5400 41 9120'], ['no number of the rules', 'sug standard 0 KEV 0 38 5400 41 9120'], ['rules of words', 'sug standard one KEV 0 38 5400 41 9120'],
    ['two initials', 'sug standard 1 KE 0 38 5400 41 9120'], ['small initials', 'sug standard 1 kev 0 38 5400 41 9120'], ['bills of words', 'sug standard 1 KEV 0 many 5400 41 9120'],
    ['a time below nothing', 'sug standard 1 KEV 0 38 -5 41 9120'], ['no clock', 'sug standard 1 KEV 0 38 5400 41 '], ['two spaces', 'sug standard 1 KEV  0 38 5400 41 9120'], ['nothing', '']]) {
    assert.equal(clearRead(v), null, `a clear with ${why} was read`);
  }
  // an empty board's file, and one with a line
  const empty = () => ({ lines: [], more: [], dirty: false });
  assert.equal(boardText(empty()), `${BOARD.form}\nend=1\n`);
  assert.equal(JSON.stringify(boardRead(`${BOARD.form}\nend=1\n`)), JSON.stringify(empty()));
  const c = (lead, initials, cont, bills, steps, at, over = {}) => ({ lead, kit: 'standard', rules: RULES, initials, fig: [cont, bills, steps, 50], at, ...over });
  // the order is a slot's best's: fewest continues, then most bills, then the fastest; one that ties stands under the one that was there
  const b = empty();
  assert.deepEqual([boardAdd(b, c('sug', 'AAA', 1, 50, 900, 1)), b.dirty], [1, true]);
  assert.equal(boardAdd(b, c('sug', 'BBB', 0, 10, 999, 2)), 1);
  assert.equal(boardAdd(b, c('sug', 'CCC', 1, 60, 999, 3)), 2);
  assert.equal(boardAdd(b, c('sug', 'DDD', 1, 60, 800, 4)), 2);
  assert.equal(boardAdd(b, c('sug', 'EEE', 1, 60, 800, 5)), 3);
  assert.equal(boardAdd(b, c('sug', 'FFF', 2, 999, 1, 6)), 6);
  assert.equal(boardLines(b, 'sug').map((o) => o.initials).join(), 'BBB,DDD,EEE,CCC,AAA,FFF');
  // each lead has a board of its own, and so has each kit and each number of the rules: the screen's is the standard kit under the rules as they are
  assert.equal(boardAdd(b, c('ndg', 'GGG', 5, 1, 1, 7)), 1);
  assert.equal(boardAdd(b, c('sug', 'HHH', 0, 999, 1, 8, { kit: 'equipped' })), 1);
  assert.equal(boardAdd(b, c('sug', 'III', 0, 999, 1, 9, { rules: RULES + 1 })), 1);
  assert.deepEqual([boardLines(b, 'sug').length, boardLines(b, 'ndg').map((o) => o.initials).join(), boardLines(b, 'keith').length], [6, 'GGG', 0]);
  // a clear the board already has is not put there again, and answers with the place it has
  b.dirty = false;
  assert.deepEqual([boardAdd(b, c('sug', 'EEE', 1, 60, 800, 5)), b.dirty, b.lines.length], [3, false, 9]);
  // the same figures at another moment of the slot's clock are another clear
  assert.deepEqual([boardAdd(b, c('sug', 'EEE', 1, 60, 800, 55)), b.dirty, b.lines.length], [4, true, 10]);
  // ten to a board: the eleventh goes, and one that does not make the ten is not written
  const ten = empty();
  for (let i = 0; i < 10; i++) assert.equal(boardAdd(ten, c('keith', 'KEV', 1, 100 - i, 500, i)), i + 1);
  ten.dirty = false;
  assert.deepEqual([boardAdd(ten, c('keith', 'LOW', 1, 5, 500, 77)), ten.dirty, ten.lines.length], [0, false, 10]);
  assert.deepEqual([boardAdd(ten, c('keith', 'TOP', 0, 5, 500, 78)), ten.dirty, ten.lines.length], [1, true, 10]);
  assert.equal(boardLines(ten, 'keith').map((o) => o.initials + o.fig[1]).join(), 'TOP5,KEV100,KEV99,KEV98,KEV97,KEV96,KEV95,KEV94,KEV93,KEV92');
  // another board's lines are not counted among them, and are not the ones that go
  assert.equal(boardAdd(ten, c('ndg', 'NDG', 9, 0, 1, 79)), 1);
  assert.equal(boardAdd(ten, c('keith', 'MID', 1, 96, 400, 80)), 6);
  assert.deepEqual([ten.lines.length, boardLines(ten, 'ndg').length, boardLines(ten, 'keith').map((o) => o.fig[1]).join()], [11, 1, '5,100,99,98,97,96,96,95,94,93']);
  // there and back: the file is the board, line for line
  const text = boardText(b), back = boardRead(text);
  assert.equal(text.split('\n')[1], 'clear=sug standard 1 BBB 0 10 999 50 2');
  assert.deepEqual([text.split('\n').length, boardText(back), back.dirty], [13, text, false]);
  // the line break that ends the file may be missing, and nothing else may: cut off anywhere, the file is damaged
  assert.equal(boardText(boardRead(text.slice(0, -1))), text);
  for (let n = 0; n < text.length - 1; n++) assert.equal(boardRead(text.slice(0, n)), null, `cut off after ${n} characters, the board still read`);
  // a line no build knows is kept and written back after the clears, and so is a clear for a lead this build does not have
  const later = [BOARD.form, 'theme=dark', 'clear=boots standard 1 KEV 0 1 2 3 4', 'clear=sug standard 1 KEV 0 38 5400 41 9120', 'a line with no equals sign', BOARD.last].join('\n') + '\n';
  const kept = boardRead(later);
  assert.deepEqual([kept.lines.length, kept.more.join('|')], [1, 'theme=dark|clear=boots standard 1 KEV 0 1 2 3 4|a line with no equals sign']);
  assert.equal(boardText(kept), [BOARD.form, 'clear=sug standard 1 KEV 0 38 5400 41 9120', 'theme=dark', 'clear=boots standard 1 KEV 0 1 2 3 4', 'a line with no equals sign', BOARD.last].join('\n') + '\n');
  // a file somebody put out of order is read into order, the same clear twice is one, and more than ten are ten
  const mixed = boardRead([BOARD.form, 'clear=sug standard 1 LOW 3 1 1 1 1', 'clear=sug standard 1 TOP 0 1 1 1 2', 'clear=sug standard 1 TOP 0 1 1 1 2', BOARD.last].join('\n'));
  assert.equal(mixed.lines.map((o) => o.initials).join(), 'TOP,LOW');
  // and a file with another form, or a clear it cannot read, is damaged
  for (const [why, t] of [['nothing', ''], ['not a text', null], ['a slot\'s form', `${SLOTS.form}\ninitials=KEV\nend=1\n`], ['another form', text.replace('form 1', 'form 2')],
    ['a clear that does not read', `${BOARD.form}\nclear=sug standard 1 KEV 0 38\nend=1\n`], ['an empty clear', `${BOARD.form}\nclear=\nend=1\n`]]) {
    assert.equal(boardRead(t), null, `a board with ${why} was read`);
  }
  // the place as the receipt says it
  assert.deepEqual([1, 2, 3, 4, 9, 10].map(g.nth), ['1st', '2nd', '3rd', '4th', '9th', '10th']);
  // a slot's file carries a clear that waits for the board in the same nine words, and a file from before the board reads as it did
  const slot = g.slotRead(`${SLOTS.form}\ninitials=KEV\nplayed=9\nbills=0\npost=sug standard 1 KEV 0 38 5400 41 9120\npost=boots standard 1 KEV 0 1 2 3 4\nend=1\n`);
  assert.deepEqual([slot.post.map(clearText).join('|'), slot.more.join('|')], ['sug standard 1 KEV 0 38 5400 41 9120', 'post=boots standard 1 KEV 0 1 2 3 4']);
  assert.equal(g.slotText(slot), `${SLOTS.form}\ninitials=KEV\nplayed=9\nbills=0\npost=sug standard 1 KEV 0 38 5400 41 9120\npost=boots standard 1 KEV 0 1 2 3 4\nend=1\n`);
  assert.equal(g.slotRead(`${SLOTS.form}\ninitials=KEV\npost=sug standard 1 KEV 0 38\nend=1\n`), null, 'a slot with a waiting clear that does not read was opened');
  assert.deepEqual(g.slotRead(`${SLOTS.form}\ninitials=KEV\nend=1\n`).post.length, 0);
  // every word the board's screens show is in the small face, and the Lua has the table and the functions
  const words = (o) => Object.values(o).flatMap((v) => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.filter((w) => typeof w === 'string') : []));
  for (const str of [...words({ ...BOARD, form: '', last: '', kit: '' }), ...g.say().board, '10th in the records']) for (const ch of str) assert.ok(ch === ' ' || g.GLYPHS[ch], `the small face has no ${ch}`);
  const lua = read('handheld/game.lua'), baked = built.find(([name]) => name === 'baked.lua')[1].toString('utf8');
  assert.ok(baked.includes('form = "K-Crew through JC, records, form 1"') && /RULES = 1\b/.test(baked), 'baked.lua has no BOARD, or no number of the rules');
  for (const word of ['function SLOT.clearRead(v)', 'function SLOT.clearText(c)', 'function SLOT.boardAdd(b, c)', 'function SLOT.boardRead(text)', 'function SLOT.boardText(b)', 'function SLOT.readBoard()', 'function SLOT.boardLines(b, lead)', 'function SLOT.post(s)', 'function SLOT.nth(n)', 'function SLOT.showBoard()', 'function SLOT.updBoard()']) {
    assert.ok(lua.includes(word), `handheld/game.lua has no ${word}`);
  }
});

// A store that also tells every write in its order: which file, and what it held.
function tellingStore(files = {}) {
  const store = slotStore(files), told = [], write = store.write;
  store.write = (n, text) => { told.push([n, text]); return write(n, text); };
  return { store, told };
}

test('a full clear goes onto the board through the write that settles its receipt, once, and a console switched off between the two writes loses nothing and doubles nothing', () => {
  const g0 = load(), { BOARD, SLOTS, LEADS } = g0, B = BOARD.n;
  const blank = () => ({ n: 0, initials: 'KEV', played: 0, best: {}, cleared: {}, bills: 100, marks: {}, post: [], run: null, more: [], dirty: false });
  const picture = (g) => { const [cv, cx] = g.newCanvas(g.W, g.H); g.render(cx); return Buffer.from(cv.data.buffer); };
  // a run at its last clear, by hand, in the first slot: $40 picked up, $5 of it spent
  const last = ({ files = {}, slot = {}, lead = 'sug', bills = 35 } = {}) => {
    const g = load(), { G, In } = g, { store, told } = tellingStore(files);
    G.slots = store; G.slot = Object.assign(blank(), slot);
    g.startRun(lead); g.keepDoor(); g.startStage(G.last); g.keepDoor();
    G.bills = bills; G.spent = 5; G.bought = true; G.kos = 60; G.frames = 9000; G.slot.played = 9000;
    const step = (n = 1) => { for (let i = 0; i < n; i++) { In.poll(); g.update(); } };
    const clear = () => { told.length = 0; G.mode = 'clear'; G.clearT = 190; step(); assert.equal(G.mode, 'end'); };
    return { g, G, In, store, told, step, clear };
  };
  const line = 'sug standard 1 KEV 0 40 9001 60 9001';
  {
    // the page has no board, and a run with no slot open places nowhere
    assert.deepEqual([g0.G.board, g0.G.boardAt, g0.G.show, g0.G.shown, g0.G.turns, g0.G.placed], [null, 0, null, 0, 0, 0]);
    assert.equal(g0.post({ post: [g0.clearRead(line)] }), 0);
  }
  {
    const { g, G, In, store, told, step, clear } = last();
    clear();
    // three writes, in this order. The first is the slot's, and it is the whole settlement: the take-home banked, the best set,
    // the run closed, and the clear set down as a line that waits for the board
    assert.equal(told.map(([n]) => n).join(), `0,${B},0`);
    const first = g.slotRead(told[0][1]);
    assert.deepEqual([first.bills, first.best.sug.join(), first.run, first.post.map(g.clearText).join('|')], [135, '0,40,9001,60', null, line]);
    assert.ok(told[0][1].includes(`\npost=${line}\n`));
    // the second is the board's, with the line; the third is the slot's again, with the line gone
    assert.equal(told[1][1], `${BOARD.form}\nclear=${line}\nend=1\n`);
    assert.ok(!told[2][1].includes('post=') && told[2][1] === told[0][1].replace(`post=${line}\n`, ''));
    assert.deepEqual([G.placed, G.slot.post.length, store.files[B]], [1, 0, told[1][1]]);
    // the receipt says where it placed, under its rule, once its rows are up; and a receipt opened twice writes one line
    const before = picture(g);
    step(200);
    const after = picture(g);
    G.placed = 0;
    assert.ok(!picture(g).equals(after), 'the receipt does not say where the clear placed');
    G.placed = 1;
    assert.ok(!before.equals(after));
    told.length = 0;
    g.settle(true); g.settle(true);
    assert.deepEqual([told.length, g.boardRead(store.files[B]).lines.length], [0, 1]);
    // and the next run starts with no place
    In.press('a'); step(); assert.equal(G.mode, 'ready');
    step(13); In.press('a'); step();
    assert.deepEqual([G.mode, G.placed], ['intro', 0]);
  }
  {
    // switched off after the first write: the slot holds the settled run and the line, and the board has nothing. The next
    // time the slot screen opens, the line goes onto the board and leaves the slot
    const { told, clear } = last();
    clear();
    const g = load(), { G } = g, { store, told: now } = tellingStore({ 0: told[0][1] });
    G.slots = store;
    press(g, 'a');
    assert.equal(G.mode, 'slots');
    assert.deepEqual([now.map(([n]) => n).join(), store.files[B], store.files[0], G.shelf[0].post.length, G.shelf[0].bills], [`${B},0`, told[1][1], told[2][1], 0, 135]);
    assert.equal(g.boardLines(G.board, 'sug').length, 1);
  }
  {
    // switched off after the second: the board has the line and the slot still holds it. It is not put there twice
    const { told, clear } = last();
    clear();
    const g = load(), { G } = g, { store, told: now } = tellingStore({ 0: told[0][1], [B]: told[1][1] });
    G.slots = store;
    press(g, 'a');
    assert.deepEqual([now.map(([n]) => n).join(), store.files[B], store.files[0]], ['0', told[1][1], told[2][1]]);
    // and opening the slot screen again writes nothing
    press(g, 'b', 'a');
    assert.deepEqual([G.mode, now.length], ['slots', 1]);
  }
  {
    // a line that waits in a slot that is not the one opened is posted too, and each slot's initials stand on its own line
    const waiting = (initials, v) => `${SLOTS.form}\ninitials=${initials}\nplayed=5\nbills=0\npost=${v}\nend=1\n`;
    const g = load(), { G } = g, { store } = tellingStore({ 1: waiting('AAA', 'ndg standard 1 AAA 1 30 800 9 5'), 2: waiting('ZED', 'ndg standard 1 ZED 0 20 900 9 5') });
    G.slots = store;
    press(g, 'a');
    assert.deepEqual([g.boardLines(G.board, 'ndg').map((o) => o.initials).join(), store.files[1].includes('post='), store.files[2].includes('post=')], ['ZED,AAA', false, false]);
  }
  {
    // where it places: the second clear of a lead goes over or under the first by the comparison, and another lead's board is its own
    const board = `${BOARD.form}\nclear=sug standard 1 TOP 0 99 100 1 1\nclear=sug standard 1 LOW 4 1 100 1 1\nclear=ndg standard 1 NDG 0 999 1 1 1\nend=1\n`;
    const a = last({ files: { [B]: board } });
    a.clear();
    assert.deepEqual([a.G.placed, a.g.boardLines(a.G.board, 'sug').map((o) => o.initials).join(), a.g.boardLines(a.G.board, 'ndg').length], [2, 'TOP,KEV,LOW', 1]);
    const k = last({ files: { [B]: board }, lead: 'keith' });
    k.clear();
    assert.deepEqual([k.G.placed, k.g.boardLines(k.G.board, 'keith').map((o) => o.initials).join()], [1, 'KEV']);
    // a board of ten better ones: the clear places nowhere, the receipt has no line for it, and the board is not written
    const full = [BOARD.form, ...Array.from({ length: 10 }, (_, i) => `clear=sug standard 1 TOP 0 ${90 - i} 100 1 ${i}`), BOARD.last].join('\n') + '\n';
    const f = last({ files: { [B]: full } });
    f.clear();
    assert.deepEqual([f.G.placed, f.told.map(([n]) => n).join(), f.store.files[B], f.G.slot.post.length], [0, '0,0', full, 0]);
    f.step(200);
    const shown = picture(f.g);
    f.G.placed = 3;
    assert.ok(!picture(f.g).equals(shown));
    // lines earned under another number of the rules are kept, and are no part of the ten
    const old = [BOARD.form, ...Array.from({ length: 10 }, (_, i) => `clear=sug standard 2 OLD 0 ${90 - i} 100 1 ${i}`), BOARD.last].join('\n') + '\n';
    const o = last({ files: { [B]: old } });
    o.clear();
    assert.deepEqual([o.G.placed, o.g.boardRead(o.store.files[B]).lines.length, o.store.files[B].split('OLD').length - 1], [1, 11, 10]);
  }
  {
    // a board that cannot be read is set aside whole before the line is written where it stood, and never deleted
    const cut = `${BOARD.form}\nclear=sug standard 1 TOP 0 99`;
    const { G, store, told, clear } = last({ files: { [B]: cut } });
    clear();
    assert.deepEqual([store.asides.join('|'), store.files[B], G.placed, told.map(([n]) => n).join()], [cut, `${BOARD.form}\nclear=${line}\nend=1\n`, 1, `0,${B},0`]);
  }
  {
    // where it cannot be set aside, nothing is written where it stands: the clear waits in the slot, and the run is settled all the same
    const cut = 'not a board';
    const { g, G, store, told, clear } = last({ files: { [B]: cut } });
    store.aside = () => false;
    clear();
    assert.deepEqual([store.files[B], G.placed, told.map(([n]) => n).join(), G.slot.post.length, g.slotRead(store.files[0]).post.length, g.slotRead(store.files[0]).bills, G.board], [cut, 0, '0', 1, 1, 135, 'damaged']);
  }
  {
    // a console that will not hold the board: the clear waits in the slot, and the game plays on
    const { g, G, store, told, clear } = last();
    const write = store.write;
    store.write = (n, text) => (n === B ? false : write(n, text));
    clear();
    assert.deepEqual([B in store.files, G.placed, G.slot.post.length, g.slotRead(store.files[0]).post.length], [false, 1, 1, 1]);
    assert.equal(told.map(([n]) => n).join(), '0');
  }
  {
    // a fall with no continue is no clear: it banks, and the board is not written. Nor is it by a practice, or by the title's own play
    const { g, G, store, told, step } = last();
    told.length = 0;
    G.mode = 'continue'; G.count = 1; step();
    assert.deepEqual([G.mode, told.map(([n]) => n).join(), B in store.files, G.placed, g.slotRead(store.files[0]).bills], ['over', '0', false, 0, 135]);
    const p = last();
    p.told.length = 0; p.G.practice = true; p.g.settle(true);
    assert.deepEqual([p.told.length, p.G.placed], [0, 0]);
    const d = last();
    d.told.length = 0; d.G.demo = { t: 0 }; d.g.settle(true);
    assert.deepEqual([d.told.length, d.G.placed], [0, 0]);
  }
  // whole runs: the stand-in clears with each lead in turn, each from a slot of its own, and each clear is its lead's first line,
  // with the figures of its receipt. No rule of a fight reads the board: the receipts are the ones a run with no slot ends with
  const store = slotStore();
  for (const [i, lead] of LEADS.entries()) {
    const bare = playThrough(lead);
    const g = load(), { G, In } = g;
    G.slots = store; G.slot = Object.assign(blank(), { n: i, initials: ['AAA', 'BBB', 'CCC'][i] });
    g.startRun(lead); In.bot = g.botPlayer;
    let n = 0;
    while (G.mode !== 'end' && n++ < 60 * 60 * 30) { In.poll(); g.update(); }
    assert.deepEqual([G.mode, G.bills, G.kos, G.frames, G.continues], ['end', bare.bills, bare.kos, bare.frames, bare.continues], lead);
    const lines = g.boardLines(g.readBoard(), lead);
    assert.deepEqual([lines.length, G.placed, g.clearText(lines[0])], [1, 1, [lead, 'standard', 1, G.slot.initials, G.continues, G.bills + G.spent, G.frames, G.kos, G.frames].join(' ')], lead);
  }
  assert.equal(g0.boardRead(store.files[B]).lines.length, 3);
});

test('the board\'s screen: the slot screen\'s last row opens it, a lead at a time, and the title shows it in turns with its own play, where there is a line to show', () => {
  const g0 = load(), { BOARD, DEMO, LEADS, HEROES } = g0, B = BOARD.n;
  assert.deepEqual([BOARD.row, BOARD.head, BOARD.cols.join(), BOARD.open, BOARD.placed, BOARD.show], ['Records', 'Records', 'Initials,Bills,Continues,Time', 'Open', ' in the records', 600]);
  const picture = (g) => { const [cv, cx] = g.newCanvas(g.W, g.H); g.render(cx); return Buffer.from(cv.data.buffer); };
  const board = `${BOARD.form}\nclear=sug standard 1 KEV 0 99 7260 1 1\nclear=sug standard 1 AAA 2 15 3600 1 1\nclear=keith standard 1 KEV 1 40 9000 1 1\nend=1\n`;
  {
    // from the slot screen: the last row, whether or not a slot holds anything. Left and right go round the three leads
    const { g, G, store, tap, take, heard } = slotted({ files: { [B]: board } });
    tap('a'); tap('up');
    assert.deepEqual([G.mode, G.slotAt, g.slotRows()], ['slots', 3, 4]);
    const rows = picture(g);
    // the press that opened the slots takes nothing, and after the short wait Hit opens the board on the lead it last showed
    tap('a'); assert.equal(G.mode, 'slots');
    heard.length = 0;
    take();
    assert.deepEqual([G.mode, G.boardAt, G.show, heard.join(), store.writes], ['board', 0, null, 'select', 0]);
    const ndg = picture(g);
    assert.ok(!ndg.equals(rows));
    tap('right'); assert.equal(G.boardAt, 1);
    const sug = picture(g);
    assert.ok(!sug.equals(ndg), 'a board with lines is drawn as an empty one');
    tap('right'); assert.equal(G.boardAt, 2);
    tap('right'); assert.equal(G.boardAt, 0);
    assert.ok(picture(g).equals(ndg));
    tap('left'); assert.deepEqual([G.boardAt, heard.filter((s) => s === 'select').length], [2, 5]);
    // up and down do nothing. Jump goes back at once, to the row it was opened from; Hit and Start go back after the short wait
    tap('up', 'down'); assert.deepEqual([G.mode, G.boardAt], ['board', 2]);
    tap('b'); assert.deepEqual([G.mode, G.slotAt], ['slots', 3]);
    take(); tap('a'); assert.equal(G.mode, 'board');
    take(); assert.equal(G.mode, 'slots');
    take(); take('start'); assert.deepEqual([G.mode, G.boardAt, store.writes], ['slots', 2, 0]);
    // a host is told nothing new: the board is its title
    take(); assert.deepEqual([G.mode, g.hostState().split(' ')[0]], ['board', 'title']);
    // a board that cannot be read says so, and is not written over by a look
    const bad = slotted({ files: { [B]: 'not a board' } });
    bad.tap('a'); bad.tap('up'); bad.take();
    assert.deepEqual([bad.G.mode, bad.G.board, bad.store.files[B], bad.store.writes, bad.store.asides.length], ['board', 'damaged', 'not a board', 0, 0]);
    assert.ok(!picture(bad.g).equals(ndg));
    // under the Erase row once a slot holds something
    const used = slotted({ files: { 0: `${g.SLOTS.form}\ninitials=KEV\nend=1\n` } });
    used.tap('a'); used.tap('up');
    assert.deepEqual([used.G.slotAt, used.g.slotRows(), used.g.eraseRow()], [4, 5, 3]);
    used.take(); assert.equal(used.G.mode, 'board');
  }
  const step = (g, n = 1) => { for (let i = 0; i < n; i++) { g.In.poll(); g.update(); } };
  // a title on the handheld: it plays itself, and it has slots
  const cabinet = (files) => {
    const g = load({ storage: shelf() }), store = slotStore(files);
    g.G.demos = true; g.G.slots = store;
    return { g, G: g.G, In: g.In, store, heard: ears(g) };
  };
  {
    // an empty board has no turn: the title plays, and plays again
    const { g, G, store } = cabinet({});
    for (let n = 0; n < 3; n++) {
      step(g, DEMO.wait); assert.deepEqual([G.mode, !!G.demo, G.played, G.shown], ['play', true, n + 1, 0]);
      press(g, 'a'); assert.equal(G.mode, 'title');
    }
    assert.deepEqual([G.turns, store.writes], [3, 0]);
    // and so has one that cannot be read
    const bad = cabinet({ [B]: 'not a board' });
    step(bad.g, DEMO.wait); press(bad.g, 'a'); step(bad.g, DEMO.wait);
    assert.deepEqual([bad.G.mode, !!bad.G.demo, bad.G.shown, bad.store.files[B]], ['play', true, 0, 'not a board']);
  }
  {
    // with a line to show: the play first, as before, then the board, then the play, and so on. The leads that have a line take
    // the board's turn in their order, and the play's lead and stage are still the count of plays
    const { g, G, store, heard } = cabinet({ [B]: board });
    const seen = [];
    for (let n = 0; n < 6; n++) {
      step(g, DEMO.wait - 1); assert.deepEqual([G.mode, G.alone], ['title', DEMO.wait - 1]);
      step(g);
      if (n % 2 === 0) {
        assert.deepEqual([G.mode, !!G.demo, G.show, G.lead, G.stage, G.played], ['play', true, null, LEADS[(n / 2) % 3], (n / 2) % 5, n / 2 + 1]);
        press(g, 'b');
      } else {
        // the board, for six hundred steps, with no button of its own: left and right are a press like any other
        assert.deepEqual([G.mode, G.demo, G.show.t, G.t, G.alone], ['board', null, 0, 0, 0]);
        seen.push(LEADS[G.boardAt]);
        const shown = picture(g);
        step(g, BOARD.show); assert.deepEqual([G.mode, G.show.t], ['board', BOARD.show]);
        step(g); assert.deepEqual([G.mode, G.show, G.t, G.alone], ['title', null, 0, 0]);
        assert.ok(!picture(g).equals(shown));
      }
      assert.equal(G.mode, 'title');
    }
    assert.deepEqual([seen.join(), G.turns, G.shown, G.played, store.writes, heard.filter((s) => s !== 'start').join()], ['sug,keith,sug', 6, 3, 3, 0, '']);
    // shown by the title it has the title's prompt and no arrows: it is not the picture the slot screen opens
    step(g, DEMO.wait); press(g, 'a'); step(g, DEMO.wait);
    assert.deepEqual([G.mode, LEADS[G.boardAt]], ['board', 'keith']);
    g.CALM = true;
    const byTitle = picture(g);
    G.show = null;
    assert.ok(!picture(g).equals(byTitle));
  }
  // any button or a tap ends the showing at the title, and the press that ends it does nothing else
  for (const k of ['left', 'right', 'up', 'down', 'a', 'b', 's', 'd', 'start', 'mute', 'tap']) {
    const { g, G, store, heard } = cabinet({ [B]: board });
    step(g, DEMO.wait); press(g, 'a'); step(g, DEMO.wait + 100);
    assert.deepEqual([G.mode, G.show.t, G.boardAt], ['board', 100, 1], k);
    const muted = g.Sfx.muted, at = G.boardAt;
    heard.length = 0;
    if (k === 'tap') { G.tap = { x: 128, y: 160 }; step(g); } else press(g, k);
    assert.deepEqual([G.mode, G.show, G.t, G.alone, G.boardAt, G.slotAt, G.slot, g.Sfx.muted, G.tap, store.writes, heard.join()], ['title', null, 0, 0, at, 0, null, muted, null, 0, ''], k);
    step(g, 60);
    assert.deepEqual([G.mode, G.alone, heard.join()], ['title', 60, ''], k);
    // the title is the title again
    press(g, 'a'); assert.deepEqual([G.mode, heard.join()], ['slots', 'start'], k);
  }
  {
    // a button held down ends it and starts nothing, and the wait begins when it is let go
    const { g, G, In } = cabinet({ [B]: board });
    step(g, DEMO.wait); press(g, 'a'); step(g, DEMO.wait + 10);
    In.bot = () => ({ right: true });
    step(g, 200);
    assert.deepEqual([G.mode, G.alone, G.boardAt], ['title', 0, 1]);
    In.bot = null;
    step(g, DEMO.wait);
    assert.deepEqual([G.mode, !!G.demo], ['play', true]);
  }
  // the page's title has no turn of its own, with or without a board to show; and where the title plays itself but nobody keeps slots, it only plays
  const page = load();
  page.G.slots = slotStore({ [B]: board });
  step(page, 18000);
  assert.deepEqual([page.G.mode, page.G.turns], ['title', 0]);
  const bare = load({ storage: shelf() });
  bare.G.demos = true;
  for (let n = 0; n < 2; n++) { step(bare, DEMO.wait); assert.ok(bare.G.demo); press(bare, 'a'); }
  assert.equal(HEROES.keith.name.length > 0 && bare.G.shown, 0);
});

test('the copy keeps the house rules, and the game is its own', () => {
  const texts = [['the page', buildPage()], ['the README', read('README.md')]];
  for (const f of fs.readdirSync(path.join(here, 'handheld')).filter((f) => f.endsWith('.lua'))) texts.push([f, read(`handheld/${f}`)]);
  for (const [name, text] of texts) {
    assert.ok(!text.includes(String.fromCharCode(0x2014)), `${name} has an em dash`);
    assert.ok(!/\p{Extended_Pictographic}/u.test(text.replace(/[©®™]/g, '')), `${name} has an emoji`);
    assert.ok(!/tekken|double dragon|streets of rage|final fight/i.test(text), `${name} names another game`);
  }
  // the people the game may not show
  const g = load();
  const shown = JSON.stringify([g.HEROES, g.BOSSES, g.STAGES.map((s) => s.name)]);
  assert.ok(!/general|shopkeeper/i.test(shown));
  // and no word a screen can show names either: every string in the sources and the Lua, their comments set aside
  const bare = (text, mark) => text.split('\n').map((ln) => { const at = ln.indexOf(mark); return at < 0 ? ln : ln.slice(0, at); }).join('\n');
  const said = sourceFiles().map((f) => bare(read(`src/${f}`), '//')).concat(['game.lua', 'draw.lua'].map((f) => bare(read(`handheld/${f}`), '--'))).join('\n');
  assert.ok(said.length > 100000, 'the sources are no longer where this test reads them');
  assert.ok(!/general|shopkeeper/i.test(said), 'a word the game can show names the General or the shopkeeper');
});
