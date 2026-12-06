// ---------------------------------------------------------------------------
// The two escorts, as stand-ins drawn in code after the creator's drawings:
// one a slab with crosspieces, one ribbed with long folded arms and huge
// hands. Both wear hanging tags.
// ---------------------------------------------------------------------------
const BW = 120, BH = 112, BOX = 50, BOY = 106;

// A grid that leans: every row slides sideways by how high it stands.
class LeanGrid extends Grid {
  constructor(w, h, lean, baseY) { super(w, h); this.lean = lean; this.baseY = baseY; this.off = false; }
  px(x, y, c) {
    if (!this.off) x += this.lean * (this.baseY - y);
    super.px(x, y, c);
  }
}

const BOSS_POSES = {
  idle0: { lean: 0.0, beam: 0, sway: 0, hand: [0.30, 0.55], back: [-0.10, 0.75], drop: 0 },
  idle1: { lean: 0.02, beam: 3, sway: 1, hand: [0.32, 0.60], back: [-0.08, 0.78], drop: 1 },
  walk: { lean: 0.05, beam: -3, sway: -1, hand: [0.36, 0.50], back: [-0.14, 0.70], drop: 2 },
  wind: { lean: -0.16, beam: -38, sway: -2, hand: [-0.45, -0.55], back: [-0.20, 0.60], drop: 2 },
  hit: { lean: 0.20, beam: 24, sway: 3, hand: [1.0, 0.10], back: [-0.30, 0.50], drop: 4 },
  hurt: { lean: -0.22, beam: -10, sway: -3, hand: [0.20, 0.20], back: [-0.50, 0.30], drop: 1 },
  down: { lean: 0.30, beam: 30, sway: 4, hand: [0.60, 1.0], back: [0.10, 1.0], drop: 22 },
};

function drawTag(g, x, y) {
  g.line(x, y, x, y + 4, 1, 4);
  g.box(x - 2, y + 5, 5, 7, 6);
  g.px(x, y + 6, 1); g.rect(x - 1, y + 8, 3, 1, 4); g.rect(x - 1, y + 10, 3, 1, 4);
}

function drawFirst(P) {
  const g = new LeanGrid(BW, BH, P.lean, BOY);
  const cx = BOX, base = BOY, top = base - 80 + P.drop;
  // the slab, wider at the foot, chipped and cracked
  g.quadO(top, cx - 11, cx + 11, base - 1, cx - 16, cx + 15, 12);
  g.quad(top, cx + 5, cx + 11, base - 1, cx + 8, cx + 15, 13);
  g.quad(top, cx - 11, cx - 8, base - 1, cx - 16, cx - 12, 11);
  const cracks = [[-6, 8, -2, 22], [-2, 22, -7, 34], [4, 14, 1, 30], [1, 30, 6, 44], [-9, 46, -3, 58], [-3, 58, -8, 70], [7, 52, 3, 66], [3, 66, 9, 76]];
  for (const c of cracks) g.line(cx + c[0], top + c[1], cx + c[2], top + c[3], 1, 1);
  for (let i = 0; i < 6; i++) g.rect(cx - 14 + i * 5, base - 3 - (i % 2) * 2, 2, 2, 1);
  // the lower crosspiece
  const ly = top + 44;
  g.box(cx - 24, ly, 46, 6, 11);
  g.rect(cx - 24, ly + 4, 46, 2, 12);
  g.px(cx - 20, ly + 2, 1); g.px(cx + 14, ly + 3, 1);
  // the upper crosspiece swings on a pin
  const py = top + 20, a = P.beam * Math.PI / 180;
  const fx = cx + Math.cos(a) * 44, fy = py + Math.sin(a) * 44;
  const bx = cx - Math.cos(a) * 26, by = py - Math.sin(a) * 26;
  g.seg(bx, by, fx, fy, 7, 11);
  g.line(bx, by + 2, fx, fy + 2, 2, 12);
  g.stamp(cx, py, 3, 1); g.px(cx, py, 5);
  // the chain and the hook, hanging true whatever the lean
  g.off = true;
  const hx = fx - 6 * Math.cos(a) + P.lean * (BOY - fy), hy = fy + 4;
  for (let i = 0; i < 5; i++) { g.box(hx + P.sway * i * 0.4 - 1, hy + i * 4, 2, 2, i % 2 ? 4 : 5); }
  const kx = hx + P.sway * 2, ky = hy + 20;
  g.box(kx - 2, ky, 4, 8, 5); g.rect(kx - 1, ky + 2, 2, 5, 1); g.rect(kx - 1, ky + 6, 3, 1, 5);
  g.off = false;
  drawTag(g, cx - 18, ly + 6);
  // the head: a small mask with holes
  const hy2 = top - 7;
  g.rect(cx - 3, top - 3, 6, 4, 3);
  for (let i = 0; i < 3; i++) g.rect(cx - 3 + i * 2, top - 3, 1, 4, 1);
  g.ball(cx, hy2, 4, 6);
  g.px(cx - 2, hy2 - 1, 1); g.px(cx + 2, hy2 - 1, 1); g.px(cx, hy2, 1); g.px(cx - 2, hy2 + 2, 1); g.px(cx + 2, hy2 + 2, 1); g.px(cx, hy2 - 3, 1);
  g.outline();
  return g;
}

function drawSecond(P) {
  const g = new LeanGrid(BW, BH, P.lean, BOY);
  const cx = BOX, base = BOY, drop = P.drop;
  const hip = [cx, base - 40 + drop], neck = [cx + 2, base - 78 + drop];
  // thin legs, knees high
  const L1 = 21, L2 = 21;
  const bl = ik(hip[0] - 3, hip[1], cx - 12, base - 2, L1, L2, kneeFwd);
  const fl = ik(hip[0] + 3, hip[1], cx + 12, base - 2, L1, L2, kneeFwd);
  // the far arm, folded
  const A1 = 26, A2 = 28;
  const shB = [neck[0] - 5, neck[1] + 5], shF = [neck[0] + 6, neck[1] + 5];
  const up = (p) => -p[1] - p[0] * 0.4;
  const ba = ik(shB[0], shB[1], shB[0] + P.back[0] * (A1 + A2), shB[1] + P.back[1] * (A1 + A2) * 0.9, A1, A2, up);
  g.limb(shB[0], shB[1], ba[0], ba[1], ba[2], ba[3], 2, 5);
  g.box(ba[2] - 4, ba[3] - 2, 8, 9, 5);
  for (let i = 0; i < 3; i++) g.rect(ba[2] - 2 + i * 2, ba[3] + 3, 1, 4, 1);
  g.limb(hip[0] - 3, hip[1], bl[0], bl[1], bl[2], bl[3], 2, 5);
  g.box(bl[2] - 3, base - 3, 8, 2, 5);
  g.limb(hip[0] + 3, hip[1], fl[0], fl[1], fl[2], fl[3], 2, 6);
  g.box(fl[2] - 3, base - 3, 9, 2, 6);
  // the ribbed torso, wide at the shoulders
  g.quadO(neck[1] + 2, neck[0] - 11, neck[0] + 11, hip[1] + 2, hip[0] - 5, hip[0] + 5, 6);
  for (let y = neck[1] + 5; y < hip[1]; y += 3) {
    const k = (y - neck[1]) / (hip[1] - neck[1]);
    const half = Math.round(10 - 5 * k);
    g.rect(cx + 2 - half, y, half * 2, 1, 1);
    g.px(cx + 2 - half, y - 1, 1); g.px(cx + 1 + half, y - 1, 1);
  }
  g.rect(cx + 1, neck[1] + 3, 2, hip[1] - neck[1] - 2, 3);
  g.box(neck[0] - 12, neck[1] + 1, 6, 5, 5); g.box(neck[0] + 7, neck[1] + 1, 6, 5, 5);
  drawTag(g, hip[0] - 4, hip[1] + 2);
  // the head: a long mask on a dark neck
  g.rect(neck[0] - 2, neck[1] - 4, 5, 6, 3);
  for (let i = 0; i < 3; i++) g.rect(neck[0] - 2 + i * 2, neck[1] - 4, 1, 6, 1);
  g.box(neck[0] - 3, neck[1] - 13, 8, 9, 6);
  g.px(neck[0] - 1, neck[1] - 11, 1); g.px(neck[0] + 3, neck[1] - 11, 1);
  g.px(neck[0] + 1, neck[1] - 9, 1); g.px(neck[0] - 1, neck[1] - 7, 1); g.px(neck[0] + 3, neck[1] - 7, 1);
  // the near arm and its hand
  const fa = ik(shF[0], shF[1], shF[0] + P.hand[0] * (A1 + A2), shF[1] + P.hand[1] * (A1 + A2) * 0.9, A1, A2, up);
  g.limb(shF[0], shF[1], fa[0], fa[1], fa[2], fa[3], 3, 6);
  g.stamp(fa[0], fa[1], 3, 5);
  g.box(fa[2] - 4, fa[3] - 4, 10, 10, 6);
  for (let i = 0; i < 4; i++) g.rect(fa[2] - 2 + i * 2, fa[3] + 2, 1, 4, 1);
  g.rect(fa[2] - 4, fa[3] - 1, 10, 1, 5);
  g.outline();
  return g;
}

// ---------------------------------------------------------------------------
// Clausen, as a stand-in on the heroes' own puppet: tall, her hair pulled
// back, a long white coat, marks on her face, the phone in her near hand and
// the case in the other. Her frames come in three sets: on the call (`c`),
// hands free with the case (`f`), and hands free without it (`o`).
// ---------------------------------------------------------------------------
const CLAUSEN = {
  leg: [9, 9], foot: 2, torso: 12, arm: [6, 6], headH: 8, sw: 2, wS: 8, wH: 6, lt: 3, at: 3, bootW: 5,
  col: { skin: 6, top: 6, leg: 2, boot: 2, arm: 6, hand: 6 },
  behind(g, k, P) {
    // the coat's skirt, down to the calf
    const hx = k.hip[0], hy = Math.round(k.hip[1]), sway = (P.fF[0] - P.bF[0]) * 2;
    g.quadO(hy - 2, hx - 4, hx + 2, hy + 13, hx - 8 - sway, hx + 2, 6);
    g.line(hx - 3, hy + 2, hx - 5 - sway, hy + 12, 1, 5);
  },
  head(g, cx, cy) {
    g.ball(cx - 5, cy - 2, 1, 2);
    g.box(cx - 3, cy - 3, 7, 7, 6);
    g.rect(cx - 4, cy - 4, 8, 2, 2);
    g.rect(cx - 4, cy - 2, 2, 3, 2);
    g.rect(cx + 1, cy - 1, 2, 1, 1);
    g.px(cx + 3, cy + 1, 4); g.px(cx + 2, cy + 2, 4); g.px(cx, cy + 1, 4);
  },
  mid(g, k) {
    // the coat hangs open over a dark front
    const nx = Math.round(k.neck[0]), ny = Math.round(k.neck[1]), hx = Math.round(k.hip[0]), hy = Math.round(k.hip[1]);
    g.line(nx + 2, ny + 3, hx + 2, hy, 2, 2);
    g.px(nx + 1, ny + 2, 1); g.px(nx + 3, ny + 2, 1);
  },
  front(g, k, P) {
    if (P.ink) {
      // the mark on her forearm, lit while her fingers go down it
      for (let i = 1; i <= 3; i++) g.px(k.bE[0] + (k.bH[0] - k.bE[0]) * i / 4, k.bE[1] + (k.bH[1] - k.bE[1]) * i / 4, 8);
    }
    if (P.bag) {
      const x = Math.round(k.bH[0]), y = Math.round(k.bH[1]);
      g.rect(x - 1, y + 1, 3, 2, 1);
      g.box(x - 5, y + 3, 11, 7, 4);
      g.rect(x - 5, y + 5, 11, 1, 3); g.px(x - 2, y + 5, 6); g.px(x + 2, y + 5, 6);
    }
    if (P.phone) {
      const x = Math.round(k.fH[0]), y = Math.round(k.fH[1]);
      g.box(x + 1, y - 3, 2, 6, 2);
    }
  },
};
const CLAUSEN_POSES = (() => {
  const out = {};
  const base = { idle0: POSES.idle0, idle1: POSES.idle1, walk0: POSES.walk0, walk1: POSES.walk1, walk2: POSES.walk2, walk3: POSES.walk3, hurt: POSES.hurt };
  const carry = [0.06, 0.97], ear = [0.02, -0.44];
  for (const [name, P] of Object.entries(base)) {
    const up = name === 'hurt' ? {} : { lean: 0.03 };
    out['c' + name] = { ...P, ...up, bH: carry, fH: ear, bag: true, phone: true };
    out['f' + name] = { ...P, ...up, bH: carry, bag: true };
    out['o' + name] = { ...P, ...up };
  }
  // her fingers go down the mark on the arm that holds the case
  out.mark = { ...POSES.idle0, lean: 0, bH: [0.86, 0.08], fH: [0.50, 0.12], bag: true, ink: true };
  // the phone goes down on the floor, and comes up again
  out.set = { ...POSES.crouch, bH: carry, fH: [0.62, 0.86], bag: true, phone: true };
  return out;
})();

// The frames each of the three can be asked for.
function bossPoses(kind) { return Object.keys(kind === 'clausen' ? CLAUSEN_POSES : BOSS_POSES); }

function bossSprite(kind, pose) {
  const key = 'boss|' + kind + '|' + pose;
  let s = SPRITES.get(key);
  if (s) return s;
  if (kind === 'clausen') s = { cv: drawFigure(CLAUSEN, CLAUSEN_POSES[pose], 0).toCanvas(), ax: OX, ay: OY };
  else s = { cv: (kind === 'first' ? drawFirst : drawSecond)(BOSS_POSES[pose]).toCanvas(), ax: BOX, ay: BOY };
  s.hit = flat(s.cv, C.w);
  SPRITES.set(key, s);
  return s;
}
