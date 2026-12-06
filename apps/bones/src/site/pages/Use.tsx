/**
 * How the packages are consumed: what each one is, the theme built from the
 * tokens, and the reconciliation rule.
 */

import { Box, Typography } from '@mui/material';
import { tokens } from '@neverdieguy/tokens';
import { BaseCard, Chip, StatusBanner } from '@neverdieguy/ui';
import { CodeBlock } from '../docs/CodeBlock';
import { DocPage, Prose } from '../docs/DocPage';
import { Body, CardTitle } from '../docs/type';
import { INSTALL, PRINCIPLES, VERSION } from '../content';

const THEME = `import { createTheme } from '@mui/material';
import { tokens } from '@neverdieguy/tokens';

export const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: tokens.colors.primary },
    info: { main: tokens.colors.info },
    background: {
      default: tokens.colors.background.default,
      paper: tokens.colors.background.paper,
    },
    text: tokens.colors.text,
    divider: tokens.colors.border,
  },
  shape: { borderRadius: tokens.radius.md },
  typography: { fontFamily: tokens.fonts.primary },
});`;

const USE = `import { ThemeProvider, CssBaseline } from '@mui/material';
import { Button, Chip } from '@neverdieguy/ui';
import { theme } from './theme';

export function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Chip label="Characters" variant="outline" />
      <Button variant="contained">Read comic</Button>
    </ThemeProvider>
  );
}`;

const PACKAGES = [
  { name: '@neverdieguy/tokens', what: 'Colors, the type ramp, spacing, radius, fonts and motion as plain values. No dependencies.', peers: 'none' },
  { name: '@neverdieguy/ui', what: 'Presentational React components on MUI, styled from the tokens. Context-free: nothing reads app state.', peers: 'react, @mui/material, @mui/icons-material, @emotion' },
];

export function Use() {
  return (
    <DocPage
      eyebrow="Getting started"
      title="Using the packages"
      lead="Two packages, one theme. The tokens are values; the ui package is components that read them. Both are on npm, and every Never Die Guy app is built on them."
      sections={[
        {
          id: 'install',
          title: 'Install',
          content: (
            <>
              <Prose>{`Both packages are at ${VERSION} and are released together. The ui package brings the tokens with it; React 18 or later, MUI 7 and Emotion are peers, so they come from your app.`}</Prose>
              <CodeBlock code={INSTALL} />
            </>
          ),
        },
        {
          id: 'packages',
          title: 'The packages',
          content: (
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 3, mb: 3 }}>
              {PACKAGES.map((p) => (
                <BaseCard key={p.name} sx={{ height: '100%' }}>
                  <Typography sx={{ fontFamily: tokens.fonts.mono, fontSize: '0.875rem', mb: 1 }}>{p.name}</Typography>
                  <Body sx={{ mb: 1.5 }}>{p.what}</Body>
                  <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                    <Typography variant="caption" sx={{ color: tokens.colors.text.disabled }}>Peers</Typography>
                    <Chip label={p.peers} variant="outline" />
                  </Box>
                </BaseCard>
              ))}
            </Box>
          ),
        },
        {
          id: 'theme',
          title: 'The theme',
          content: (
            <>
              <Prose>Build one MUI theme from the tokens and mount the components inside it. The components carry their own colors from the tokens, so the theme is mostly the palette MUI needs for its own primitives.</Prose>
              <CodeBlock code={THEME} />
              <CodeBlock code={USE} />
            </>
          ),
        },
        {
          id: 'rules',
          title: 'The rules',
          content: (
            <>
              {PRINCIPLES.map((p) => (
                <Box key={p.title} sx={{ mb: 3, maxWidth: '65ch' }}>
                  <CardTitle>{p.title}</CardTitle>
                  <Body sx={{ mt: 0.75 }}>{p.detail}</Body>
                </Box>
              ))}
              <StatusBanner variant="info">Every export of the ui package is Code Connected to its BONES component, so a designer inspecting the Figma library sees the code that renders it.</StatusBanner>
            </>
          ),
        },
      ]}
    />
  );
}
