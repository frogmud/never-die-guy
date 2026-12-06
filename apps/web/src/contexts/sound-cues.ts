/**
 * The game's sounds, as data: each cue is the voices it plays and when.
 *
 * `SoundContext` plays them with Web Audio as the game goes. A build with no
 * Web Audio can render each to a file from the same lines, so a cue is
 * written down in one place. A tone
 * is an oscillator under the envelope below; a noise is a slice of white
 * noise through a high-pass filter, falling from its volume. Times are in
 * seconds, and `random` is the page's `Math.random` or a seeded stream.
 *
 * NEVER DIE GUY
 */

export type Wave = 'sine' | 'square' | 'sawtooth';

export interface Tone {
  kind: 'tone';
  /** When it starts, from the cue's start. */
  at: number;
  frequency: number;
  duration: number;
  wave: Wave;
  /** Its peak, before the master volume. */
  volume: number;
}

export interface Noise {
  kind: 'noise';
  at: number;
  duration: number;
  volume: number;
}

export type Voice = Tone | Noise;

/** A tone rises to its volume over `attack` and falls to `floor` by its end; a noise starts at its volume and falls to `floor`. */
export const ENVELOPE = { attack: 0.01, floor: 0.01 } as const;
/** The noise's high-pass filter. */
export const NOISE_HIGHPASS_HZ = 1000;

export type CueName = 'diceRoll' | 'uiClick' | 'victory' | 'defeat' | 'bank' | 'bust';

/** Notes one after another, each `duration` long with `gap` before the next. */
const notes = (frequencies: readonly number[], duration: number, gap: number, wave: Wave, volume: number): Tone[] =>
  frequencies.map((frequency, i) => ({ kind: 'tone', at: i * (duration + gap), frequency, duration, wave, volume }));

export const SOUND_CUES: Record<CueName, (random: () => number) => Voice[]> = {
  // Five clicks, each a little late and a little off its pitch, with a tick of noise.
  diceRoll: (random) => {
    const clicks = 5, duration = 0.05, baseFreq = 800, variance = 200;
    return Array.from({ length: clicks }, (_, i): Voice[] => {
      const at = (i * 50 + random() * 30) / 1000;
      return [
        { kind: 'tone', at, frequency: baseFreq + (random() - 0.5) * variance, duration, wave: 'square', volume: 0.3 },
        { kind: 'noise', at, duration: duration * 0.5, volume: 0.2 },
      ];
    }).flat();
  },
  uiClick: () => [{ kind: 'tone', at: 0, frequency: 600, duration: 0.05, wave: 'square', volume: 0.2 }],
  victory: () => notes([523, 659, 784, 1047], 0.15, 0.1, 'square', 0.4),
  defeat: () => notes([294, 262, 233, 196], 0.2, 0.15, 'sawtooth', 0.3),
  // Bank: two notes up.
  bank: () => notes([523, 784], 0.09, 0.03, 'square', 0.35),
  // Bust: one low buzz.
  bust: () => {
    const duration = 0.28;
    return [
      { kind: 'tone', at: 0, frequency: 110, duration, wave: 'sawtooth', volume: 0.35 },
      { kind: 'noise', at: 0, duration: duration * 0.4, volume: 0.15 },
    ];
  },
};
