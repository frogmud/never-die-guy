import { ReactNode } from 'react';
import { Link as MuiLink, SxProps, Theme } from '@mui/material';
import { tokens } from '@neverdieguy/tokens';

interface LinkBaseProps {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  sx?: SxProps<Theme>;
}

/**
 * `to` only routes through the wrapping component, so the type requires the
 * pair: `to` alone would spread onto the DOM element and navigate nowhere.
 */
export type LinkProps = LinkBaseProps & (
  | {
      /** Render via a routing component (e.g. react-router Link) instead of an anchor. */
      component: React.ElementType;
      /** react-router destination. */
      to: string;
    }
  | {
      /** Render via a routing component (e.g. react-router Link) instead of an anchor. */
      component?: React.ElementType;
      to?: never;
    }
);

/**
 * Link - maps to the BONES "Link" component (interactive text, State=Default..Visited).
 * Uses the interactive info accent; underlines on hover.
 */
export function Link({ children, href, to, component, onClick, sx }: LinkProps) {
  // `component` alone could never drive react-router, which routes on `to`, so
  // this prop is what makes the routing escape hatch usable at all.
  const routing: Record<string, unknown> = {};
  if (component) routing.component = component;
  if (to) routing.to = to;
  return (
    <MuiLink
      href={href}
      onClick={onClick}
      underline="hover"
      {...routing}
      sx={{
        color: tokens.colors.info,
        cursor: 'pointer',
        '&:hover': { color: tokens.colors.info },
        ...sx,
      }}
    >
      {children}
    </MuiLink>
  );
}
