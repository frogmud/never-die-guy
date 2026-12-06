# @neverdieguy/ui

Presentational React components for the BONES design system, built on MUI 7 and [`@neverdieguy/tokens`](https://www.npmjs.com/package/@neverdieguy/tokens). Buttons, chips, cards, badges, form controls, a data table, a drawer. Context-free: every component takes props and renders.

```tsx
import { Button, MenuButton, DataBadge } from '@neverdieguy/ui';

<Button variant="contained">Read comic</Button>
<MenuButton title="Play the dice game" subtitle="Five rounds" color="red" />
<DataBadge rarity="legendary" label="Legendary" />
```

```bash
npm install @neverdieguy/ui @neverdieguy/tokens @mui/material @mui/icons-material @emotion/react @emotion/styled
```

Peer dependencies: `react`, `react-dom`, `@mui/material`, `@mui/icons-material`, `@emotion/react`, `@emotion/styled`. The tokens package is a dependency and is released with this one at the same version. Inside the monorepo it is a `workspace:^` link, which `pnpm publish` writes out as a caret range on that version.

Each component carries a Figma Code Connect mapping (`*.figma.tsx`) to its BONES component, published from CI so Dev Mode shows this code, and the BONES variables carry the `tokens.*` names as their code syntax. The Figma library is design's view of the same system; code owns token values, Figma owns structure, with two recorded exceptions where the code adopted BONES: the rarity ramp and the 3px radius ramp.

Reference site: [neverdie.design](https://neverdie.design), the BONES site (`apps/bones` in the monorepo), which renders every component from this package and the tokens behind it.

MIT. Part of the [NEVER DIE GUY](https://github.com/frogmud/never-die-guy) monorepo.
