import { Box } from '@mui/material';
import { useHeroCorpTheme } from './palette';

/**
 * HERO CORP logo.
 *
 * Brand hierarchy, per the creator on 2026-09-12: the **skull is the HERO CORP
 * mark**, and NEVER DIE GUY's identity is the loose, scribbly **wordmark** seen
 * on the covers (`logo/logo-full-*` and `logo/cover-logo-only-*`). The two are
 * not interchangeable. Do not put the wordmark on this site, and do not treat
 * the skull as NDG identity that needs replacing here.
 *
 * This is the drawn lockup, not set type: the skull beside HERO CORP in
 * outlined letters, exported from the BONES Figma file's
 * `hero-corp-brand-lockup` set (Layout=Horizontal, Tagline=Off). Setting the
 * name in the site's own face would only approximate it. White and black are
 * the corporate versions; the red one in the set is not used on this surface.
 */
export interface HeroCorpMarkProps {
  /** Height of the lockup in px, which is the height of its skull. */
  size?: number;
}

/** The lockup's drawn size, so the image holds its box before it loads. */
const LOCKUP_WIDTH = 1000;
const LOCKUP_HEIGHT = 165.987;

export const HERO_CORP_LOCKUP = {
  white: '/logos/hero-corp-lockup-horizontal-white.svg',
  black: '/logos/hero-corp-lockup-horizontal-black.svg',
} as const;

export function HeroCorpMark({ size = 28 }: HeroCorpMarkProps) {
  const { palette } = useHeroCorpTheme();

  return (
    <Box
      component="img"
      // A light page takes the black lockup.
      src={palette.invertSkull ? HERO_CORP_LOCKUP.black : HERO_CORP_LOCKUP.white}
      alt="HERO CORP"
      width={Math.round((size * LOCKUP_WIDTH) / LOCKUP_HEIGHT)}
      height={size}
      sx={{ height: size, width: 'auto', flexShrink: 0, display: 'block' }}
    />
  );
}
