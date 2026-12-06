import { createContext, useContext } from 'react';

/**
 * HERO CORP palette.
 *
 * The company presents itself in black and white only: no accent hue, no
 * highlight color, no blue. Everything below is pure neutral, so the only
 * variation is lightness.
 *
 * This does NOT fork the design system. Spacing, radius, typography, and the
 * component set still come from `@neverdieguy/tokens` and `@neverdieguy/ui`.
 * Only the color layer is restated here, for two reasons the shared tokens
 * cannot cover: BONES is a single dark palette with a red brand primary and a
 * blue info accent, and this surface needs a light mode as well as a mode with
 * no chromatic accent at all. BONES components keep their structure and API and
 * are recolored per instance through their `sx` prop.
 *
 * If an accent is ever wanted back, it belongs here, not scattered through the
 * screens.
 */

export type HeroCorpMode = 'light' | 'dark';

export interface HeroCorpPalette {
  /** Page background, behind every section. */
  pageBg: string;
  /** Alternating section background. */
  surface: string;
  /** Cards and inset panels. */
  surfaceRaised: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  /** Labels, captions, and the ownership line. */
  textMuted: string;
  /** Keyboard focus ring. Monochrome, so it has to be the strongest value. */
  focus: string;
  /** Sky for the temporary sunrise banner. */
  heroGradient: string;
  /** Sun disc laid over the sky. */
  heroSun: string;
  /** Overlay that holds the banner text above the contrast floor. */
  heroScrim: string;
  /**
   * The same job over a photograph. The stand-in sky is a known gradient, so a
   * light veil is enough; a grayscale photograph can be any value at any point,
   * and in light mode the banner text is black, so it needs a great deal more.
   */
  heroPhotoScrim: string;
  heroText: string;
  heroTextSecondary: string;
  /**
   * The skull asset has `fill="white"` baked in, so it disappears on a light
   * background and has to be inverted rather than recolored.
   */
  invertSkull: boolean;
}

const dark: HeroCorpPalette = {
  pageBg: '#000000',
  surface: '#0d0d0d',
  surfaceRaised: '#1a1a1a',
  border: '#2e2e2e',
  textPrimary: '#ffffff',
  textSecondary: 'rgba(255, 255, 255, 0.72)',
  textMuted: 'rgba(255, 255, 255, 0.52)',
  focus: '#ffffff',
  heroGradient: 'linear-gradient(180deg, #000000 0%, #0a0a0a 38%, #2b2b2b 72%, #7d7d7d 100%)',
  heroSun:
    'radial-gradient(circle, #ffffff 0%, rgba(255,255,255,0.55) 42%, rgba(255,255,255,0) 70%)',
  heroScrim:
    'linear-gradient(180deg, rgba(0,0,0,0.30) 0%, rgba(0,0,0,0.50) 60%, rgba(0,0,0,0.70) 100%)',
  heroPhotoScrim:
    'linear-gradient(180deg, rgba(0,0,0,0.46) 0%, rgba(0,0,0,0.62) 60%, rgba(0,0,0,0.78) 100%)',
  heroText: '#ffffff',
  heroTextSecondary: 'rgba(255, 255, 255, 0.88)',
  invertSkull: false,
};

const light: HeroCorpPalette = {
  pageBg: '#ffffff',
  surface: '#f4f4f4',
  surfaceRaised: '#ffffff',
  border: '#d6d6d6',
  textPrimary: '#000000',
  textSecondary: 'rgba(0, 0, 0, 0.72)',
  textMuted: 'rgba(0, 0, 0, 0.55)',
  focus: '#000000',
  // The light sky stays mid grey rather than near white, so the white sun still
  // reads and the black banner text keeps a wide contrast margin.
  heroGradient: 'linear-gradient(180deg, #9e9e9e 0%, #bdbdbd 38%, #dedede 72%, #f7f7f7 100%)',
  heroSun:
    'radial-gradient(circle, #ffffff 0%, rgba(255,255,255,0.70) 42%, rgba(255,255,255,0) 70%)',
  heroScrim:
    'linear-gradient(180deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.16) 60%, rgba(255,255,255,0.22) 100%)',
  heroPhotoScrim:
    'linear-gradient(180deg, rgba(255,255,255,0.66) 0%, rgba(255,255,255,0.76) 60%, rgba(255,255,255,0.86) 100%)',
  heroText: '#000000',
  heroTextSecondary: 'rgba(0, 0, 0, 0.78)',
  invertSkull: true,
};

export const palettes: Record<HeroCorpMode, HeroCorpPalette> = { light, dark };

export const HERO_CORP_MODE_STORAGE_KEY = 'hero-corp-mode';

/**
 * Saved preference, else light. The company site is a white page: the
 * creator's call on September 19, 2026, after seeing it in dark. The system
 * setting is deliberately not consulted; the toggle is the only way to dark.
 */
export function initialMode(): HeroCorpMode {
  try {
    const saved = window.localStorage.getItem(HERO_CORP_MODE_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Storage can be unavailable (private mode, blocked cookies). Fall through
    // to the default rather than failing to render.
  }
  return 'light';
}

export interface HeroCorpTheme {
  mode: HeroCorpMode;
  palette: HeroCorpPalette;
  toggle: () => void;
}

const HeroCorpThemeContext = createContext<HeroCorpTheme>({
  mode: 'light',
  palette: light,
  toggle: () => {},
});

export const HeroCorpThemeProvider = HeroCorpThemeContext.Provider;

export function useHeroCorpTheme(): HeroCorpTheme {
  return useContext(HeroCorpThemeContext);
}
