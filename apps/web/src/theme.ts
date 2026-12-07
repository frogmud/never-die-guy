import { alpha, createTheme } from '@mui/material/styles';
import {
  colors as dsColors,
  spacing as dsSpacing,
  radius as dsRadius,
  fonts as dsFonts,
  type as dsType,
  opacity as dsOpacity,
} from '@neverdieguy/tokens';

// NDG Design Tokens
// The shared, canonical design tokens now live in @neverdieguy/tokens (the
// public design-system package). This file composes them with the app-only,
// game-specific tokens (dice/combo/npc colors, gold/anomaly/stable accents)
// that are NOT part of the public design system. The exported `tokens` shape is
// unchanged, so existing `import { tokens } from '@/theme'` call sites keep
// working untouched.
export const tokens = {
  // Semantic aliases for multiplayer components
  status: {
    success: dsColors.success,
    error: dsColors.error,
    warning: dsColors.warning,
    info: dsColors.secondary, // cyan
    gold: '#c4a000',       // Gold currency (game)
    silver: '#b8b8b8',     // Silver (2nd place)
    bronze: '#cd7f32',     // Bronze (3rd place)
  },
  surface: {
    panel: dsColors.background.paper,
    elevated: dsColors.background.elevated,
    border: dsColors.border,
  },
  text: {
    primary: dsColors.text.primary,
    secondary: dsColors.text.secondary,
  },
  accent: {
    primary: dsColors.primary,
  },
  // DS core (from @neverdieguy/tokens) + game-only extras
  colors: {
    ...dsColors,
    // Game-specific colors (Dice Meteor) - app-only, not in the design system
    game: {
      combo: {
        pair: '#4caf50',     // green
        trips: '#2196f3',    // blue
        quads: '#9c27b0',    // purple
        straight: '#ff9800', // orange
      },
      npc: {
        common: '#9e9e9e',   // gray
        rare: '#2196f3',     // blue
        elite: '#9c27b0',    // purple
        boss: '#ff9800',     // orange
      },
      dice: {
        d4: '#ff5722',       // deep orange
        d6: '#4caf50',       // green
        d8: '#2196f3',       // blue
        d10: '#9c27b0',      // purple
        d12: '#ff9800',      // orange
        d20: '#e91e63',      // pink
      },
      // UI-specific colors used across play screens
      gold: '#c4a000',       // Credits/gold currency
      epic: '#a855f7',       // Epic rarity (alt purple)
      anomaly: '#ec4899',    // Anomaly door type (pink)
      stable: '#6b7280',     // Stable/neutral gray
    },
  },
  spacing: dsSpacing,
  radius: dsRadius,
  fonts: dsFonts,
};

// Reusable sx patterns for consistency
export const sxPatterns = {
  // Selected nav item styling (AppSidebar)
  selectedItem: {
    '&.Mui-selected': {
      // tokens.opacity: the brand red behind a selected row, and under the pointer.
      backgroundColor: alpha(tokens.colors.primary, dsOpacity.selected),
      '&:hover': {
        backgroundColor: alpha(tokens.colors.primary, dsOpacity.selectedHover),
      },
    },
  },
};

// One MUI typography entry from a tokens.type role: rem sizes, unitless
// leading, and the mobile pair under the sm breakpoint (600px).
const MOBILE = '@media (max-width:599.95px)';
const rem = (px: number) => `${px / 16}rem`;
const role = (name: keyof typeof dsType) => {
  const t = dsType[name];
  const fontFamily = t.face === 'mono' ? dsFonts.mono : t.face === 'gaming' ? dsFonts.gaming : dsFonts.primary;
  return {
    fontFamily,
    fontWeight: t.weight,
    fontSize: rem(t.size[0]),
    lineHeight: t.leading[0] / t.size[0],
    letterSpacing: 'tracking' in t ? t.tracking : 0,
    ...(t.size[1] !== t.size[0] ? { [MOBILE]: { fontSize: rem(t.size[1]), lineHeight: t.leading[1] / t.size[1] } } : {}),
  };
};

export const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: tokens.colors.primary,
    },
    secondary: {
      main: tokens.colors.secondary,
    },
    background: {
      default: tokens.colors.background.default,
      paper: tokens.colors.background.paper,
    },
    // A hovered row or menu item fills elevated, the fill the ui package and
    // the wiki's cards use, instead of MUI's white at 8 percent.
    action: {
      hover: tokens.colors.background.elevated,
    },
  },
  typography: {
    fontFamily: dsFonts.primary,
    // The role ramp (tokens.type, September 24, 2026). MUI body1 is the
    // interface default (CssBaseline and every bare Typography), so it carries
    // Body 2 (16/24); article prose (Body 1, 20/32, 18/28 on a phone) is scoped through
    // styles/type.ts and the wiki stylesheet, never the theme. h4 to h6 keep
    // MUI's ramp monotonic for existing call sites; they are interface
    // emphasis, Medium 500. Mobile pairs switch at the sm breakpoint.
    h1: role('pageTitle'),
    h2: role('sectionTitle'),
    h3: role('subheading'),
    h4: { fontWeight: 500, fontSize: rem(17), lineHeight: 24 / 17 },
    h5: role('control'),
    h6: { ...role('label'), fontWeight: 500 },
    subtitle1: role('intro'),
    subtitle2: role('control'),
    body1: role('body2'),
    body2: role('label'),
    caption: { ...role('label'), color: tokens.colors.text.secondary },
    // MUI's overline is uppercase by default; nothing on the site shouts.
    overline: { ...role('label'), textTransform: 'none', letterSpacing: 0 },
    button: { ...role('control'), textTransform: 'none' },
  },
  shape: {
    borderRadius: tokens.radius.md,
  },
  // Quiet interaction states (BETA-03): every stock control changes the
  // instant it is hovered, focused, pressed or opened. No fade, no slide, no
  // grow on a popover, menu, dialog or drawer. Each property keeps its name at
  // zero duration, so a component that joins two of these (Grow does) still
  // writes valid CSS, and the transition components finish on the same tick,
  // so a closed menu or drawer leaves no invisible layer behind. The game's
  // own keyframes and transitions are its sx, not this.
  transitions: {
    create: (props: string | string[] = ['all']) =>
      (Array.isArray(props) ? props : [props]).map((p) => `${p} 0ms`).join(','),
    duration: { shortest: 0, shorter: 0, short: 0, standard: 0, complex: 0, enteringScreen: 0, leavingScreen: 0 },
    getAutoHeightDuration: () => 0,
  },
  components: {
    // No ripple (cloud task 36, October 10, 2026): a press draws nothing, the
    // result of the press is the feedback. ButtonBase reads this default
    // itself, so it reaches every control built on it, the switches' and
    // checkboxes' inner base included, and the keyboard focus ripple (the
    // pulse) goes with it. Mui-focusVisible is still applied, so the one
    // ring in Root's global styles still shows.
    MuiButtonBase: {
      defaultProps: { disableRipple: true },
    },
    // Checkbox and Radio hand `disableRipple = false` to their base themselves,
    // so the ButtonBase default above never reaches a raw one (S2).
    MuiCheckbox: { defaultProps: { disableRipple: true } },
    MuiRadio: { defaultProps: { disableRipple: true } },
    // The stock icon button hovers on alpha(active, hoverOpacity), not
    // palette.action.hover: the same elevated fill, set by hand.
    MuiIconButton: {
      styleOverrides: {
        root: { '&:hover': { backgroundColor: tokens.colors.background.elevated } },
      },
    },
    // iOS Safari zooms the viewport when a focused input is under 16px, and
    // every input here inherits 15px or less. One rule at phone width, no
    // maximum-scale on the viewport tag (pinch zoom stays).
    MuiInputBase: {
      styleOverrides: {
        input: {
          '@media (max-width:768px)': { fontSize: '1rem' },
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 500,
        },
        // The brand red is under 4.5 to 1 at button size (4.3 on the page,
        // 3.8 on a panel), and it is the only red, so it never goes soft:
        // an outlined button's words are white and its red outline is the
        // marker; a text button's words are white.
        outlinedPrimary: { color: tokens.colors.text.primary },
        textPrimary: { color: tokens.colors.text.primary },
      },
    },
    // One focus ring (Root's global styles) and nothing else: no soft fill
    // under it on the rail's pills, the drawer's rows or Help's questions.
    MuiListItemButton: {
      styleOverrides: {
        root: { '&.Mui-focusVisible': { backgroundColor: 'transparent' } },
      },
    },
    MuiAccordionSummary: {
      styleOverrides: {
        root: { '&.Mui-focusVisible': { backgroundColor: 'transparent' } },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: { '&.Mui-focusVisible': { backgroundColor: 'transparent' } },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { '&.Mui-focusVisible': { backgroundColor: 'transparent' } },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 500,
          padding: '6px 16px',
          fontSize: '0.875rem',
          borderColor: tokens.colors.border,
          '&.Mui-selected': {
            backgroundColor: `${tokens.colors.primary}20`,
            borderColor: tokens.colors.primary,
            '&:hover': {
              backgroundColor: `${tokens.colors.primary}30`,
            },
          },
        },
        sizeSmall: {
          padding: '4px 12px',
          fontSize: '0.8125rem',
        },
      },
    },
    MuiToggleButtonGroup: {
      styleOverrides: {
        root: {
          gap: 4,
        },
        grouped: {
          borderRadius: '6px !important',
          border: `1px solid ${tokens.colors.border} !important`,
          '&:not(:first-of-type)': {
            marginLeft: 0,
          },
        },
      },
    },
    MuiFormControlLabel: {
      styleOverrides: {
        root: {
          alignItems: 'center',
        },
      },
    },
  },
});
