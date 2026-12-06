/**
 * kev.studio's mark, the k in a box: the studio's own favicon, as its site
 * serves it, set after the words "Site by" in the footer and the phone's
 * drawer (creator, November 21, 2026). The link around it carries the name,
 * so the picture is silent.
 *
 * NEVER DIE GUY
 */

import { Box } from '@mui/material';
/** Served from public/logos/, which is cached like the other marks. */
const mark = '/logos/kev-studio-k.png';

export function StudioMark({ size = 14 }: { size?: number }) {
  return (
    <Box
      component="img"
      src={mark}
      alt=""
      width={size}
      height={size}
      sx={{ display: 'inline-block', flexShrink: 0, width: size, height: size, borderRadius: '2px', verticalAlign: '-2px' }}
    />
  );
}
