/**
 * The handheld build: the game as a LÖVE file, for a Linux handheld that runs
 * LÖVE 11 (the R36S and its kin).
 *
 *   node apps/game-brawler/handheld/build.mjs            write k-crew-through-jc.love
 *   node apps/game-brawler/handheld/build.mjs --check    fail if the committed file is out of date
 *   node apps/game-brawler/handheld/build.mjs --dir out  also leave the file's contents in a folder
 *
 * Nothing the handheld shows or plays is made twice. This script runs the web
 * game's own sources under node (../headless.mjs) and takes from them every
 * sprite, every stage, both faces of the lettering, every sound and tune, and the tables of
 * leads, dice, escorts and waves. Only the rules and the drawing of a frame
 * are carried again by hand, in the Lua beside this file; test/parity.sh
 * holds the rules to the web game's, step for step.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { load } from '../headless.mjs';
import { bakeSound } from '../sound-files.mjs';
import { contents, crc32, entry, readZip, writeZip } from '../../game-computer/zip.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
export const LOVE_FILE = path.join(here, 'k-crew-through-jc.love');
// Every entry carries the one date, so the same sources give the same file.
const STAMP = new Date(Date.UTC(2026, 11, 4, 12, 0, 0));

// ---- pictures ---------------------------------------------------------------
/** An RGBA picture as a PNG. */
export function png(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  const chunk = (type, data) => {
    const head = Buffer.alloc(8); head.writeUInt32BE(data.length, 0); head.write(type, 4, 'latin1');
    const tail = Buffer.alloc(4); tail.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
    return Buffer.concat([head, data, tail]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

/** The pixels a PNG from png() holds, so two files can be compared whatever zlib packed them. */
export function pngPixels(buf) {
  let at = 8, w = 0, h = 0;
  const parts = [];
  while (at < buf.length) {
    const n = buf.readUInt32BE(at), type = buf.toString('latin1', at + 4, at + 8);
    if (type === 'IHDR') { w = buf.readUInt32BE(at + 8); h = buf.readUInt32BE(at + 12); }
    if (type === 'IDAT') parts.push(buf.subarray(at + 8, at + 8 + n));
    at += 12 + n;
  }
  return { w, h, raw: zlib.inflateSync(Buffer.concat(parts)) };
}

function boundsOf(cv) {
  let x0 = cv.width, y0 = cv.height, x1 = -1, y1 = -1;
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) {
    if (cv.data[(y * cv.width + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) return { x: 0, y: 0, w: 1, h: 1 };
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** Every sprite the game can ask for, by the key the Lua asks with. */
function spriteList(g) {
  const list = [];
  const poses = Object.keys(g.POSES).concat('lie');
  for (const skin of ['ndg', 'sug', 'keith']) for (const pose of poses) list.push([`${skin}|${pose}|0`, g.sprite(skin, pose, 0)]);
  // Stitch-Up Girl with her head somewhere else (1) and with all of it back but the bow (2), then the head and the bow on their own
  for (const pose of Object.keys(g.POSES)) for (const v of [1, 2]) list.push([`sug|${pose}|${v}`, g.sprite('sug', pose, v)]);
  for (const part of g.HEAD_PARTS) list.push([`head|${part}`, g.headArt(part)]);
  for (const pose of ['hover0', 'hover1', 'point']) for (const v of [0, 1]) list.push([`kevin|${pose}|${v}`, g.sprite('kevin', pose, v)]);
  // a die shows the hits it has left, so each of its frames is drawn for every count
  const dice = ['idle0', 'idle1', 'walk0', 'walk1', 'walk2', 'walk3', 'wind', 'jab1', 'hook', 'hurt', 'crouch', 'lie'];
  for (const skin of Object.keys(g.FOES)) for (const pose of dice) for (let v = 0; v <= 6; v++) list.push([`${skin}|${pose}|${v}`, g.sprite(skin, pose, v)]);
  // the die with a chipped corner: the Tosser's frames in its own skin, for every count it can show
  for (const pose of dice) for (let v = 0; v <= g.CHIP.pips; v++) list.push([`chipped|${pose}|${v}`, g.sprite('chipped', pose, v)]);
  for (const name of Object.keys(g.PROPS)) list.push([`prop|${name}`, g.prop(name)]);
  // what breaks has a second drawing, for the one hit it has left
  for (const name of g.BREAKS) list.push([`prop|${name}${g.CRACKED}`, g.prop(name + g.CRACKED)]);
  // and so has the machine, for once its one thing is sold
  list.push([`prop|machine${g.SOLD}`, g.prop('machine' + g.SOLD)]);
  for (const kind of Object.keys(g.BOSSES)) for (const pose of g.bossPoses(kind)) list.push([`boss|${kind}|${pose}`, g.bossSprite(kind, pose)]);
  // the paint: every stain the gore setting can leave, by its shape and its size
  for (const [kind, len] of g.stainKinds()) list.push([`stain|${kind}|${len}`, g.stainArt(kind, len)]);
  // the round of 4-5-6: a face for each of its three
  for (const n of g.ROUND.faces) list.push([`face|${n}`, g.faceArt(n)]);
  // the bus's passengers: each of the three, in each of their held drawings
  for (let who = 0; who < g.RIDERS.seats.length; who++) for (const look of g.RIDER_LOOKS) list.push([`rider|${who}|${look}`, g.riderArt(who, look)]);
  // the poster over the poster: the top sheet in each of its states
  for (let n = 0; n <= g.POSTER.down; n++) list.push([`sheet|${n}`, g.sheetArt(n)]);
  // the idles: the leads' held drawings, the pot and the three dice of the tag team's game
  for (const name of g.IDLE_ART) list.push([`idle|${name}`, g.idleArt(name)]);
  // Boots: every frame of the black cat at ready
  for (const name of g.BOOTS_ART) list.push([`boots|${name}`, g.bootsArt(name)]);
  // the service lift: its cab, and its frame with the doors open, halfway and shut
  for (const name of g.LIFT_ART) list.push([`lift|${name}`, g.liftArt(name)]);
  // the practice room's cart: once for every place its wheels can stand at
  for (let n = 0; n < g.CART_TURNS; n++) list.push([`cart|${n}`, g.cartArt(n)]);
  // the crate with a die under it, up on its feet: the two places of a step
  for (const n of [0, 1]) list.push([`crate|${n}`, g.crateArt(n)]);
  // the scrap of paper the wind takes across the bridge: flat, and on its edge
  for (const n of [0, 1]) list.push([`scrap|${n}`, g.scrapArt(n)]);
  return list;
}

/** One sheet of every sprite, cut to its own edges, and the same sheet in white for the frame a hit lands. */
function atlas(g) {
  const WIDE = 1024;
  const cells = spriteList(g).map(([key, s]) => ({ key, s, b: boundsOf(s.cv) }));
  const glyphs = Object.keys(g.GLYPH_PX);
  const order = cells.slice().sort((a, b) => b.b.h - a.b.h || (a.key < b.key ? -1 : 1));
  let x = 1, y = 1, rowH = 0;
  for (const c of order) {
    if (x + c.b.w + 1 > WIDE) { x = 1; y += rowH + 1; rowH = 0; }
    c.at = [x, y]; x += c.b.w + 1; rowH = Math.max(rowH, c.b.h);
  }
  y += rowH + 1; x = 1;
  const glyphAt = {};
  for (const ch of glyphs) {
    if (x + 6 > WIDE) { x = 1; y += 10; }
    glyphAt[ch] = [x, y]; x += 6;
  }
  // NDG Pixel, one cell a character, at one screen pixel to one of its own
  y += 10; x = 1;
  const big = {};
  let bigH = 0;
  for (const [ch, d] of Object.entries(g.NDG_PIXEL)) {
    const w = d.rows.reduce((n, r) => Math.max(n, r.length), 0), h = d.rows.length;
    if (x + w + 1 > WIDE) { x = 1; y += bigH + 1; bigH = 0; }
    big[ch] = { x, y, w, h, adv: d.adv, lsb: d.lsb, top: -h - d.shift, rows: d.rows };
    x += w + 1; bigH = Math.max(bigH, h);
  }
  const tall = y + bigH + 1;
  const main = new Uint8ClampedArray(WIDE * tall * 4), hit = new Uint8ClampedArray(WIDE * tall * 4);
  const sprites = {};
  for (const c of cells) {
    const { s, b, at } = c;
    for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) {
      const o = ((b.y + j) * s.cv.width + b.x + i) * 4, d = ((at[1] + j) * WIDE + at[0] + i) * 4;
      for (let k = 0; k < 4; k++) { main[d + k] = s.cv.data[o + k]; hit[d + k] = s.hit.data[o + k]; }
    }
    sprites[c.key] = { x: at[0], y: at[1], w: b.w, h: b.h, ax: s.ax - b.x, ay: s.ay - b.y };
  }
  for (const ch of glyphs) for (const [i, j] of g.GLYPH_PX[ch]) {
    const d = ((glyphAt[ch][1] + j) * WIDE + glyphAt[ch][0] + i) * 4;
    main[d] = main[d + 1] = main[d + 2] = main[d + 3] = 255;
  }
  for (const c of Object.values(big)) {
    c.rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') { const d = ((c.y + j) * WIDE + c.x + i) * 4; main[d] = main[d + 1] = main[d + 2] = main[d + 3] = 255; } });
    delete c.rows;
  }
  return { w: WIDE, h: tall, main, hit, sprites, glyphAt, big };
}

const canvasPng = (cv) => png(cv.width, cv.height, cv.data);

// ---- the tables, as Lua -----------------------------------------------------
function lua(v, pad = '') {
  if (v === null || v === undefined) return 'nil';
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (typeof v === 'string') return JSON.stringify(v);
  const inner = pad + '  ';
  if (Array.isArray(v)) return v.length ? `{ ${v.map((x) => lua(x, inner)).join(', ')} }` : '{}';
  const rows = Object.entries(v).filter(([, x]) => typeof x !== 'function' && x !== undefined && x !== null)
    .map(([k, x]) => `${inner}${/^[A-Za-z_]\w*$/.test(k) ? k : `[${JSON.stringify(k)}]`} = ${lua(x, inner)},`);
  return `{\n${rows.join('\n')}\n${pad}}`;
}
const rgb = (hex) => [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) / 255 * 10000) / 10000);

/** Every file of the build, by its name inside the .love. */
export function files() {
  const out = [];
  const g = load();
  const a = atlas(g);
  out.push(['art/atlas.png', png(a.w, a.h, a.main)], ['art/atlas-hit.png', png(a.w, a.h, a.hit)]);
  // every place a lead can stand in: the run's stages, then the practice room, whose picture is `art/room.png`
  const places = g.PLACES.map((st, i) => {
    const art = g.stageArt(i), file = i === g.PRACTICE ? 'room' : `stage${i + 1}`;
    out.push([`art/${file}.png`, canvasPng(art.near)]);
    if (art.far) out.push([`art/${file}-far.png`, canvasPng(art.far)]);
    return {
      name: st.name, len: st.len, music: st.music, downstairs: !!st.downstairs, far: !!art.far, farRate: st.farRate || 0, farY: st.farY || 0,
      props: st.props.map(([kind, x, y, drop]) => ({ kind, x, y, drop })),
      waves: st.waves.map((w) => ({ lock: w.lock, foes: w.foes, boss: w.boss, round: w.round })),
      // the stretch the wind crosses, where the stage has one
      wind: st.wind,
      // the room's own: its word, and who comes in and when
      row: st.row, dice: st.dice, first: st.first, gap: st.gap, beat: st.beat,
    };
  });
  const stages = places.slice(0, g.STAGES.length);
  out.push(['art/title-sky.png', canvasPng(g.skyline(29, 120, false))]);
  const [veilCv, veilCx] = g.newCanvas(g.W, g.H);
  g.veil(veilCx);
  out.push(['art/veil.png', canvasPng(veilCv)]);

  const snd = bakeSound();
  out.push(...snd.files);

  const C = Object.fromEntries(Object.entries(g.C).map(([k, hex]) => [k, rgb(hex)]));
  C.floor = rgb(g.FLOOR_C);
  const baked = {
    W: g.W, H: g.H, HUD_H: g.HUD_H, WALL_Y: g.WALL_Y, FLOOR_TOP: g.FLOOR_TOP, FLOOR_BOT: g.FLOOR_BOT,
    GRAV: g.GRAV, LADDER: g.LADDER, CHAMBERS: g.CHAMBERS, DASH: g.DASH, PUNCHED: g.PUNCHED, BOWL: g.BOWL, HEAD: g.HEAD, DRUM: g.DRUM, BELOW: g.BELOW, PAINT: g.PAINT, TALK: g.TALK, SAID: g.SAID, ROUND: g.ROUND, READY: g.READY, IDLE: g.IDLE, BOOTS: g.BOOTS, ADV: g.ADV,
    C, HEROES: g.HEROES, LEADS: g.LEADS, FOES: g.FOES, BOSSES: g.BOSSES, MEETS: g.MEETS, WORDS: g.WORDS, STAGES: stages, PLATES: g.PLATES, CRACKED: g.CRACKED, SOLD: g.SOLD, MACHINE: g.MACHINE, LIFT: g.LIFT, LIFT_BOX: g.LIFT_BOX, ROOM: places[g.PRACTICE], CART: g.CART, CART_TURNS: g.CART_TURNS, CHIP: g.CHIP, TAKER: g.TAKER, CRATE: g.CRATE, WIND: g.WIND, BUS: g.BUS, RIDERS: g.RIDERS, POSTER: g.POSTER,
    RATES: g.RATES, RATE_NAMES: g.RATE_NAMES, LAYOUTS: g.LAYOUTS, DEMO: g.DEMO, TEST_ROW: g.TEST_ROW, SLOTS: g.SLOTS, RUN: g.RUN, BOARD: g.BOARD, RULES: g.RULES,
    // where each of Stitch-Up Girl's frames puts the middle of her head, for the stitch that goes to it
    HEADS: Object.fromEntries(Object.keys(g.POSES).map((pose) => [pose, g.headAt(pose)])),
    sprites: a.sprites, glyphs: a.glyphAt, big: a.big, BIG: [1, 2, 3, 4, 5].map((size) => g.BIG[size] || 0), sounds: snd.names, songs: snd.songs,
  };
  out.push(['baked.lua', Buffer.from(`-- Written by handheld/build.mjs from the web game's sources. Do not edit: change the source and build again.\nreturn ${lua(baked)}\n`)]);

  for (const f of fs.readdirSync(here).filter((f) => f.endsWith('.lua')).sort()) out.push([f, fs.readFileSync(path.join(here, f))]);
  return out.sort((x, y) => (x[0] < y[0] ? -1 : 1));
}

/** The .love: a zip with main.lua at its root. */
export function loveFile(list = files()) {
  return writeZip(list.map(([name, data]) => entry(name, data)), STAMP);
}

/** What differs between a built list of files and a .love on disk, as a list of names; empty when they agree. */
export function drift(list, buf) {
  const have = new Map(readZip(buf).map((e) => [e.name, contents(e)]));
  const bad = [];
  for (const [name, data] of list) {
    const other = have.get(name);
    have.delete(name);
    if (!other) { bad.push(`${name} is missing`); continue; }
    if (name.endsWith('.png')) {
      const p = pngPixels(data), q = pngPixels(other);
      if (p.w !== q.w || p.h !== q.h || !p.raw.equals(q.raw)) bad.push(`${name} differs`);
    } else if (!data.equals(other)) bad.push(`${name} differs`);
  }
  for (const name of have.keys()) bad.push(`${name} is not built any more`);
  return bad;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const list = files();
  if (process.argv.includes('--check')) {
    const bad = fs.existsSync(LOVE_FILE) ? drift(list, fs.readFileSync(LOVE_FILE)) : ['the .love is not there'];
    if (bad.length) { console.error(`k-crew-through-jc.love is out of date (${bad.slice(0, 6).join(', ')}): run node apps/game-brawler/handheld/build.mjs`); process.exit(1); }
    console.log('the .love is its sources');
  } else {
    const dirAt = process.argv.indexOf('--dir');
    if (dirAt > 0) {
      const dir = path.resolve(process.argv[dirAt + 1]);
      for (const [name, data] of list) { fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true }); fs.writeFileSync(path.join(dir, name), data); }
      console.log('left', list.length, 'files in', dir);
    }
    const buf = loveFile(list);
    fs.writeFileSync(LOVE_FILE, buf);
    console.log('built k-crew-through-jc.love', (buf.length / 1024).toFixed(0) + ' KB,', list.length, 'files');
  }
}
