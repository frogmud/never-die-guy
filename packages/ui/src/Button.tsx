import { ReactNode } from 'react';
import { Button as MuiButton, SxProps, Theme } from '@mui/material';
import { tokens } from '@neverdieguy/tokens';

export type ButtonVariant = 'contained' | 'outlined' | 'subtle' | 'text' | 'destructive';
export type ButtonSize = 'default' | 'small';

interface ButtonBaseProps {
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  /** The click, with its event for callers that need to know about modifier keys or to preventDefault. */
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  /** Renders an anchor. */
  href?: string;
  /** With `href`: the anchor's target, such as a named window. */
  target?: string;
  rel?: string;
  sx?: SxProps<Theme>;
}

/**
 * `to` only routes through the wrapping component, so the type requires the
 * pair: `to` alone would spread onto the DOM element and navigate nowhere.
 */
export type ButtonProps = ButtonBaseProps & (
  | {
      /** Render via a routing component (e.g. react-router Link) instead of a button. */
      component: React.ElementType;
      /** react-router destination. */
      to: string;
    }
  | {
      /** Render via a routing component (e.g. react-router Link) instead of a button. */
      component?: React.ElementType;
      to?: never;
    }
);

/**
 * Contained is white with a dark label, NOT brand red - red is Destructive.
 * These are the values BONES draws, sampled from the published component. They
 * are raw hexes there too (the Contained variant binds no variables at all), so
 * they are raw here rather than pretending to be tokens. When the Figma
 * variables are reconciled, bind them in Figma first and let the values flow
 * back here.
 */
const WHITE = '#F5F5F5';
const ON_WHITE = '#161616';
/** Shared hover fill for Contained and Outlined. */
const HOVER = '#616161';

/**
 * Button - maps to the BONES "Button" component
 * (Style=Contained|Outlined|Ghost|Text|Destructive x Size=Default|Small x State).
 *
 * The Figma property value is "Ghost" where this code says `subtle`; the Code
 * Connect mapping bridges the two, so do not rename the variant without
 * updating Button.figma.tsx.
 */
export function Button({
  children,
  variant = 'contained',
  size = 'default',
  disabled,
  startIcon,
  endIcon,
  onClick,
  href,
  target,
  rel,
  to,
  component,
  sx,
}: ButtonProps) {
  const variantSx: Record<ButtonVariant, SxProps<Theme>> = {
    contained: {
      backgroundColor: WHITE,
      color: ON_WHITE,
      '&:hover': { backgroundColor: HOVER, color: tokens.colors.text.primary },
    },
    outlined: {
      backgroundColor: 'transparent',
      color: tokens.colors.text.primary,
      border: `1px solid ${tokens.colors.border}`,
      '&:hover': { backgroundColor: HOVER, borderColor: WHITE, color: tokens.colors.text.primary },
    },
    subtle: {
      backgroundColor: tokens.colors.background.elevated,
      color: tokens.colors.text.primary,
      '&:hover': { backgroundColor: tokens.colors.background.paper },
    },
    text: {
      backgroundColor: 'transparent',
      color: tokens.colors.text.primary,
      '&:hover': { backgroundColor: tokens.colors.background.elevated },
    },
    destructive: {
      backgroundColor: tokens.colors.error,
      color: '#fff',
      // Holds its colour under MUI's contained hover; nothing else changes on
      // a coloured surface (the shape and the words already say button).
      '&:hover': { backgroundColor: tokens.colors.error },
    },
  };

  // MUI's polymorphic typing cannot infer a routing component's own props from a
  // generic ElementType, so `to` has nowhere to live in its prop type. The cast
  // is confined to these three.
  const routing: Record<string, unknown> = {};
  if (component) routing.component = component;
  if (href) routing.href = href;
  if (href && target) routing.target = target;
  if (href && rel) routing.rel = rel;
  if (to) routing.to = to;

  return (
    <MuiButton
      {...routing}
      disableElevation
      // No ripple and no focus pulse: a press draws nothing, and focus is the
      // consumer's one ring. Set here so the package behaves the same under
      // any theme.
      disableRipple
      disabled={disabled}
      startIcon={startIcon}
      endIcon={endIcon}
      onClick={onClick}
      size={size === 'small' ? 'small' : 'medium'}
      sx={[
        {
          textTransform: 'none',
          fontWeight: 600,
          borderRadius: `${tokens.radius.md}px`,
          '&.Mui-disabled': {
            backgroundColor: tokens.colors.background.elevated,
            color: tokens.colors.text.disabled,
          },
        },
        variantSx[variant],
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {children}
    </MuiButton>
  );
}
