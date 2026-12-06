import { TEXT_SCALE, TEXT_SIZES, TEXT_SIZE_CLASS } from './utils/text-size';
import { StrictMode } from 'react';
import { ThemeProvider, CssBaseline, GlobalStyles } from '@mui/material';
import App from './App';
import { theme, tokens } from './theme';
import { SettingsProvider } from './contexts/SettingsContext';
import { SoundProvider } from './contexts/SoundContext';
import { GameSettingsProvider } from './contexts/GameSettingsContext';

/** The site's global styles, shared with the standalone build's root (src/standalone). */
export const globalStyles = (
  <GlobalStyles
    styles={{
      html: {
        height: '100%',
        margin: 0,
        padding: 0,
        overflowY: 'scroll', // Always show scrollbar to prevent layout shift
        // Text size: the root scales and everything in rem follows
        // (utils/text-size.ts). This is Default; each other size is a class over it.
        fontSize: `${TEXT_SCALE.default}%`,
      },
      'body, #root': {
        height: '100%',
        margin: 0,
        padding: 0,
      },
      body: {
        backgroundColor: '#0a0a0a',
        color: '#ffffff',
      },
      '*': {
        boxSizing: 'border-box',
      },
      // A native control does not inherit the page's face: a bare <button> drew its words in the
      // browser's own sans (the start screen's Settings and its two links, until November 21, 2026).
      'button, input, select, textarea': {
        fontFamily: 'inherit',
      },
      // One focus ring for every control, the action buttons' ring: a 2px
      // white outline at a 2px offset. `html` lifts it over MUI's `outline: 0`
      // on ButtonBase; a component that draws its ring differently for a
      // reason (inset where the edge would clip it) sets its own. The CSS
      // files read the same two values.
      ':root': {
        '--focus-ring': `2px solid ${tokens.colors.text.primary}`,
        '--focus-ring-offset': '2px',
      },
      // A switch or checkbox is focused on its hidden input, so the ring
      // goes on the control MUI marks with Mui-focusVisible.
      'html :focus-visible, html .Mui-focusVisible': {
        outline: 'var(--focus-ring)',
        outlineOffset: 'var(--focus-ring-offset)',
      },
      // A switch hides whatever passes its edge (overflow: hidden), which
      // cut the thumb's ring into arcs, so the ring goes round the whole
      // switch instead, 2px clear of its track and thumb.
      'html .MuiSwitch-root:has(.Mui-focusVisible)': {
        outline: 'var(--focus-ring)',
        outlineOffset: '-7px',
        borderRadius: '999px',
      },
      'html .MuiSwitch-sizeSmall:has(.Mui-focusVisible)': { outlineOffset: '-2px' },
      'html .MuiSwitch-switchBase.Mui-focusVisible': { outline: 'none' },
      // Tabs sit in a scroller that clips past their edges: the ring is inset.
      'html .MuiTab-root:focus-visible': { outlineOffset: '-2px' },
      // What MUI or the skip link focuses by script (a dialog, a drawer, a
      // popover, the main landmark) is a container, not a control: no ring.
      'html :is(.MuiDialog-container, .MuiDrawer-paper, .MuiPopover-paper, .MuiMenu-list, [role="dialog"], main):focus-visible': {
        outline: 'none',
      },
      // A text field shows focus as its own outline and caret; the input
      // inside it takes no second ring. A bare field (the searches in the
      // rail, the drawer and Diepedia) is drawn by the box around it, so
      // that box takes the ring.
      'html .MuiInputBase-input:focus-visible': { outline: 'none' },
      'html :has(> .MuiInputBase-root.Mui-focused:not(.MuiOutlinedInput-root, .MuiFilledInput-root, .MuiInput-root))': {
        outline: 'var(--focus-ring)',
        outlineOffset: 'var(--focus-ring-offset)',
      },
      // The other text sizes, over the root's own.
      ...Object.fromEntries(TEXT_SIZES.flatMap(size => TEXT_SIZE_CLASS[size] ? [[`.${TEXT_SIZE_CLASS[size]}`, { fontSize: `${TEXT_SCALE[size]}%` }]] : [])),
      // Reduced motion - disable animations
      '.reduced-motion, .reduced-motion *': {
        animationDuration: '0.001ms !important',
        animationIterationCount: '1 !important',
        transitionDuration: '0.001ms !important',
      },
    }}
  />
);

/**
 * The whole app as main.tsx mounts it: the theme, the global styles and the
 * site's contexts around the router. Its own module so `routes-render.test.ts`
 * mounts exactly what the browser does.
 */
export function Root() {
  return (
    <StrictMode>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {globalStyles}
        <SettingsProvider>
          <GameSettingsProvider>
            <SoundProvider>
              <App />
            </SoundProvider>
          </GameSettingsProvider>
        </SettingsProvider>
      </ThemeProvider>
    </StrictMode>
  );
}
