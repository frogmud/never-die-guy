# @ndg/ai-engine

The cee-lo table the website plays at `/play/table`. The engine is a pure reducer: it never rolls, so the screen hands in the dice and a test can hand in fixed ones.

```typescript
import { tableReducer, createTableState, housePolicy } from '@ndg/ai-engine/ceelo-table';
import { createSeededRng } from '@ndg/ai-engine/seeded-rng';
```

| Path | What it is |
| --- | --- |
| `src/games/ceelo/table.ts` | The rules, the house's policy and the words of the Rules card |
| `src/games/ceelo/dice.ts` | What a roll is worth |
| `src/core/seeded-rng.ts` | The seeded dice |
| `src/npcs/`, `src/player/`, `src/search/` | The cast's definitions and the types of the offline dialogue work. The website imports none of them |

Tests sit beside the engine: `pnpm test`. The package is the site's own and is not published to npm.
