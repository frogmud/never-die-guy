/**
 * The small labelled pill both machines use: the beat strip on the cabinet
 * and the purse on the shop's counter. One recipe, so the three copies that
 * grew up on their own read the same.
 *
 * The brand red never sets words this small (#244): a red pill, the table's
 * beat strip on a bust, keeps its red outline and fill with white words.
 *
 * NEVER DIE GUY
 */

import type { ReactNode } from 'react';
import { Box } from '@mui/material';
import { tokens } from '../../theme';
import { type } from './type';

export function Pill({ children, color = tokens.colors.text.primary, active = true, icon }: {
  children: ReactNode;
  /** The pill's colour when active: border, text and a faint fill. */
  color?: string;
  /** Inactive pills sit back in the border grey. */
  active?: boolean;
  icon?: ReactNode;
}) {
  const words = color === tokens.colors.primary ? tokens.colors.text.primary : color;
  return (
    <Box
      component="span"
      sx={{ ...type.caption, display: 'inline-flex', alignItems: 'center', gap: 0.75, px: 1.5, py: 0.4, borderRadius: 999, border: '1px solid', whiteSpace: 'nowrap' }}
      style={{ borderColor: active ? color : tokens.colors.border, color: active ? words : tokens.colors.text.disabled, backgroundColor: active ? `${color}1a` : 'transparent' }}
    >
      {icon}
      {children}
    </Box>
  );
}
