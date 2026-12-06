# @neverdieguy/tokens

The design tokens behind [neverdieguy.com](https://neverdieguy.com): the BONES palette, the type ramp, spacing, radius, fonts and motion, as plain TypeScript objects. No runtime, no CSS, no framework.

```bash
npm install @neverdieguy/tokens
```

```ts
import { tokens, colors, spacing } from '@neverdieguy/tokens';

tokens.colors.primary;   // '#E90441', the brand red
spacing.md;              // 16
tokens.fonts.gaming;     // '"NDG Pixel", "m6x11plus", monospace', the pixel display face
tokens.type.body1;       // { face: 'primary', size: [18, 17], leading: [29, 27], weight: 350 }
tokens.space[24];        // 24, a step of the spacing contract
tokens.radius.md;        // 6, the 3px ramp: 3, 6, 9, 12, full
tokens.opacity.selected; // 0.125, the brand red behind a selected row; selectedHover is 0.19
```

Code is the source of truth for values and the BONES Figma library follows it, with two recorded exceptions where the code adopted BONES: the rarity ramp and the 3px radius ramp (docs/ds/reconciliation.md). `fonts` names stable aliases (NDG Sans, NDG Mono, NDG Pixel, NDG Comic, NDG Editorial) with system fallbacks. The faces behind them are NEVER DIE GUY's own and are not bundled: they ship with the sites, not with these tokens, so a consumer without them gets the fallback stack. Article prose is 350 (Book), supporting text and labels 400; bold is 600.

Reference site: [neverdie.design](https://neverdie.design), the BONES site (`apps/bones` in the monorepo), which renders every component from this package and the tokens behind it.

MIT. Part of the [NEVER DIE GUY](https://github.com/frogmud/never-die-guy) monorepo.
