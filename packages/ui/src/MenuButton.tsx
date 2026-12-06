import { ButtonBase, Box, Typography, SxProps, Theme } from '@mui/material';
import { tokens } from '@neverdieguy/tokens';

export type MenuButtonColor = 'red' | 'yellow' | 'neutral' | 'blue';
/** The face: `display` is the game's pixel title over a pixel subtitle; `menu` is the site's sans (Home). */
export type MenuButtonVariant = 'display' | 'menu';

interface MenuButtonBaseProps {
  /** Primary line (large). */
  title: string;
  /** Secondary line (small, optional). */
  subtitle?: string;
  color?: MenuButtonColor;
  /** BONES Face=Pixel|Sans. Defaults to the pixel display; Home passes `menu`. */
  variant?: MenuButtonVariant;
  disabled?: boolean;
  onClick?: () => void;
  /** Renders a link: a door to a page is a link, not a button that navigates. */
  href?: string;
  sx?: SxProps<Theme>;
}

/**
 * As on Button: `to` only routes through the wrapping component, so the type
 * requires the pair; `to` alone would land on the DOM element and go nowhere.
 */
export type MenuButtonProps = MenuButtonBaseProps & (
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

const colorMap: Record<MenuButtonColor, string> = {
  red: tokens.colors.primary,
  yellow: tokens.colors.warning,
  neutral: tokens.colors.background.elevated,
  blue: tokens.colors.info,
};

/**
 * MenuButton - large two-line action button (Die / Reroll / Continue style).
 * Maps to the BONES "Menu Button" component (Color=Red|Yellow|Neutral|Blue x
 * State x Face). Face=Pixel is `variant="display"`: Display 1 over Display 3
 * in the pixel face at its one cut, 700. Face=Sans is `variant="menu"`: NDG
 * Sans Medium 24/28 over Regular 14/20, the Home doors since September 24,
 * 2026, so the site's menu reads in the site's face and the game keeps its own.
 * A door to a page is a link (`href`, or `component` and `to`; September 30,
 * 2026), so it opens in a new tab and reads as a link; an action stays a button.
 */
const faces = {
  display: {
    title: { fontFamily: tokens.fonts.gaming, fontWeight: 700, fontSize: '2.25rem', lineHeight: 1 },
    subtitle: { fontFamily: tokens.fonts.gaming, fontWeight: 700, fontSize: '1.25rem', lineHeight: 1 },
  },
  menu: {
    title: { fontFamily: tokens.fonts.primary, fontWeight: 500, fontSize: '1.5rem', lineHeight: 28 / 24 },
    subtitle: { fontFamily: tokens.fonts.primary, fontWeight: 400, fontSize: '0.875rem', lineHeight: 20 / 14 },
  },
} as const;
export function MenuButton({
  title,
  subtitle,
  color = 'red',
  variant = 'display',
  disabled,
  onClick,
  href,
  component,
  to,
  sx,
}: MenuButtonProps) {
  const bg = colorMap[color];
  // A link with `href`, or through a router with `component` and `to`; a
  // native button otherwise. MUI's polymorphic types cannot follow a generic
  // ElementType's own props, so the three pass as a record.
  const routing: Record<string, unknown> = {};
  if (component) routing.component = component;
  if (href) routing.href = href;
  if (to) routing.to = to;
  const face = faces[variant];
  const onLight = color === 'yellow';
  const fg = color === 'neutral' ? tokens.colors.text.primary : onLight ? '#0a0a0a' : '#fff';

  return (
    <ButtonBase
      {...routing}
      disableRipple
      disabled={disabled}
      onClick={onClick}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        minHeight: 88,
        px: 3,
        py: 2,
        borderRadius: `${tokens.radius.xl}px`,
        backgroundColor: bg,
        color: fg,
        textAlign: 'center',
        opacity: disabled ? 0.5 : 1,
        // Nothing changes on hover but the cursor: a coloured surface never
        // goes lighter (the brand red is the only red), and the shape and the
        // words already say button. Focus is the consumer's one ring.
        ...sx,
      }}
    >
      {/* BONES draws this as Display 1 over Display 3, centered, 88 tall. The
          subtitle stays full-opacity: at 14px it clears AA on the brand red
          (4.61:1), and any transparency would sink it below 4.5. */}
      <Box>
        <Typography sx={face.title}>
          {title}
        </Typography>
        {subtitle && (
          <Typography sx={{ ...face.subtitle, mt: 0.5 }}>{subtitle}</Typography>
        )}
      </Box>
    </ButtonBase>
  );
}
