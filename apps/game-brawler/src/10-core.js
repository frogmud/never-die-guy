// ---------------------------------------------------------------------------
// Core: the screen, the palette, a small pixel grid to draw sprites on.
// ---------------------------------------------------------------------------
const W = 256, H = 224;

// The palette is the game's own: ink, paper, greys, and three spot colours.
// Yellow scores, red costs, green moves the game on. Blue is the pause alone.
const C = {
  k: '#0a0a0a', d1: '#161616', d2: '#2a2a2a', g1: '#4a4a4a', g2: '#808080',
  g3: '#b9b9b9', w: '#ffffff', y: '#ffd60a', r: '#E90441', gr: '#30d158',
  bill: '#2f8f46', bill2: '#1f6b33', billHi: '#7bd389', b: '#3366FF', ink: '#000000',
};

// Sprite colours by index. 11 and up are screentones: two inks in a checker.
const PAL = [null, '#000000', '#2a2a2a', '#4a4a4a', '#808080', '#b9b9b9', '#ffffff',
  '#ffd60a', '#E90441', '#30d158', '#2f8f46'];
const TONE = { 11: [5, 6], 12: [4, 5], 13: [3, 4], 14: [2, 3], 15: [1, 2] };

function hexRGB(h) {
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}
const PAL_RGB = PAL.map((h) => (h ? hexRGB(h) : null));

class Grid {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8Array(w * h); }
  px(x, y, c) {
    x = Math.round(x); y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c;
  }
  get(x, y) { return (x >= 0 && y >= 0 && x < this.w && y < this.h) ? this.d[y * this.w + x] : 0; }
  rect(x, y, w, h, c) {
    x = Math.round(x); y = Math.round(y);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c);
  }
  // A filled box with a one pixel ink line round it.
  box(x, y, w, h, c) { this.rect(x - 1, y - 1, w + 2, h + 2, 1); this.rect(x, y, w, h, c); }
  stamp(x, y, t, c) {
    const o = Math.floor((t - 1) / 2);
    this.rect(Math.round(x) - o, Math.round(y) - o, t, t, c);
  }
  line(x0, y0, x1, y1, t, c) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    const steps = Math.ceil(n);
    for (let i = 0; i <= steps; i++) {
      const k = i / steps;
      this.stamp(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, t, c);
    }
  }
  // An inked stroke: the line a pixel fatter in ink, then the colour over it.
  seg(x0, y0, x1, y1, t, c) { this.line(x0, y0, x1, y1, t + 2, 1); this.line(x0, y0, x1, y1, t, c); }
  // Two strokes that share a joint, inked as one shape.
  limb(ax, ay, kx, ky, tx, ty, t, c, c2) {
    this.line(ax, ay, kx, ky, t + 2, 1); this.line(kx, ky, tx, ty, t + 2, 1);
    this.line(ax, ay, kx, ky, t, c); this.line(kx, ky, tx, ty, t, c2 === undefined ? c : c2);
  }
  disc(cx, cy, r, c) {
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (i * i + j * j <= r * r + r * 0.8) this.px(cx + i, cy + j, c);
    }
  }
  ball(cx, cy, r, c) { this.disc(cx, cy, r + 1, 1); this.disc(cx, cy, r, c); }
  // A four sided shape between two rows, filled by scanline.
  quad(y0, l0, r0, y1, l1, r1, c) {
    y0 = Math.round(y0); y1 = Math.round(y1);
    const n = Math.max(1, y1 - y0);
    for (let j = 0; j <= n; j++) {
      const k = j / n;
      const l = Math.round(l0 + (l1 - l0) * k), r = Math.round(r0 + (r1 - r0) * k);
      for (let x = l; x <= r; x++) this.px(x, y0 + j, c);
    }
  }
  quadO(y0, l0, r0, y1, l1, r1, c) {
    this.quad(y0 - 1, l0 - 1, r0 + 1, y1 + 1, l1 - 1, r1 + 1, 1);
    this.quad(y0, l0, r0, y1, l1, r1, c);
  }
  // Ink every empty pixel that touches a filled one.
  outline() {
    const src = this.d.slice();
    const at = (x, y) => (x >= 0 && y >= 0 && x < this.w && y < this.h) ? src[y * this.w + x] : 0;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (src[y * this.w + x]) continue;
      if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) this.d[y * this.w + x] = 1;
    }
  }
  // Rows of text: one character a pixel, looked up in the legend.
  art(x, y, rows, legend) {
    for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) {
      const c = legend[rows[j][i]];
      if (c) this.px(x + i, y + j, c);
    }
  }
  toCanvas() {
    const cv = document.createElement('canvas');
    cv.width = this.w; cv.height = this.h;
    const cx = cv.getContext('2d');
    const img = cx.createImageData(this.w, this.h);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      let c = this.d[y * this.w + x];
      if (!c) continue;
      if (c >= 11) c = TONE[c][(x + y) & 1];
      const rgb = PAL_RGB[c], o = (y * this.w + x) * 4;
      img.data[o] = rgb[0]; img.data[o + 1] = rgb[1]; img.data[o + 2] = rgb[2]; img.data[o + 3] = 255;
    }
    cx.putImageData(img, 0, 0);
    return cv;
  }
}

// A canvas turned a quarter, for a figure lying on the floor.
function quarterTurn(src) {
  const cv = document.createElement('canvas');
  cv.width = src.height; cv.height = src.width;
  const cx = cv.getContext('2d');
  cx.imageSmoothingEnabled = false;
  cx.translate(0, cv.height);
  cx.rotate(-Math.PI / 2);
  cx.drawImage(src, 0, 0);
  return cv;
}

// A copy of a sprite in one flat colour, for the frame a hit lands.
function flat(src, colour) {
  const cv = document.createElement('canvas');
  cv.width = src.width; cv.height = src.height;
  const cx = cv.getContext('2d');
  cx.drawImage(src, 0, 0);
  cx.globalCompositeOperation = 'source-in';
  cx.fillStyle = colour;
  cx.fillRect(0, 0, cv.width, cv.height);
  return cv;
}

// Seeded dice, so a stage plays the same way twice.
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sign = (v) => (v < 0 ? -1 : 1);
