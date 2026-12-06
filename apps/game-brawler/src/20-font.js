// ---------------------------------------------------------------------------
// The lettering. Two faces: NDG Pixel for every word set large (further down),
// and for the small print a five by seven pixel face drawn here, with lower
// case, so the game's words stay in sentence case. Two rows hang under the line.
// ---------------------------------------------------------------------------
const GLYPHS = {
  A: '01110 10001 10001 11111 10001 10001 10001',
  B: '11110 10001 10001 11110 10001 10001 11110',
  C: '01110 10001 10000 10000 10000 10001 01110',
  D: '11100 10010 10001 10001 10001 10010 11100',
  E: '11111 10000 10000 11110 10000 10000 11111',
  F: '11111 10000 10000 11110 10000 10000 10000',
  G: '01110 10001 10000 10111 10001 10001 01111',
  H: '10001 10001 10001 11111 10001 10001 10001',
  I: '01110 00100 00100 00100 00100 00100 01110',
  J: '00111 00010 00010 00010 00010 10010 01100',
  K: '10001 10010 10100 11000 10100 10010 10001',
  L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001',
  N: '10001 10001 11001 10101 10011 10001 10001',
  O: '01110 10001 10001 10001 10001 10001 01110',
  P: '11110 10001 10001 11110 10000 10000 10000',
  Q: '01110 10001 10001 10001 10101 10010 01101',
  R: '11110 10001 10001 11110 10100 10010 10001',
  S: '01111 10000 10000 01110 00001 00001 11110',
  T: '11111 00100 00100 00100 00100 00100 00100',
  U: '10001 10001 10001 10001 10001 10001 01110',
  V: '10001 10001 10001 10001 10001 01010 00100',
  W: '10001 10001 10001 10101 10101 10101 01010',
  X: '10001 10001 01010 00100 01010 10001 10001',
  Y: '10001 10001 10001 01010 00100 00100 00100',
  Z: '11111 00001 00010 00100 01000 10000 11111',
  0: '01110 10001 10011 10101 11001 10001 01110',
  1: '00100 01100 00100 00100 00100 00100 01110',
  2: '01110 10001 00001 00010 00100 01000 11111',
  3: '11111 00010 00100 00010 00001 10001 01110',
  4: '00010 00110 01010 10010 11111 00010 00010',
  5: '11111 10000 11110 00001 00001 10001 01110',
  6: '00110 01000 10000 11110 10001 10001 01110',
  7: '11111 00001 00010 00100 01000 01000 01000',
  8: '01110 10001 10001 01110 10001 10001 01110',
  9: '01110 10001 10001 01111 00001 00010 01100',
  a: '00000 00000 01110 00001 01111 10001 01111',
  b: '10000 10000 10110 11001 10001 10001 11110',
  c: '00000 00000 01110 10000 10000 10001 01110',
  d: '00001 00001 01101 10011 10001 10001 01111',
  e: '00000 00000 01110 10001 11111 10000 01110',
  f: '00110 01001 01000 11100 01000 01000 01000',
  g: '00000 00000 01111 10001 10001 10001 01111 00001 01110',
  h: '10000 10000 10110 11001 10001 10001 10001',
  i: '00100 00000 01100 00100 00100 00100 01110',
  j: '00010 00000 00110 00010 00010 00010 00010 10010 01100',
  k: '10000 10000 10010 10100 11000 10100 10010',
  l: '01100 00100 00100 00100 00100 00100 01110',
  m: '00000 00000 11010 10101 10101 10001 10001',
  n: '00000 00000 10110 11001 10001 10001 10001',
  o: '00000 00000 01110 10001 10001 10001 01110',
  p: '00000 00000 11110 10001 10001 10001 11110 10000 10000',
  q: '00000 00000 01111 10001 10001 10001 01111 00001 00001',
  r: '00000 00000 10110 11001 10000 10000 10000',
  s: '00000 00000 01110 10000 01110 00001 11110',
  t: '01000 01000 11100 01000 01000 01001 00110',
  u: '00000 00000 10001 10001 10001 10011 01101',
  v: '00000 00000 10001 10001 10001 01010 00100',
  w: '00000 00000 10001 10001 10101 10101 01010',
  x: '00000 00000 10001 01010 00100 01010 10001',
  y: '00000 00000 10001 10001 10001 10001 01111 00001 01110',
  z: '00000 00000 11111 00010 00100 01000 11111',
  '.': '00000 00000 00000 00000 00000 01100 01100',
  ',': '00000 00000 00000 00000 00000 01100 00100 01000',
  '!': '00100 00100 00100 00100 00100 00000 00100',
  '?': '01110 10001 00001 00010 00100 00000 00100',
  "'": '00100 00100 01000 00000 00000 00000 00000',
  '-': '00000 00000 00000 01110 00000 00000 00000',
  ':': '00000 01100 01100 00000 01100 01100 00000',
  '$': '00100 01111 10100 01110 00101 11110 00100',
  '/': '00001 00001 00010 00100 01000 10000 10000',
  '+': '00000 00100 00100 11111 00100 00100 00000',
  '>': '01000 00100 00010 00001 00010 00100 01000',
  '<': '00010 00100 01000 10000 01000 00100 00010',
};

// Each glyph as a list of lit pixels, so drawing is a loop of small rects.
const GLYPH_PX = {};
for (const ch in GLYPHS) {
  const rows = GLYPHS[ch].split(' ');
  const on = [];
  rows.forEach((row, j) => { for (let i = 0; i < 5; i++) if (row[i] === '1') on.push([i, j]); });
  GLYPH_PX[ch] = on;
}

const ADV = 6; // a letter and its gap

// ---- the display face: NDG Pixel --------------------------------------------
// Every word set large is in the company's own pixel face. Its drawings are
// NDG_PIXEL, which the build writes above from the face's own source, one
// character a pixel: capitals twelve tall, every stroke two. The face has no
// cut small enough for a seven pixel line, so the small print stays in the
// game's own letters above.
//
// A size is still asked for as a multiple of the small face. BIG says how many
// screen pixels one of NDG Pixel's pixels takes at that size, so the face is
// always whole pixels: 12 tall where the small face doubled was 14, 24 for 28,
// 36 for 35.
const BIG = { 2: 1, 3: 1, 4: 2, 5: 3 };
const BIG_PX = {};
for (const ch in NDG_PIXEL) {
  const g = NDG_PIXEL[ch], h = g.rows.length, on = [];
  // each pixel as its place from the pen and from the baseline
  g.rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') on.push([i + g.lsb, j - h - g.shift]); });
  BIG_PX[ch] = { on, adv: g.adv };
}

function textW(str, scale = 1) {
  const k = BIG[scale];
  if (!k) return (str.length * ADV - 1) * scale;
  let n = 0;
  for (let i = 0; i < str.length; i++) n += (BIG_PX[str[i]] || BIG_PX[' ']).adv;
  return (n - 2) * k; // without the pixel of air at each end
}

// Draw words. align: 0 from the left, 1 centred on x, 2 ending at x.
function text(cx, str, x, y, colour, scale = 1, align = 0) {
  str = String(str);
  if (align === 1) x -= Math.floor(textW(str, scale) / 2);
  else if (align === 2) x -= textW(str, scale);
  cx.fillStyle = colour;
  const k = BIG[scale];
  if (k) {
    // the capitals sit in the middle of the band the small face would fill
    const base = y + 7 * scale - Math.round((7 * scale - 12 * k) / 2);
    let pen = x - k;
    for (let n = 0; n < str.length; n++) {
      const g = BIG_PX[str[n]] || BIG_PX[' '];
      for (let p = 0; p < g.on.length; p++) cx.fillRect(pen + g.on[p][0] * k, base + g.on[p][1] * k, k, k);
      pen += g.adv * k;
    }
    return;
  }
  for (let n = 0; n < str.length; n++) {
    const on = GLYPH_PX[str[n]];
    if (on) for (let p = 0; p < on.length; p++) {
      cx.fillRect(x + on[p][0] * scale, y + on[p][1] * scale, scale, scale);
    }
    x += ADV * scale;
  }
}

// Words with an ink edge, for lettering that sits on a busy picture.
function inked(cx, str, x, y, colour, scale = 1, align = 0) {
  const o = BIG[scale] || scale;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    if (i || j) text(cx, str, x + i * o, y + j * o, C.ink, scale, align);
  }
  text(cx, str, x, y, colour, scale, align);
}
