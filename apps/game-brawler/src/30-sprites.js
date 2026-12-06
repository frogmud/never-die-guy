// ---------------------------------------------------------------------------
// Stand-in sprites. Nothing here is the creator's artwork: each figure is a
// small jointed puppet drawn in code, dressed after his turnarounds, so a
// sheet of his own can take its place later (see sprite() at the bottom).
// ---------------------------------------------------------------------------
const SW = 64, SH = 64, OX = 30, OY = 58;

// Two bones from a to a target, bent toward whichever side scores higher.
function ik(ax, ay, tx, ty, l1, l2, score) {
  let dx = tx - ax, dy = ty - ay, d = Math.hypot(dx, dy) || 0.001;
  const max = l1 + l2 - 0.01, min = Math.abs(l1 - l2) + 0.01;
  if (d > max) { tx = ax + dx / d * max; ty = ay + dy / d * max; d = max; }
  if (d < min) d = min;
  dx = tx - ax; dy = ty - ay;
  const dd = Math.hypot(dx, dy) || 0.001;
  const ux = dx / dd, uy = dy / dd;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const mx = ax + ux * a, my = ay + uy * a;
  const c1 = [mx - uy * h, my + ux * h], c2 = [mx + uy * h, my - ux * h];
  const k = score(c1) >= score(c2) ? c1 : c2;
  return [k[0], k[1], tx, ty];
}
const kneeFwd = (p) => p[0];          // a knee bends toward the front
const elbowBack = (p) => -p[0] + p[1]; // an elbow hangs back and down

// Poses. Feet are [forward, lift] in leg lengths from the mark on the floor;
// hands are [forward, down] in arm lengths from the shoulder; hip is
// [forward, drop]; lean is how far the chest is thrown forward.
const POSES = {
  idle0: { hip: [0, 0.05], lean: 0.10, fF: [0.24, 0], bF: [-0.22, 0], fH: [0.62, 0.20], bH: [0.38, 0.42] },
  idle1: { hip: [0, 0.08], lean: 0.10, fF: [0.24, 0], bF: [-0.22, 0], fH: [0.62, 0.26], bH: [0.38, 0.48] },
  walk0: { hip: [0, 0.05], lean: 0.12, fF: [0.40, 0], bF: [-0.38, 0.02], fH: [-0.25, 0.80], bH: [0.52, 0.55] },
  walk1: { hip: [0, 0.02], lean: 0.12, fF: [0.08, 0], bF: [0.02, 0.24], fH: [0.10, 0.92], bH: [0.16, 0.88] },
  walk2: { hip: [0, 0.05], lean: 0.12, fF: [-0.38, 0.02], bF: [0.40, 0], fH: [0.52, 0.55], bH: [-0.25, 0.80] },
  walk3: { hip: [0, 0.02], lean: 0.12, fF: [0.02, 0.24], bF: [0.08, 0], fH: [0.16, 0.88], bH: [0.10, 0.92] },
  wind: { hip: [-0.04, 0.06], lean: 0.0, fF: [0.24, 0], bF: [-0.26, 0], fH: [-0.15, 0.25], bH: [0.40, 0.35] },
  jab1: { hip: [0.06, 0.06], lean: 0.22, fF: [0.34, 0], bF: [-0.32, 0], fH: [1.0, 0.02], bH: [0.30, 0.36] },
  jab2: { hip: [0.08, 0.06], lean: 0.28, fF: [0.34, 0], bF: [-0.34, 0], fH: [0.28, 0.34], bH: [1.0, 0.04] },
  hook: { hip: [0.12, 0.09], lean: 0.38, fF: [0.44, 0], bF: [-0.38, 0], fH: [0.15, 0.45], bH: [0.92, -0.38] },
  // the back elbow: the front foot planted, the weight thrown back, the far arm driven straight behind
  elbow: { hip: [-0.15, 0.12], lean: -0.45, fF: [0.50, 0], bF: [-0.30, 0], fH: [-0.10, 0.35], bH: [0, 0.20] },
  kick: { hip: [-0.06, 0.03], lean: -0.30, fF: [1.0, 0.86], bF: [-0.06, 0], fH: [0.20, 0.55], bH: [-0.45, 0.50] },
  jump: { hip: [0, 0.0], lean: 0.10, fF: [0.26, 0.34], bF: [-0.18, 0.28], fH: [0.42, -0.25], bH: [-0.35, 0.10] },
  jkick: { hip: [0, 0.0], lean: -0.22, fF: [0.96, 0.42], bF: [-0.24, 0.52], fH: [0.25, 0.50], bH: [-0.50, 0.20] },
  dash: { hip: [0.14, 0.24], lean: 0.56, fF: [0.50, 0.03], bF: [-0.52, 0.14], fH: [0.20, 0.74], bH: [-0.66, 0.34] },
  // Keith Man's knuckles on the inside of the dome, one fist and then the other
  drum0: { hip: [0.10, 0.03], lean: 0.12, fF: [0.36, 0], bF: [-0.30, 0], fH: [0.52, -0.88], bH: [-0.20, 0.50] },
  drum1: { hip: [0.16, 0.05], lean: 0.34, fF: [0.44, 0], bF: [-0.36, 0], fH: [0.96, -0.30], bH: [0.16, 0.40] },
  hurt: { hip: [-0.08, 0.07], lean: -0.36, fF: [0.18, 0], bF: [-0.32, 0], fH: [0.55, -0.28], bH: [-0.55, 0.22], head: [-1, 0] },
  crouch: { hip: [0, 0.42], lean: 0.30, fF: [0.32, 0], bF: [-0.32, 0], fH: [0.34, 0.82], bH: [-0.10, 0.82] },
  raise: { hip: [0, 0.03], lean: 0.0, fF: [0.26, 0], bF: [-0.26, 0], fH: [0.12, -1.0], bH: [-0.12, -0.95] },
  slam: { hip: [0.04, 0.46], lean: 0.52, fF: [0.40, 0], bF: [-0.36, 0], fH: [0.55, 0.92], bH: [0.32, 0.94] },
  cast: { hip: [0.06, 0.08], lean: 0.26, fF: [0.42, 0], bF: [-0.40, 0], fH: [1.0, 0.0], bH: [-0.50, 0.32] },
  shoot: { hip: [-0.08, 0.03], lean: -0.34, fF: [1.0, 0.94], bF: [-0.08, 0], fH: [0.10, 0.60], bH: [-0.50, 0.40] },
  hover0: { hip: [0, 0.0], lean: 0.14, fF: [-0.10, 0.06], bF: [-0.26, 0.10], fH: [0.20, 0.90], bH: [-0.20, 0.88] },
  hover1: { hip: [0, 0.0], lean: 0.14, fF: [-0.14, 0.08], bF: [-0.30, 0.14], fH: [0.24, 0.88], bH: [-0.16, 0.90] },
  point: { hip: [0, 0.0], lean: 0.20, fF: [-0.12, 0.08], bF: [-0.30, 0.12], fH: [1.0, 0.05], bH: [-0.30, 0.60] },
  win: { hip: [0, 0.03], lean: 0.0, fF: [0.24, 0], bF: [-0.24, 0], fH: [0.20, -1.0], bH: [0.10, 0.90] },
};

function skeleton(S, P) {
  const L = S.leg[0] + S.leg[1], A = S.arm[0] + S.arm[1];
  const hip = [OX + P.hip[0] * L, OY - S.foot - L + P.hip[1] * L];
  const lean = P.lean;
  const neck = [hip[0] + lean * S.torso, hip[1] - S.torso * Math.sqrt(Math.max(0.3, 1 - lean * lean))];
  const shF = [neck[0] + S.sw, neck[1] + 2], shB = [neck[0] - S.sw, neck[1] + 2];
  const hpF = [hip[0] + 1, hip[1]], hpB = [hip[0] - 1, hip[1]];
  const fT = [OX + P.fF[0] * L, OY - S.foot - P.fF[1] * L];
  const bT = [OX + P.bF[0] * L, OY - S.foot - P.bF[1] * L];
  const fl = ik(hpF[0], hpF[1], fT[0], fT[1], S.leg[0], S.leg[1], kneeFwd);
  const bl = ik(hpB[0], hpB[1], bT[0], bT[1], S.leg[0], S.leg[1], kneeFwd);
  const fa = ik(shF[0], shF[1], shF[0] + P.fH[0] * A, shF[1] + P.fH[1] * A, S.arm[0], S.arm[1], elbowBack);
  const ba = ik(shB[0], shB[1], shB[0] + P.bH[0] * A, shB[1] + P.bH[1] * A, S.arm[0], S.arm[1], elbowBack);
  const hd = P.head || [0, 0];
  const head = [Math.round(neck[0] + lean * 2 + hd[0]), Math.round(neck[1] - S.headH / 2 + hd[1])];
  return {
    hip, neck, shF, shB, hpF, hpB, head,
    fK: [fl[0], fl[1]], fA: [fl[2], fl[3]], bK: [bl[0], bl[1]], bA: [bl[2], bl[3]],
    fE: [fa[0], fa[1]], fH: [fa[2], fa[3]], bE: [ba[0], ba[1]], bH: [ba[2], ba[3]],
  };
}

function drawLeg(g, S, hp, kn, an, col, boot, t) {
  g.limb(hp[0], hp[1], kn[0], kn[1], an[0], an[1], t, col);
  const flatLeg = Math.abs(an[0] - kn[0]) > Math.abs(an[1] - kn[1]) * 1.2;
  if (flatLeg) g.box(Math.round(an[0]) - 1, Math.round(an[1]) - 2, 3, 5, boot);
  else g.box(Math.round(an[0]) - 2, Math.round(an[1]), S.bootW || 6, S.foot, boot);
}
function drawHand(g, p, col) { g.box(Math.round(p[0]) - 1, Math.round(p[1]) - 1, 3, 3, col); }

function pipsOn(g, cx, cy, n, gap, size, col) {
  const at = (i, j) => g.rect(cx + i * gap - (size > 1 ? 1 : 0), cy + j * gap - (size > 1 ? 1 : 0), size, size, col);
  if (n === 1 || n === 3 || n === 5) at(0, 0);
  if (n >= 2) { at(-1, -1); at(1, 1); }
  if (n >= 4) { at(1, -1); at(-1, 1); }
  if (n === 6) { at(-1, 0); at(1, 0); }
}

// ---- the four heroes, dressed after the turnarounds ------------------------
const SKINS = {
  // Never Die Guy: broad, dark hair to the shoulders, t-shirt, pouches, cargo trousers.
  ndg: {
    leg: [7, 8], foot: 2, torso: 12, arm: [6, 6], headH: 9, sw: 3, wS: 10, wH: 7, lt: 4, at: 3,
    col: { skin: 6, top: 12, leg: 3, boot: 2, arm: 6, hand: 6 },
    head(g, cx, cy) {
      g.box(cx - 5, cy - 4, 4, 10, 2);
      g.box(cx - 3, cy - 4, 7, 8, 6);
      g.rect(cx - 4, cy - 5, 8, 2, 2);
      g.rect(cx - 3, cy - 3, 1, 5, 2);
      g.px(cx + 3, cy - 3, 2);
      g.rect(cx + 1, cy - 2, 3, 1, 1);
      g.px(cx + 2, cy - 1, 1);
      g.px(cx + 2, cy + 2, 4); g.px(cx + 3, cy + 2, 4);
    },
    mid(g, k) {
      const y = Math.round(k.hip[1]);
      g.rect(k.hip[0] - 4, y - 1, 9, 1, 1);
      g.rect(k.hip[0] - 3, y, 2, 2, 5); g.rect(k.hip[0] + 1, y, 2, 2, 5);
    },
    sleeve(g, sh) { g.rect(Math.round(sh[0]) - 1, Math.round(sh[1]) - 1, 3, 3, 12); },
  },
  // Stitch-Up Girl: curly pigtails and a bow, a stitched face, a big patched coat, a kit on a strap.
  // She comes apart. A frame's `v` says how much of her head is on it: all of
  // it, none of it (1: the head is somewhere else, and HEAD_ART draws it), or
  // all but the bow (2: the bow is the last thing back).
  sug: {
    leg: [7, 7], foot: 2, torso: 11, arm: [5, 6], headH: 9, sw: 2, wS: 8, wH: 8, lt: 3, at: 3,
    col: { skin: 6, top: 11, leg: 2, boot: 3, arm: 11, hand: 6 },
    curls(g, cx, cy) {
      g.ball(cx - 6, cy + 1, 3, 12);
      g.px(cx - 7, cy, 1); g.px(cx - 5, cy + 2, 1); g.px(cx - 6, cy + 3, 1);
    },
    face(g, cx, cy) {
      g.box(cx - 4, cy - 6, 8, 3, 12);
      g.box(cx - 3, cy - 3, 7, 7, 6);
      g.rect(cx - 3, cy - 3, 2, 3, 12);
      g.px(cx - 1, cy - 3, 4); g.px(cx + 1, cy - 3, 4);
    },
    bow(g, cx, cy) {
      g.box(cx - 3, cy - 9, 2, 2, 6); g.box(cx, cy - 9, 2, 2, 6);
      g.px(cx - 1, cy - 8, 1);
    },
    stitches(g, cx, cy) {
      g.px(cx + 2, cy - 1, 1);
      g.px(cx, cy + 2, 1); g.px(cx + 1, cy + 1, 1); g.px(cx + 2, cy + 2, 1); g.px(cx + 3, cy + 1, 1);
    },
    behind(g, k, P, v) { if (v !== 1) this.curls(g, k.head[0], k.head[1]); },
    head(g, cx, cy, P, v) {
      if (v === 1) return;
      this.face(g, cx, cy);
      if (v !== 2) this.bow(g, cx, cy);
      this.stitches(g, cx, cy);
    },
    mid(g, k, P, v) {
      const hx = Math.round(k.hip[0]), hy = Math.round(k.hip[1]);
      g.quadO(hy, hx - 4, hx + 4, hy + 6, hx - 6, hx + 5, 11);
      g.rect(hx - 4, hy + 3, 2, 2, 4); g.px(hx - 2, hy + 3, 1); g.px(hx - 2, hy + 4, 1);
      g.rect(hx + 2, hy - 5, 2, 2, 4); g.px(hx + 1, hy - 5, 1);
      g.line(k.shB[0], k.shB[1] - 1, hx + 4, hy + 1, 1, 1);
      g.box(hx + 3, hy, 5, 5, 6);
      g.rect(hx + 5, hy + 1, 1, 3, 3); g.rect(hx + 4, hy + 2, 3, 1, 3);
      // where the head goes, while it is somewhere else: the collar, and the stitches round it
      if (v === 1) {
        const nx = Math.round(k.neck[0]), ny = Math.round(k.neck[1]);
        g.box(nx - 1, ny - 1, 3, 2, 6);
        g.px(nx - 1, ny, 1); g.px(nx + 1, ny, 1);
      }
    },
  },
  // Keith Man: tall, a short top hat, goggles and a respirator, a long open coat, the K on a chain, a gun for a leg.
  keith: {
    leg: [9, 9], foot: 2, torso: 12, arm: [6, 6], headH: 8, sw: 2, wS: 8, wH: 6, lt: 3, at: 3, bootW: 6,
    col: { skin: 6, top: 14, leg: 4, boot: 2, arm: 14, hand: 6 },
    behind(g, k, P) {
      const hx = k.hip[0], hy = Math.round(k.hip[1]), sway = (P.fF[0] - P.bF[0]) * 3;
      g.quadO(hy - 3, hx - 5, hx + 1, hy + 12, hx - 9 - sway, hx - 1, 14);
      g.px(hx - 8 - sway, hy + 12, 0); g.px(hx - 5 - sway, hy + 12, 0);
    },
    legF(g, S, k) {
      g.limb(k.hpF[0], k.hpF[1], k.fK[0], k.fK[1], k.fA[0], k.fA[1] + 1, 3, 4, 5);
      const dx = k.fA[0] - k.fK[0], dy = k.fA[1] + 1 - k.fK[1], d = Math.hypot(dx, dy) || 1;
      const mx = k.fK[0] + dx * 0.45, my = k.fK[1] + dy * 0.45;
      g.stamp(mx, my, 3, 1);
      g.stamp(k.fA[0], k.fA[1] + 1, 3, 2);
      g.px(k.fA[0] + dx / d, k.fA[1] + 1 + dy / d, 6);
    },
    head(g, cx, cy) {
      g.rect(cx - 5, cy - 2, 3, 5, 4); g.px(cx - 6, cy, 4); g.px(cx - 6, cy + 2, 4);
      g.box(cx - 3, cy - 3, 7, 7, 6);
      g.box(cx - 3, cy - 9, 8, 5, 3);
      g.rect(cx - 3, cy - 6, 8, 1, 5);
      g.box(cx - 6, cy - 4, 13, 1, 3);
      g.rect(cx, cy - 2, 4, 3, 1); g.px(cx + 1, cy - 1, 5); g.px(cx + 2, cy - 1, 6);
      g.rect(cx, cy + 1, 4, 3, 4); g.px(cx + 4, cy + 2, 4);
      g.px(cx + 1, cy + 2, 1); g.px(cx + 3, cy + 2, 1);
    },
    mid(g, k) {
      const nx = Math.round(k.neck[0]), ny = Math.round(k.neck[1]), hx = Math.round(k.hip[0]), hy = Math.round(k.hip[1]);
      g.line(nx + 2, ny + 2, hx + 2, hy, 2, 6);
      g.line(nx + 2, ny + 2, hx + 2, hy - 3, 1, 1);
      g.px(nx + 3, ny + 6, 7); g.px(nx + 3, ny + 7, 7);
      g.px(nx + 3, ny + 4, 4); g.px(nx + 2, ny + 3, 4);
    },
  },
  // Mr. Kevin: shorter, bowl hair, big dark goggles, a torn cape with a K clasp, baggy trousers. He flies.
  kevin: {
    leg: [6, 6], foot: 2, torso: 10, arm: [5, 5], headH: 9, sw: 2, wS: 7, wH: 7, lt: 4, at: 2, bootW: 5,
    col: { skin: 6, top: 6, leg: 4, boot: 2, arm: 6, hand: 6 },
    behind(g, k, P, v) {
      const nx = k.neck[0], ny = Math.round(k.neck[1]), hy = Math.round(k.hip[1]);
      const drift = 3 + (v & 1);
      g.quadO(ny + 1, nx - 4, nx + 1, hy + 9, nx - 9 - drift, nx - 2 - drift, 14);
      for (let i = 0; i < 4; i++) g.px(nx - 9 - drift + i * 2 + (v & 1), hy + 9, 0);
      g.px(nx - 8 - drift, hy + 8, 0);
    },
    head(g, cx, cy) {
      g.box(cx - 4, cy - 3, 9, 7, 6);
      g.box(cx - 5, cy - 6, 11, 4, 2);
      g.rect(cx - 5, cy - 2, 2, 4, 2);
      g.px(cx - 3, cy - 2, 2); g.px(cx - 1, cy - 2, 2); g.px(cx + 5, cy - 2, 2);
      g.rect(cx - 3, cy - 1, 3, 1, 1);
      g.rect(cx, cy - 2, 5, 4, 1); g.rect(cx + 1, cy - 1, 3, 2, 3); g.px(cx + 3, cy - 1, 6);
      g.px(cx + 2, cy + 3, 4); g.px(cx + 3, cy + 3, 4);
    },
    mid(g, k) {
      const nx = Math.round(k.neck[0]), ny = Math.round(k.neck[1]), hx = Math.round(k.hip[0]), hy = Math.round(k.hip[1]);
      g.rect(hx - 3, hy - 1, 8, 1, 1); g.px(hx + 1, hy - 1, 5);
      g.px(nx + 1, ny + 2, 7); g.px(nx + 2, ny + 2, 7); g.px(nx + 1, ny + 3, 7);
    },
  },

  // ---- the other side's hands: dice on legs, a face for every hit left ----
  roller: {
    leg: [7, 7], foot: 2, torso: 11, arm: [5, 6], headH: 10, sw: 2, wS: 8, wH: 7, lt: 3, at: 3,
    col: { skin: 6, top: 13, leg: 13, boot: 2, arm: 13, hand: 6 },
    head(g, cx, cy, P, v) { g.box(cx - 4, cy - 5, 9, 9, 6); pipsOn(g, cx, cy - 1, v, 2, 1, 1); },
    mid(g, k) { g.rect(k.hip[0] - 3, Math.round(k.hip[1]) - 1, 8, 1, 1); },
  },
  snake: {
    leg: [8, 8], foot: 2, torso: 11, arm: [6, 6], headH: 10, sw: 2, wS: 6, wH: 5, lt: 2, at: 2, bootW: 5,
    col: { skin: 6, top: 14, leg: 14, boot: 2, arm: 14, hand: 6 },
    head(g, cx, cy, P, v) { g.box(cx - 4, cy - 5, 9, 9, 6); pipsOn(g, cx, cy - 1, v, 2, 1, 1); },
    mid(g, k) {
      const nx = Math.round(k.neck[0]), ny = Math.round(k.neck[1]);
      g.line(nx + 2, ny + 2, k.hip[0] + 2, k.hip[1], 1, 5);
    },
  },
  tosser: {
    leg: [7, 7], foot: 2, torso: 11, arm: [6, 6], headH: 10, sw: 2, wS: 7, wH: 7, lt: 3, at: 2,
    col: { skin: 6, top: 12, leg: 13, boot: 2, arm: 12, hand: 6 },
    head(g, cx, cy, P, v) { g.box(cx - 4, cy - 5, 9, 9, 6); pipsOn(g, cx, cy - 1, v, 2, 1, 1); },
    mid(g, k) {
      const hx = Math.round(k.hip[0]), hy = Math.round(k.hip[1]);
      g.line(k.shF[0], k.shF[1] - 1, hx - 4, hy, 1, 1);
      g.box(hx - 6, hy - 1, 4, 5, 3);
      g.px(hx - 5, hy, 6);
    },
  },
  boxcar: {
    leg: [8, 8], foot: 3, torso: 15, arm: [7, 7], headH: 12, sw: 4, wS: 14, wH: 10, lt: 5, at: 4, bootW: 8,
    col: { skin: 6, top: 2, leg: 13, boot: 2, arm: 13, hand: 6 },
    head(g, cx, cy, P, v) { g.box(cx - 5, cy - 6, 11, 11, 6); pipsOn(g, cx, cy - 1, v, 3, 2, 1); },
    mid(g, k) {
      const nx = Math.round(k.neck[0]), ny = Math.round(k.neck[1]), hx = Math.round(k.hip[0]), hy = Math.round(k.hip[1]);
      g.line(nx + 1, ny + 2, hx + 1, hy - 1, 1, 4);
      g.rect(hx - 5, hy - 1, 11, 1, 1); g.rect(hx, hy - 1, 2, 1, 5);
    },
  },
};

// The die with a chipped corner (CHIP, 50-game.js): a Tosser with a bite out
// of the upper front corner of its head. The bite is a notch with a rounded
// inner corner, so many pixels across, taken from the corner of the head's
// ink line inwards; the figure's own ink line, drawn last, follows its edge.
// It is clear of every pip a face of three or fewer shows.
const BITE = 4;
SKINS.chipped = {
  ...SKINS.tosser,
  head(g, cx, cy, P, v) {
    SKINS.tosser.head(g, cx, cy, P, v);
    for (let j = 0; j <= BITE; j++) for (let i = 0; i <= BITE; i++) if (i ** 4 + j ** 4 <= BITE ** 4) g.px(cx + 5 - i, cy - 6 + j, 0);
  },
};

function drawFigure(S, P, v) {
  const g = new Grid(SW, SH), k = skeleton(S, P), c = S.col;
  if (S.behind) S.behind(g, k, P, v);
  g.limb(k.shB[0], k.shB[1], k.bE[0], k.bE[1], k.bH[0], k.bH[1], S.at, c.arm);
  // a pose with the hands in the pockets shows no hand
  if (!P.pockets) drawHand(g, k.bH, c.hand);
  drawLeg(g, S, k.hpB, k.bK, k.bA, c.leg, c.boot, S.lt);
  if (S.legF) S.legF(g, S, k); else drawLeg(g, S, k.hpF, k.fK, k.fA, c.leg, c.boot, S.lt);
  const ny = Math.round(k.neck[1]) + 1, hy = Math.round(k.hip[1]);
  g.quadO(ny, k.neck[0] - S.wS / 2, k.neck[0] + S.wS / 2 - 1, hy, k.hip[0] - S.wH / 2, k.hip[0] + S.wH / 2, c.top);
  if (S.mid) S.mid(g, k, P, v);
  S.head(g, k.head[0], k.head[1], P, v);
  g.limb(k.shF[0], k.shF[1], k.fE[0], k.fE[1], k.fH[0], k.fH[1], S.at, c.arm);
  if (S.sleeve) S.sleeve(g, k.shF);
  if (!P.pockets) drawHand(g, k.fH, c.hand);
  if (S.front) S.front(g, k, P, v);
  g.outline();
  return g;
}

// ---- things on the floor ---------------------------------------------------
// A drawing set down a pixel a character: ink, the five greys, and the five
// screentones. No spot colour is in it, so a thing drawn this way cannot wear
// the yellow that scores or the red that costs.
const INKS = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, a: 11, b: 12, c: 13, d: 14, e: 15 };

// The dish every heal sits on, so a plate reads as a heal whatever is on it.
function dish(g) { g.rect(2, 11, 15, 1, 4); g.rect(4, 12, 11, 1, 3); }

// The subjects of the plates, the box of files and the mop bucket are from
// the creator's item boards. No file of his is read: each is drawn new here.
const PROPS = {
  chicken() {
    const g = new Grid(20, 14);
    dish(g);
    g.ball(8, 7, 4, 6); g.ball(6, 7, 3, 6); g.ball(11, 7, 3, 6);
    g.rect(5, 9, 8, 2, 11); g.rect(4, 8, 2, 2, 11);
    g.seg(12, 5, 15, 2, 2, 6);
    g.box(15, 0, 2, 2, 6); g.box(17, 2, 2, 2, 6);
    g.px(6, 5, 5); g.px(8, 4, 5); g.px(10, 5, 5);
    g.outline();
    return { g, ax: 9, ay: 13 };
  },
  // ---- the other plates: the same heal, the same dish ----
  cherries() {
    const g = new Grid(20, 14);
    dish(g);
    g.ball(6, 7, 3, 4); g.ball(13, 8, 2, 4);
    g.art(4, 5, ['.66', '.6', '', '', 'c', '.cc'], INKS);
    g.art(12, 7, ['6', '', '.c'], INKS);
    g.line(7, 3, 10, 0, 1, 5); g.line(10, 0, 13, 5, 1, 5);
    g.art(11, 0, ['666', '.56'], INKS);
    g.outline();
    return { g, ax: 9, ay: 13 };
  },
  baguette() {
    const g = new Grid(20, 14);
    dish(g);
    g.seg(4, 8, 15, 3, 3, 11);
    g.line(4, 7, 15, 2, 1, 6);
    // the scores across the crust
    for (const x of [6, 9, 12]) { const y = 8 - Math.round((x - 4) * 5 / 11); g.px(x, y - 1, 3); g.px(x + 1, y, 3); g.px(x + 1, y + 1, 3); }
    g.outline();
    return { g, ax: 9, ay: 13 };
  },
  drumstick() {
    const g = new Grid(20, 14);
    dish(g);
    g.seg(12, 4, 15, 2, 1, 6);
    g.box(15, 0, 2, 2, 6); g.box(17, 2, 2, 2, 6);
    g.seg(9, 6, 11, 5, 3, 11);
    g.ball(7, 7, 3, 11);
    g.art(4, 5, ['..66', '.6', '', '', 'b', '.bbbb'], INKS);
    g.outline();
    return { g, ax: 9, ay: 13 };
  },
  cake() {
    const g = new Grid(20, 14);
    dish(g);
    g.art(4, 1, [
      '.......4',
      '......444',
      '.....66666',
      '...66666666',
      '.66666666666',
      '666666611111',
      'bbbbbbb1bbbb',
      'bbbbbbb1bbbb',
      '66666661666.',
      'bbbbbbb1bb',
    ], INKS);
    g.outline();
    return { g, ax: 9, ay: 13 };
  },
  bill() {
    const g = new Grid(14, 9);
    g.box(1, 1, 12, 6, 10);
    g.rect(2, 2, 10, 4, 9);
    g.rect(3, 3, 8, 2, 10);
    g.rect(6, 2, 2, 4, 6);
    g.px(5, 3, 6); g.px(8, 4, 6);
    return { g, ax: 7, ay: 8 };
  },
  shell() {
    const g = new Grid(8, 12);
    g.box(2, 3, 4, 7, 7);
    g.box(2, 1, 4, 2, 5);
    g.rect(1, 9, 6, 1, 7);
    g.px(3, 4, 6); g.px(3, 5, 6);
    g.outline();
    return { g, ax: 4, ay: 11 };
  },
  // ---- what breaks. Each has a second drawing, for the one hit it has left ----
  crate(cracked) {
    const g = new Grid(24, 22);
    g.box(1, 4, 20, 16, 12);
    g.rect(1, 4, 20, 2, 5); g.rect(1, 18, 20, 2, 4);
    g.rect(1, 4, 2, 16, 5); g.rect(19, 4, 2, 16, 4);
    g.line(3, 7, 18, 17, 1, 3); g.line(18, 7, 3, 17, 1, 3);
    g.rect(1, 11, 20, 1, 3);
    if (cracked) {
      // a board stove in, and the split it started
      g.art(7, 4, ['11', '.11', '..1', '..11', '.111', '.1221', '12221', '.1221', '..11', '..1', '.11', '.1', '11', '1'], INKS);
      g.art(15, 13, ['1', '11', '.1', '.11'], INKS);
      g.rect(19, 3, 3, 3, 0); g.px(19, 5, 1); g.px(20, 6, 1);
    }
    g.outline();
    return { g, ax: 11, ay: 21 };
  },
  can(cracked) {
    const g = new Grid(16, 22);
    g.box(2, 5, 11, 15, 13);
    for (let x = 3; x < 13; x += 2) g.rect(x, 6, 1, 13, 3);
    if (cracked) {
      // the lid knocked askew and a dent in its side
      g.rect(0, 2, 16, 3, 0);
      g.art(1, 1, ['........5555', '....555555551', '5555555511', '5555111'], INKS);
      g.art(9, 9, ['..1', '.12', '122', '122', '.12', '..1'], INKS);
      g.art(4, 12, ['1', '11', '.1', '.11', '..1'], INKS);
    } else {
      g.box(1, 3, 13, 2, 5);
      g.rect(5, 1, 5, 2, 4);
    }
    g.outline();
    return { g, ax: 7, ay: 21 };
  },
  cone(cracked) {
    const g = new Grid(14, 16);
    g.quadO(2, 6, 7, 12, 3, 10, 6);
    g.rect(4, 6, 6, 2, 4); g.rect(4, 10, 7, 1, 4);
    g.box(1, 13, 12, 2, 5);
    if (cracked) {
      // the tip knocked off, and a split down from where it was
      g.rect(4, 1, 6, 3, 0); g.rect(6, 4, 2, 1, 0);
      g.art(6, 5, ['1', '.1', '1', '1', '.1', '.1', '1'], INKS);
    }
    g.outline();
    return { g, ax: 7, ay: 15 };
  },
  // a box of files, on the skyway
  files(cracked) {
    const g = new Grid(24, 22);
    if (cracked) {
      // the folders knocked out of their order, and a sheet on its way out
      g.box(11, 5, 8, 4, 5); g.rect(12, 6, 3, 1, 6);
      g.seg(4, 8, 9, 2, 3, 6); g.px(7, 5, 4); g.px(6, 6, 4);
      g.seg(14, 7, 20, 3, 1, 6);
    } else {
      // two folders stood in it, each with its tab
      g.box(10, 3, 8, 6, 5); g.box(14, 1, 4, 2, 5); g.rect(11, 5, 6, 1, 6);
      g.box(3, 5, 10, 4, 6); g.box(4, 3, 4, 2, 6); g.rect(4, 7, 8, 1, 4);
    }
    g.box(1, 9, 20, 11, 11);
    g.rect(1, 9, 20, 2, 5); g.rect(1, 11, 20, 1, 4);
    g.rect(8, 13, 6, 2, 1);
    g.rect(3, 16, 5, 3, 6); g.rect(4, 17, 3, 1, 4);
    if (cracked) {
      // the front split from the rim down, and a corner gone soft
      g.art(14, 9, ['1', '11', '.1', '.11', '..1', '..11', '...1', '..11', '..1'], INKS);
      g.rect(0, 8, 3, 3, 0); g.px(2, 10, 1); g.px(1, 11, 1); g.px(3, 9, 1);
    }
    g.outline();
    return { g, ax: 11, ay: 21 };
  },
  // a mop bucket, in the stairwell
  bucket(cracked) {
    const g = new Grid(24, 22);
    // the mop: its stick stands in the pail, or leans out of it once it is hit
    if (cracked) g.seg(7, 8, 2, 2, 1, 5); else g.seg(7, 8, 9, 1, 1, 5);
    g.quadO(10, 1, 20, 18, 3, 18, 12);
    g.rect(1, 9, 20, 2, 5); g.rect(2, 11, 18, 1, 4);
    g.rect(3, 15, 16, 1, 13);
    // the wringer on its rim
    g.box(14, 5, 5, 4, 4); g.rect(15, 6, 3, 1, 5); g.rect(15, 8, 3, 1, 3);
    // the strands, hung over the rim
    g.art(3, 6, ['..6666', '.666666', '66666666', '6a6a6a6a', '6.6a6.6a', '6.6.6.6', '..6...6'], INKS);
    g.rect(4, 19, 3, 1, 3); g.rect(15, 19, 3, 1, 3);
    if (cracked) {
      // a split down its side, and what was in it on the floor
      g.art(12, 11, ['1', '11', '.1', '.11', '..1', '.11', '.1', '.1'], INKS);
      g.rect(8, 19, 6, 1, 6); g.rect(10, 20, 9, 1, 6);
    }
    g.outline();
    return { g, ax: 11, ay: 21 };
  },
  // The vending machine beside the shut shop on Jersey Avenue. It sells one
  // thing once a run: lit with the loaf in its window until then, and dark and
  // empty after. It may stand as tall as a lead and no wider than the crate.
  machine(sold) {
    const g = new Grid(24, 38);
    g.box(2, 2, 20, 33, 4);
    g.rect(2, 2, 20, 2, 5); g.rect(20, 4, 2, 31, 3); g.rect(2, 33, 20, 2, 3);
    // the window, and the loaf stood in it on its shelf
    g.box(4, 7, 11, 16, sold ? 2 : 6);
    g.rect(4, 20, 11, 1, sold ? 3 : 4); g.rect(4, 21, 11, 2, sold ? 1 : 5);
    if (!sold) {
      g.seg(7, 18, 11, 10, 2, 11);
      g.line(7, 17, 11, 9, 1, 6);
      g.px(9, 16, 3); g.px(10, 14, 3); g.px(11, 12, 3);
    }
    // the slot, its light and the two buttons
    g.box(18, 8, 2, 4, 1); g.px(18, 9, sold ? 3 : 6); g.px(19, 9, sold ? 3 : 6);
    g.rect(17, 15, 3, 2, sold ? 3 : 6); g.rect(17, 19, 3, 2, sold ? 3 : 5);
    // the tray it drops into
    g.box(5, 27, 13, 4, 1); g.rect(6, 27, 11, 1, 3);
    // its feet
    g.rect(3, 36, 4, 1, 1); g.rect(17, 36, 4, 1, 1);
    return { g, ax: 12, ay: 37 };
  },
  die() {
    const g = new Grid(9, 9);
    g.box(1, 1, 7, 7, 6);
    g.px(2, 2, 1); g.px(6, 6, 1); g.px(4, 4, 1);
    return { g, ax: 4, ay: 8 };
  },
  // the phone, set down on speaker
  phone() {
    const g = new Grid(9, 5);
    g.box(1, 1, 7, 3, 2);
    g.px(2, 2, 6); g.rect(4, 2, 3, 1, 4);
    return { g, ax: 4, ay: 4 };
  },
  bolt() {
    const g = new Grid(14, 7);
    g.rect(2, 2, 10, 3, 7); g.rect(4, 3, 9, 1, 6); g.px(1, 3, 7); g.px(12, 3, 6);
    g.outline();
    return { g, ax: 7, ay: 4 };
  },
  slug() {
    const g = new Grid(12, 7);
    g.rect(2, 2, 8, 3, 6); g.px(10, 3, 6); g.rect(1, 3, 2, 1, 5);
    g.outline();
    return { g, ax: 6, ay: 4 };
  },
  tag() {
    const g = new Grid(8, 10);
    g.box(1, 2, 5, 7, 6); g.px(3, 3, 1); g.rect(2, 5, 3, 1, 4); g.rect(2, 7, 3, 1, 4);
    return { g, ax: 4, ay: 1 };
  },
};
// What a hit breaks, and what a lead picks up. A breakable's second drawing is
// asked for as its name with CRACKED after it.
const BREAKS = ['crate', 'can', 'cone', 'files', 'bucket'];
const PICKUPS = ['chicken', 'cherries', 'baguette', 'drumstick', 'cake', 'bill', 'shell'];
const CRACKED = '.cracked';
// The machine's second drawing, for once its one thing is sold, is asked for the same way.
const SOLD = '.sold';

// ---- the cache -------------------------------------------------------------
// A sprite is { cv, ax, ay, hit }: the picture, the pixel that stands on the
// floor mark, and a white copy for the frame a hit lands. To put the
// creator's own sheet in, return his frames from here under the same names.
const SPRITES = new Map();
function sprite(skin, pose, v = 0) {
  const key = skin + '|' + pose + '|' + v;
  let s = SPRITES.get(key);
  if (s) return s;
  if (pose === 'lie') {
    const up = sprite(skin, 'hurt', v);
    const cv = quarterTurn(up.cv);
    s = { cv, ax: 38, ay: SW - OX + 9 };
  } else {
    const cv = drawFigure(SKINS[skin], POSES[pose], v).toCanvas();
    s = { cv, ax: OX, ay: OY };
  }
  s.hit = flat(s.cv, C.w);
  SPRITES.set(key, s);
  return s;
}
function prop(name) {
  const key = 'prop|' + name;
  let s = SPRITES.get(key);
  if (s) return s;
  // a second drawing is its thing's name and a word after a stop: cracked, or sold
  const at = name.indexOf('.');
  const p = PROPS[at < 0 ? name : name.slice(0, at)](at >= 0);
  s = { cv: p.g.toCanvas(), ax: p.ax, ay: p.ay };
  s.hit = flat(s.cv, C.w);
  SPRITES.set(key, s);
  return s;
}

// ---- the idles -----------------------------------------------------------------
// What a lead does when nobody asks anything of them (IDLE in src/50-game.js):
// frames of their own, on the same puppet, and the few small things the tag
// team has out. They are stand-ins as every figure here is. An idle is a look:
// these are drawn when nothing is asked of the lead and by nothing else.
//   Never Die Guy   hands in his pockets, side on (ndg.pockets), then from
//                   behind (ndg.back): the hair to his shoulders and the back
//                   of the black HERO CORP shirt, its print two pale bars
//   Stitch-Up Girl  the hand at her mouth with one bright pixel at her
//                   fingertips (sug.drag), and the hand down (sug.rest)
//   Keith Man       crouched with his arm out along the floor (keith.roll),
//                   and with his hand flat over the money (keith.cover)
//   Mr. Kevin       down from the air, low over the game (kevin.squat), and
//                   reaching for the pot (kevin.reach)
//   the pot, and a die for each face, small enough to be thrown from a hand
const IDLE_POSES = {
  pockets: { hip: [0, 0.04], lean: 0.05, fF: [0.20, 0], bF: [-0.18, 0], fH: [0.02, 0.84], bH: [-0.04, 0.82], pockets: true },
  back: { hip: [0, 0.04], lean: 0, fF: [0.17, 0], bF: [-0.17, 0], fH: [0, 0.90], bH: [0, 0.90], pockets: true },
  drag: { hip: [0, 0.05], lean: 0.04, fF: [0.22, 0], bF: [-0.22, 0], fH: [0.50, -0.26], bH: [0.10, 0.90] },
  rest: { hip: [0, 0.06], lean: 0.04, fF: [0.22, 0], bF: [-0.22, 0], fH: [0.16, 0.94], bH: [0.04, 0.90] },
  roll: { hip: [0, 0.42], lean: 0.40, fF: [0.32, 0], bF: [-0.32, 0], fH: [0.96, 0.52], bH: [-0.10, 0.82] },
  cover: { hip: [0.04, 0.44], lean: 0.50, fF: [0.32, 0], bF: [-0.32, 0], fH: [0.86, 0.80], bH: [-0.10, 0.82] },
  squat: { hip: [0, 0.30], lean: 0.24, fF: [-0.06, 0.26], bF: [-0.24, 0.30], fH: [0.22, 0.86], bH: [-0.18, 0.84] },
  reach: { hip: [0.04, 0.32], lean: 0.52, fF: [-0.06, 0.26], bF: [-0.24, 0.30], fH: [0.80, 0.72], bH: [-0.22, 0.80] },
};
const IDLE_DICE = [1, 2, 3, 4, 5, 6];
const IDLE_ART = ['ndg.pockets', 'ndg.back', 'sug.drag', 'sug.rest', 'keith.roll', 'keith.cover', 'kevin.squat', 'kevin.reach', 'pot', ...IDLE_DICE.map((n) => 'die' + n)];
// The skins the idles wear: each lead's own, with what the frame adds to it.
function idleSkin(name) {
  if (name === 'ndg.back') {
    return {
      ...SKINS.ndg, sw: 5, bootW: 5, col: { ...SKINS.ndg.col, top: 2 },
      head(g, cx, cy) {
        g.box(cx - 4, cy - 5, 9, 11, 2);
        g.px(cx - 2, cy - 3, 3); g.px(cx - 1, cy - 4, 3); g.px(cx + 2, cy + 1, 3);
      },
      mid(g, k) {
        const nx = Math.round(k.neck[0]), ny = Math.round(k.neck[1]), y = Math.round(k.hip[1]);
        g.rect(k.hip[0] - 4, y - 1, 9, 1, 1);
        g.rect(nx - 3, ny + 6, 6, 1, 5); g.rect(nx - 2, ny + 8, 4, 1, 4);
      },
      sleeve(g, sh) { g.rect(Math.round(sh[0]) - 1, Math.round(sh[1]) - 1, 3, 3, 2); },
    };
  }
  // the one bright pixel at her fingertips, and what is left of it with the hand down
  if (name === 'sug.drag') return { ...SKINS.sug, front(g, k) { g.px(k.fH[0] + 3, k.fH[1] - 1, 6); } };
  if (name === 'sug.rest') return { ...SKINS.sug, front(g, k) { g.px(k.fH[0] + 3, k.fH[1] + 1, 4); } };
  return SKINS[name.slice(0, name.indexOf('.'))];
}
function idleArt(name) {
  const key = 'idle|' + name;
  let s = SPRITES.get(key);
  if (s) return s;
  if (name === 'pot') {
    // a few bills, one across another
    const g = new Grid(15, 8);
    g.box(1, 3, 10, 3, 10); g.rect(2, 4, 8, 1, 9);
    g.box(4, 1, 9, 3, 10); g.rect(5, 2, 7, 1, 9); g.px(8, 2, 6);
    s = { cv: g.toCanvas(), ax: 7, ay: 7 };
  } else if (name.startsWith('die')) {
    const g = new Grid(7, 7);
    g.box(1, 1, 5, 5, 6);
    pipsOn(g, 3, 3, +name.slice(3), 1, 1, 1);
    s = { cv: g.toCanvas(), ax: 3, ay: 6 };
  } else s = { cv: drawFigure(idleSkin(name), IDLE_POSES[name.slice(name.indexOf('.') + 1)], 0).toCanvas(), ax: OX, ay: OY };
  s.hit = flat(s.cv, C.w);
  SPRITES.set(key, s);
  return s;
}

// ---- Boots -------------------------------------------------------------------
// The black cat at ready, drawn at the game's own size, facing right: two steps
// of his walk, the same two with his tail up as he goes along a boot, sitting
// side on, and sitting seen from behind, each of the last two with his tail
// where it rests and where it flicks to. Black, with his white paws and one
// pale pixel of an eye.
const BOOTS_ROWS = {
  walk0: [
    '..............1.1.',
    '1.............111.',
    '1............11511',
    '.1...1111111111111',
    '.1.11111111111111.',
    '..1111111111111...',
    '..111111111111....',
    '..11.1.....1.11...',
    '.11...1...1...1...',
    '.66...6...6...66..'],
  walk1: [
    '..............1.1.',
    '..............111.',
    '11...........11511',
    '..1..1111111111111',
    '...11111111111111.',
    '..1111111111111...',
    '..111111111111....',
    '...11.1...1.11....',
    '...1..1...1..1....',
    '...66.6...66.6....'],
  brush0: [
    '.1............1.1.',
    '.1............111.',
    '.1...........11511',
    '.1...1111111111111',
    '.1.11111111111111.',
    '..1111111111111...',
    '..111111111111....',
    '..11.1.....1.11...',
    '.11...1...1...1...',
    '.66...6...6...66..'],
  brush1: [
    '..1...........1.1.',
    '.1............111.',
    '.1...........11511',
    '.1...1111111111111',
    '..111111111111111.',
    '..1111111111111...',
    '..111111111111....',
    '...11.1...1.11....',
    '...1..1...1..1....',
    '...66.6...66.6....'],
  sit0: [
    '.......1.1.',
    '.......111.',
    '......11511',
    '......1111.',
    '.....1111..',
    '....11111..',
    '...111111..',
    '...111111..',
    '..1111111..',
    '1.1111111..',
    '.111116.6..'],
  sit1: [
    '.......1.1.',
    '.......111.',
    '......11511',
    '......1111.',
    '.....1111..',
    '....11111..',
    '...111111..',
    '...111111..',
    '..1111111..',
    '..1111111..',
    '11111116.6.'],
  back0: [
    '..1...1....',
    '..11111....',
    '..11111....',
    '..11111....',
    '...111.....',
    '..11111....',
    '.1111111...',
    '.1111111...',
    '.1111111.1.',
    '.11111111..',
    '.6111116...'],
  back1: [
    '..1...1....',
    '..11111....',
    '..11111....',
    '..11111....',
    '...111.....',
    '..11111....',
    '.1111111...',
    '.1111111...',
    '.1111111...',
    '.1111111.1.',
    '.611111611.'],
};
const BOOTS_ART = Object.keys(BOOTS_ROWS);
// Where each kind of frame has its mark on the floor, from its left edge.
const BOOTS_AX = { walk: 9, brush: 9, sit: 6, back: 4 };
function bootsArt(name) {
  const key = 'boots|' + name;
  let s = SPRITES.get(key);
  if (s) return s;
  const rows = BOOTS_ROWS[name], g = new Grid(rows[0].length, rows.length);
  g.art(0, 0, rows, INKS);
  s = { cv: g.toCanvas(), ax: BOOTS_AX[name.slice(0, -1)], ay: rows.length - 1 };
  s.hit = flat(s.cv, C.w);
  SPRITES.set(key, s);
  return s;
}

// ---- Stitch-Up Girl's head, on its own ---------------------------------------
// Her head as her frames draw it, curls, bow and all, with the two ends of
// thread that held it on, and the bow alone. Each stands on the pixel a frame
// puts the middle of her head at, so a part in the air is the part on her
// shoulders, moved. No rule knows of either.
const HEAD_PARTS = ['head', 'bow'];
function headArt(part) {
  const key = 'head|' + part;
  let s = SPRITES.get(key);
  if (s) return s;
  const S = SKINS.sug, g = new Grid(20, 21), cx = 11, cy = 11;
  if (part === 'bow') S.bow(g, cx, cy);
  else {
    S.curls(g, cx, cy); S.face(g, cx, cy); S.bow(g, cx, cy); S.stitches(g, cx, cy);
    g.rect(cx - 1, cy + 5, 1, 2, 6); g.rect(cx + 1, cy + 5, 1, 3, 6);
  }
  g.outline();
  s = { cv: g.toCanvas(), ax: cx, ay: cy };
  s.hit = flat(s.cv, C.w);
  SPRITES.set(key, s);
  return s;
}
// Where a frame of hers puts the middle of her head, from the mark on the floor.
const HEAD_AT = {};
function headAt(pose) {
  if (!HEAD_AT[pose]) { const k = skeleton(SKINS.sug, POSES[pose] || POSES.idle0); HEAD_AT[pose] = [k.head[0] - OX, k.head[1] - OY]; }
  return HEAD_AT[pose];
}

// ---- the paint ---------------------------------------------------------------
// The stains of the gore setting, drawn like every other thing and kept on the
// same sheet: flat on the floor in the one red, wider than deep, the way a
// floor seen from the side shows it. A stain runs to the right, and the
// drawing turns it for paint that went left. `len` is how long a streak or a
// slash runs, how far a pool lies each way, and which size a print is; a pool
// has the one glint of wet.
const POOL_ROWS = [0.45, 0.8, 0.95, 1, 0.95, 0.8, 0.5];
function stainArt(kind, len) {
  const key = 'stain|' + kind + '|' + len;
  let s = SPRITES.get(key);
  if (s) return s;
  let g, ax = 0, ay = 0;
  if (kind === 'dot') { g = new Grid(3, 2); g.rect(0, 0, 3, 2, 8); }
  else if (kind === 'dab') {
    g = new Grid(11, 3); ax = 4; ay = 1;
    g.rect(2, 0, 5, 1, 8); g.rect(0, 1, 9, 1, 8); g.rect(1, 2, 6, 1, 8); g.px(10, 1, 8);
  } else if (kind === 'streak') {
    // thick where it landed, thin the way it went, and a fleck let go at the end
    g = new Grid(len + 4, 3); ay = 1;
    g.rect(0, 0, Math.round(len * 0.5), 1, 8); g.rect(0, 1, len, 1, 8); g.rect(1, 2, Math.round(len * 0.7), 1, 8); g.rect(len + 2, 1, 2, 1, 8);
  } else if (kind === 'slash') {
    // one stroke of a loaded brush: five rows at the root, one at the tip, and what it flung on
    g = new Grid(len + 14, 5); ay = 2;
    g.rect(2, 0, Math.round(len * 0.35), 1, 8); g.rect(1, 1, Math.round(len * 0.6), 1, 8); g.rect(0, 2, len, 1, 8);
    g.rect(1, 3, Math.round(len * 0.75), 1, 8); g.rect(3, 4, Math.round(len * 0.4), 1, 8);
    g.rect(len + 3, 2, 3, 1, 8); g.rect(len + 9, 1, 2, 1, 8); g.px(len + 13, 2, 8);
  } else if (kind === 'print') {
    // a shoe's print, toe to the right: the heel, a gap, and the sole, which is
    // longest along its middle. The same shape at each size, with less paint in it.
    const heel = Math.ceil(len / 2), sole = len + 2, mid = (len - 1) >> 1;
    g = new Grid(heel + 1 + sole, len); ax = heel + 1; ay = mid;
    g.rect(0, 0, heel, len, 8);
    for (let j = 0; j < len; j++) g.rect(heel + 1, j, sole - (j === mid ? 0 : 1), 1, 8);
  } else {
    g = new Grid(len * 2 + 4, 8); ax = len + 3; ay = 3;
    for (let j = 0; j < 7; j++) { const w = Math.round(len * POOL_ROWS[j]); g.rect(ax - w, j, w * 2 + 1, 1, 8); }
    g.rect(ax + len - 4, 7, 5, 1, 8); g.rect(0, 4, 2, 1, 8);
    g.rect(ax - Math.round(len * 0.6), 2, 3, 1, 6);
  }
  s = { cv: g.toCanvas(), ax, ay };
  s.hit = flat(s.cv, C.w);
  SPRITES.set(key, s);
  return s;
}

// ---- the round ---------------------------------------------------------------
// A face of the round of 4-5-6: the tosser's little die, showing the face asked
// for, in the yellow that scores.
function faceArt(n) {
  const key = 'face|' + n;
  let s = SPRITES.get(key);
  if (s) return s;
  const g = new Grid(9, 9);
  g.box(1, 1, 7, 7, 7);
  pipsOn(g, 4, 4, n, 2, 1, 1);
  s = { cv: g.toCanvas(), ax: 4, ay: 8 };
  s.hit = flat(s.cv, C.w);
  SPRITES.set(key, s);
  return s;
}

// ---- the lift ----------------------------------------------------------------
// The service lift's doors in the stairwell, as four held drawings on one
// mark, the middle of the sill. `cab` is the frame and the lit box behind it,
// and is always drawn. The other three are drawn over the cab and over
// whoever stands in it: the frame alone (`open`), and the frame with the two
// leaves of the door halfway (`ajar`) or met (`shut`). Greys, ink and paper:
// nothing here scores or costs. `LIFT_BOX` is the frame's size and how thick
// it is: as wide as the stairwell's street door, and the way in as tall and
// as wide as the tallest lead.
const LIFT_ART = ['cab', 'open', 'ajar', 'shut'];
const LIFT_BOX = { w: 36, h: 54, rim: 3 };
function liftArt(name) {
  const key = 'lift|' + name;
  let s = SPRITES.get(key);
  if (s) return s;
  const { w, h, rim } = LIFT_BOX, g = new Grid(w, h), in0 = rim + 1, wide = w - in0 * 2, half = wide >> 1;
  // the frame, lit along its top and its left, and ink round the way in
  g.rect(0, 0, w, h, 1); g.rect(1, 1, w - 2, h - 1, 4); g.rect(1, 1, w - 2, 1, 5); g.rect(1, 1, 1, h - 1, 5);
  g.rect(rim, rim, w - rim * 2, h - rim, 1);
  g.rect(in0, in0, wide, h - in0, 0);
  if (name === 'cab') {
    // the box: a strip of light, a rail along its back, a floor
    g.rect(in0, in0, wide, h - in0, 2);
    g.rect(in0 + 6, in0 + 1, wide - 12, 2, 6);
    g.rect(in0, h - 22, wide, 1, 3);
    g.rect(in0, h - 2, wide, 2, 3);
  } else if (name !== 'open') {
    // a leaf each side: half the way in when they have met, and half of that when halfway
    const leaf = name === 'shut' ? half : half >> 1;
    for (const x of [in0, in0 + wide - leaf]) {
      g.rect(x, in0, leaf, h - in0, 3);
      g.rect(x, in0, leaf, 1, 4);
      g.rect(x + (leaf >> 1) - 1, in0 + 8, 2, 12, 2);
    }
    // the edges that meet, in ink
    g.rect(in0 + leaf - 1, in0, 1, h - in0, 1); g.rect(in0 + wide - leaf, in0, 1, h - in0, 1);
  }
  s = { cv: g.toCanvas(), ax: w >> 1, ay: h - 1 };
  s.hit = flat(s.cv, C.w);
  SPRITES.set(key, s);
  return s;
}

// The crate with a die under it, up on its feet: the crate as it is drawn on
// the floor, line for line, lifted by `CRATE_UP`, and a Roller's two boots
// under it. Two held drawings, the two places of a step: the boots together,
// and apart. Flat on the floor it is `prop('crate')` and nothing else.
const CRATE_UP = 3;
function crateArt(step) {
  const key = 'crate|' + step;
  let s = SPRITES.get(key);
  if (s) return s;
  const flatG = PROPS.crate(false), g = new Grid(flatG.g.w, flatG.g.h + CRATE_UP);
  for (const bx of step ? [3, 15] : [6, 12]) g.box(bx, flatG.g.h, 4, 2, SKINS.roller.col.boot);
  for (let y = 0; y < flatG.g.h; y++) for (let x = 0; x < flatG.g.w; x++) if (flatG.g.get(x, y)) g.px(x, y, flatG.g.get(x, y));
  s = { cv: g.toCanvas(), ax: flatG.ax, ay: flatG.ay + CRATE_UP };
  s.hit = flat(s.cv, C.w);
  SPRITES.set(key, s);
  return s;
}

// The scrap of paper the wind takes across the bridge (WIND in 50-game.js):
// a torn sheet in paper white with one grey line of print, no larger than a
// bill. Two held drawings, as it turns over: lying flat, and on its edge.
function scrapArt(turn) {
  const key = 'scrap|' + turn;
  let s = SPRITES.get(key);
  if (s) return s;
  const g = new Grid(9, 7);
  if (turn) { g.rect(3, 1, 3, 5, 6); g.px(4, 2, 4); g.px(4, 4, 4); g.px(5, 1, 0); }
  else { g.rect(1, 2, 7, 3, 6); g.rect(2, 3, 4, 1, 4); g.px(7, 2, 0); }
  g.outline();
  s = { cv: g.toCanvas(), ax: 4, ay: 6 };
  s.hit = flat(s.cv, C.w);
  SPRITES.set(key, s);
  return s;
}

// ---- the cart ----------------------------------------------------------------
// The flatbed cart of the practice room, side on: a deck on two casters and a
// push handle at one end, in greys, ink and paper. It is drawn once for every
// place its wheels can stand at, `CART_TURNS` to a whole turn: each wheel
// carries one mark on its rim, and the mark is all that moves. Drawn facing
// right, the handle at its back; the mark goes round with the clock as it
// rolls that way. No larger than the crate.
const CART_TURNS = 12;
// where the rim's mark stands, from a wheel's middle, a twelfth of a turn at a time
const CART_RIM = [[2, 0], [2, 1], [1, 2], [0, 2], [-1, 2], [-2, 1], [-2, 0], [-2, -1], [-1, -2], [0, -2], [1, -2], [2, -1]];
function cartArt(turn) {
  const key = 'cart|' + turn;
  let s = SPRITES.get(key);
  if (s) return s;
  const g = new Grid(24, 22);
  // the handle: an upright at the back with a grip turned in at its top
  g.rect(1, 1, 5, 3, 1); g.rect(1, 1, 3, 12, 1);
  g.rect(2, 2, 3, 1, 5); g.rect(2, 2, 1, 11, 4);
  // the deck, lit along its top, and the fork of each caster under it
  g.box(1, 12, 22, 3, 4); g.rect(1, 12, 22, 1, 6); g.rect(1, 14, 22, 1, 3);
  for (const wx of [5, 18]) {
    g.rect(wx - 1, 15, 3, 2, 1);
    g.ball(wx, 18, 2, 3);
    g.px(wx, 18, 1);
    const [i, j] = CART_RIM[turn];
    g.px(wx + i, 18 + j, 6);
  }
  s = { cv: g.toCanvas(), ax: 12, ay: 21 };
  s.hit = flat(s.cv, C.w);
  SPRITES.set(key, s);
  return s;
}

// ---- the bus's passengers ------------------------------------------------------
// Three people at the windows of the bus on Jersey Avenue, in greys, each with
// three held drawings: sat back and facing the way the bus does (`ahead`),
// turned to the glass to watch (`turn`: drawn looking right, and turned over
// to look left), and pressed to the next window along (`lean`). Nobody from
// the book: short hair, a knitted cap, long hair. A drawing stands on the
// window's sill, and none is wider or taller than a window.
const RIDER_LOOKS = ['ahead', 'turn', 'lean'];
const RIDER_ROWS = {
  ahead: [
    '',
    '....TTTT',
    '...BBBBBB',
    '...HHHsss',
    '..LHHss1ss',
    '..LHHsssss',
    '..LLHssss',
    '..LL..ss',
    '...ddddddd',
    '..ddddddddd',
    '..ddddddddd',
  ],
  turn: [
    '....TTTTT',
    '...BBBBBBB',
    '...HSSSSSS',
    '..LHSS1SS1',
    '..LHSSSSSSS',
    '..LLSSSSSS',
    '..LL.SSSS',
    '..L..cSS',
    '..ccccccccc',
    '.ccccccccccc',
    '.ccccccccccc',
  ],
  lean: [
    '.....TTTTT',
    '....BBBBBBB',
    '....HSSSSSSS',
    '...LHSS1SS1S',
    '...LHSSSSSSSS',
    '..cLLSSSSSSS',
    '.cccL.SSSSS',
    'ccccccc.SS.55',
    'cccccccccc.55',
    'ccccccccccc5',
    'cccccccccccc',
  ],
};
// What each wears on their head: its top, its band, the hair at the back, and hair long enough to reach the collar.
const RIDER_HAIR = [{ T: 3, B: 3, H: 3 }, { T: 5, B: 3, H: 3 }, { T: 14, B: 14, H: 14, L: 14 }];
function riderArt(who, look) {
  const key = 'rider|' + who + '|' + look;
  let s = SPRITES.get(key);
  if (s) return s;
  const g = new Grid(13, 11);
  g.art(0, 0, RIDER_ROWS[look], { ...INKS, ...RIDER_HAIR[who], S: 5, s: 4 });
  s = { cv: g.toCanvas(), ax: look === 'lean' ? 4 : 6, ay: 10 };
  s.hit = flat(s.cv, C.w);
  SPRITES.set(key, s);
  return s;
}

// Draw a sprite with its floor mark at x, y. dir -1 turns it to face left.
function blit(cx, s, x, y, dir = 1, white = false) {
  const img = white ? s.hit : s.cv;
  x = Math.round(x); y = Math.round(y);
  if (dir >= 0) cx.drawImage(img, x - s.ax, y - s.ay);
  else {
    cx.save();
    cx.translate(x, y); cx.scale(-1, 1);
    cx.drawImage(img, -s.ax, -s.ay);
    cx.restore();
  }
}
