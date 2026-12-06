/**
 * GameSettingsContext - Global game settings for NEVER DIE GUY
 *
 * Provides game settings to all components.
 * Persists settings to localStorage, each only once it has been set.
 *
 * Animations take their first value from the system's
 * `prefers-reduced-motion` (off when it asks for less motion) and follow it
 * until the switch is flipped; the stored choice wins from then on.
 *
 * NEVER DIE GUY
 */

import { createContext, useContext, useState, useCallback, useMemo, type ReactNode } from 'react';
import { useMediaQuery } from '@mui/material';
import { REDUCED_MOTION_QUERY } from '../utils/motion';

// Storage keys
const ANIMATIONS_ENABLED_KEY = 'ndg-animations-enabled';
const MASTER_VOLUME_KEY = 'ndg-master-volume';

// Default values (animations default from the system, see above)
const DEFAULT_MASTER_VOLUME = 0.15; // Chess.com-style subtle volume

/** Storage can throw (cookies blocked, some private modes); a setting then lasts the visit. */
function readSetting(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSetting(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage blocked: the choice lasts the visit.
  }
}

interface GameSettingsContextValue {
  // Animations enabled
  animationsEnabled: boolean;
  setAnimationsEnabled: (enabled: boolean) => void;

  // Master volume (0 to 1)
  masterVolume: number;
  setMasterVolume: (volume: number) => void;
}

const GameSettingsContext = createContext<GameSettingsContextValue | null>(null);

export function GameSettingsProvider({ children }: { children: ReactNode }) {
  // Animations: the stored choice, else the system's setting.
  const [animationsChoice, setAnimationsEnabledState] = useState<boolean | null>(() => {
    const stored = readSetting(ANIMATIONS_ENABLED_KEY);
    return stored === null ? null : stored !== 'false';
  });
  const systemReducesMotion = useMediaQuery(REDUCED_MOTION_QUERY, { noSsr: true });
  const animationsEnabled = animationsChoice ?? !systemReducesMotion;

  // Master volume state (0 to 1)
  const [masterVolume, setMasterVolumeState] = useState(() => {
    const stored = readSetting(MASTER_VOLUME_KEY);
    if (stored) {
      const parsed = parseFloat(stored);
      if (!isNaN(parsed) && parsed >= 0 && parsed <= 1) {
        return parsed;
      }
    }
    return DEFAULT_MASTER_VOLUME;
  });

  // Setters with localStorage persistence
  const setAnimationsEnabled = useCallback((enabled: boolean) => {
    setAnimationsEnabledState(enabled);
    writeSetting(ANIMATIONS_ENABLED_KEY, String(enabled));
  }, []);

  const setMasterVolume = useCallback((volume: number) => {
    const clampedVolume = Math.max(0, Math.min(1, volume));
    setMasterVolumeState(clampedVolume);
    writeSetting(MASTER_VOLUME_KEY, String(clampedVolume));
  }, []);

  // Memoize so the context value keeps a stable identity across provider
  // re-renders that don't change a setting (all setters are useCallback-stable),
  // avoiding a re-render of every useGameSettings() consumer.
  const value = useMemo<GameSettingsContextValue>(
    () => ({ animationsEnabled, setAnimationsEnabled, masterVolume, setMasterVolume }),
    [animationsEnabled, setAnimationsEnabled, masterVolume, setMasterVolume],
  );

  return (
    <GameSettingsContext.Provider value={value}>
      {children}
    </GameSettingsContext.Provider>
  );
}

export function useGameSettings(): GameSettingsContextValue {
  const context = useContext(GameSettingsContext);
  if (!context) {
    throw new Error('useGameSettings must be used within a GameSettingsProvider');
  }
  return context;
}
