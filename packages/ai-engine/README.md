# @ndg/ai-engine

Two things: the cee-lo table the website plays (`src/games/ceelo/table.ts`, imported as
`@ndg/ai-engine/ceelo-table`) and the offline NPC dialogue pipeline below. Tests sit beside the
engine (`pnpm test`). The battle built on the table (`battle.ts` and `cards.ts`) left the repository
on December 5, 2026; `docs/handoff/2026-12-05-battle-retired.md` says where it was. Pruned on 2026-09-19 to what those import.

Chess tablebase-style dialogue system for NEVER DIE GUY. Pre-computes contextual NPC responses using Claude, indexes them for O(1) runtime lookups.

## Philosophy

Like Syzygy tablebases in chess - expensive offline computation, instant runtime retrieval.

```
OFFLINE (Claude + Simulation)     RUNTIME (Instant Lookup)
         |                                  |
    500+ days sim                    Player context
         |                                  |
    Claude generates                 Hash to bucket
         |                                  |
    Extract & index          -->     O(1) chatbase hit
         |                                  |
    chatbase/npcs/*.json             Contextual response
```

## Core Systems

### Player Profile (`src/player/`)
- **4 Archetypes**: aggressive, defensive, chaotic, balanced
- **Story Beats**: Memorable moments with TTL decay (close-call, crushing-victory, etc.)
- **Debt Tension**: Escalating levels (none/minor/notable/threatening)

### Chatbase (`src/search/`)
- **Triggers**: Match responses by archetype, story beat, debt, mood
- **Scoring**: Weighted relevance based on context match
- **Variables**: `{{debtAmount}}`, `{{winStreak}}`, `{{playerName}}` substitution

### Simulations (`scripts/`)
- `npc-eternal-days.ts` - NPC daily life sim with Claude dialogue (the canon loop)
- `extract-chatbase.ts` - Extract dialogue logs to indexed chatbase
- `npc-chatbase-restock.ts`, `audit-chatbase-quality.ts`, `npc-pregame-chatter.ts` - the rest
  of the wired scripts

## Quick Start

```bash
# Generate dialogue with Claude (needs ANTHROPIC_API_KEY)
npm run sim:eternal:claude

# The canon legs: claude-opus-5-5 at low effort unless told otherwise
pnpm sim:canon:day
CANON_MODEL=claude-sonnet-5-5 CANON_EFFORT=medium pnpm sim:canon:day

# The year away: the plan (free), the next seven days, then the extraction
pnpm sim:year
pnpm sim:year:run
pnpm sim:year:extract

# Extract to chatbase
npm run sim:extract
```

## Output Structure

```
logs/
  eternal-{timestamp}/
    days/*.md           # Daily dialogue logs
    player-profile.json # Cumulative profile
    final-state.json    # Full simulation state

chatbase/
  manifest.json         # Index metadata
  npcs/
    mr-kevin.json       # Per-NPC dialogue entries
    stitch-up-girl.json
    ...
```

## NPM Scripts

| Script | Description |
|--------|-------------|
| `sim:eternal` | Run eternal simulation (no Claude) |
| `sim:eternal:claude` | Run with Claude dialogue generation |
| `sim:extract` | Extract logs to chatbase |
| `sim:chatter` | Pre-game chatter sim |

## Key Types

```typescript
// Player profile for adaptive dialogue
interface PlayerProfile {
  playerName: string;
  archetype: 'aggressive' | 'defensive' | 'chaotic' | 'balanced';
  winStreak: number;
  lossStreak: number;
  storyBeats: StoryBeat[];  // Decaying memorable moments
  debtsTo: Record<string, number>;
  rescuedBy: Record<string, number>;
}

// Chatbase entry with triggers
interface ChatbaseEntry {
  text: string;
  speaker: { slug: string; name: string };
  triggers?: {
    playerArchetype?: PlayerArchetype;
    debtTension?: DebtTension;
    recentStoryBeat?: StoryBeatType;
  };
}
```

## Integration

```typescript
import { tableReducer, createTableState, housePolicy } from '@ndg/ai-engine/ceelo-table';
import { createSeededRng } from '@ndg/ai-engine/seeded-rng';

// The runtime lookup engine was deleted with the run; the website ships no NPC
// dialogue today. chatbase/npcs/*.json is still exported at
// @ndg/ai-engine/chatbase/npcs/* for whatever reads it next.
```

## Status

- [x] Player profile system (archetypes, story beats, debt tension)
- [x] Chatbase extraction with trigger tagging
- [x] Lookup engine with weighted scoring
- [x] Claude integration for dialogue generation
- [x] Cee-lo table engine on the website (`/play`)
- [ ] NPC dialogue on the website (parked; the lookup engine is in git history)
