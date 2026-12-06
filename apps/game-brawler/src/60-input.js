// ---------------------------------------------------------------------------
// Input: keys, the on-screen pad and a gamepad all press the same buttons.
// What binds them to a page is the seam's (68-host.js) and the page's own
// (70-main.js); this is the buttons themselves, and the stand-ins that press
// them for the tests.
// ---------------------------------------------------------------------------
const KEYS = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  Space: 'a', Enter: 'start', KeyP: 'start', Escape: 'start', KeyM: 'mute',
};
// The four keys a layout hands out, and the four that stand in for them.
const LETTER = { KeyZ: 'Z', KeyJ: 'Z', KeyX: 'X', KeyK: 'X', KeyC: 'C', KeyL: 'C', KeyV: 'V', Semicolon: 'V' };
const ACTS = [['hit', 'a'], ['jump', 'b'], ['special', 's'], ['dash', 'd']];
function keyOf(code) {
  if (KEYS[code]) return KEYS[code];
  const letter = LETTER[code], keys = LAYOUTS[G.buttons].keys;
  if (!letter) return null;
  for (const [act, k] of ACTS) if (keys[act].includes(letter)) return k;
  return null;
}
// A controller's four face buttons by place, under the letters a handheld prints there.
const PLACE = { B: 0, A: 1, Y: 2, X: 3 };
const NAMES = ['left', 'right', 'up', 'down', 'a', 'b', 's', 'd', 'start', 'mute'];
// The buttons that act. The four ways only say where to walk.
const ACTING = ['a', 'b', 's', 'd', 'start'];
const In = {
  held: {}, hit: {}, kb: {}, tp: {}, gp: {}, q: {}, prev: {}, wait: {}, fresh: false, bot: null,
  // Whose the controller is. A host with menus of its own answers for it (68-host.js): while
  // the answer is no, `lent`, no controller is read here, so one press is never the menu's
  // and the game's both. Nobody answers on the bare page, and the controller is the game's.
  own: null, lent: false,
  press(k) { this.q[k] = true; Sfx.wake(); },
  clear() { this.kb = {}; this.tp = {}; },
  // His rule for a held button: after a pause closes, a button that was held is not a
  // press until it has been let go. The close of a pause calls this. What is held at that
  // moment waits, and so does whatever the next reading finds held, since a controller is
  // only read then; the press that closed the pause is spent with it. A button that waits
  // reads as up until it is let go or pressed afresh. The four ways are left alone, so a
  // walk goes on.
  letGo() {
    for (const k of ACTING) { if (this.held[k]) this.wait[k] = true; this.hit[k] = false; }
    this.fresh = true;
  },
  poll() {
    this.gp = {};
    let pads = [];
    // A controller handed back by a host's menu: a button still held from that menu waits to
    // be let go, as after a pause.
    const lent = !!this.own && !this.own();
    if (this.lent && !lent) this.fresh = true;
    this.lent = lent;
    // A page inside a frame may be refused the gamepad: ask once, then stop asking.
    if (!lent && !this.noPads && navigator.getGamepads) { try { pads = navigator.getGamepads() || []; } catch (e) { this.noPads = true; } }
    for (const g of pads) {
      if (!g) continue;
      const b = (i) => !!(g.buttons[i] && g.buttons[i].pressed), ax = g.axes[0] || 0, ay = g.axes[1] || 0;
      if (ax < -0.4 || b(14)) this.gp.left = true;
      if (ax > 0.4 || b(15)) this.gp.right = true;
      if (ay < -0.4 || b(12)) this.gp.up = true;
      if (ay > 0.4 || b(13)) this.gp.down = true;
      const pad = LAYOUTS[G.buttons].pad;
      for (const [act, k] of ACTS) for (const letter of pad[act]) if (b(PLACE[letter])) this.gp[k] = true;
      if (b(4) || b(5)) this.gp.s = true;
      if (b(9)) this.gp.start = true;
    }
    const bot = this.bot ? this.bot() : null;
    const held = {}, hit = {};
    for (const k of NAMES) held[k] = !!(this.kb[k] || this.tp[k] || this.gp[k] || (bot && bot[k]));
    for (const k of ACTING) {
      if (this.fresh && held[k]) this.wait[k] = true;
      else if (this.wait[k] && (!held[k] || this.q[k])) this.wait[k] = false;
      if (this.wait[k]) { held[k] = false; this.q[k] = false; }
    }
    this.fresh = false;
    for (const k of NAMES) hit[k] = !!this.q[k] || (held[k] && !this.prev[k]);
    this.prev = held; this.held = held; this.hit = hit; this.q = {};
  },
};

// A stand-in player for the test run: walks at the nearest thing and hits it.
// The die with a chipped corner is nothing to it, as to a lead who has never
// met one: it walks round.
function botPlayer() {
  const o = {};
  if (G.mode !== 'play') { if (G.t % 16 === 0) o.a = true; return o; }
  if (G.paused) { if (G.t % 16 === 0) o.start = true; return o; }
  const p = G.p;
  let tx = null, ty = 0, best = 1e9;
  for (const f of G.foes) {
    if (!hittable(f) || f.chip || f.crate || f.x < G.cam + 4 || f.x > G.cam + W - 4) continue;
    const d = Math.abs(f.x - p.x) + 2 * Math.abs(f.y - p.y);
    if (d < best) { best = d; tx = f.x; ty = f.y; }
  }
  let hitIt = true;
  if (tx === null) for (const it of G.items) {
    if (it.x < G.cam + 12 || it.x > G.cam + W - 12) continue;
    const d = Math.abs(it.x - p.x); if (d < best) { best = d; tx = it.x; ty = it.y; hitIt = false; }
  }
  if (tx === null) for (const pr of G.props) {
    if (pr.gone || pr.x < G.cam + 8 || pr.x > G.cam + W - 8) continue;
    const d = Math.abs(pr.x - p.x); if (d < best) { best = d; tx = pr.x; ty = pr.y; }
  }
  if (tx === null) { o.right = true; return o; }
  const dx = tx - p.x, dy = ty - p.y;
  if (Math.abs(dy) > 3) o[dy > 0 ? 'down' : 'up'] = true;
  if (!hitIt) { if (Math.abs(dx) > 3) o[dx > 0 ? 'right' : 'left'] = true; return o; }
  if (Math.abs(dx) > 20) o[dx > 0 ? 'right' : 'left'] = true;
  else if (Math.abs(dx) < 9) o[dx > 0 ? 'left' : 'right'] = true;
  else if (sign(dx) !== p.dir) o[dx > 0 ? 'right' : 'left'] = true;
  if (Math.abs(dx) <= 27 && Math.abs(dy) <= 8 && G.t % 6 < 2) o.a = true;
  if (p.chambers > 0 && G.t % 300 === 150) o.s = true;
  if (G.t % 500 === 499) o.b = true;
  return o;
}

// The same stand-in with money to spend. Once the street by the machine is
// quiet and the price is in hand, it walks to the machine and hits it; before
// that, after it, and where the machine is behind the screen's edge, it is the
// stand-in above. The tests buy with it, and the plain stand-in never does.
// One that comes at the machine from past it walks a little further back than
// one that comes up to it, so the step that turns it round leaves it in reach.
function botShopper() {
  const m = G.machine, p = G.p;
  if (G.mode !== 'play' || G.paused || !m || G.bought || G.bills < MACHINE.price || G.wave < m.after || G.locked || m.x - 18 < G.cam + 10) return botPlayer();
  const o = {}, dx = m.x - 18 - p.x, dy = m.y + 2 - p.y;
  if (Math.abs(dy) > 2) o[dy > 0 ? 'down' : 'up'] = true;
  if (dx > 3) o.right = true;
  else if (dx < (p.dir < 0 ? -1 : -3)) o.left = true;
  else if (p.dir < 0) o.right = true;
  else if (Math.abs(dy) <= 8 && G.t % 6 < 2) o.a = true;
  return o;
}

// The same stand-in, in a hurry. Once the wave before the service lift is over
// it walks into the doors and, when they are open, presses Hit; before that,
// after it, and once the doors are shut for good, it is the stand-in above.
// The tests ride with it, and the plain stand-in walks the hall.
function botRider() {
  const l = G.lift, p = G.p;
  if (G.mode !== 'play' || G.paused || !l || (l.st !== 'due' && l.st !== 'open')) return botPlayer();
  const o = {}, dx = LIFT.x - p.x, dy = FLOOR_TOP + 2 - p.y;
  if (Math.abs(dy) > 2) o[dy > 0 ? 'down' : 'up'] = true;
  if (Math.abs(dx) > 3) o[dx > 0 ? 'right' : 'left'] = true;
  else if (Math.abs(dy) <= 2 && G.t % 6 < 2) o.a = true;
  return o;
}

// The same stand-in, in the practice room, working the cart. It stands at the
// cart's end away from the nearest die, on the cart's row, turns to the cart
// and hits it, combo after combo. A die near enough to hit comes first, and
// outside the room it is the stand-in above. The tests roll the cart with it.
function botCart() {
  const c = G.cart, p = G.p;
  if (G.mode !== 'play' || G.paused || !c) return botPlayer();
  let near = null, best = 1e9;
  for (const f of G.foes) {
    if (!hittable(f)) continue;
    if (Math.abs(f.x - p.x) <= 27 && Math.abs(f.y - p.y) <= 8) return botPlayer();
    const d = Math.abs(f.x - c.x); if (d < best) { best = d; near = f; }
  }
  const o = {}, way = near && near.x < c.x ? -1 : 1, dx = c.x - way * 22 - p.x, dy = c.y - p.y;
  if (Math.abs(dy) > 2) o[dy > 0 ? 'down' : 'up'] = true;
  if (Math.abs(dx) > 3) o[dx > 0 ? 'right' : 'left'] = true;
  else if (p.dir !== way) o[way > 0 ? 'right' : 'left'] = true;
  else if (Math.abs(dy) <= 8 && G.t % 6 < 2) o.a = true;
  return o;
}

// The same stand-in, back for the die with a chipped corner. On an open street,
// with that die on the screen and nothing lying there to pick up, it stands on
// the chipped die's row, a throw away, and faces it. That is first so on the
// walk up to the wave the die stands in, a little before that wave locks. While the die has more than
// one hit left it punches the first die of a throw back. Once it has one, it
// jumps the first and punches the second back, so that the second is what
// puts the die down. A punch is begun so that the jab opens with the die just
// inside its reach. Before that, after it, and everywhere else it is the
// stand-in above. The tests stay for the drop with it.
function botHunter() {
  const f = chipDie(), p = G.p;
  if (G.mode !== 'play' || G.paused || !f || G.locked || liveFoes() > 0 || f.x > G.cam + W - 6) return botPlayer();
  for (const it of G.items) if (it.x >= G.cam + 12 && it.x <= G.cam + W - 12) return botPlayer();
  const o = {}, dx = CHIP.x - 100 - p.x, dy = CHIP.y - p.y;
  // its die on the way: the nearest in front of the lead, on the lead's row
  let s = null;
  for (const t of G.shots) if (t.chip && !t.hero && (t.x - p.x) * t.vx < 0 && Math.abs(t.y - p.y) <= 10 && (!s || Math.abs(t.x - p.x) < Math.abs(s.x - p.x))) s = t;
  if (s && p.st === 'free') {
    const gap = Math.abs(s.x - p.x), fast = Math.abs(s.vx), a = HEROES[p.kind].combo[p.comboT > 0 && p.landed ? p.combo % HEROES[p.kind].combo.length : 0];
    if (s.chip === 1 && f.pips === 1) { if (gap <= 30) o.b = true; }
    else if (gap - fast * a.pre <= a.x1 + 2) o.a = true;
    return o;
  }
  if (p.st !== 'free') return o;
  if (Math.abs(dy) > 2) o[dy > 0 ? 'down' : 'up'] = true;
  if (Math.abs(dx) > 3) o[dx > 0 ? 'right' : 'left'] = true;
  else if (p.dir !== 1) o.right = true;
  return o;
}
