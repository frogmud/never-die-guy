import { KeyboardEvent, ReactNode } from 'react';
import { Paper, SxProps, Theme } from '@mui/material';
import { tokens } from '@neverdieguy/tokens';

export type BaseCardSurface = 'paper' | 'elevated';

export interface BaseCardProps {
  children: ReactNode;
  /** Surface tone. Maps to the BONES "Surface" variant. */
  surface?: BaseCardSurface;
  hover?: boolean;
  padding?: number;
  onClick?: () => void;
  sx?: SxProps<Theme>;
}

export function BaseCard({
  children,
  surface = 'paper',
  hover = false,
  padding = 3,
  onClick,
  sx,
}: BaseCardProps) {
  return (
    <Paper
      onClick={onClick}
      // A card with an action is a button: reachable by Tab, pressed by Enter or Space.
      {...(onClick && {
        role: 'button',
        tabIndex: 0,
        onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick();
          }
        },
      })}
      sx={{
        p: padding,
        backgroundColor:
          surface === 'elevated'
            ? tokens.colors.background.elevated
            : tokens.colors.background.paper,
        border: `1px solid ${tokens.colors.border}`,
        borderRadius: `${tokens.radius.lg}px`,
        cursor: onClick ? 'pointer' : 'default',
        '&:focus-visible': { outline: `2px solid ${tokens.colors.text.primary}`, outlineOffset: 2 },
        // The border turns at once; the card does not lift (quiet interaction states).
        ...(hover && {
          '&:hover': {
            borderColor: tokens.colors.primary,
          },
        }),
        ...sx,
      }}
    >
      {children}
    </Paper>
  );
}
