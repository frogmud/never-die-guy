// ---------------------------------------------------------------------------
// Drawing. Nothing fades or grows: a thing is on the screen or it is not.
// ---------------------------------------------------------------------------
function shadow(cx, x, y, w) {
  x = Math.round(x); y = Math.round(y);
  R(cx, x - w + 2, y - 2, w * 2 - 4, 1, C.d1); R(cx, x - w, y - 1, w * 2, 2, C.d1); R(cx, x - w + 2, y + 1, w * 2 - 4, 1, C.d1);
}
// What the screens call the buttons: a thumb's on a touch screen, and otherwise the keys of the layout chosen.
function say() {
  if (G.touch) return { start: 'Tap to start', legend: [], again: 'Tap to play again', on: 'Tap to go on', getUp: 'Tap Hit to get up', menu: 'Tap one. Pause resumes', layout: '', rows: '', letters: [], board: [] };
  const k = LAYOUTS[G.buttons].keys, set = `${k.hit} hit  ${k.jump} jump  ${k.special} special  ${k.dash} dash`;
  return {
    start: 'Press Enter', legend: [`Arrows move  ${k.hit} hit  ${k.jump} jump`, `${k.special} special  ${k.dash} dash`], again: 'Press Enter', on: 'Press Enter',
    getUp: `Press ${k.hit} to get up`, menu: `${k.hit} picks. Enter resumes`, layout: set,
    // the slot screen, its card and the practice list; then the initials
    rows: `${k.hit} picks. ${k.jump} goes back`, letters: ['Up and down change the letter', `${k.hit} next  ${k.jump} back  Enter takes them`],
    // the records board
    board: ['Left and right change the lead', `${k.jump} goes back`],
  };
}

const blinkOn = (t, rate = 3) => CALM || ((t >> rate) & 1) === 0;

function heroPose(p) {
  const h = HEROES[p.kind];
  switch (p.st) {
    case 'free': return p.walkT > 0 ? 'walk' + (Math.floor(p.walkT * h.speed / 7) & 3) : 'idle' + ((G.t >> 4) & 1);
    case 'atk': return (p.atk.wind && p.t < p.atk.pre) ? 'wind' : p.atk.pose;
    case 'jump': return 'jump';
    case 'jkick': return 'jkick';
    case 'dash': return 'dash';
    case 'land': case 'getup': return 'crouch';
    case 'hurt': return 'hurt';
    case 'fall': return p.vz > 0 ? 'hurt' : 'lie';
    case 'down': case 'dead': return 'lie';
    case 'spec':
      if (p.kind === 'ndg') return p.t < 14 ? 'raise' : 'slam';
      if (p.kind === 'sug') return p.t < 8 ? 'wind' : 'cast';
      // a tap on the dome holds a fist against it, one and then the other
      return p.t < 14 ? (p.tapT > 0 ? 'drum' + (p.taps & 1) : 'wind') : p.t < 28 ? 'shoot' : 'idle0';
    case 'win': return 'win';
    // in the lift they stand and wait
    case 'ride': return 'idle0';
  }
  return 'idle0';
}
function foePose(f) {
  const d = FOES[f.kind];
  switch (f.st) {
    case 'walk': return f.moving ? 'walk' + ((f.walkT >> 3) & 3) : 'idle' + ((G.t >> 4) & 1);
    case 'wind': return 'wind';
    // the chipped die holds the arm out, the hand empty, from its first die until it reaches for its second
    case 'strike': return f.t <= d.act + 5 || (f.chip && f.shot === 0) ? d.strike : 'idle0';
    case 'hurt': return 'hurt';
    case 'fall': return f.vz > 0 ? 'hurt' : 'lie';
    case 'down': case 'ko': return 'lie';
    case 'getup': return 'crouch';
  }
  return 'idle0';
}
// Clausen's frames: on the call, hands free with the case, hands free without it.
function clausenPose(f) {
  const set = !f.spk || (f.st === 'leave' && !G.phone) ? 'c' : f.bag ? 'f' : 'o';
  switch (f.st) {
    case 'speaker': return f.t < 20 ? 'set' : 'fidle0';
    case 'mark': return 'mark';
    case 'file': return f.t < 36 ? 'mark' : 'oidle0';
    case 'hurt': return set + 'hurt';
    case 'step': return set + 'walk1';
    case 'leave': if (G.phone && !f.moving) return 'set';
  }
  return set + (f.moving ? 'walk' + ((G.t >> 3) & 3) : 'idle' + ((G.t >> 4) & 1));
}
function bossPose(f) {
  if (f.boss === 'clausen') return clausenPose(f);
  const b = BOSSES[f.boss];
  switch (f.st) {
    case 'walk': return ['idle0', 'walk', 'idle1', 'walk'][(G.t >> 4) & 3];
    case 'wind': case 'crouch': case 'air': case 'rear': case 'coil': return 'wind';
    case 'rush': case 'spin': return 'hit';
    case 'hit': return f.t <= b.act + 8 ? 'hit' : 'idle0';
    case 'hurt': return 'hurt';
    case 'dead': return 'down';
  }
  return 'idle0';
}

// A white spark, in its two held shapes: the burst, and the four points it leaves.
function sparkle(cx, x, y, late) {
  x = Math.round(x); y = Math.round(y);
  if (late) { R(cx, x - 3, y - 3, 1, 1, C.w); R(cx, x + 3, y - 3, 1, 1, C.w); R(cx, x - 3, y + 3, 1, 1, C.w); R(cx, x + 3, y + 3, 1, 1, C.w); }
  else { R(cx, x - 2, y, 5, 1, C.w); R(cx, x, y - 2, 1, 5, C.w); }
}

// The gate in the floor: a red rim while it sets, and ink inside it once it is
// open. The one at the crater is the wide one, and it stays.
function drawGate(cx, gate, cam) {
  const d = BOSSES.clausen.gate, rx = gate.stay ? d.big[0] : d.rx, ry = gate.stay ? d.big[1] : d.ry;
  const x = Math.round(gate.x - cam), y = Math.round(gate.y), beat = CALM ? 0 : (G.t >> 2) & 1;
  for (let j = -ry; j <= ry; j++) {
    const half = Math.round(rx * Math.sqrt(1 - (j * j) / (ry * ry)));
    if (gate.on) {
      R(cx, x - half, y + j, half * 2 + 1, 1, C.k);
      if (half > 5 && (j + ry) % 3 === 1) R(cx, x - half + 3 + ((j + beat) & 1) * 4, y + j, half * 2 - 9, 1, C.d2);
      R(cx, x - half - 1, y + j, 2, 1, C.r); R(cx, x + half, y + j, 2, 1, C.r);
    } else if ((j + ry + beat) & 1) { R(cx, x - half - 1, y + j, 2, 1, C.r); R(cx, x + half, y + j, 2, 1, C.r); }
  }
  if (gate.on) { R(cx, x - 3, y - ry - 1, 7, 1, C.r); R(cx, x - 3, y + ry + 1, 7, 1, C.r); }
}

// A line somebody says stands over them, goes where they go and keeps to the
// screen. Mr. Kevin hovers higher than Keith Man stands, so both are read from
// over his head: `up` from the floor to the line's last row. Where it stands:
// the middle of its rows, and the top of its first.
const SAID = { up: 72, step: 10 };
function saidAt(f, cam) {
  const b = f.over === 'kev' ? G.kev : G.p;
  let wide = 0;
  for (const ln of f.lines) wide = Math.max(wide, textW(ln));
  const half = Math.ceil(wide / 2) + 2;
  return [clamp(Math.round(b.x) - cam, half, W - half), Math.round(b.y) - SAID.up - (f.lines.length - 1) * SAID.step];
}

// The machine's sign: a board on a post behind it, over the walk line like the
// rest of the wall. Lit while the one thing is for sale, and dark once it is
// sold, with the same words and no new one.
function drawSign(cx, cam) {
  const tw = textW(MACHINE.sign), x = MACHINE.board[0] - cam, y = MACHINE.board[1], x0 = x - (tw >> 1) - 4;
  R(cx, x - 1, y, 2, WALL_Y - y, C.g1);
  R(cx, x0, y - 13, tw + 8, 13, C.k); Frame(cx, x0, y - 13, tw + 8, 13, G.bought ? C.g1 : C.w);
  text(cx, MACHINE.sign, x, y - 10, G.bought ? C.g1 : C.w, 1, 1);
}

// The service lift, in the stairwell: its two pairs of doors, drawn over the
// stage and under everybody. How each pair stands, from the rules' count:
// 0 shut, 1 halfway, 2 open, for where it is taken and where it lets out.
function liftDoors(l) {
  const a = LIFT.ajar;
  if (l.st === 'open') return [l.t < a ? 1 : 2, 0];
  if (l.st === 'shut') return [1, 0];
  if (l.st === 'in') return [l.t < LIFT.board ? 2 : l.t < LIFT.board + a ? 1 : 0, 0];
  if (l.st === 'out') return [0, l.t < a || l.t >= a + LIFT.stay ? 1 : 2];
  return [0, 0];
}
// What stands over the cab, and over whoever is in it: the frame, and the leaves of a pair that is not open.
function drawLeaves(cx, x, n) { blit(cx, liftArt(n === 2 ? 'open' : n ? 'ajar' : 'shut'), x, WALL_Y - 1); }
// Whether the lead is in the cab, which the drawing of the lead takes care of.
function riding() { return !!G.p && G.p.st === 'ride'; }
// The cab, the leaves and the sign of each pair. The sign is lit while its
// doors are open or somebody is behind them, and dark otherwise: the same
// word, and no new one. The leaves over a lead in the cab wait for the lead.
function drawLift(cx, cam) {
  const l = G.lift, doors = liftDoors(l), tw = textW(LIFT.sign) + 8, inside = riding() ? (l.st === 'in' ? 0 : 1) : -1;
  [LIFT.x, LIFT.out].forEach((at, i) => {
    const x = at - cam, top = WALL_Y - LIFT_BOX.h, lit = doors[i] > 0 || inside === i;
    if (x < -tw || x > W + tw) return;
    blit(cx, liftArt('cab'), x, WALL_Y - 1);
    if (inside !== i && doors[i] < 2) drawLeaves(cx, x, doors[i]);
    R(cx, x - (tw >> 1), top - 13, tw, 11, C.k); Frame(cx, x - (tw >> 1), top - 13, tw, 11, lit ? C.w : C.g1);
    text(cx, LIFT.sign, x, top - 11, lit ? C.w : C.g1, 1, 1);
  });
}

// Stitch-Up Girl's head where she left it, over everybody: the stitch while it
// is taut, from her collar to the head, then the head, or the bow alone once
// the head is back on. See "the head left behind" in the rules.
function drawHead(cx, hd, cam) {
  const p = G.p, at = headAt('idle0'), hx = Math.round(hd.x - cam) + hd.dir * at[0], hy = Math.round(hd.y) + at[1];
  if (hd.st === 'taut') {
    const to = headAt(heroPose(p)), nx = Math.round(p.x - cam) + (p.dir > 0 ? to[0] : -to[0] - 1), ny = Math.round(p.y - p.z) + to[1] + 3;
    Ln(cx, nx - 1, ny - 1, hx - 1, hy + 5, C.k, 3); Ln(cx, nx, ny, hx, hy + 6, C.w);
  }
  blit(cx, headArt(hd.st === 'bow' ? 'bow' : 'head'), hx, hy, hd.dir);
}

// The bus's passengers, on Jersey Avenue: three heads at its windows, drawn
// over the stage. Each faces the lead. While a heavy blow is being looked at
// (G.blow) all three face where it landed instead. Once the lead is past the
// far end of the bus two sit back and face the way the bus does, and the last
// is at the next window along, facing after the lead. Held drawings: nothing
// here moves by itself, and nothing reads it.
function drawRiders(cx, cam) {
  const p = G.p;
  if (G.stage !== BUS.stage || !p) return;
  const wn = BUS.win, seen = G.blow && G.frames < G.blow.ends, to = seen ? G.blow.x : p.x;
  const past = p.x > BUS.x + BUS.w;
  RIDERS.seats.forEach((seat, i) => {
    const moved = past && i === RIDERS.seats.length - 1;
    const x = BUS.x + wn.x + (moved ? seat + 1 : seat) * wn.step + (wn.w >> 1);
    const look = moved ? 'lean' : past && !seen ? 'ahead' : 'turn';
    blit(cx, riderArt(i, look), x - cam, wn.y + wn.h - 1, look === 'ahead' || to >= x ? 1 : -1);
  });
}

// The poster over the poster, on Jersey Avenue: the new sheet, as far off the
// wall as the blows nearby have brought it (G.peel). Held drawings, drawn over
// the stage and under everybody on it. Nothing reads it.
function drawPoster(cx, cam) {
  if (G.stage !== POSTER.stage) return;
  blit(cx, sheetArt(G.peel), POSTER.x + POSTER.off[0] - cam, POSTER.y + POSTER.off[1]);
}

function drawWorld(cx) {
  const st = PLACES[G.stage], art = stageArt(G.stage), p = G.p;
  const jolt = G.shake > 0 && !CALM ? ((G.shake & 1) ? 2 : -2) : 0;
  const cam = Math.round(G.cam) + jolt;
  R(cx, 0, 0, W, H, C.k);
  if (art.far) {
    const fx = Math.round(G.cam * st.farRate) % 512;
    cx.drawImage(art.far, -fx, st.farY); cx.drawImage(art.far, 512 - fx, st.farY);
  }
  cx.drawImage(art.near, -cam, 0);
  drawRiders(cx, cam);
  drawPoster(cx, cam);
  if (G.machine) drawSign(cx, cam);
  if (G.lift) drawLift(cx, cam);
  // the paint on the floor, where the gore setting is on: under every shadow and everybody
  for (const s of G.stains) if (s.x - cam > -90 && s.x - cam < W + 90) blit(cx, stainArt(s.kind, Math.abs(s.len)), s.x - cam, s.y, s.len < 0 ? -1 : 1);

  const list = [];
  for (const pr of G.props) if (!pr.gone) list.push({ y: pr.y, pr });
  if (G.machine) list.push({ y: G.machine.y, m: G.machine });
  // the cart is behind whoever stands on its row
  if (G.cart) list.push({ y: G.cart.y - 0.3, c: G.cart });
  for (const it of G.items) list.push({ y: it.y - 0.5, it });
  // the wind's scrap is on the floor with the bills, and behind whoever stands on its row
  if (G.gust) list.push({ y: G.gust.y - 0.6, w: G.gust });
  for (const f of G.foes) list.push({ y: f.y, f });
  for (const s of G.shots) list.push({ y: s.y + 0.2, s });
  if (p) list.push({ y: p.y + 0.1, p });
  if (G.kev) list.push({ y: G.kev.y - 0.2, k: G.kev });
  list.sort((a, b) => a.y - b.y);
  // her head hangs in the air and has a shadow of its own; the bow is too small for one
  if (G.head && G.head.st !== 'bow') shadow(cx, G.head.x - cam, G.head.y, 4);

  for (const e of list) {
    if (e.pr) { shadow(cx, e.pr.x - cam, e.pr.y, 10); continue; }
    if (e.m) { shadow(cx, e.m.x - cam, e.m.y, 13); continue; }
    if (e.c) { shadow(cx, e.c.x - cam, e.c.y, 12); continue; }
    if (e.it) { shadow(cx, e.it.x - cam, e.it.y, 6); continue; }
    // the scrap is flat to the deck: no shadow
    if (e.w) continue;
    if (e.f) { shadow(cx, e.f.x - cam, e.f.y, e.f.boss ? BOSSES[e.f.boss].shade : e.f.kind === 'boxcar' ? 11 : e.f.crate ? 10 : 8); continue; }
    if (e.s) { shadow(cx, e.s.x - cam, e.s.y, 4); continue; }
    // a lead in the lift's cab is behind the walk line, and so is Mr. Kevin: no shadow on the floor
    if ((e.p || e.k) && riding()) continue;
    if (e.p) { shadow(cx, e.p.x - cam, e.p.y, 8); continue; }
    // Mr. Kevin's is under him, and while the dice are out he is across the game from Keith Man
    if (e.k) shadow(cx, (G.idle ? p.x + p.dir * idleKev(G.idle) : e.k.x) - cam, G.idle ? p.y : e.k.y, 5);
  }
  for (const f of G.fx) if (f.kind === 'ring') {
    const r = 18 + Math.floor(f.t / 3) * 12;
    cx.fillStyle = (f.t >> 1) & 1 ? C.w : C.y;
    for (let a = 0; a < 48; a++) {
      if (a & 1) continue;
      const an = a / 48 * Math.PI * 2;
      cx.fillRect(Math.round(f.x - cam + Math.cos(an) * r), Math.round(f.y + Math.sin(an) * r * 0.32), 2, 2);
    }
  }

  if (G.gate) drawGate(cx, G.gate, cam);
  if (G.phone) blit(cx, prop('phone'), G.phone.x - cam, G.phone.y, 1);

  for (const e of list) {
    // a breakable with one hit left wears its cracked drawing
    if (e.pr) { blit(cx, prop(e.pr.hp === 1 ? e.pr.kind + CRACKED : e.pr.kind), e.pr.x - cam, e.pr.y, 1, e.pr.flash > 0); continue; }
    // the machine is lit until its one thing is sold
    if (e.m) { blit(cx, prop(G.bought ? 'machine' + SOLD : 'machine'), e.m.x - cam, e.m.y, 1, e.m.flash > 0); continue; }
    // the cart wears the drawing its wheels have turned to
    if (e.c) { blit(cx, cartArt(e.c.turn), e.c.x - cam, e.c.y, 1, e.c.flash > 0); continue; }
    // the scrap turns over as it goes, and where things hold still it goes flat
    if (e.w) { blit(cx, scrapArt(CALM ? 0 : (e.w.t >> 2) & 1), e.w.x - cam, e.w.y, 1); continue; }
    if (e.it) {
      const it = e.it;
      // the heal is one thing to the rules, and wears the stage's plate
      blit(cx, prop(it.kind === 'chicken' ? PLATES[G.stage] : it.kind), it.x - cam, it.y - it.z - (it.z === 0 && !CALM && (G.t >> 4) & 1 ? 1 : 0), 1);
      continue;
    }
    if (e.s) { blit(cx, prop(e.s.kind), e.s.x - cam, e.s.y - e.s.z, sign(e.s.vx)); continue; }
    if (e.k) {
      // while the lead idles, the idle draws him, and in the lift's cab the lead's drawing does
      if (G.idle || riding()) continue;
      const k = e.k;
      blit(cx, sprite('kevin', k.pointT > 0 ? 'point' : 'hover' + ((G.t >> 3) & 1), (G.t >> 3) & 1), k.x - cam, k.y - k.z, k.dir);
      continue;
    }
    if (e.f) {
      const f = e.f, x = f.x - cam, y = f.y - f.z;
      if (f.boss) {
        blit(cx, bossSprite(f.boss, bossPose(f)), x, y, f.dir, f.flash > 0);
        if (f.st === 'wind' || f.st === 'crouch' || f.st === 'rear' || f.st === 'coil' || f.st === 'mark') inked(cx, '!', x, y - BOSSES[f.boss].top, C.r, 2, 1);
        continue;
      }
      // the die under a crate is the crate: flat on the floor, or up on its two feet, at one of a step's two places
      if (f.crate) { blit(cx, f.up ? crateArt(f.moving ? (f.walkT >> 3) & 1 : 0) : prop('crate'), x, y, 1, f.flash > 0); continue; }
      if (f.st === 'ko' && f.t > 18 && !blinkOn(f.t, 1)) continue;
      const pose = foePose(f);
      // the chipped die wears its own skin, and in its reach behind its back the second die is in its hand
      blit(cx, sprite(f.chip ? 'chipped' : f.kind, pose, f.pips), x, y, f.dir, f.flash > 0);
      if (f.chip && f.st === 'wind' && f.shot === 1) blit(cx, prop('die'), x - f.dir * CHIP.hand[0], y - CHIP.hand[1], f.dir);
      // the taker's bill, folded under its arm
      if (f.holds) blit(cx, prop('bill'), x - f.dir * TAKER.arm[0], y - TAKER.arm[1], f.dir);
      if (f.st === 'wind') inked(cx, '!', x, y - (f.kind === 'boxcar' ? 60 : 50), C.r, 1, 1);
      if (f.stitched > 0 && f.st === 'hurt') {
        Ln(cx, x - 8, y - 24, x + 8, y - 18, C.k, 3); Ln(cx, x - 8, y - 23, x + 8, y - 17, C.w);
        for (let i = -6; i <= 6; i += 4) R(cx, x + i, y - 23 + Math.round((i + 8) * 0.37) - 2, 1, 5, C.w);
      }
      continue;
    }
    if (e.p) {
      const x = p.x - cam, y = p.y - p.z;
      if (riding()) {
        // in the cab: Mr. Kevin over his shoulder, the lead on the cab's floor, and the doors' leaves over both
        const n = liftDoors(G.lift)[G.lift.st === 'in' ? 0 : 1];
        if (n > 0) {
          if (G.kev) blit(cx, sprite('kevin', 'hover0', 0), x - p.dir * LIFT.kev[0], LIFT.sill - LIFT.kev[1], p.dir);
          blit(cx, sprite(HEROES[p.kind].skin, heroPose(p), 0), x, LIFT.sill, p.dir);
        }
        drawLeaves(cx, x, n);
        continue;
      }
      if (G.idle) { drawIdle(cx, G.idle, x, y, p.dir); continue; }
      if (p.inv > 0 && p.st !== 'spec' && p.st !== 'dash' && !blinkOn(G.t, 1)) continue;
      const h = HEROES[p.kind];
      // while her head is somewhere else the frame has none, and the bow is the last thing back
      blit(cx, sprite(h.skin, heroPose(p), G.head ? (G.head.st === 'bow' ? 2 : 1) : 0), x, y, p.dir, p.flash > 0);
      // the thread, for the frames it is out
      const a = p.atk;
      let reach = 0;
      if (p.st === 'spec' && p.kind === 'sug' && p.t >= 8 && p.t < 20) reach = 170;
      if (p.st === 'atk' && a && a.whip && p.t >= a.pre && p.t < a.pre + a.act + 3) reach = a.x1;
      if (reach) {
        const x0 = x + p.dir * 16, x1 = clamp(x + p.dir * reach, 2, W - 2), yy = y - 25;
        R(cx, Math.min(x0, x1), yy - 1, Math.abs(x1 - x0), 3, C.k);
        R(cx, Math.min(x0, x1), yy, Math.abs(x1 - x0), 1, C.w);
        R(cx, x1 - 1, yy - 2, 3, 5, C.w);
      }
      if (G.dome > 0) {
        for (let i = 0; i <= 40; i++) {
          if ((i + (CALM ? 0 : G.t >> 1)) & 1) continue;
          const an = i / 40 * Math.PI;
          R(cx, x + Math.cos(an) * 32 - 1, y + 2 - Math.sin(an) * 52, 2, 2, i % 4 < 2 ? C.w : C.y);
        }
        // the drum: a mark where the fist meets the dome, and after a third tap white sparks round the rim
        if (p.tapT > 0) { const at = DRUM.fist[p.taps & 1]; sparkle(cx, x + p.dir * at[0], y - at[1], false); }
        if (G.rim > 0) for (let i = 0; i <= 8; i++) { const an = i / 8 * Math.PI; sparkle(cx, x + Math.cos(an) * 37, y - 1 - Math.sin(an) * 57, G.rim * 2 <= DRUM.rim); }
      }
    }
  }

  if (G.head) drawHead(cx, G.head, cam);

  // the paint in the air: a drop is one pixel or four
  for (const d of G.drops) { const n = d.big ? 2 : 1; R(cx, d.x - cam - n + 1, d.y - d.z - n + 1, n, n, C.r); }

  // the round of 4-5-6, paying: its faces over the last one's spot, one more each beat
  if (G.payout) {
    const o = G.payout;
    ROUND.faces.forEach((n, i) => { if (o.t >= i * ROUND.beat) blit(cx, faceArt(n), o.x - cam + (i - 1) * 11, o.y - ROUND.up, 1); });
  }

  for (const f of G.fx) {
    if (f.kind === 'said') {
      const [sx, sy] = saidAt(f, cam);
      f.lines.forEach((ln, i) => inked(cx, ln, sx, sy + i * SAID.step, C.w, 1, 1));
      continue;
    }
    const x = Math.round(f.x - cam), y = Math.round(f.y);
    if (f.kind === 'word' || f.kind === 'note') inked(cx, f.str, x, y, f.col, 1, 1);
    else if (f.kind === 'plus') inked(cx, f.str, x, y, f.col, 1, 1);
    else if (f.kind === 'star') {
      const n = 3 + f.t;
      R(cx, x - n, y, n * 2 + 1, 1, f.col); R(cx, x, y - n, 1, n * 2 + 1, f.col);
      R(cx, x - 2, y - 2, 5, 5, f.col); R(cx, x - 1, y - 1, 3, 3, C.w);
    }
  }
}

function drawHud(cx) {
  const p = G.p, h = HEROES[p.kind];
  R(cx, 0, 0, W, HUD_H, C.k); R(cx, 0, HUD_H - 1, W, 1, C.g1);
  text(cx, h.name, 4, 3, C.w);
  // the room pays nothing and counts no stage: its corner says where this is
  const room = G.stage === PRACTICE;
  if (!room) text(cx, '$' + G.bills, W - 4, 3, C.gr, 1, 2);
  const bw = 78;
  Frame(cx, 4, 13, bw + 2, 7, C.w);
  R(cx, 5, 14, Math.round(bw * p.lag / p.maxHp), 5, C.r);
  R(cx, 5, 14, Math.round(bw * p.hp / p.maxHp), 5, C.w);
  for (let i = 0; i < CHAMBERS; i++) {
    const x = 90 + i * 7;
    Frame(cx, x, 13, 6, 7, i < p.chambers ? C.y : C.g1);
    if (i < p.chambers) R(cx, x + 1, 14, 4, 5, C.y);
  }
  if (p.kind === 'ndg') {
    // the mark for getting back up: lit while it is still in hand
    const x = 136, col = p.hookUsed ? C.g1 : C.w;
    R(cx, x + 1, 13, 5, 1, col); R(cx, x, 14, 7, 3, col); R(cx, x + 1, 17, 5, 1, col); R(cx, x + 2, 18, 3, 2, col);
    R(cx, x + 1, 15, 2, 2, C.k); R(cx, x + 4, 15, 2, 2, C.k);
  }
  text(cx, room || G.practice ? ROOM.row : 'Stage ' + (G.stage + 1), W - 4, 13, C.g2, 1, 2);
  const b = G.boss;
  if (b && b.st !== 'dead' && b.st !== 'file' && b.st !== 'leave' && G.mode !== 'intro') {
    // Clausen's bar is the call, and says which half of it this is
    const d = BOSSES[b.boss];
    inked(cx, d.on ? d.name + ', ' + d.on[b.spk ? 1 : 0] : d.name, W / 2, 27, C.w, 1, 1);
    Frame(cx, W / 2 - 62, 37, 124, 6, C.w); R(cx, W / 2 - 61, 38, 122, 4, C.k);
    R(cx, W / 2 - 61, 38, Math.round(122 * b.hp / b.maxHp), 4, C.w);
  }
  if (G.go > 0 && blinkOn(G.go, 3) && G.mode === 'play') {
    inked(cx, 'Go', W - 24, 46, C.gr, 2, 2);
    for (let i = 0; i < 7; i++) { R(cx, W - 20 + i, 46 + i, 1, 15 - i * 2, C.gr); }
    R(cx, W - 21, 45, 1, 17, C.k);
  }
}

// ---- the idles ---------------------------------------------------------------
// The lead's idle (IDLE in src/50-game.js), drawn where the lead stands: x and y
// are the lead's mark on the floor, on the screen, and dir the way they face.
// Where Mr. Kevin is while the tag team has its dice out, from Keith Man's mark.
function idleKev(o) { const L = IDLE.keith; return L.kev - (o.t >= L.reach && o.t < L.off ? 5 : 0); }
// Whether Never Die Guy's back is turned.
function idleBack(o) { const L = IDLE.ndg; return o.kind === 'ndg' && o.t >= L.turn && o.t < L.turn + L.back; }
function drawIdle(cx, o, x, y, dir) {
  const L = IDLE[o.kind], t = o.t;
  if (o.kind === 'ndg') { blit(cx, idleArt(idleBack(o) ? 'ndg.back' : 'ndg.pockets'), x, y, dir); return; }
  if (o.kind === 'sug') {
    blit(cx, idleArt(t < L.drag ? 'sug.drag' : 'sug.rest'), x, y, dir);
    // the smoke: a few small puffs from her mouth, each on for a while and then gone
    const s = t - L.drag - L.hold;
    for (const pf of o.puffs) {
      const a = s - pf.at;
      if (a < 0 || a >= L.puff) continue;
      const px = x + dir * (8 + pf.x + pf.drift * (a >> 3)), py = y - 30 - (a >> 2);
      R(cx, px - 1, py - 1, 2, 2, C.g2); R(cx, px + dir - 1, py - 2, 1, 1, C.g3);
    }
    return;
  }
  // the pot, Keith Man, Mr. Kevin across the game from him, and the dice in front of them all
  blit(cx, idleArt('pot'), x + dir * L.pot, y - 2, dir);
  const hand = t >= L.out - 8 && t < L.out + 10 ? 'keith.roll' : t >= L.cover && t < L.up ? 'keith.cover' : null;
  blit(cx, hand ? idleArt(hand) : sprite('keith', 'crouch', 0), x, y, dir);
  blit(cx, idleArt(t >= L.reach && t < L.off ? 'kevin.reach' : 'kevin.squat'), x + dir * idleKev(o), y - 2 - (CALM ? 0 : (G.t >> 4) & 1), -dir);
  if (t < L.out || t >= L.up) return;
  o.dice.forEach((d, i) => {
    const stop = L.stops[i], moving = t < stop, a = Math.min(1, (t - L.out) / (stop - L.out));
    const dx = Math.round(10 + (d.x - 10) * a), hop = moving ? [0, 2, 3, 2][(t >> 1) & 3] : 0;
    blit(cx, idleArt('die' + (moving ? ((t >> 2) + d.spin) % 6 + 1 : d.face)), x + dir * dx, y + d.y + 1 - hop, 1);
  });
}

// ---- Boots -------------------------------------------------------------------
// The frame he is in: walking, with his tail up along the boot, or sitting, seen
// from behind while Never Die Guy's back is turned, so the two look the same way.
function bootsFrame(c) {
  if (c.st === 'walk') return (c.plan === 'ndg' && c.leg === 0 && Math.abs(c.x - READY.x) <= BOOTS.brush ? 'brush' : 'walk') + ((c.t >> 3) & 1);
  const flick = !CALM && c.t % BOOTS.flick[0] >= BOOTS.flick[0] - BOOTS.flick[1] ? 1 : 0;
  return (c.plan === 'ndg' && G.idle && idleBack(G.idle) ? 'back' : 'sit') + flick;
}
// He is drawn behind the lead while he is further up the street than the lead's row, and in front otherwise.
function drawBoots(cx, behind) {
  const c = G.cat;
  if (!c || (c.y < READY.y) !== behind) return;
  shadow(cx, c.x, c.y, 6);
  blit(cx, bootsArt(bootsFrame(c)), c.x, c.y, c.dir);
}

// A screentone laid over the scene while a card is up.
let VEIL = null;
function veil(cx) {
  if (!VEIL) {
    const made = newCanvas(W, H);
    VEIL = made[0];
    made[1].fillStyle = C.k;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x + y) & 1 || (y % 4 === 0)) made[1].fillRect(x, y, 1, 1);
  }
  cx.drawImage(VEIL, 0, 0);
}

let TITLE_SKY = null;
// The title's words: the game's name, and the way in. They stand over the title's own play too (drawDemo).
function titleName(cx) {
  const tw = textW('K-Crew', 5), x0 = Math.floor((W - tw) / 2);
  text(cx, 'K-Crew', x0 + 3, 23, C.r, 5);
  text(cx, 'K', x0, 20, C.y, 5); text(cx, '-Crew', x0 + textW('K', 5) + 2 * BIG[5], 20, C.w, 5);
  inked(cx, 'through JC', W / 2, 66, C.w, 2, 1);
}
function titleStart(cx) { if (blinkOn(G.t, 4)) inked(cx, say().start, W / 2, 206, C.gr, 1, 1); }
function drawTitle(cx) {
  if (!TITLE_SKY) TITLE_SKY = skyline(29, 120, false);
  R(cx, 0, 0, W, H, C.k);
  const fx = CALM ? 0 : Math.floor(G.t / 6) % 512;
  cx.drawImage(TITLE_SKY, -fx, 62); cx.drawImage(TITLE_SKY, 512 - fx, 62);
  R(cx, 0, 182, W, H - 182, FLOOR_C); R(cx, 0, 182, W, 1, C.g2); R(cx, 0, 183, W, 1, C.k);
  titleName(cx);
  const f = (G.t >> 4) & 1;
  for (const [s, x] of [['ndg', 70], ['sug', 108], ['keith', 150]]) { shadow(cx, x, 198, 8); blit(cx, sprite(s, 'idle' + f, 0), x, 198, 1); }
  shadow(cx, 186, 198, 5);
  blit(cx, sprite('kevin', 'hover' + f, f), 186, 198 - 10 - f, 1);
  titleStart(cx);
  say().legend.forEach((ln, i) => text(cx, ln, W / 2, 96 + i * 11, C.g2, 1, 1));
}

// Over the title's own play (DEMO in src/50-game.js), in the status bar's place: the title's
// words where the title has them, and the word that says nobody is playing, in the corner.
function drawDemo(cx) {
  titleName(cx);
  titleStart(cx);
  inked(cx, DEMO.word, 4, 3, C.w, 1);
}

// A small arrowhead, as the Go arrow is drawn: a column a pixel, each shorter than the last.
function arrowHead(cx, x, y, dir, col) { for (let i = 0; i < 5; i++) R(cx, x + i * dir, y - 4 + i, 1, 9 - i * 2, col); }

// Ready: the lead on a strip of street, the words under it and the one control.
function drawReady(cx) {
  if (!TITLE_SKY) TITLE_SKY = skyline(29, 120, false);
  const fl = READY.floor, x = READY.x, y = READY.y, b = READY.btn;
  R(cx, 0, 0, W, H, C.k);
  cx.drawImage(TITLE_SKY, 0, fl - 120);
  R(cx, 0, fl, W, READY.deep, FLOOR_C); R(cx, 0, fl, W, 1, C.g2); R(cx, 0, fl + 1, W, 1, C.k);
  R(cx, 0, fl + READY.deep, W, H - fl - READY.deep, C.k);
  const id = LEADS[G.pick], h = HEROES[id], f = (G.t >> 4) & 1, o = G.idle;
  drawBoots(cx, true);
  if (o && id === 'keith') {
    // the tag team's game is laid out about the middle of the street
    const kx = x + READY.dice;
    shadow(cx, kx, y, 8); shadow(cx, kx + idleKev(o), y, 5);
    drawIdle(cx, o, kx, y, 1);
  } else if (id === 'keith') {
    shadow(cx, x - 20, y, 5); blit(cx, sprite('kevin', 'hover' + f, f), x - 20, y - 10 - f, 1);
    shadow(cx, x + 6, y, 8); blit(cx, sprite('keith', 'idle' + f, 0), x + 6, y, 1);
  } else {
    shadow(cx, x, y, 8);
    if (o) drawIdle(cx, o, x, y, 1); else blit(cx, sprite(h.skin, 'idle' + f, 0), x, y, 1);
  }
  drawBoots(cx, false);
  // the ways to the other two leads, where there are any (a kept run's lead is the only one), and the move beside this one
  const kept = G.slot && G.slot.run;
  if (!kept) { arrowHead(cx, 20, y - 36, -1, C.w); arrowHead(cx, W - 21, y - 36, 1, C.w); }
  inked(cx, h.move, x + 36, y - 30, C.y, 1);
  text(cx, h.name, W / 2, fl + READY.deep + 8, C.w, textW(h.name, 2) > W - 16 ? 1 : 2, 1);
  // under the name, the lead's trade; while the slot holds a run, the stage whose door the run stands at, in its place
  if (kept) text(cx, runLine(kept), W / 2, fl + READY.deep + 28, C.w, 1, 1);
  else text(cx, h.role.join(' '), W / 2, fl + READY.deep + 28, C.g2, 1, 1);
  // where a slot is open: its best receipt with this lead, in a line of its own, and Head out a little lower for it.
  // While the slot holds a run (RUN), the button is Resume, where Head out stands with no slot, and New run stands under it
  const rows = readyList(), at = rows[G.readyAt] || rows[0], r = SLOTS.row;
  const best = G.slot && G.slot.best[id], by = kept ? RUN.btn : b.y + (G.slot ? SLOTS.low : 0);
  if (best && !kept) text(cx, bestLine(best), W / 2, SLOTS.best, C.y, 1, 1);
  // Head out, or Resume: filled, and framed as the chosen row of a card is
  if (at === 'go' || at === 'resume') Frame(cx, b.x - 2, by - 2, b.w + 4, b.h + 4, C.w);
  R(cx, b.x, by, b.w, b.h, C.gr);
  text(cx, kept ? RUN.go : READY.go, W / 2, by + 4, C.k, 2, 1);
  // under it, the rows a slot gives ready: New run while a run is kept, and the practice list where the slot has one
  rows.slice(1).forEach((row, i) => {
    const y = kept ? RUN.rows[i] : r.y, on = row === at;
    if (on) Frame(cx, b.x - 2, y - 4, b.w + 4, r.h + 4, C.w);
    text(cx, row === 'fresh' ? RUN.fresh : ROOM.row, W / 2, y, on ? C.w : C.g3, 2, 1);
  });
  if (G.ask) drawAsk(cx);
}

// ---- the slots -----------------------------------------------------------------
// The slot screen (SLOTS in src/50-game.js), in the pause's manner: rows, and a
// white frame on the chosen one. A slot in use reads its initials, and beside
// them, in the small face, what it has cleared and its time played.
function drawSlots(cx) {
  const r = SLOTS.rows;
  R(cx, 0, 0, W, H, C.k);
  text(cx, G.erasing ? SLOTS.which : SLOTS.head, W / 2, 24, C.w, 2, 1);
  G.shelf.forEach((s, i) => {
    const y = r.y + i * r.gap, on = i === G.slotAt;
    // while one is being picked to erase, an empty one cannot be
    const col = G.erasing && !s ? C.g1 : on ? C.w : C.g3;
    if (on) Frame(cx, r.x, y - 6, r.w, r.h, C.w);
    text(cx, String(i + 1), r.x + 8, y + 3, G.erasing && !s ? C.g1 : C.g2);
    if (!s || s === 'damaged') { text(cx, s ? SLOTS.bad : SLOTS.fresh, r.x + 22, y, col, 2); return; }
    text(cx, s.initials, r.x + 22, y, col, 2);
    text(cx, clearedIn(s) + ' of ' + PAIRS + ' ' + SLOTS.cleared, r.x + r.w - 8, y - 2, col, 1, 2);
    // its time played, and before it the bills its runs have banked, in the bills' green
    const played = hmm(s.played) + ' ' + SLOTS.played;
    text(cx, played, r.x + r.w - 8, y + 8, col, 1, 2);
    text(cx, '$' + s.bills, r.x + r.w - 8 - textW(played) - 8, y + 8, G.erasing && !on ? C.g1 : C.gr, 1, 2);
  });
  // under the three, the rows that are a word each: Erase once any slot holds something, and the records board
  const wd = SLOTS.words;
  for (let i = SLOTS.count; i < slotRows(); i++) {
    const y = wd.y + (i - SLOTS.count) * wd.gap, on = G.slotAt === i, erase = i === eraseRow();
    if (on) Frame(cx, r.x, y - 4, r.w, wd.h, C.w);
    text(cx, erase ? SLOTS.erase : BOARD.row, W / 2, y, G.erasing ? C.g1 : on ? C.w : C.g3, 2, 1);
  }
  // the small print: the buttons, and where the slots are kept, in the words Settings has for it
  text(cx, say().rows, W / 2, wd.foot, C.g2, 1, 1);
  const kept = keptLine();
  if (kept) text(cx, kept, W / 2, wd.foot + 12, C.g3, 1, 1);
  if (G.ask) drawAsk(cx);
}
// The card that asks before something is lost. The row that loses nothing is first, and chosen as it opens.
function drawAsk(cx) {
  const o = G.ask, a = SLOTS.ask, w = SLOTS.asks[o.what];
  let head = w.head, note = w.note;
  if (o.what === 'erase') {
    const s = G.shelf[o.n], bad = s === 'damaged';
    head = w.yes + ' ' + (bad ? w.slot + ' ' + (o.n + 1) : s.initials) + '?';
    if (bad) note = w.aside;
  } else {
    // New run: what goes with the kept run, where it holds any bills
    const r = G.slot.run, home = r.gross - r.spent;
    if (home > 0) note = w.bills[0] + home + w.bills[1];
  }
  veil(cx);
  R(cx, a.x, a.y, a.w, a.h, C.k); Frame(cx, a.x, a.y, a.w, a.h, C.g1);
  text(cx, head, W / 2, a.y + 14, C.w, 2, 1);
  text(cx, note, W / 2, a.y + 36, C.g2, 1, 1);
  [w.no, w.yes].forEach((row, i) => {
    const y = a.y + 60 + i * 24, on = i === o.at;
    if (on) Frame(cx, a.x + 32, y - 4, a.w - 64, 21, C.w);
    text(cx, row, W / 2, y, on ? C.w : C.g3, 2, 1);
  });
}
// The initials of a new slot: three letters, and a white frame on the one that up and down change.
function drawName(cx) {
  const o = G.naming, nm = SLOTS.name;
  R(cx, 0, 0, W, H, C.k);
  text(cx, SLOTS.initials, W / 2, 30, C.w, 2, 1);
  for (let i = 0; i < 3; i++) {
    const x = W / 2 + (i - 1) * nm.gap, on = i === o.at;
    if (on) Frame(cx, x - 16, nm.y - 8, 32, 40, C.w);
    text(cx, SLOTS.letters[o.letters[i]], x, nm.y, on ? C.w : C.g3, nm.size, 1);
  }
  say().letters.forEach((ln, i) => text(cx, ln, W / 2, 160 + i * 11, C.g2, 1, 1));
}
// The practice list: the room and the stages this slot's lead has cleared, by their own names, and Back.
function drawList(cx) {
  const l = SLOTS.list, rows = practiceRows();
  R(cx, 0, 0, W, H, C.k);
  text(cx, ROOM.row, W / 2, 20, C.w, 2, 1);
  text(cx, HEROES[LEADS[G.pick]].name, W / 2, 42, C.g2, 1, 1);
  [...rows, null].forEach((i, n) => {
    const y = l.y + n * l.gap, on = n === G.listAt;
    if (on) Frame(cx, l.x, y - 4, l.w, 21, C.w);
    text(cx, i === null ? SLOTS.back : PLACES[i].name, W / 2, y, on ? C.w : C.g3, 2, 1);
  });
  text(cx, say().rows, W / 2, 210, C.g2, 1, 1);
}

// ---- the records board -----------------------------------------------------------
// One lead's ten (BOARD in src/50-game.js): the place, the slot's initials, the bills
// in their green, the continues and the time. A line nobody holds says so in grey.
// Opened from the slot screen it has the ways to the other two leads; shown by the
// title it has the title's prompt, and no arrows, since the buttons are not its own.
function drawBoard(cx) {
  const a = BOARD.at, c = a.cols, id = LEADS[G.boardAt], name = HEROES[id].name, b = G.board, big = textW(name, 2) <= W - 64;
  R(cx, 0, 0, W, H, C.k);
  text(cx, BOARD.head, W / 2, a.head, C.w, 2, 1);
  if (!G.show) { arrowHead(cx, 20, a.arrows, -1, C.w); arrowHead(cx, W - 21, a.arrows, 1, C.w); }
  text(cx, name, W / 2, a.name + (big ? 0 : 3), C.y, big ? 2 : 1, 1);
  if (b === 'damaged') text(cx, SLOTS.bad, W / 2, a.y + 4 * a.gap, C.g3, 2, 1);
  else {
    text(cx, BOARD.cols[0], c[1], a.heads, C.g2);
    for (let i = 1; i < 4; i++) text(cx, BOARD.cols[i], c[i + 1], a.heads, C.g2, 1, 2);
    const lines = boardLines(b, id);
    for (let i = 0; i < BOARD.keep; i++) {
      const y = a.y + i * a.gap, o = lines[i];
      text(cx, String(i + 1), c[0], y, C.g2, 1, 2);
      if (!o) { text(cx, BOARD.open, c[1], y, C.g1); continue; }
      text(cx, o.initials, c[1], y, C.w);
      text(cx, '$' + o.fig[1], c[2], y, C.gr, 1, 2);
      text(cx, String(o.fig[0]), c[3], y, C.w, 1, 2);
      text(cx, mmss(o.fig[2]), c[4], y, C.w, 1, 2);
    }
  }
  if (G.show) titleStart(cx);
  else say().board.forEach((ln, i) => text(cx, ln, W / 2, a.foot + i * 11, C.g2, 1, 1));
}

function drawIntro(cx) {
  R(cx, 0, 0, W, H, C.k);
  const st = PLACES[G.stage];
  text(cx, G.practice || G.stage === PRACTICE ? ROOM.row : 'Stage ' + (G.stage + 1), W / 2, 82, C.g2, 1, 1);
  text(cx, st.name, W / 2, 98, C.w, textW(st.name, 2) > W - 16 ? 1 : 2, 1);
  R(cx, W / 2 - 40, 124, 80, 1, C.g1);
  // the small word at a door, where a slot keeps the run: whether it was written
  if (G.door !== null) text(cx, G.door ? RUN.kept : RUN.lost, W / 2, 134, C.g2, 1, 1);
}
// The run's money, where a slot banks it (RUN): the gross picked up, what the street sold, and what goes to the slot.
function moneyRows() { return [[RUN.gross, '$' + (G.bills + G.spent), C.y], [RUN.spent, '$' + G.spent, C.r], [RUN.home, '$' + G.bills, C.gr]]; }

function mmss(frames) {
  const s = Math.floor(frames / 60);
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

function drawEnd(cx) {
  R(cx, 0, 0, W, H, C.k);
  Frame(cx, 38, 22, 180, 180, C.g1);
  text(cx, 'HERO CORP', W / 2, 32, C.w, 2, 1);
  text(cx, 'Settlement', W / 2, 54, C.g3, 1, 1);
  R(cx, 50, 68, 156, 1, C.g1);
  // the last row is the other side's: whoever led, and however it went, the delivery was filed
  const rows = [['Lead', HEROES[G.lead].lines.join(' ')], ['Bills', '$' + G.bills, C.gr], ['Knockouts', String(G.kos)], ['Time', mmss(G.frames)], ['Continues', String(G.continues)], ['Delivery', 'Filed']];
  // where a slot banks the run, the bills are three lines: the gross, the expenses and the take-home
  const banked = !!G.slot && !G.practice;
  if (banked) rows.splice(1, 1, ...moneyRows());
  // a lead whose name takes a second line pushes the rows under it down; eight rows stand closer and come quicker than six,
  // and closer by one more under a name of two lines, so the last stands clear of the rule at the foot
  const wrap = textW(rows[0][1]) > 90 ? 7 : 0, gap = banked ? (wrap ? 12 : 13) : 17, beat = banked ? 10 : 12;
  rows.forEach(([k, v, col], i) => {
    if (G.endT < 20 + i * beat) return;
    const y = 76 + i * gap + (i ? wrap : 0);
    text(cx, k, 50, y, C.g2);
    if (textW(v) > 90) text(cx, v, 206, y + 9, col || C.w, 1, 2);
    else text(cx, v, 206, y, col || C.w, 1, 2);
  });
  R(cx, 50, 184, 156, 1, C.g1);
  // under the rule, where the clear placed among its lead's ten on the records board, once the rows are up
  if (G.placed && G.endT >= 20 + rows.length * beat) text(cx, nth(G.placed) + BOARD.placed, W / 2, 190, C.y, 1, 1);
  if (G.endT > 100 && blinkOn(G.t, 4)) text(cx, say().again, W / 2, 208, C.gr, 1, 1);
}

// The pause's two cards. The chosen row wears a white frame; Resume is the one blue thing.
const MENU_X = 44, MENU_W = W - 88;
function drawMenu(cx) {
  veil(cx);
  const rows = menuRows(), words = say(), [y0, gap] = menuAt();
  text(cx, G.menu === 'settings' ? 'Settings' : 'Paused', W / 2, 44, C.w, 2, 1);
  rows.forEach((row, i) => {
    const y = y0 + i * gap, on = i === G.at, col = row === 'Resume' ? C.b : on ? C.w : C.g3;
    if (on) { R(cx, MENU_X, y - 4, MENU_W, 21, C.k); Frame(cx, MENU_X, y - 4, MENU_W, 21, C.w); }
    const v = valueOf(row);
    if (v === null) text(cx, row, W / 2, y, col, 2, 1);
    // a sound's name is in the small face: the longest does not fit beside the row's own name in the large one
    else if (row === TEST_ROW) { text(cx, row, MENU_X + 8, y, col, 2); text(cx, v, MENU_X + MENU_W - 8, y + 3, col, 1, 2); }
    else { text(cx, row, MENU_X + 8, y, col, 2); text(cx, v, MENU_X + MENU_W - 8, y, col, 2, 2); }
  });
  // the small print stands on ink, so whatever is behind the veil does not run through it
  const small = (str, y, col) => { const tw = textW(str); R(cx, Math.floor((W - tw) / 2) - 3, y - 2, tw + 6, 11, C.k); text(cx, str, W / 2, y, col, 1, 1); };
  let y = y0 + rows.length * gap + 4;
  if (G.menu === 'settings' && words.layout) { small(words.layout, y, C.g3); y += 11; }
  small(words.menu, y, C.g2);
  // under Settings, where the settings are kept, or why they are not: only where somebody can say (G.kept)
  const kept = G.menu === 'settings' ? keptLine() : null;
  if (kept) small(kept, y + 11, C.g3);
}

function render(cx) {
  switch (G.mode) {
    case 'title': drawTitle(cx); break;
    case 'ready': drawReady(cx); break;
    case 'slots': drawSlots(cx); break;
    case 'name': drawName(cx); break;
    case 'list': drawList(cx); break;
    case 'board': drawBoard(cx); break;
    case 'intro': drawIntro(cx); break;
    case 'end': drawEnd(cx); break;
    case 'over':
      R(cx, 0, 0, W, H, C.k);
      text(cx, 'Game over', W / 2, 84, C.w, 2, 1);
      // where a slot banks the fall, its three lines; otherwise the bills in hand
      if (G.slot && !G.practice) moneyRows().forEach(([k, v, col], i) => { text(cx, k, 84, 106 + i * 11, C.g2); text(cx, v, 172, 106 + i * 11, col, 1, 2); });
      else text(cx, '$' + G.bills, W / 2, 112, C.gr, 1, 1);
      if (G.endT > 50 && blinkOn(G.t, 4)) text(cx, say().on, W / 2, 150, C.gr, 1, 1);
      break;
    default: {
      drawWorld(cx);
      // the title's own play has the title's words where a run has its status bar
      if (G.demo) drawDemo(cx); else drawHud(cx);
      // under the title's words, where they are up
      if (G.mode === 'clear' && G.clearT > 24) inked(cx, 'Stage clear', W / 2, G.demo ? 92 : 62, C.y, 2, 1);
      if (G.mode === 'continue') {
        veil(cx);
        text(cx, 'Continue?', W / 2, 60, C.w, 2, 1);
        text(cx, String(Math.max(0, Math.floor(G.count / 60))), W / 2, 90, C.r, 4, 1);
        if (blinkOn(G.t, 4)) text(cx, say().getUp, W / 2, 138, C.gr, 1, 1);
      }
      if (G.paused && !G.bare) drawMenu(cx);
    }
  }
}
