/**
 * What both machines load after their first screen: the breaks (the ad, the
 * offer) and the Options tab's switches. The pause dialog and the phone's
 * menu are not here: Escape opens them, and a key must open them at once.
 *
 * NEVER DIE GUY
 */

import { late } from '../../utils/late';

export const breaks = late(() => import('./breaks'));
export const optionSwitch = late(() => import('@mui/material/Switch'));

/** For each machine's first effect: both pieces, at the next idle moment. */
export function preloadLatePieces() {
  breaks.preload();
  optionSwitch.preload();
}
