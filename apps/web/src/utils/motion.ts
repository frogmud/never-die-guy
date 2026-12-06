/**
 * Reduced motion: the system's setting is the default for both motion
 * switches (the site's Reduced motion and the game's Animations), and a
 * choice the person made wins from then on.
 *
 * NEVER DIE GUY
 */

/** The system's reduced motion setting. */
export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/**
 * The site's stored Reduced motion choice from `ndg_settings`, or null for
 * none (follow the system). Since September 30, 2026 a choice is stored as
 * `motion: 'reduced' | 'full'`, and only once the switch is flipped. Earlier
 * builds wrote `reducedMotion` on every visit, true only when someone had
 * turned it on, so a stored true is still a choice and a stored false is not.
 * index.html's pre-paint script reads the same rule.
 */
export function storedReducedMotion(stored: unknown): boolean | null {
  if (!stored || typeof stored !== 'object') return null;
  const { motion, reducedMotion } = stored as { motion?: unknown; reducedMotion?: unknown };
  if (motion === 'reduced' || motion === 'full') return motion === 'reduced';
  return reducedMotion === true ? true : null;
}

/** What `ndg_settings` keeps for a choice: nothing until there is one. */
export const motionField = (reducedMotion: boolean | null) =>
  reducedMotion === null ? {} : { motion: reducedMotion ? 'reduced' as const : 'full' as const };
