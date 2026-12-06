/**
 * SoundContext - Global sound system for NEVER DIE GUY
 *
 * Provides sound functions to all components.
 * Synthesizes effects with Web Audio.
 * Persists enabled state to localStorage.
 *
 * NEVER DIE GUY
 */

import { createContext, useContext, useState, useCallback, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useGameSettings } from './GameSettingsContext';
import { ENVELOPE, NOISE_HIGHPASS_HZ, SOUND_CUES, type CueName } from './sound-cues';

interface SoundContextValue {
  playDiceRoll: () => void;
  playUIClick: () => void;
  playVictory: () => void;
  playDefeat: () => void;
  playBank: () => void;
  playBust: () => void;
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
}

const SoundContext = createContext<SoundContextValue | null>(null);

const STORAGE_KEY = 'ndg-sound-enabled';

export function SoundProvider({ children }: { children: ReactNode }) {
  const { masterVolume } = useGameSettings();

  const [soundEnabled, setSoundEnabledState] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'true'; // Silent until the player opts in
    } catch {
      return false; // Storage blocked: silent, and the toggle still works for the visit
    }
  });

  // The play functions read the switch and the volume from here, so their
  // identities never change: an effect that plays a sound once (the count's
  // fanfare) does not fire again when the player flips Sound or the volume.
  const settingsRef = useRef({ soundEnabled, masterVolume });
  settingsRef.current = { soundEnabled, masterVolume };

  const audioContextRef = useRef<AudioContext | null>(null);
  const noiseRef = useRef<AudioBuffer | null>(null);

  // Persist sound enabled state
  const setSoundEnabled = useCallback((enabled: boolean) => {
    settingsRef.current = { ...settingsRef.current, soundEnabled: enabled };
    setSoundEnabledState(enabled);
    try {
      localStorage.setItem(STORAGE_KEY, String(enabled));
    } catch {
      // Storage blocked: the choice lasts the visit.
    }
  }, []);

  // The context, made in the gesture that plays the first sound and kept.
  // Null where Web Audio is absent or its constructor throws (Safari's cap on
  // live contexts, a browser with it switched off): every sound then gives up
  // quietly, and nothing reaches a timer that could throw there. It is
  // resumed whenever it is not running: iOS reports `interrupted` after a
  // call or a backgrounded tab, not only `suspended` before the first
  // gesture (L8 and S10 in the October 10 reviews, October 17, 2026).
  const getAudioContext = useCallback((): AudioContext | null => {
    try {
      if (!audioContextRef.current) {
        const Context = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Context) return null;
        audioContextRef.current = new Context();
      }
      const ctx = audioContextRef.current;
      if (ctx.state !== 'running') Promise.resolve(ctx.resume()).catch(() => undefined);
      return ctx;
    } catch {
      return null;
    }
  }, []);

  // Create oscillator with envelope. The play functions reach this from
  // timers, so it never throws: a context closed or refused since the sound
  // started is silence, not an uncaught error.
  const playTone = useCallback((ctx: AudioContext, frequency: number, duration: number, type: OscillatorType = 'sine', volume = 1) => {
    const { soundEnabled, masterVolume } = settingsRef.current;
    if (!soundEnabled) return;

    try {
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.type = type;
      oscillator.frequency.value = frequency;
      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      const now = ctx.currentTime;
      const adjustedVolume = volume * masterVolume;

      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(adjustedVolume, now + ENVELOPE.attack);
      gainNode.gain.exponentialRampToValueAtTime(ENVELOPE.floor, now + duration);

      oscillator.start(now);
      oscillator.stop(now + duration);
    } catch {
      // Web Audio refused the node: quiet.
    }
  }, []);

  // Play noise burst
  // One second of white noise, made once and played in slices.
  const playNoise = useCallback((ctx: AudioContext, duration: number, volume = 1) => {
    const { soundEnabled, masterVolume } = settingsRef.current;
    if (!soundEnabled) return;

    try {
      if (!noiseRef.current || noiseRef.current.sampleRate !== ctx.sampleRate) {
        const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        noiseRef.current = buffer;
      }
      const buffer = noiseRef.current;

      const source = ctx.createBufferSource();
      const gainNode = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      source.buffer = buffer;
      filter.type = 'highpass';
      filter.frequency.value = NOISE_HIGHPASS_HZ;

      source.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(ctx.destination);

      const now = ctx.currentTime;
      const adjustedVolume = volume * masterVolume;
      gainNode.gain.setValueAtTime(adjustedVolume, now);
      gainNode.gain.exponentialRampToValueAtTime(ENVELOPE.floor, now + duration);

      source.start(now, 0, duration);
    } catch {
      // Web Audio refused the node: quiet.
    }
  }, []);

  // A cue (`sound-cues.ts`) is its voices and when each starts. The sound
  // takes the context at its top, in the gesture or effect that plays it, and
  // hands it to the voices its timers play: the timers never make one, and a
  // context that cannot be made ends the sound here. Voices that start
  // together share a timer, and the ones at the cue's start play at once.
  const play = useCallback((name: CueName) => {
    if (!settingsRef.current.soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const voices = SOUND_CUES[name](Math.random);
    for (const at of new Set(voices.map((voice) => voice.at))) {
      const sound = () => {
        for (const voice of voices) {
          if (voice.at !== at) continue;
          if (voice.kind === 'tone') playTone(ctx, voice.frequency, voice.duration, voice.wave, voice.volume);
          else playNoise(ctx, voice.duration, voice.volume);
        }
      };
      if (at > 0) setTimeout(sound, at * 1000);
      else sound();
    }
  }, [getAudioContext, playTone, playNoise]);

  const playDiceRoll = useCallback(() => play('diceRoll'), [play]);
  const playUIClick = useCallback(() => play('uiClick'), [play]);
  const playVictory = useCallback(() => play('victory'), [play]);
  const playDefeat = useCallback(() => play('defeat'), [play]);
  // Synth, so the standalone build never fetches audio.
  const playBank = useCallback(() => play('bank'), [play]);
  const playBust = useCallback(() => play('bust'), [play]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  const value = useMemo(
    () => ({ playDiceRoll, playUIClick, playVictory, playDefeat, playBank, playBust, soundEnabled, setSoundEnabled }),
    [playDiceRoll, playUIClick, playVictory, playDefeat, playBank, playBust, soundEnabled, setSoundEnabled],
  );

  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>;
}

export function useSoundContext(): SoundContextValue {
  const context = useContext(SoundContext);
  if (!context) {
    throw new Error('useSoundContext must be used within a SoundProvider');
  }
  return context;
}
