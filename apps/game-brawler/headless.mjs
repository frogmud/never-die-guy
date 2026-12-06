/**
 * The game's sources run under node, with no browser: a small canvas that
 * keeps its pixels, and a sound context that writes down what it is asked to
 * play. The tests play the game through this, and the handheld build takes
 * every picture and every sound from it, so nothing is drawn or composed twice.
 *
 * The canvas does what the sources ask of one and no more: whole-pixel
 * rectangles and pictures, a quarter turn, a flip, a filled or clipping
 * polygon. Edges are hard; nothing is smoothed.
 */
import fs from 'node:fs';
import vm from 'node:vm';

const here = new URL('./src/', import.meta.url);

/** The source files in the order the page joins them. */
export function sourceFiles() {
  return fs.readdirSync(here).filter((f) => /^\d+-.*\.js$/.test(f)).sort();
}

/**
 * NDG Pixel's drawings, as the line of script the game reads them from. The
 * face is drawn in scripts/fonts/ndg-pixel/glyphs.txt, one character a pixel;
 * this takes the printable ASCII from that file as it stands, so the game's
 * display lettering is the face itself and is typed nowhere else.
 */
export function ndgPixel() {
  const lines = fs.readFileSync(new URL('../../scripts/fonts/ndg-pixel/glyphs.txt', import.meta.url), 'utf8').split('\n');
  const out = {};
  for (let i = 0; i < lines.length; i++) {
    const head = /^glyph (\S+) (U\+[0-9A-F,U+]+)(.*)$/.exec(lines[i]);
    if (!head) continue;
    const rows = [];
    while (i + 1 < lines.length && /^[#.]+$/.test(lines[i + 1])) rows.push(lines[++i]);
    const opt = Object.fromEntries([...head[3].matchAll(/(\w+)=(-?\d+)/g)].map((m) => [m[1], +m[2]]));
    const wide = rows.reduce((n, r) => Math.max(n, r.length), 0);
    for (const cp of head[2].split(',').map((c) => parseInt(c.slice(2), 16))) {
      if (cp < 0x20 || cp > 0x7e) continue;
      out[String.fromCharCode(cp)] = { rows, shift: opt.shift || 0, lsb: opt.lsb === undefined ? 1 : opt.lsb, adv: opt.adv === undefined ? wide + 2 : opt.adv };
    }
  }
  if (Object.keys(out).length !== 95) throw new Error(`NDG Pixel should give 95 printable characters and gave ${Object.keys(out).length}`);
  return `// NDG Pixel, from scripts/fonts/ndg-pixel/glyphs.txt. Written by the build: change the drawing there.\nconst NDG_PIXEL = ${JSON.stringify(out)};\n`;
}

/** The page, as build.mjs writes it. */
export function buildPage() {
  const js = ndgPixel() + sourceFiles().map((f) => fs.readFileSync(new URL(f, here), 'utf8')).join('\n');
  if (js.includes('</script')) throw new Error('a script tag inside the script');
  return fs.readFileSync(new URL('page.html', here), 'utf8').replace('/*SCRIPT*/', () => js);
}

/** What a page that builds the game in reads beside `run`: the screen's size, and the tables its own controls are laid out and worded from. */
const MODULE_NAMES = ['run', 'W', 'H', 'READY', 'LEADS', 'HEROES', 'LAYOUTS', 'RATE_NAMES'];

/**
 * The game as a module, for a page that builds it in with its own script (the
 * site's cabinet): every source but the bare page's own, inside one function.
 * Nothing runs when the module is read. `boot()` runs the sources once, the
 * first time it is asked, and hands back `run` (the seam, src/68-host.js) and
 * the tables named above. A module is strict code where the page's script is
 * not, and `load({ strict: true })` is how a test plays the sources that way.
 */
export function buildModule() {
  const files = sourceFiles().filter((f) => !f.startsWith('70-'));
  const js = ndgPixel() + files.map((f) => fs.readFileSync(new URL(f, here), 'utf8')).join('\n');
  return `let game = null;\nexport function boot() {\n  if (game) return game;\n${js}\n  game = { ${MODULE_NAMES.join(', ')} };\n  return game;\n}\n`;
}

// ---- the canvas -------------------------------------------------------------
function rgbOf(style) {
  const m = /^#([0-9a-f]{6})$/i.exec(style);
  if (!m) throw new Error(`a colour the canvas does not read: ${style}`);
  const n = parseInt(m[1], 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

class Context {
  constructor(canvas) {
    this.canvas = canvas;
    this.fillStyle = '#000000';
    this.globalCompositeOperation = 'source-over';
    this.imageSmoothingEnabled = false;
    this.m = [1, 0, 0, 1, 0, 0];
    this.mask = null;
    this.stack = [];
    this.path = [];
  }
  save() { this.stack.push({ m: this.m.slice(), mask: this.mask }); }
  restore() { const s = this.stack.pop(); if (s) { this.m = s.m; this.mask = s.mask; } }
  translate(x, y) { const m = this.m; m[4] += m[0] * x + m[2] * y; m[5] += m[1] * x + m[3] * y; }
  scale(x, y) { const m = this.m; m[0] *= x; m[1] *= x; m[2] *= y; m[3] *= y; }
  rotate(a) {
    const c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)), m = this.m;
    if (Math.abs(Math.cos(a) - c) > 1e-9 || Math.abs(Math.sin(a) - s) > 1e-9) throw new Error('only quarter turns');
    this.m = [m[0] * c + m[2] * s, m[1] * c + m[3] * s, -m[0] * s + m[2] * c, -m[1] * s + m[3] * c, m[4], m[5]];
  }
  at(x, y) { const m = this.m; return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  put(x, y, r, g, b) {
    const cv = this.canvas;
    if (x < 0 || y < 0 || x >= cv.width || y >= cv.height) return;
    if (this.mask && !this.mask[y * cv.width + x]) return;
    const o = (y * cv.width + x) * 4, d = cv.data;
    if (this.globalCompositeOperation === 'source-in' && d[o + 3] === 0) return;
    d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
  }
  fillRect(x, y, w, h) {
    const [r, g, b] = rgbOf(this.fillStyle);
    const [ax, ay] = this.at(x, y), [bx, by] = this.at(x + w, y + h);
    const x0 = Math.round(Math.min(ax, bx)), x1 = Math.round(Math.max(ax, bx));
    const y0 = Math.round(Math.min(ay, by)), y1 = Math.round(Math.max(ay, by));
    const cv = this.canvas;
    for (let j = Math.max(0, y0); j < Math.min(cv.height, y1); j++) {
      for (let i = Math.max(0, x0); i < Math.min(cv.width, x1); i++) this.put(i, j, r, g, b);
    }
  }
  drawImage(src, x, y) {
    const s = src.data, sw = src.width;
    for (let j = 0; j < src.height; j++) for (let i = 0; i < sw; i++) {
      const o = (j * sw + i) * 4;
      if (s[o + 3] === 0) continue;
      const [px, py] = this.at(x + i + 0.5, y + j + 0.5);
      this.put(Math.floor(px), Math.floor(py), s[o], s[o + 1], s[o + 2]);
    }
  }
  createImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; }
  putImageData(img, x, y) {
    const cv = this.canvas;
    for (let j = 0; j < img.height; j++) for (let i = 0; i < img.width; i++) {
      const X = x + i, Y = y + j;
      if (X < 0 || Y < 0 || X >= cv.width || Y >= cv.height) continue;
      const o = (j * img.width + i) * 4, d = (Y * cv.width + X) * 4;
      for (let k = 0; k < 4; k++) cv.data[d + k] = img.data[o + k];
    }
  }
  beginPath() { this.path = []; }
  moveTo(x, y) { this.path.push(this.at(x, y)); }
  lineTo(x, y) { this.path.push(this.at(x, y)); }
  closePath() {}
  // The pixels whose centres sit inside the path.
  inside() {
    const cv = this.canvas, pts = this.path, on = new Uint8Array(cv.width * cv.height);
    for (let y = 0; y < cv.height; y++) {
      const cy = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) {
        const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
        if ((y0 <= cy) === (y1 <= cy)) continue;
        xs.push(x0 + (cy - y0) * (x1 - x0) / (y1 - y0));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.max(0, Math.ceil(xs[k] - 0.5)); x < cv.width && x + 0.5 < xs[k + 1]; x++) on[y * cv.width + x] = 1;
      }
    }
    return on;
  }
  fill() {
    const [r, g, b] = rgbOf(this.fillStyle), on = this.inside(), w = this.canvas.width;
    for (let i = 0; i < on.length; i++) if (on[i]) this.put(i % w, Math.floor(i / w), r, g, b);
  }
  clip() {
    const on = this.inside();
    if (this.mask) for (let i = 0; i < on.length; i++) on[i] &= this.mask[i];
    this.mask = on;
  }
}

/** The stand-in canvas itself, for a test that runs the game inside another page's own (the site's, under jsdom, which has none). */
export class Canvas {
  constructor() { this.w = 0; this.h = 0; this.data = new Uint8ClampedArray(0); this.cx = null; }
  get width() { return this.w; }
  set width(v) { this.w = v; this.data = new Uint8ClampedArray(this.w * this.h * 4); }
  get height() { return this.h; }
  set height(v) { this.h = v; this.data = new Uint8ClampedArray(this.w * this.h * 4); }
  getContext() { return this.cx || (this.cx = new Context(this)); }
}

// ---- the sound context: it plays nothing and keeps a list -------------------
class Param {
  constructor(v) { this.value = v; this.v0 = null; this.t0 = 0; this.v1 = null; this.t1 = 0; }
  setValueAtTime(v, t) { this.v0 = v; this.t0 = t; this.value = v; }
  exponentialRampToValueAtTime(v, t) { this.v1 = v; this.t1 = t; }
}
class Node {
  constructor() { this.out = null; }
  connect(to) { this.out = to; }
}

/** A sound context that records each voice it is asked to start: `voices`, and `context` once the game has made one. */
export function recorder() {
  const voices = [];
  const box = { voices, context: null, Recorder: null };
  class Recorder {
    constructor() { this.currentTime = 0; this.state = 'running'; this.sampleRate = 8; this.destination = new Node(); box.context = this; }
    resume() { return Promise.resolve(); }
    createGain() { const n = new Node(); n.gain = new Param(1); return n; }
    createBiquadFilter() { const n = new Node(); n.type = 'lowpass'; n.frequency = new Param(350); return n; }
    createBuffer(ch, n) { const d = new Float32Array(n); return { getChannelData: () => d }; }
    createOscillator() {
      const n = new Node();
      n.type = 'sine'; n.frequency = new Param(440);
      n.start = (t) => {
        const g = n.out, f = n.frequency;
        voices.push({ kind: n.type, at: t, f0: f.v0, f1: f.v1 === null ? f.v0 : f.v1, dur: g.gain.t1 - t, vol: g.gain.v0 });
      };
      n.stop = () => {};
      return n;
    }
    createBufferSource() {
      const n = new Node();
      n.start = (t) => {
        const f = n.out, g = f.out;
        voices.push({ kind: 'noise', at: t, filter: f.type, cut: f.frequency.value, dur: g.gain.t1 - t, vol: g.gain.v0 });
      };
      n.stop = () => {};
      return n;
    }
  }
  box.Recorder = Recorder;
  return box;
}

/**
 * Load the game. `sound: true` gives it the recording context; `calm: true`
 * answers its reduced-motion question with yes; `storage` is the place it may
 * keep its settings, where a test wants to see what it keeps; `strict: true` reads the
 * sources as strict code, as a module is. Returns the game's own names
 * (G, In, update, sprite, STAGES and the rest), for the sound, `rec` and
 * the callbacks it handed to setInterval, and `page`, the stand-in page a
 * host's seam binds to: its screen, its events and its frames.
 */
export function load({ sound = false, calm = false, storage = null, strict = false } = {}) {
  const ticks = [];
  const rec = sound ? recorder() : null;
  // What the seam asks of a page (src/68-host.js): somewhere to listen, and a frame to be called on.
  // `page.fire` sends an event to whoever listens for it, and `page.frame` calls the frame that is waiting.
  const heard = [], waiting = new Map();
  let asked = 0;
  const target = (who) => ({
    addEventListener: (name, fn) => { heard.push({ who, name, fn }); },
    removeEventListener: (name, fn) => { const i = heard.findIndex((h) => h.who === who && h.name === name && h.fn === fn); if (i >= 0) heard.splice(i, 1); },
  });
  const page = {
    heard,
    // how many of its clocks the game has stopped
    stopped: 0,
    screen() { return Object.assign(new Canvas(), target('screen'), { getBoundingClientRect: () => ({ left: 0, top: 0, width: 256, height: 224 }) }); },
    fire(who, name, event = {}) { for (const h of heard.slice()) if (h.who === who && h.name === name) h.fn({ preventDefault() {}, ...event }); },
    frame(now) { const fns = [...waiting.values()]; waiting.clear(); for (const fn of fns) fn(now); return fns.length; },
  };
  const sandbox = {
    document: { createElement: () => new Canvas(), hidden: false, ...target('document') },
    navigator: {},
    setInterval: (fn) => { ticks.push(fn); return ticks.length; },
    // a clock the game stops (the tune's, when there is no tune) is taken off the list
    clearInterval: (id) => { ticks[id - 1] = () => {}; page.stopped++; },
    requestAnimationFrame: (fn) => { waiting.set(++asked, fn); return asked; },
    cancelAnimationFrame: (id) => { waiting.delete(id); },
    ...target('window'),
    console,
  };
  page.document = sandbox.document;
  page.navigator = sandbox.navigator;
  sandbox.window = sandbox;
  if (calm) sandbox.matchMedia = () => ({ matches: true });
  if (rec) sandbox.AudioContext = rec.Recorder;
  if (storage) sandbox.localStorage = storage;
  vm.createContext(sandbox);
  // Everything but the last file, which is the bare page's own: its host, and the things around its screen.
  const files = sourceFiles().filter((f) => !f.startsWith('70-'));
  const names = ['W', 'H', 'C', 'PAL', 'Grid', 'GLYPHS', 'GLYPH_PX', 'ADV', 'NDG_PIXEL', 'BIG', 'textW', 'text', 'POSES', 'SKINS', 'skeleton', 'OX', 'OY', 'PROPS', 'BREAKS', 'PICKUPS', 'CRACKED', 'SOLD', 'MACHINE', 'LIFT', 'LIFT_ART', 'LIFT_BOX', 'liftArt', 'liftDoors', 'PLATES', 'SCENERY', 'TONE', 'BUS', 'RIDERS', 'RIDER_LOOKS', 'riderArt', 'POSTER', 'sheetArt',
    'sprite', 'prop', 'blit', 'bossSprite', 'bossPoses', 'BOSS_POSES', 'STAGES', 'stageArt', 'skyline', 'veil', 'newCanvas',
    'HUD_H', 'WALL_Y', 'FLOOR_TOP', 'FLOOR_BOT', 'FLOOR_C', 'Sfx', 'GRAV', 'CALM', 'LADDER', 'CHAMBERS', 'HEROES', 'LEADS',
    'FOES', 'BOSSES', 'MEETS', 'WORDS', 'DASH', 'PUNCHED', 'BOWL', 'HEAD', 'DRUM', 'BELOW', 'PAINT', 'TALK', 'SAID', 'saidAt', 'liveFoes', 'splash', 'stainKinds', 'stainArt', 'HEAD_PARTS', 'headArt', 'headAt', 'G', 'In', 'update', 'render', 'heroPose', 'startRun', 'startStage', 'spawnBoss', 'spawnFoe', 'spawnMate', 'parseFoes', 'botPlayer', 'botShopper', 'botRider', 'botCart', 'botHunter', 'CHIP', 'chipDie', 'spawnChip', 'TAKER', 'CRATE', 'CRATE_UP', 'crateArt', 'crateDie', 'spawnCrate', 'WIND', 'windOf', 'windRail', 'scrapArt', 'CART', 'CART_TURNS', 'CART_RIM', 'cartArt', 'ROOM', 'PLACES', 'PRACTICE', 'sendCart', 'updCart', 'cartRolls', 'exitToMenu', 'hittable', 'ROUND', 'faceArt', 'damageFoe', 'READY', 'toReady', 'IDLE', 'IDLE_ART', 'IDLE_POSES', 'idleArt', 'updIdle', 'streetQuiet', 'BOOTS', 'BOOTS_ART', 'bootsArt', 'bootsWay', 'bootsFrame', 'updBoots', 'run', 'hostState', 'receipt', 'hold', 'blinkOn',
    'rng', 'RATES', 'RATE_NAMES', 'LAYOUTS', 'menuRows', 'valueOf', 'keptLine', 'KEPT_HOLD', 'MENU_Y', 'MENU_STEP', 'setPause', 'settingsOut', 'settingsIn', 'say', 'keyOf',
    'DEMO', 'startDemo', 'endDemo', 'TEST_ROW', 'menuAt', 'MENU_X', 'MENU_W', 'soundList', 'soundName',
    'SLOTS', 'PAIRS', 'slotRead', 'slotText', 'bestLine', 'hmm', 'clearedIn', 'better', 'keepSlot', 'practiceRows', 'readyRows', 'endPractice',
    'RUN', 'runRead', 'runFits', 'openSlot', 'runLines', 'runLine', 'keepDoor', 'resumeRun', 'dropRun', 'settle', 'readyList', 'setRun', 'claims', 'moneyRows',
    'RULES', 'BOARD', 'clearText', 'clearRead', 'boardAdd', 'boardRead', 'boardText', 'readBoard', 'boardLines', 'post', 'nth', 'toBoard', 'showBoard', 'titleTurn', 'slotRows', 'eraseRow', 'toSlots'];
  // `strict` runs the sources as a module would (buildModule): the same code under the stricter reading.
  const js = (strict ? "'use strict';" : '') + ndgPixel() + files.map((f) => fs.readFileSync(new URL(f, here), 'utf8')).join('\n')
    + `\nglobalThis.__game = { ${names.join(', ')} };`;
  vm.runInContext(js, sandbox, { filename: 'game-brawler/src' });
  return { ...sandbox.__game, rec, ticks, page };
}

/**
 * Let the stand-in play one lead from the pick to the receipt, with the gore setting on if asked, or as the stand-in that buys from the machine, the one that takes the lift (`lift`) or the one that stays for the chipped die (`chip`). Returns how it went.
 * With `cart` it plays the practice room instead, which has no receipt: until the lead is put out and the room hands them back to the title (there is no slot open, so no list to go back to), or `limit` steps.
 * `listen` is handed the game before the run starts, for whoever wants to hear what it asks to have played.
 */
export function playThrough(lead, { limit = 60 * 60 * 30, each = null, gore = false, shop = false, lift = false, cart = false, chip = false, listen = null, strict = false } = {}) {
  const g = load({ strict });
  const { G, In } = g;
  G.gore = gore;
  if (listen) listen(g);
  // with `cart`, the outing is the practice room, as from the first row of a slot's practice list
  G.practice = cart;
  g.startRun(lead);
  // with `shop`, the stand-in is the one that buys from the machine; with `lift`, the one that takes the service lift;
  // with `cart`, the one that works the room's cart; with `chip`, the one that stays for the die with a chipped corner
  In.bot = shop ? g.botShopper : lift ? g.botRider : cart ? g.botCart : chip ? g.botHunter : g.botPlayer;
  let n = 0;
  while (G.mode !== 'end' && G.mode !== 'title' && G.mode !== 'ready' && n < limit) {
    In.poll(); g.update(); n++;
    if (each) each(g, n);
  }
  return { mode: G.mode, steps: n, stage: G.stage, kos: G.kos, bills: G.bills, continues: G.continues, frames: G.frames, bought: G.bought, chipPaid: G.chipPaid };
}

/**
 * A monkey at the buttons, from a seed: it holds a random way and a random
 * handful of buttons for a few steps, then others, and now and then presses
 * Start or Select. With `twitch` it is the stand-in instead, taken by fits of
 * the monkey, which gets it through every stage with jumps, specials and bad
 * ideas the stand-in never has. test/monkey.lua is the same monkey in Lua, call
 * for call, so the two languages can be played by it and compared.
 */
export function monkey(g, seed, twitch = false) {
  const rnd = g.rng(seed);
  let held = {}, until = 0, n = 0, fit = 0;
  return () => {
    n++;
    if (twitch) {
      if (fit > 0) fit--;
      else if (rnd() < 0.006) fit = 20 + Math.floor(rnd() * 50);
      if (fit === 0) return g.botPlayer();
    }
    if (n >= until) {
      const dx = Math.floor(rnd() * 3) - 1, dy = Math.floor(rnd() * 3) - 1;
      const a = rnd() < 0.5, b = rnd() < 0.2, s = rnd() < 0.12, d = rnd() < 0.15;
      held = { left: dx < 0, right: dx > 0, up: dy < 0, down: dy > 0, a, b, s, d };
      until = n + 1 + Math.floor(rnd() * 12);
    }
    const o = { ...held };
    if (!twitch) {
      if (rnd() < 0.0008) o.start = true;
      if (rnd() < 0.0005) o.mute = true;
    }
    return o;
  };
}

/**
 * The first seed under which the twitching monkey, as Stitch-Up Girl, dodges an
 * escort's swing late in a real fight and the look runs whole: 0 if none of
 * the first `most` does. Which seed that is moves whenever anything moves the
 * game's dice, so no test names one: each asks here.
 */
export function lateSeed(steps = 24000, most = 400) {
  for (let seed = 1; seed <= most; seed++) {
    const g = load();
    g.G.onClose = () => {};
    g.G.gore = true;
    g.startRun('sug');
    g.In.bot = monkey(g, seed, true);
    let shown = 0;
    for (let n = 1; n <= steps; n++) { g.In.poll(); g.update(); if (g.G.head) shown++; }
    if (shown >= g.HEAD.taut + g.HEAD.bow) return seed;
  }
  return 0;
}

/** The die with a chipped corner, as one word, the same from either language: its state, which of its two dice it is on and the hits it has left, or `-` where none stands. */
export function chipLine(g) {
  const f = g.G.foes.find((o) => o.chip);
  return f ? `${f.st}:${f.shot}:${f.pips}` : '-';
}

/**
 * A place for the slots that is this visit's memory alone: what a test or a
 * trace gives `G.slots`. `files` is what it starts with, counted from 0.
 * `asides` are the damaged files set aside, and `sum()` is one word for all it
 * holds, the same from either language (test/monkey.lua has it again).
 */
export function slotStore(files = {}) {
  const st = {
    files: { ...files }, asides: [], writes: 0,
    read: (n) => (n in st.files ? st.files[n] : null),
    write: (n, text) => { st.files[n] = text; st.writes++; return true; },
    erase: (n) => { delete st.files[n]; return true; },
    aside: (n) => { if (!(n in st.files)) return false; st.asides.push(st.files[n]); delete st.files[n]; return true; },
    sum() {
      let t = 0;
      for (let n = 0; n < 4; n++) {
        const f = st.files[n];
        if (f === undefined) { t = (t * 31 + 7) % 1000003; continue; }
        for (let i = 0; i < f.length; i++) t = (t * 31 + f.charCodeAt(i)) % 1000003;
      }
      return t + ':' + st.asides.length + ':' + st.writes;
    },
  };
  return st;
}
/**
 * The slots as one word: the screen's rows, what is asked, the initials being set, the open slot and the store.
 * Then the run's keeping: what the street has sold, whether the run can still earn its Turbo mark, the door's
 * word (1 written, 0 not, - none), the slot's banked bills, and the run it holds (lead, stage, gross, expenses,
 * health, chambers, the claim).
 */
export function shelfLine(g) {
  const { G } = g, s = G.slot, o = G.naming, r = s && s.run;
  return [G.slotAt, G.erasing ? 1 : 0, G.ask ? G.ask.at : -1, o ? o.at + '.' + o.letters.join('.') : '-',
    s ? s.n + '.' + s.initials + '.' + s.played : '-', G.listAt, G.drill, G.slots && G.slots.sum ? G.slots.sum() : '-',
    G.spent, G.turbo ? 1 : 0, G.door === null ? '-' : G.door ? 1 : 0, s ? s.bills : '-',
    r ? [r.lead, r.stage, r.gross, r.spent, r.health, r.chambers, r.turbo].join('.') : '-'].join(' ');
}
/**
 * The records board, the same from either language: the lead whose ten are up, the title's own showing and
 * its turns, the place a clear took, and how many lines the board last read holds, or x for one that cannot be read.
 */
export function boardLine(g) {
  const { G } = g;
  return [G.boardAt, G.show ? G.show.t : -1, G.turns, G.placed, !G.board ? '-' : G.board === 'damaged' ? 'x' : G.board.lines.length].join(' ');
}

/** One line of the state, the same from either language. */
export function stateLine(g, n) {
  const { G } = g, p = G.p, r = (v) => Math.round(v * 1000);
  let fx = 0, fy = 0, pips = 0;
  let held = 0, box = 0, lies = 0;
  for (const it of G.items) lies += it.y;
  for (const f of G.foes) { fx += f.x; fy += f.y; pips += f.boss ? f.hp : f.pips; held += f.holds || 0; if (f.crate) box = f.up ? 2 : 1; }
  // the paint: whether it is on, what is in the air and where, what is on the floor and where
  let air = 0, lain = 0;
  for (const d of G.drops) air += d.x + d.y + d.z;
  for (const s of G.stains) lain += s.x + s.y * 3 + s.len;
  return [n, G.mode, G.lead, G.stage, G.wave, r(G.cam), r(p.x), r(p.y), r(p.z), p.hp, p.st, p.chambers, G.bills, G.kos,
    G.foes.length, r(fx), r(fy), pips, G.items.length, G.shots.length, G.fx.length, G.continues, G.frames,
    G.paused ? 1 : 0, G.menu, G.at, G.speed, G.buttons, G.gore ? 1 : 0, G.drops.length, r(air), G.stains.length, lain,
    // the round of 4-5-6: how far its count has got, and how long its payout has been up
    G.round, G.payout ? G.payout.t : -1,
    // the machine: whether its one thing is sold, and the frames a hit on it still shows
    G.bought ? 1 : 0, G.machine ? G.machine.flash : 0,
    // Stitch-Up Girl's head: where the look is, how far along, and whether the run has had it
    G.head ? G.head.st : '-', G.head ? G.head.t : 0, G.parted ? 1 : 0,
    // the last heavy blow, as the bus's passengers are shown it: where, and the step they look until
    // and the avenue's poster: how far off its wall, and the step its rest ends
    G.blow ? r(G.blow.x) + G.blow.ends : 0, G.peel * 100000 + G.peelRest,
    // the service lift: how far along it is, and for how many steps
    G.lift ? G.lift.st : '-', G.lift ? G.lift.t : 0,
    // the practice room: ready's chosen row and whether the outing is a practice, then the cart's place, speed, wheels, and how many it has hit this pass
    G.readyAt, G.practice ? 1 : 0, G.cart ? r(G.cart.x) : 0, G.cart ? r(G.cart.v) : 0, G.cart ? G.cart.turn : 0, G.cart ? G.cart.hit.length : 0,
    // the die with a chipped corner: how far along its throw it is, and whether the run has had it
    chipLine(g), G.chipPaid ? 1 : 0,
    // the taker: what is under its arm
    held,
    // the die under a crate: none or broken, flat on the floor, or up on its feet
    box,
    // the wind on the bridge: how far along its gust is, and where every thing on the floor lies up and down it
    G.gust ? G.gust.t : -1, r(lies),
    // the slots: the screen's rows, the open slot and what the store holds
    shelfLine(g), boardLine(g)].join(' ');
}
