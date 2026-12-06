/**
 * The action row while the game is working and nobody is deciding: the dice
 * tumbling, the other side playing its hand, a settled hand held up for its
 * beat. The same fixed-height row the buttons use, readable at full colour,
 * with three dots that move while animations are on (in `sx`: in the `style`
 * prop they never moved). Not dimmed: "the game is working; watch the roll"
 * (writer's review, September 27, 2026).
 *
 * With `onPress` the row is a button, for a beat that can be cut short (made
 * for the battle's settled hand, November 19, 2026; the table passes none): the same look, so nothing asks
 * to be pressed, but a tap or a click moves on now, as Space does. A phone
 * has no Space.
 *
 * NEVER DIE GUY
 */

import { Box, Typography, keyframes } from '@mui/material';
import { tokens } from '../../theme';
import { type } from './type';

const dots = keyframes`
  0%, 80%, 100% { opacity: 0.25; transform: translateY(0); }
  40% { opacity: 1; transform: translateY(-2px); }
`;

const rowSx = { flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1.5, borderRadius: 2, bgcolor: tokens.colors.background.elevated, border: `1px solid ${tokens.colors.border}`, px: 3 } as const;

export function HudStatus({ text, animate, settle = false, onPress }: { text: string; animate: boolean; settle?: boolean; onPress?: () => void }) {
  const inside = (
    <>
      <Typography component="span" sx={{ ...type.display2, color: tokens.colors.text.primary, whiteSpace: 'nowrap' }}>{text}</Typography>
      <Box aria-hidden sx={{ display: 'flex', gap: 0.5 }}>
        {[0, 1, 2].map((i) => (
          <Box key={i} sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: tokens.colors.text.primary, opacity: 0.25, animation: animate ? `${dots} 900ms step-end ${i * 150}ms infinite` : 'none' }} />
        ))}
      </Box>
    </>
  );
  if (onPress) {
    return (
      <Box component="button" type="button" onClick={onPress} data-settle={settle ? '' : undefined} sx={{ ...rowSx, font: 'inherit', color: 'inherit', appearance: 'none', cursor: 'pointer', m: 0 }}>
        {inside}
      </Box>
    );
  }
  return (
    <Box role="status" aria-live="polite" data-settle={settle ? '' : undefined} sx={rowSx}>
      {inside}
    </Box>
  );
}
