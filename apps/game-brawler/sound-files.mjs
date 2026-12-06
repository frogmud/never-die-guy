/**
 * The game's sounds and tunes as files: every voice the page would start in a
 * browser, recorded under node (headless.mjs) and mixed to samples here.
 *
 * Two builds read this module: this game's handheld file, and the dice
 * game's, which plays some of the same sounds and all three tunes. So a
 * sound is written once, in src/45-sfx.js, and rendered one way.
 *
 *   bakeSound()                       every sound and every tune
 *   bakeSound({ sounds, songs })      only the ones named, each the same bytes as in the whole set
 */
import { load } from './headless.mjs';

export const RATE = 22050;
// The page's own level is 0.55. A handheld's speaker is small, so its files are cut louder, with room left for a slam over a tune.
export const LEVEL = 0.55 * 1.6;

/** Seeded noise, so a hiss is the same file on every machine. */
function hiss(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2147483648 - 1;
  };
}
const blep = (t, dt) => {
  if (t < dt) { t /= dt; return t + t - t * t - 1; }
  if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; }
  return 0;
};

/**
 * The voices the game asked for, mixed to samples. Each is what the page's
 * tone() or noise() builds in a browser: a wave whose pitch slides from f0 to
 * f1 and whose loudness dies away over `dur`, or filtered noise that does the
 * same. With `loop`, a note that rings past the end comes round to the start.
 */
export function mix(voices, seconds, loop) {
  const n = Math.round(seconds * RATE), out = new Float64Array(n);
  voices.forEach((v, index) => {
    const start = Math.round(v.at * RATE), len = Math.ceil((v.dur + 0.02) * RATE);
    const rnd = hiss(977 + index * 131);
    let ph = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0, b0 = 0, b1 = 0, b2 = 0, a1 = 0, a2 = 0;
    if (v.kind === 'noise') {
      // The browser's own low and high pass, at its default resonance.
      const w = 2 * Math.PI * Math.min(v.cut, RATE * 0.45) / RATE, alpha = Math.sin(w) / (2 * Math.pow(10, 1 / 20)), cs = Math.cos(w);
      const a0 = 1 + alpha;
      if (v.filter === 'highpass') { b0 = (1 + cs) / 2 / a0; b1 = -(1 + cs) / a0; b2 = b0; } else { b0 = (1 - cs) / 2 / a0; b1 = (1 - cs) / a0; b2 = b0; }
      a1 = -2 * cs / a0; a2 = (1 - alpha) / a0;
    }
    for (let i = 0; i < len; i++) {
      const k = Math.min(1, i / RATE / v.dur);
      const amp = v.vol * Math.pow(0.0008 / v.vol, k);
      let s;
      if (v.kind === 'noise') {
        const x = rnd();
        s = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
        x2 = x1; x1 = x; y2 = y1; y1 = s;
      } else {
        const f = v.f0 === v.f1 ? v.f0 : v.f0 * Math.pow(Math.max(20, v.f1) / v.f0, k), dt = f / RATE;
        if (v.kind === 'square') s = (ph < 0.5 ? 1 : -1) + blep(ph, dt) - blep((ph + 0.5) % 1, dt);
        else if (v.kind === 'sawtooth') s = 2 * ph - 1 - blep(ph, dt);
        else if (v.kind === 'triangle') s = ph < 0.25 ? 4 * ph : ph < 0.75 ? 2 - 4 * ph : 4 * ph - 4;
        else s = Math.sin(2 * Math.PI * ph);
        ph += dt; if (ph >= 1) ph -= 1;
      }
      let at = start + i;
      if (at >= n) { if (!loop) break; at %= n; }
      out[at] += s * amp * LEVEL;
    }
  });
  return out;
}

/** Samples as a 16 bit mono WAV. */
export function wav(samples) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write('RIFF', 0, 'latin1'); buf.writeUInt32LE(36 + samples.length * 2, 4); buf.write('WAVEfmt ', 8, 'latin1');
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(RATE, 24);
  buf.writeUInt32LE(RATE * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36, 'latin1'); buf.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), 44 + i * 2);
  return buf;
}

/**
 * The sounds as `snd/<name>.wav` and the tunes as `snd/song-<name>.wav`, each
 * tune one whole loop. With `sounds` or `songs`, only those, in the game's own
 * order; a name the game does not have stops the build.
 */
export function bakeSound({ sounds = null, songs = null } = {}) {
  const files = [];
  const g = load({ sound: true });
  const voices = g.rec.voices;
  g.Sfx.wake();
  const clock = g.rec.context; // the context the game made: this build turns its clock by hand
  for (const name of sounds || []) if (!g.Sfx.names.includes(name)) throw new Error(`the game has no sound named "${name}"`);
  for (const name of songs || []) if (!g.Sfx.songs[name]) throw new Error(`the game has no tune named "${name}"`);
  const names = g.Sfx.names.filter((name) => !sounds || sounds.includes(name));
  const tunes = Object.keys(g.Sfx.songs).filter((name) => !songs || songs.includes(name));
  for (const name of names) {
    voices.length = 0; clock.currentTime = 0;
    g.Sfx.play(name);
    const seconds = Math.max(...voices.map((v) => v.at + v.dur + 0.02));
    files.push([`snd/${name}.wav`, wav(mix(voices, seconds, false))]);
  }
  for (const name of tunes) {
    const song = g.Sfx.songs[name];
    const seconds = song.rows.length * 16 * (60 / song.bpm / 4);
    g.Sfx.music(null); voices.length = 0; clock.currentTime = 0;
    g.Sfx.music(name);
    // the game schedules a fifth of a second ahead, forty times a second
    while (clock.currentTime < seconds + 1) { for (const tick of g.ticks) tick(); clock.currentTime += 0.04; }
    const once = voices.filter((v) => v.at < seconds - 1e-6);
    files.push([`snd/song-${name}.wav`, wav(mix(once, seconds, true))]);
  }
  g.Sfx.music(null);
  return { files, names, songs: tunes };
}
