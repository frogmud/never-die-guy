/**
 * The MUI theme for the site, built from the tokens so the gallery shows the
 * components on the same ground the app shows them.
 */

import { createTheme } from '@mui/material';
import { tokens } from '@neverdieguy/tokens';

// One MUI typography entry from a tokens.type role: rem sizes, unitless
// leading, and the mobile pair under the sm breakpoint (600px). The same
// helper as apps/web/src/theme.ts.
const MOBILE = '@media (max-width:599.95px)';
const rem = (px: number) => `${px / 16}rem`;
const role = (name: keyof typeof tokens.type) => {
  const t = tokens.type[name];
  const fontFamily = t.face === 'mono' ? tokens.fonts.mono : t.face === 'gaming' ? tokens.fonts.gaming : tokens.fonts.primary;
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
    primary: { main: tokens.colors.primary },
    secondary: { main: tokens.colors.secondary },
    success: { main: tokens.colors.success },
    warning: { main: tokens.colors.warning },
    error: { main: tokens.colors.error },
    info: { main: tokens.colors.info },
    background: { default: tokens.colors.background.default, paper: tokens.colors.background.paper },
    text: { primary: tokens.colors.text.primary, secondary: tokens.colors.text.secondary, disabled: tokens.colors.text.disabled },
    divider: tokens.colors.border,
  },
  shape: { borderRadius: tokens.radius.md },
  typography: {
    fontFamily: tokens.fonts.primary,
    // The role ramp, read from tokens.type as the web theme does, so the two
    // cannot drift: page title, section, subheading; body1 is Body 2, the
    // interface default, and body2 and caption the label role.
    h1: role('pageTitle'),
    h2: role('sectionTitle'),
    h3: role('subheading'),
    body1: role('body2'),
    body2: role('label'),
    caption: role('label'),
    button: { ...role('control'), textTransform: 'none' },
  },
  // No ripple on the raw MUI the pages use, as the web theme and the ui
  // components have it: a press draws nothing.
  components: {
    MuiButtonBase: { defaultProps: { disableRipple: true } },
    MuiCheckbox: { defaultProps: { disableRipple: true } },
    MuiRadio: { defaultProps: { disableRipple: true } },
  },
});
