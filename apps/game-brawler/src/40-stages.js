// ---------------------------------------------------------------------------
// The route through Jersey City, painted once a stage onto a long canvas.
// The places are the book's; the pictures are plain line work drawn here.
// ---------------------------------------------------------------------------
const HUD_H = 24, WALL_Y = 140, FLOOR_TOP = 152, FLOOR_BOT = 218;
const FLOOR_C = '#363636';

function R(cx, x, y, w, h, col) { cx.fillStyle = col; cx.fillRect(Math.round(x), Math.round(y), w, h); }
function Ln(cx, x0, y0, x1, y1, col, t = 1) {
  cx.fillStyle = col;
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1), s = Math.ceil(n);
  for (let i = 0; i <= s; i++) {
    cx.fillRect(Math.round(x0 + (x1 - x0) * i / s), Math.round(y0 + (y1 - y0) * i / s), t, t);
  }
}
function Frame(cx, x, y, w, h, col) { R(cx, x, y, w, 1, col); R(cx, x, y + h - 1, w, 1, col); R(cx, x, y, 1, h, col); R(cx, x + w - 1, y, 1, h, col); }
function Dz(cx, x, y, w, h, c1, c2) {
  R(cx, x, y, w, h, c1);
  cx.fillStyle = c2;
  x = Math.round(x); y = Math.round(y);
  for (let j = 0; j < h; j++) for (let i = (x + y + j) & 1; i < w; i += 2) cx.fillRect(x + i, y + j, 1, 1);
}
function newCanvas(w, h) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const cx = cv.getContext('2d');
  cx.imageSmoothingEnabled = false;
  return [cv, cx];
}

// A skyline that wraps at 512, for the layer that slides behind a stage.
function skyline(seed, baseY, water) {
  const [cv, cx] = newCanvas(512, 140);
  const rnd = rng(seed);
  R(cx, 0, 0, 512, 140, C.k);
  for (let i = 0; i < 40; i++) R(cx, Math.floor(rnd() * 512), Math.floor(rnd() * (baseY - 50)), 1, 1, i % 3 ? C.g1 : C.g2);
  let x = 0;
  const boxes = [];
  while (x < 512) {
    const w = 12 + Math.floor(rnd() * 22), h = 14 + Math.floor(rnd() * rnd() * 70);
    boxes.push([x, w, h, rnd()]);
    x += w + Math.floor(rnd() * 5);
  }
  for (const [bx, w, h, k] of boxes) {
    for (const ox of [0, -512]) {
      const x0 = bx + ox, y0 = baseY - h;
      R(cx, x0, y0, w, h, C.d1);
      R(cx, x0, y0, w, 1, C.g1); R(cx, x0, y0, 1, h, C.g1);
      if (k > 0.72) { R(cx, x0 + (w >> 1), y0 - 9, 1, 9, C.g1); R(cx, x0 + (w >> 1) - 2, y0 - 3, 5, 1, C.g1); }
      for (let yy = y0 + 4; yy < baseY - 3; yy += 5) for (let xx = x0 + 3; xx < x0 + w - 2; xx += 4) {
        const lit = ((xx * 7 + yy * 13 + Math.floor(k * 100)) % 11);
        if (lit < 3) R(cx, xx, yy, 2, 2, lit === 0 ? C.g3 : C.g1);
      }
    }
  }
  if (water) {
    R(cx, 0, baseY, 512, 140 - baseY, C.k);
    R(cx, 0, baseY, 512, 1, C.g1);
    for (let i = 0; i < 150; i++) {
      const yy = baseY + 3 + Math.floor(rnd() * (136 - baseY)), xx = Math.floor(rnd() * 512), w = 3 + Math.floor(rnd() * 9);
      R(cx, xx, yy, w, 1, yy - baseY < 14 ? C.g2 : C.g1);
      R(cx, xx - 512, yy, w, 1, C.g1);
    }
  } else R(cx, 0, baseY, 512, 140 - baseY, C.d1);
  return cv;
}

// The floor every stage shares: a band of tiles thrown into the distance.
function floorTiles(cx, len, step, rows, slant) {
  R(cx, 0, WALL_Y, len, H - WALL_Y, FLOOR_C);
  for (let x = -80; x < len + 80; x += step) Ln(cx, x + slant, WALL_Y, x - slant, H, C.d2);
  for (const y of rows) R(cx, 0, y, len, 1, C.d2);
  R(cx, 0, WALL_Y, len, 1, C.g2);
  R(cx, 0, WALL_Y + 1, len, 1, C.k);
}

function door(cx, x, y, w, h, label) {
  R(cx, x, y, w, h, C.d1);
  Frame(cx, x, y, w, h, C.g2);
  R(cx, x + (w >> 1), y + 1, 1, h - 1, C.g1);
  R(cx, x + (w >> 1) - 4, y + (h >> 1), 2, 4, C.g3); R(cx, x + (w >> 1) + 3, y + (h >> 1), 2, 4, C.g3);
  if (label) {
    const tw = textW(label) + 8;
    R(cx, x + (w >> 1) - (tw >> 1), y - 14, tw, 11, C.k);
    Frame(cx, x + (w >> 1) - (tw >> 1), y - 14, tw, 11, C.g2);
    text(cx, label, x + (w >> 1), y - 12, C.w, 1, 1);
  }
}

function dieFace(cx, x, y, s, n) {
  R(cx, x, y, s, s, C.w);
  const a = Math.round(s * 0.25), b = Math.round(s * 0.5), c = Math.round(s * 0.75), p = Math.max(1, Math.round(s / 7));
  const dot = (i, j) => R(cx, x + i - (p >> 1), y + j - (p >> 1), p, p, C.k);
  if (n % 2) dot(b, b);
  if (n >= 2) { dot(a, a); dot(c, c); }
  if (n >= 4) { dot(c, a); dot(a, c); }
  if (n === 6) { dot(a, b); dot(c, b); }
}

// ---- painted things ----------------------------------------------------------
// Small things painted onto a stage's wall, behind the walk line: nothing here
// can be hit or taken, and none of it moves. Each is a drawing and the pixel
// that stands at the place a stage names for it (`painted` in STAGES). The
// subjects are the creator's, from his item boards; the drawings are new.
const SCENERY = {
  // a notice board on a landing
  notice() {
    const g = new Grid(22, 17);
    g.box(1, 1, 20, 14, 5);
    g.rect(2, 2, 18, 12, 13);
    g.rect(4, 3, 5, 7, 6); g.rect(5, 5, 3, 1, 4); g.rect(5, 7, 3, 1, 4);
    g.rect(11, 3, 7, 4, 6); g.rect(12, 4, 5, 1, 4);
    g.rect(12, 9, 4, 4, 11); g.rect(5, 11, 4, 2, 6);
    g.px(6, 3, 1); g.px(14, 3, 1); g.px(13, 9, 1); g.px(6, 11, 1);
    return { g, ax: 11, ay: 16 };
  },
  // a record, for a sign
  record() {
    const g = new Grid(13, 13);
    g.disc(6, 6, 5, 5); g.disc(6, 6, 4, 2);
    g.art(3, 3, ['.3...3', '3.....3', '', '', '', '3.....3', '.3...3'], INKS);
    g.disc(6, 6, 1, 6); g.px(6, 6, 1);
    g.px(4, 2, 5); g.px(3, 3, 5);
    return { g, ax: 6, ay: 12 };
  },
  // a mailbox on its four legs
  mailbox() {
    const g = new Grid(16, 23);
    g.art(2, 1, [
      '...555555',
      '.5544444444',
      '544444444444',
      '54444444444c',
      '5444444444cc',
      '5111111114cc',
      '5444444444cc',
      '5446666444cc',
      '5446446444cc',
      '5446666444cc',
      '5444444444cc',
      '5444444444cc',
      '544444444ccc',
      '5ccccccccccc',
      '.3........3',
      '.3........3',
      '.3........3',
      '.3........3',
      '.3........3',
      '33.......33',
    ], INKS);
    g.outline();
    return { g, ax: 8, ay: 21 };
  },
  // a newspaper box on its post
  newsbox() {
    const g = new Grid(14, 22);
    g.art(2, 1, [
      '..555555',
      '5555555555',
      '5444444445',
      '5412222145',
      '5416666145',
      '5416446145',
      '5416666145',
      '5411111145',
      '5444444445',
      '5446644445',
      '5444444445',
      '5ccccccccc',
      '....33',
      '....33',
      '....33',
      '....33',
      '....33',
      '..333333',
      '.33333333',
    ], INKS);
    g.outline();
    return { g, ax: 7, ay: 20 };
  },
  // a notice pasted on the brick, one corner come away
  poster() {
    const g = new Grid(12, 15);
    g.art(1, 1, [
      '66666666.',
      '611111166',
      '6111111666',
      '6666666666',
      '6444446666',
      '6666666666',
      '6444444466',
      '6666666666',
      '6444446666',
      '6666666666',
      '6161616166',
      '6161616166',
      'b.6.6.6.6',
    ], INKS);
    g.px(9, 1, 12); g.px(10, 2, 12);
    return { g, ax: 6, ay: 14 };
  },
  // a lantern stood on a rail
  lantern() {
    const g = new Grid(9, 14);
    g.art(1, 1, [
      '..555',
      '.5...5',
      '.5...5',
      '.44444',
      '4444444',
      '.16661',
      '.16a61',
      '.16661',
      '.16a61',
      '.16661',
      '4444444',
      '.44444',
    ], INKS);
    g.outline();
    return { g, ax: 4, ay: 13 };
  },
  // a shovel stood in the dirt
  shovel() {
    const g = new Grid(13, 27);
    g.art(4, 1, ['55555', '5...5', '5...5', '55555'], INKS);
    g.rect(6, 5, 1, 12, 5);
    g.art(3, 17, ['.44444', '4444444', '4454444', '4454444', '4444444'], INKS);
    g.outline();
    g.art(0, 21, ['...dd.ccc.d', '.dcccdcccdcc', 'dccdcccdccdcd', 'cdcccdccccdcc'], INKS);
    return { g, ax: 6, ay: 24 };
  },
  // The one lit window in HERO CORP's wall on the skyway: the General at his
  // desk, still. By the creator's word of December 4, 2026. He has no name
  // here, no line and no sound, and nobody fights him. Dressed after his
  // turnaround, which was looked at and never traced: the wide hat and its
  // badge, the skull, the long hair, the cigar, the fringed shoulders, the tie.
  office() {
    const g = new Grid(48, 40), c = 24;
    g.rect(0, 0, 48, 40, 1); g.rect(1, 1, 46, 38, 5); g.rect(2, 2, 44, 35, 1);
    // the lit room, and the blind drawn part of the way down
    g.rect(3, 3, 42, 33, 5);
    for (let y = 3; y < 9; y += 2) { g.rect(3, y, 42, 1, 6); g.rect(3, y + 1, 42, 1, 4); }
    g.rect(42, 9, 1, 4, 4); g.px(42, 13, 1);
    // the coat and its fringed shoulders
    g.quadO(24, c - 9, c + 9, 29, c - 11, c + 11, 3);
    for (const x of [c - 14, c + 8]) {
      g.rect(x - 1, 22, 9, 6, 1);
      g.rect(x, 23, 7, 2, 6);
      for (let i = 0; i < 7; i += 2) g.rect(x + i, 25, 1, 2, 6);
    }
    // the shirt, the tie and the coat's edges
    g.art(c - 3, 23, ['6661666', '.66166.', '.61116.', '..616..', '...1...', '...1...'], INKS);
    g.line(c - 4, 23, c - 2, 28, 1, 1); g.line(c + 4, 23, c + 2, 28, 1, 1);
    // the hair, down both sides to the shoulders
    g.art(c - 8, 14, ['..111', '.1111', '.1211', '11211', '12111', '11121', '11211', '1121.', '112..', '.1...'], INKS);
    g.art(c + 4, 14, ['111..', '1111.', '1121.', '11211', '11121', '12111', '11211', '.1211', '..211', '...1.'], INKS);
    // the skull, and the cigar in its teeth
    g.art(c - 4, 14, [
      '.1111111.',
      '166666661',
      '166666661',
      '161161161',
      '161161161',
      '166616661',
      '.1616161.',
      '..16661..',
      '...111...',
    ], INKS);
    g.art(c + 3, 20, ['1111', '5556', '1111'], INKS);
    // the hat: a low crown with its badge, and the wide brim
    g.box(c - 4, 9, 9, 4, 3);
    g.rect(c - 4, 11, 9, 1, 2); g.px(c, 11, 6); g.px(c - 1, 11, 5); g.px(c + 1, 11, 5); g.px(c, 10, 5);
    g.rect(c - 13, 12, 27, 3, 1); g.rect(c - 12, 13, 25, 1, 3);
    g.px(c - 13, 12, 5); g.px(c + 13, 12, 5); g.px(c - 13, 15, 1); g.px(c + 13, 15, 1);
    // the desk, with his hands folded on it, a lamp and the day's papers
    g.rect(3, 30, 42, 1, 6); g.rect(3, 31, 42, 5, 2); g.rect(3, 31, 42, 1, 1);
    for (const x of [13, 24, 35]) g.rect(x, 32, 1, 4, 1);
    g.art(c - 4, 27, ['.111.111.', '166616661', '166616661'], INKS);
    g.art(4, 23, ['.111.', '14441', '11111', '..1', '..1', '..1', '.111'], INKS);
    g.art(39, 26, ['11111', '16661', '16461', '16661'], INKS);
    g.rect(0, 37, 48, 1, 5); g.rect(0, 38, 48, 1, 4);
    return { g, ax: 24, ay: 39 };
  },
};

// ---- the bus's passengers ------------------------------------------------------
// The bus at the kerb on Jersey Avenue: where it stands and where its windows
// are, for the painting of the stage and for the three people who ride it.
// They are drawn each frame over the stage (drawRiders), a look and nothing
// else: they face the lead, a heavy blow turns all three to where it landed
// for `held` steps, and once the lead is past the far end of the bus two sit
// back and the last is at the next window along, still watching. `seats` are
// the windows they sit at, counted from the back of the bus; the last one
// needs an empty window after it. They are never hit, never hurt and never in
// a wave: a civilian is never an enemy.
const BUS = { stage: 2, x: 740, w: 150, win: { x: 8, y: 92, w: 19, h: 16, step: 23, n: 6 } };
const RIDERS = { seats: [0, 2, 4], held: 90 };

// ---- the poster over the poster ---------------------------------------------
// The notice on Jersey Avenue's brick is two sheets, the same drawing twice:
// the one painted on the stage, and a new one pasted over it, a little off. A
// blow that knocks within reach brings the top sheet one state on, once a
// blow: flat, a corner up, half off, down on the pavement behind the walk
// line. The rules keep the count (G.peel) and only the drawing reads it. A
// look and nothing else. A first cut, and the creator's to change.
const POSTER = {
  stage: 2, x: 176, y: 96,      // where the old sheet is painted
  off: [3, 2],                  // how far off it the new one was pasted
  reach: 80,                    // how near a blow that knocks must land
  rest: 30,                     // steps before another blow can move it: one blow lands for a few
  down: 3,                      // the count at which it is on the pavement
  drop: 49,                     // how far under the old sheet's foot it lies
};
// The top sheet in each of its states, all hung from the same place.
function sheetArt(n) {
  const key = 'sheet|' + n;
  let s = SPRITES.get(key);
  if (s) return s;
  const face = SCENERY.poster(), f = face.g, ox = 2;
  const g = new Grid(f.w + ox * 2, f.h + POSTER.drop);
  // the same drawing, less whatever has come away
  // and an edge of ink along its top and its left, so it reads as a sheet on a sheet
  const pasted = (stuck) => {
    const on = (x, y) => f.get(x, y) && stuck(x, y);
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
      if (on(x, y)) g.px(ox + x, y, f.get(x, y));
      else if (on(x + 1, y) || on(x, y + 1)) g.px(ox + x, y, 1);
    }
  };
  if (n === 0) pasted(() => true);
  else if (n === 1) {
    // the top corner folded down on itself, its back showing
    pasted((x, y) => x - y < 5);
    for (let y = 2; y <= 6; y++) for (let x = 5; x <= y + 3; x++) g.px(ox + x, y, x === 5 || y === 6 ? 4 : 5);
  } else if (n === 2) {
    // the top half hanging down over the bottom half, its back showing
    pasted((x, y) => y > 7);
    g.art(ox, 7, [
      '16666666666',
      '15555555555',
      '15555555555',
      '155555555554',
      '155555555554',
      '.15555555554',
      '..1555555544',
      '...14444444',
    ], INKS);
  } else {
    // down, face up at the foot of the wall
    g.art(ox - 1, face.ay + POSTER.drop - 3, [
      '...66666666665',
      '..61111116666',
      '.6666666666b',
      'b44444444b',
    ], INKS);
  }
  s = { cv: g.toCanvas(), ax: ox + face.ax, ay: face.ay };
  s.hit = flat(s.cv, C.w);
  SPRITES.set(key, s);
  return s;
}

const STAGES = [
  // 1 ----------------------------------------------------------------------
  {
    name: 'The skyway', len: 1100, music: 'a', far: () => skyline(11, 118, false), farRate: 0.35, farY: 24,
    paint(cx, len) {
      floorTiles(cx, len, 40, [150, 164, 186, 212], 34);
      R(cx, 0, 24, len, 12, C.d2); R(cx, 0, 35, len, 1, C.g2); R(cx, 0, 30, len, 1, C.g1);
      R(cx, 0, 124, len, 16, C.d2); R(cx, 0, 124, len, 1, C.g2); R(cx, 0, 131, len, 1, C.g1);
      for (let x = 64; x < len - 64; x += 96) {
        const x2 = Math.min(x + 96, len - 64);
        Ln(cx, x + 4, 36, x2 - 2, 123, C.g1, 3); Ln(cx, x + 4, 123, x2 - 2, 36, C.g1, 3);
        Ln(cx, x + 4, 36, x2 - 2, 123, C.g2); Ln(cx, x + 4, 123, x2 - 2, 36, C.g2);
        R(cx, x, 80, x2 - x, 2, C.g1);
      }
      for (let x = 64; x <= len - 64; x += 96) { R(cx, x - 3, 36, 7, 88, C.d2); R(cx, x - 3, 36, 1, 88, C.g2); R(cx, x + 3, 36, 1, 88, C.k); }
      // HERO CORP's wall. It runs to the first post, a bay wider than it was, so the
      // door and the sign keep their places and the office window has wall to sit in.
      Dz(cx, 0, 36, 157, 88, C.d2, C.d1);
      R(cx, 68, 124, 4, 1, C.g2); R(cx, 68, 125, 3, 1, C.d2); // the foot of the truss the wall now stands before
      door(cx, 10, 66, 40, 58, null);
      text(cx, 'HERO CORP', 32, 46, C.g3, 1, 1);
      Dz(cx, len - 62, 36, 62, 88, C.d2, C.d1);
      door(cx, len - 50, 72, 34, 52, 'Stairs');
    },
    painted: [['office', 108, 108]],
    props: [['files', 330, 190, 'bill'], ['crate', 690, 168, 'shell'], ['files', 760, 204, 'chicken']],
    waves: [
      { lock: 110, foes: 'r2 r2 r3<' },
      { lock: 440, foes: 'r3 s2 r3< r2' },
      { lock: 844, foes: 'r3 s2< r3 s2 b6' },
      { lock: 844, boss: 'skyway', foes: 'r2 r2<' },
    ],
  },
  // 2 ----------------------------------------------------------------------
  {
    name: 'The stairwell', len: 1000, music: 'b', far: null,
    // somebody lives a floor down, and hears the fight: BELOW in 50-game.js
    downstairs: true,
    paint(cx, len) {
      floorTiles(cx, len, 64, [150, 170, 200], 20);
      Dz(cx, 0, 24, len, 116, C.d2, C.d1);
      for (let y = 40; y < 140; y += 20) R(cx, 0, y, len, 1, C.d1);
      for (let x = 0; x < len; x += 50) for (let y = 24; y < 140; y += 40) R(cx, x + ((y / 20) & 1) * 25, y, 1, 20, C.d1);
      R(cx, 0, 28, len, 3, C.g1); R(cx, 0, 28, len, 1, C.g2);
      for (let x = 30; x < len; x += 110) R(cx, x, 26, 4, 7, C.g2);
      let floor = 6;
      for (let x = 70; x < len - 150; x += 190) {
        const top = 58, bot = 122;
        for (let i = 0; i < 8; i++) {
          const sx = x + i * 12, sy = top + i * 8;
          R(cx, sx, sy, 12, bot + 18 - sy, C.d1);
          R(cx, sx, sy, 12, 1, C.g2); R(cx, sx + 11, sy, 1, 8, C.g1);
        }
        Ln(cx, x, top - 16, x + 96, bot - 8, C.g2, 2);
        for (let i = 0; i < 8; i++) R(cx, x + i * 12 + 5, top - 12 + i * 8, 1, 14, C.g1);
        R(cx, x + 96, bot, 70, 2, C.g2); R(cx, x + 96, bot + 2, 70, 16, C.d1);
        R(cx, x + 100, bot - 16, 62, 1, C.g2);
        for (let i = 0; i < 6; i++) R(cx, x + 104 + i * 11, bot - 16, 1, 16, C.g1);
        text(cx, String(floor), x + 122, 60, C.g1, 4);
        R(cx, x + 150, 40, 7, 5, C.g3); Frame(cx, x + 149, 39, 9, 7, C.g1);
        floor--;
      }
      door(cx, len - 56, 72, 36, 54, 'Street');
    },
    painted: [['notice', 180, 100], ['notice', 750, 100]],
    props: [['bucket', 280, 200, 'bill'], ['can', 610, 164, 'chicken'], ['crate', 650, 204, 'shell']],
    waves: [
      { lock: 100, foes: 's2 r3 s2< r3' },
      { lock: 420, foes: 't2 r3 r3< s2 r4' },
      { lock: 744, foes: 't2 r4 t2< r4 s3 b6' },
    ],
  },
  // 3 ----------------------------------------------------------------------
  {
    name: 'Jersey Avenue', len: 1500, music: 'a', far: () => skyline(29, 104, false), farRate: 0.3, farY: 24,
    paint(cx, len) {
      floorTiles(cx, len, 48, [150, 166, 184], 30);
      R(cx, 0, 196, len, 2, C.g2); R(cx, 0, 198, len, 3, C.d1); R(cx, 0, 201, len, H - 201, '#242424');
      for (let x = 10; x < len; x += 56) R(cx, x, 212, 26, 2, C.g2);
      const brick = (x, y, w, h) => {
        R(cx, x, y, w, h, C.d2);
        for (let yy = y + 3; yy < y + h; yy += 5) for (let xx = x + ((yy & 1) ? 2 : 6); xx < x + w - 3; xx += 9) R(cx, xx, yy, 4, 1, C.g1);
        Frame(cx, x, y, w, h, C.g2); R(cx, x - 2, y - 3, w + 4, 3, C.g1); R(cx, x - 2, y - 3, w + 4, 1, C.g3);
      };
      const win = (x, y) => { R(cx, x, y, 12, 18, C.k); Frame(cx, x, y, 12, 18, C.g2); R(cx, x, y + 8, 12, 1, C.g2); R(cx, x + 2, y + 2, 3, 2, C.g1); };
      const shutter = (x, y, w, h) => { R(cx, x, y, w, h, C.d1); for (let yy = y + 2; yy < y + h; yy += 3) R(cx, x, yy, w, 1, C.g1); Frame(cx, x, y, w, h, C.g2); };
      const escape = (x, y) => {
        R(cx, x, y, 30, 1, C.g3); R(cx, x, y + 26, 30, 1, C.g3);
        for (let i = 0; i < 31; i += 5) { R(cx, x + i, y - 6, 1, 6, C.g2); R(cx, x + i, y + 20, 1, 6, C.g2); }
        R(cx, x, y - 6, 31, 1, C.g2); R(cx, x, y + 20, 31, 1, C.g2);
        Ln(cx, x + 2, y + 1, x + 26, y + 25, C.g3);
      };
      const awning = (x, y, w) => { for (let i = 0; i < w; i++) R(cx, x + i, y + (i % 8 < 4 ? 0 : 0), 1, 7, (i >> 2) & 1 ? C.g3 : C.g1); R(cx, x, y + 7, w, 1, C.k); for (let i = 0; i < w; i += 4) R(cx, x + i, y + 7, 2, 2, C.g3); };
      const lamp = (x) => { R(cx, x, 60, 2, 82, C.g2); R(cx, x, 60, 14, 2, C.g2); R(cx, x + 11, 62, 5, 3, C.w); R(cx, x - 2, 138, 6, 4, C.g1); };
      const pole = (x) => { R(cx, x, 30, 3, 112, C.g1); R(cx, x, 30, 1, 112, C.g2); R(cx, x - 9, 38, 21, 2, C.g2); R(cx, x - 7, 46, 17, 2, C.g1); };
      // the block the stairs let out on
      brick(0, 44, 200, 98);
      for (let i = 0; i < 4; i++) win(14 + i * 46, 54);
      escape(96, 80);
      door(cx, 16, 92, 30, 50, null);
      shutter(64, 100, 56, 42); shutter(130, 100, 56, 42);
      awning(62, 92, 60);
      pole(214);
      // a lot behind a fence, with the company's board over it
      for (let x = 226; x < 470; x += 5) { Ln(cx, x, 96, x + 40, 140, C.g1); Ln(cx, x + 40, 96, x, 140, C.g1); }
      R(cx, 226, 96, 244, 1, C.g3);
      for (let x = 226; x <= 470; x += 61) R(cx, x, 92, 2, 50, C.g3);
      for (const x of [286, 344, 402]) { R(cx, x, 86, 4, 56, C.g1); Ln(cx, x, 140, x + 14, 100, C.g1); }
      R(cx, 262, 34, 170, 54, C.k); Frame(cx, 262, 34, 170, 54, C.w); Frame(cx, 264, 36, 166, 50, C.g1);
      text(cx, 'HERO CORP', 347, 42, C.w, 2, 1);
      dieFace(cx, 312, 62, 17, 4); dieFace(cx, 338, 62, 17, 5); dieFace(cx, 364, 62, 17, 6);
      for (const x of [280, 347, 414]) { R(cx, x, 26, 1, 8, C.g2); R(cx, x - 3, 26, 7, 2, C.g3); }
      pole(484);
      // the record shop, shut
      brick(500, 52, 190, 90);
      for (let i = 0; i < 3; i++) win(516 + i * 60, 60);
      shutter(512, 104, 88, 38);
      R(cx, 510, 86, 92, 16, C.k); Frame(cx, 510, 86, 92, 16, C.w);
      text(cx, "B's Hits", 556, 91, C.w, 1, 1);
      door(cx, 616, 98, 26, 44, null);
      shutter(652, 104, 30, 38);
      lamp(706);
      // a bus at the kerb
      const bx = BUS.x, wn = BUS.win;
      R(cx, bx, 84, BUS.w, 50, C.g3); Frame(cx, bx, 84, BUS.w, 50, C.k);
      R(cx, bx + 1, 85, 148, 3, C.w); R(cx, bx + 1, 122, 148, 2, C.g2);
      for (let i = 0; i < wn.n; i++) { R(cx, bx + wn.x + i * wn.step, wn.y, wn.w, wn.h, C.k); R(cx, bx + wn.x + 2 + i * wn.step, wn.y + 2, 6, 3, C.g1); }
      R(cx, bx + 134, 110, 12, 22, C.d1);
      R(cx, bx + 36, 88, 60, 1, C.g1);
      for (const wx of [bx + 22, bx + 112]) { R(cx, wx, 126, 18, 14, C.k); R(cx, wx + 4, 130, 10, 8, C.g1); R(cx, wx + 7, 133, 4, 3, C.g3); }
      R(cx, bx, 134, BUS.w, 2, C.k);
      pole(908);
      // the long block down to the water
      brick(924, 40, 250, 102);
      for (let i = 0; i < 5; i++) win(940 + i * 48, 50);
      escape(1010, 76); escape(1110, 76);
      shutter(936, 100, 60, 42); shutter(1056, 100, 44, 42);
      awning(934, 92, 64);
      door(cx, 1008, 96, 28, 46, null);
      lamp(1190);
      for (let x = 1204; x < len; x += 5) { Ln(cx, x, 100, x + 36, 140, C.g1); Ln(cx, x + 36, 100, x, 140, C.g1); }
      R(cx, 1204, 100, len - 1204, 1, C.g3);
      for (let x = 1204; x < len; x += 58) R(cx, x, 96, 2, 46, C.g3);
      R(cx, len - 110, 60, 86, 18, C.k); Frame(cx, len - 110, 60, 86, 18, C.g3);
      text(cx, 'To the bridge', len - 67, 66, C.w, 1, 1);
      R(cx, len - 68, 78, 2, 62, C.g2);
      // wires over everything
      for (const [a, b] of [[214, 484], [484, 908], [908, len + 40]]) {
        for (let x = a; x < b; x++) { const k = (x - a) / (b - a); R(cx, x, 39 + Math.round(Math.sin(k * Math.PI) * 9), 1, 1, C.g1); R(cx, x, 47 + Math.round(Math.sin(k * Math.PI) * 7), 1, 1, C.g1); }
      }
    },
    painted: [['poster', POSTER.x, POSTER.y], ['newsbox', 205, 139], ['record', 520, 100], ['record', 591, 100], ['mailbox', 724, 139]],
    props: [['can', 240, 166, 'bill'], ['crate', 470, 204, 'chicken'], ['can', 720, 164, 'bill'], ['crate', 1000, 200, 'shell'], ['can', 1180, 166, 'chicken']],
    waves: [
      // the die marked `$` is the taker, the one Roller with an interest in the money (TAKER in 50-game.js)
      { lock: 140, foes: 'r3$ r3< r3 s2 s2<' },
      { lock: 520, foes: 't2 s3 s3< r4 r4 t2<' },
      { lock: 900, foes: 'b6 r3< r3 t2 s2< r4' },
      { lock: 1244, foes: 'r4 r5 r6< s3 t3< b6 s3' },
      { lock: 1244, boss: 'avenue', foes: 'r3 r3<' },
    ],
  },
  // 4 ----------------------------------------------------------------------
  {
    name: 'The waterfront bridge', len: 1400, music: 'b', far: () => skyline(47, 66, true), farRate: 0.2, farY: 24,
    // the stretch the wind crosses, from here to here: the deck between the second tower and the third (WIND, 50-game.js)
    wind: [476, 758],
    paint(cx, len) {
      floorTiles(cx, len, 14, [150, 160, 174, 192, 214], 10);
      for (let x = 0; x < len; x += 7) R(cx, x, WALL_Y + 2, 1, 4, C.d2);
      // rods down from the towers
      for (let p = 128; p < len - 300; p += 320) {
        for (let i = 1; i <= 4; i++) {
          Ln(cx, p + 8, 30, p + 8 + i * 38, 108, C.g2); Ln(cx, p + 8, 30, p + 8 - i * 38, 108, C.g2);
          R(cx, p + 7 + i * 38, 106, 3, 3, C.w); R(cx, p + 7 - i * 38, 106, 3, 3, C.w);
        }
      }
      // the rail
      R(cx, 0, 108, len, 3, C.g3); R(cx, 0, 111, len, 1, C.k);
      R(cx, 0, 134, len, 3, C.g2); R(cx, 0, 137, len, 3, C.d2);
      for (let x = 2; x < len; x += 5) R(cx, x, 112, 1, 22, C.g2);
      for (let x = 60; x < len; x += 80) { R(cx, x - 1, 100, 5, 40, C.g3); R(cx, x - 1, 100, 1, 40, C.w); R(cx, x, 96, 3, 4, C.w); }
      // stone towers and their lamps
      for (let p = 128; p < len - 300; p += 320) {
        R(cx, p - 10, 24, 38, 116, C.d2);
        for (let yy = 30; yy < 140; yy += 9) { R(cx, p - 10, yy, 38, 1, C.g1); for (let xx = p - 10 + ((yy / 9) & 1 ? 6 : 14); xx < p + 28; xx += 16) R(cx, xx, yy - 8, 1, 8, C.g1); }
        Frame(cx, p - 10, 24, 38, 117, C.g2);
        R(cx, p + 2, 52, 14, 10, C.k); Frame(cx, p + 2, 52, 14, 10, C.g3); R(cx, p + 6, 55, 6, 4, C.g2);
      }
      for (let x = 250; x < len - 320; x += 320) {
        R(cx, x, 70, 2, 70, C.g2); R(cx, x - 3, 136, 8, 4, C.g1);
        R(cx, x - 3, 60, 8, 9, C.w); Frame(cx, x - 4, 59, 10, 11, C.g2); R(cx, x - 1, 56, 4, 3, C.g2);
      }
      // the clock at the far end, and its sign
      const ox = len - 150, oy = 74, r = 46;
      const pts = [];
      for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; pts.push([ox + Math.cos(a) * r, oy + Math.sin(a) * r]); }
      cx.fillStyle = C.d1; cx.beginPath(); pts.forEach((p, i) => (i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1]))); cx.closePath(); cx.fill();
      for (let yy = oy - r + 4; yy < oy + r - 2; yy += 4) {
        const half = Math.min(r * 0.92, (r - Math.abs(yy - oy)) * 1.0 + r * 0.38);
        R(cx, ox - half + 2, yy, half * 2 - 4, 1, C.g1);
      }
      for (let i = 0; i < 8; i++) { const a = pts[i], b = pts[(i + 1) % 8]; Ln(cx, a[0], a[1], b[0], b[1], C.g3, 2); }
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; R(cx, ox + Math.cos(a) * 34 - 2, oy + Math.sin(a) * 34 - 2, 4, 5, C.w); }
      Ln(cx, ox, oy, ox + 12, oy - 30, C.w, 2); Ln(cx, ox, oy, ox - 20, oy + 22, C.w, 2); R(cx, ox - 2, oy - 2, 5, 5, C.g3);
      Ln(cx, ox - 30, oy + 40, ox - 52, 140, C.g2, 2); Ln(cx, ox + 30, oy + 40, ox + 52, 140, C.g2, 2);
      R(cx, ox - 62, 116, 124, 22, C.k); Frame(cx, ox - 62, 116, 124, 22, C.g3);
      text(cx, 'Hellgate', ox, 120, C.w, 2, 1);
    },
    painted: [['lantern', 80, 107], ['lantern', 720, 107]],
    props: [['crate', 300, 200, 'bill'], ['crate', 700, 170, 'chicken'], ['crate', 760, 204, 'shell'], ['crate', 1100, 206, 'chicken']],
    waves: [
      { lock: 140, foes: 's3 s3< t2 r4 r4<' },
      // one round of 4-5-6: the four, the five and the six of ROUND (50-game.js) come in this wave, one of each
      { lock: 560, foes: 'b6 t3 t3< r4 r5< s3', round: true },
      { lock: 1144, boss: 'bridge', foes: 'r3 r3<' },
    ],
  },
  // 5 ----------------------------------------------------------------------
  {
    name: 'The crater', len: 900, music: 'a', far: () => skyline(83, 92, false), farRate: 0.25, farY: 24,
    paint(cx, len) {
      floorTiles(cx, len, 52, [150, 168, 190], 26);
      const rnd = rng(5);
      const px = len - 250;
      // the fence, the scaffold and the shelter along the back
      for (let x = 0; x < 330; x += 5) { Ln(cx, x, 80, x + 50, 140, C.g1); Ln(cx, x + 50, 80, x, 140, C.g1); }
      R(cx, 0, 80, 330, 2, C.g3);
      for (let x = 20; x <= 330; x += 62) { R(cx, x, 70, 3, 72, C.g3); R(cx, x, 70, 1, 72, C.w); }
      for (let i = 0; i < 3; i++) { R(cx, 350 + i * 34, 62, 2, 78, C.g2); }
      R(cx, 346, 86, 76, 3, C.g3); R(cx, 346, 62, 76, 2, C.g3);
      Ln(cx, 352, 88, 384, 138, C.g1); Ln(cx, 384, 88, 352, 138, C.g1); Ln(cx, 386, 88, 418, 138, C.g1); Ln(cx, 418, 88, 386, 138, C.g1);
      R(cx, len - 120, 70, 120, 72, C.d2); Frame(cx, len - 120, 70, 121, 72, C.g2);
      for (let yy = 100; yy < 140; yy += 3) R(cx, len - 60, yy, 50, 1, C.g1);
      Frame(cx, len - 60, 98, 50, 44, C.g2);
      R(cx, len - 110, 96, 40, 3, C.g3); R(cx, len - 108, 99, 2, 42, C.g2); R(cx, len - 74, 99, 2, 42, C.g2);
      // the hole
      const pts = [];
      for (let i = 0; i <= 20; i++) { const k = i / 20; pts.push([px - 130 + k * 260, 141 - Math.sin(k * Math.PI) * (44 + rnd() * 8)]); }
      cx.save();
      cx.beginPath(); cx.moveTo(px - 130, 142); pts.forEach((p) => cx.lineTo(p[0], p[1])); cx.lineTo(px + 130, 142); cx.closePath(); cx.clip();
      Dz(cx, px - 132, 80, 264, 64, C.d1, C.k);
      for (let yy = 92; yy < 140; yy += 7) for (let xx = px - 130; xx < px + 130; xx += 22) R(cx, xx + ((yy * 3) % 17), yy, 9 + ((xx + yy) % 7), 1, C.d2);
      cx.restore();
      for (let i = 0; i < pts.length - 1; i++) Ln(cx, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], C.g3);
      for (let i = 2; i < 19; i++) { const p = pts[i]; Ln(cx, p[0], p[1] + 2, px + (p[0] - px) * 0.25, 136, i % 2 ? C.g1 : C.d2); }
      R(cx, px - 16, 124, 32, 12, C.g3); Frame(cx, px - 16, 124, 32, 12, C.k);
      R(cx, px - 8, 124, 3, 12, C.k); R(cx, px + 6, 124, 3, 12, C.k); R(cx, px - 16, 129, 32, 1, C.g1);
      // broken ground, worse toward the hole
      for (let i = 0; i < 90; i++) {
        let x = px + (rnd() - 0.5) * 520, y = 146 + rnd() * 74;
        const n = 2 + Math.floor(rnd() * 4);
        for (let j = 0; j < n; j++) {
          const dx = (x - px) * 0.08 + (rnd() - 0.5) * 16, dy = (rnd() - 0.2) * 9;
          Ln(cx, x, y, x + dx, y + dy, j % 3 ? C.k : C.d2);
          x += dx; y += dy;
        }
      }
      for (let i = 0; i < 16; i++) { const x = px - 150 + rnd() * 300, y = 143 + rnd() * 6; R(cx, x, y, 5 + rnd() * 6, 2, C.g1); R(cx, x, y, 4, 1, C.g3); }
      // barriers at the edge
      const barrier = (x) => {
        R(cx, x, 122, 34, 7, C.w); Frame(cx, x, 122, 34, 7, C.k);
        for (let i = 0; i < 34; i += 8) for (let j = 0; j < 5; j++) R(cx, x + 1 + i + j, 123 + j, 3, 1, C.k);
        Ln(cx, x + 3, 129, x - 2, 142, C.g3, 2); Ln(cx, x + 30, 129, x + 35, 142, C.g3, 2);
      };
      barrier(440); barrier(px + 150);
    },
    painted: [['shovel', 500, 139]],
    props: [['cone', 200, 160, 'bill'], ['crate', 250, 204, 'chicken'], ['cone', 470, 172, 'shell'], ['crate', 540, 206, 'chicken']],
    waves: [
      { lock: 80, foes: 'r1 r2 r3< s3 t3< r4 b6 s3<' },
      { lock: 644, boss: 'crater', foes: 's2 s2<' },
    ],
  },
];

// ---- the practice room ---------------------------------------------------------
// One room outside the run, dressed as Secure receiving: the controlled
// corridor inside HERO CORP headquarters where deliveries come into the
// company's custody, with its hoist rail, its monitor and the shutter the
// deliveries come in by. It is one screen wide and nothing in it is the
// campaign's: no wave, no breakable, no bill, no way on. The flatbed cart
// stands in it (CART in 50-game.js), and dice come in at the shutter, two at a
// time. Whoever is in it leaves by the pause.
//
// `row` is the word for practice: ready's row that opens a slot's practice
// list, the list's head, the card before a practice, and the corner of its HUD. `dice` is who comes in
// and from which side, `first` the steps before the first of them, `gap` the
// steps between one and the next, and `beat` how long the room is empty before
// two more come. A first cut, and every line of it the creator's to change.
const ROOM = {
  name: 'Secure receiving', len: 256, music: 'b', far: null,
  row: 'Practice',
  dice: 'r3 r3', first: 50, gap: 46, beat: 90,
  paint(cx, len) {
    floorTiles(cx, len, 48, [150, 174, 198], 12);
    // the lane the cart keeps to, marked on the floor in two broken lines
    for (let x = 6; x < len - 6; x += 16) { R(cx, x, 176, 9, 1, C.g1); R(cx, x, 197, 9, 1, C.g1); }
    // the corridor's wall: panels, and a kick rail along its foot
    Dz(cx, 0, 24, len, 116, C.d2, C.d1);
    for (let x = 0; x < len; x += 64) R(cx, x, 24, 1, 116, C.d1);
    R(cx, 0, 128, len, 12, C.d2); R(cx, 0, 128, len, 1, C.g1);
    // the hoist: a rail under the ceiling, its hangers, and the trolley with its chain and hook
    R(cx, 0, 30, len, 4, C.g1); R(cx, 0, 30, len, 1, C.g2); R(cx, 0, 34, len, 1, C.k);
    for (let x = 20; x < len; x += 72) R(cx, x, 24, 3, 6, C.g2);
    R(cx, 118, 35, 14, 5, C.g2); Frame(cx, 118, 35, 14, 5, C.k);
    for (let y = 40; y < 62; y += 3) R(cx, 124, y, 2, 2, C.g2);
    R(cx, 123, 62, 4, 3, C.g3); R(cx, 126, 65, 1, 4, C.g3); R(cx, 122, 68, 4, 1, C.g3); R(cx, 122, 66, 1, 2, C.g3);
    // the door the lead came in by
    door(cx, 12, 70, 34, 58, null);
    // the monitor that tracks the crew: a screen on a bracket, with a list of bars on it
    R(cx, 78, 62, 2, 8, C.g1);
    R(cx, 62, 70, 34, 24, C.k); Frame(cx, 62, 70, 34, 24, C.g2);
    for (let i = 0; i < 4; i++) { R(cx, 65, 74 + i * 5, 3, 2, C.g2); R(cx, 70, 74 + i * 5, [20, 14, 23, 9][i], 2, i === 2 ? C.g3 : C.g1); }
    // the shutter the deliveries come in by, rolled down: slats, its box above and a guide each side
    R(cx, len - 76, 52, 64, 76, C.d1);
    for (let y = 56; y < 128; y += 5) R(cx, len - 74, y, 60, 1, C.g1);
    R(cx, len - 78, 46, 68, 7, C.g1); R(cx, len - 78, 46, 68, 1, C.g2); R(cx, len - 78, 52, 68, 1, C.k);
    R(cx, len - 78, 53, 2, 75, C.g2); R(cx, len - 12, 53, 2, 75, C.g2);
    R(cx, len - 48, 122, 8, 2, C.g3);
  },
  painted: [],
  props: [],
  waves: [],
};
// Every place the game can stand a lead in: the run's stages, then the room.
// `PRACTICE` is the room's number, one past the run's last stage; no run
// counts to it.
const PLACES = [...STAGES, ROOM];
const PRACTICE = STAGES.length;

// The heal's plate, a stage each. The rules know one heal, `chicken`: the
// drawing alone reads this table. A first cut, and the creator's to change.
const PLATES = ['chicken', 'cherries', 'baguette', 'drumstick', 'cake'];

// Built on demand: { near, far } canvases for one stage.
const STAGE_ART = new Map();
function stageArt(i) {
  let a = STAGE_ART.get(i);
  if (a) return a;
  const st = PLACES[i];
  const [near, cx] = newCanvas(st.len, H);
  st.paint(cx, st.len);
  for (const [name, x, y] of st.painted || []) {
    const s = SCENERY[name]();
    cx.drawImage(s.g.toCanvas(), x - s.ax, y - s.ay);
  }
  a = { near, far: st.far ? st.far() : null };
  STAGE_ART.set(i, a);
  return a;
}
