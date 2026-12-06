/**
 * Settings Context
 *
 * The site's own preferences: the analytics choice, the text size and the
 * motion switch. Persisted to localStorage under `ndg_settings`, which the
 * pre-paint script in index.html also reads, so the classes land before the
 * first frame.
 *
 * Reduced motion takes its first value from the system's
 * `prefers-reduced-motion` and follows it until the person flips the switch;
 * only that choice is stored, so a default never hardens into one
 * (utils/motion.ts has the rule).
 *
 * Usage:
 *   import { useSettings } from '../contexts/SettingsContext';
 *   const { textSize, setTextSize } = useSettings();
 */

import { createContext, useContext, useState, useCallback, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useMediaQuery } from '@mui/material';
import { REDUCED_MOTION_QUERY, motionField, storedReducedMotion } from '../utils/motion';
import { applyTextSize, storedTextSize, syncedTextSize, textSizeFields, type TextSize } from '../utils/text-size';

// Settings state shape
interface Settings {
  // Privacy
  analyticsEnabled: boolean;

  // Accessibility
  /** One of three presets; an earlier build's record reads as the size it drew (utils/text-size.ts). */
  textSize: TextSize;
  /** The person's own choice; null follows the system. */
  reducedMotion: boolean | null;
}

// Default settings
const DEFAULT_SETTINGS: Settings = {
  analyticsEnabled: true,
  textSize: 'default',
  reducedMotion: null,
};

// Storage key
const STORAGE_KEY = 'ndg_settings';

interface SettingsContextType extends Omit<Settings, 'reducedMotion'> {
  /** The choice if there is one, else the system's setting. */
  reducedMotion: boolean;
  setAnalyticsEnabled: (enabled: boolean) => void;
  setTextSize: (size: TextSize) => void;
  setReducedMotion: (enabled: boolean) => void;
}

const SettingsContext = createContext<SettingsContextType | null>(null);

interface SettingsProviderProps {
  children: ReactNode;
}

const flag = (value: unknown, fallback: boolean) => (typeof value === 'boolean' ? value : fallback);

// Load settings from localStorage. Only the known switches are read, so a
// field an older build stored does not ride along into the next save.
// `current` is this tab's size when the read follows another tab's write.
function loadSettings(current?: TextSize): Settings {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return {
        analyticsEnabled: flag(parsed?.analyticsEnabled, DEFAULT_SETTINGS.analyticsEnabled),
        textSize: current ? syncedTextSize(parsed, current) : storedTextSize(parsed),
        reducedMotion: storedReducedMotion(parsed),
      };
    }
  } catch {
    // Invalid JSON or storage blocked, use defaults
  }
  return DEFAULT_SETTINGS;
}

// Save settings to localStorage. Motion only once it has been chosen.
function saveSettings({ reducedMotion, textSize, ...rest }: Settings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...rest, ...textSizeFields(textSize), ...motionField(reducedMotion) }));
  } catch {
    // localStorage unavailable or full
  }
}

export function SettingsProvider({ children }: SettingsProviderProps) {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const systemReducesMotion = useMediaQuery(REDUCED_MOTION_QUERY, { noSsr: true });
  const reducedMotion = settings.reducedMotion ?? systemReducesMotion;

  // Persist settings on change, but never what another tab just wrote. A
  // tab on an older build writes the settings back without `textScale`; saving
  // them again from here would put it back, that tab would strip it again,
  // and the two would trade storage events without end.
  const fromOtherTab = useRef<Settings | null>(null);
  useEffect(() => {
    const theirs = fromOtherTab.current;
    fromOtherTab.current = null;
    if (theirs && theirs.analyticsEnabled === settings.analyticsEnabled && theirs.textSize === settings.textSize && theirs.reducedMotion === settings.reducedMotion) return;
    saveSettings(settings);
  }, [settings]);

  // Apply privacy choices to other open tabs as well.
  useEffect(() => {
    const syncSettings = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) {
        setSettings(prev => {
          const next = loadSettings(prev.textSize);
          fromOtherTab.current = next;
          return next;
        });
      }
    };
    window.addEventListener('storage', syncSettings);
    return () => window.removeEventListener('storage', syncSettings);
  }, []);

  // Apply CSS classes to document based on settings
  useEffect(() => {
    const root = document.documentElement;
    applyTextSize(root.classList, settings.textSize);
    root.classList.toggle('reduced-motion', reducedMotion);
  }, [settings.textSize, reducedMotion]);

  const setAnalyticsEnabled = useCallback((analyticsEnabled: boolean) => {
    setSettings(prev => ({ ...prev, analyticsEnabled }));
  }, []);

  const setTextSize = useCallback((textSize: TextSize) => {
    setSettings(prev => ({ ...prev, textSize }));
  }, []);

  const setReducedMotion = useCallback((reducedMotion: boolean) => {
    setSettings(prev => ({ ...prev, reducedMotion }));
  }, []);

  const value = useMemo(
    () => ({ ...settings, reducedMotion, setAnalyticsEnabled, setTextSize, setReducedMotion }),
    [settings, reducedMotion, setAnalyticsEnabled, setTextSize, setReducedMotion],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}
