# NEVER DIE GUY™

A comic about people going to work. A free dice game for their breaks.

[neverdieguy.com](https://neverdieguy.com/) is closed while the artwork is finished.

## The story

Never Die Guy works for HERO CORP. So do Keith Man, Mr. Kevin and Stitch-Up Girl. They know each other. They know the job.

Getting killed is a workplace expense. Coming back requires reconstruction, paperwork and someone to pay for it. HERO CORP employs the heroes, handles recovery and sells their image to the public.

Never Die Guy comes back at almost no cost. That makes him useful.

The comic follows an ordinary workday as it becomes harder to finish. People need help. Property gets damaged. The company keeps records.

## Read, play, look something up

The site holds the comic, its wiki and an arcade.

- **Read:** `/read` opens the comic. The shelf lists the issues; `/read?spread=<id>` opens the reader on a page.
- **Wiki:** `/wiki` covers the people, places and events. References open the source comic in a separate reader window. Production serves the release snapshot in `content/wiki/published.json`; the `staging` branch adds `content/wiki/staging/`, which is where the articles are while the site is closed.
- **Play:** `/play` opens the dice table, on every build.

HERO CORP supplies the advertisements.

## The dice table

Three dice. Five rounds each. Bank what you have or press for more.

| Roll | Result |
| --- | --- |
| 4-5-6 | Pays 10 and banks itself. On a press, raises the stake first and pays 10 times the new stake. |
| 1-2-3 | Ends the round with nothing. |
| Three of a kind | Pays 8. |
| A pair plus one | Pays the odd die, 1 through 6. |
| Anything else | Roll again. No charge, including on a press. |

After a scoring roll, **Bank** keeps the money. **Press** rolls again to beat the roll you hold. Each successful press raises the stake: 1, 2, 5, then 10. Ten is the cap, and a round pays its points times the stake.

A press that fails to beat the held roll ends the round with nothing, the same as a 1-2-3. Money banked in earlier rounds stays banked.

Most money after five rounds wins. A tie goes to one sudden-death round.

Play against the house or pass the screen between two people. Names only. No account.

Matches live in memory. The session purse keeps the bills a player has won through reloads using `sessionStorage`. Closing the tab ends the session. Beyond that, `localStorage` holds only the site's settings and the sound and animation switches. Nothing about a game is ever saved.

The table has no decision countdown and no timers in game flow. A result renders the moment it happens, and the only timing hook is the dice animation's end, which gates the house's next move. HERO CORP runs an ad between matches.

The engine is a pure reducer (`packages/ai-engine/src/games/ceelo/table.ts`). It never rolls: the screen rolls with a seeded generator and passes the dice in the action, so tests hand in fixed dice and React's StrictMode cannot advance the generator twice.

## The battle

The battle, a three-lane draft game built on the same dice rules, is retired. It left the repository on December 5, 2026, and `/play/table`, `/play/battle` and `/battle` each redirect to `/play`. Git history has it.

## Project structure

```text
apps/
  web/            # @ndg/web: game, wiki and comic reader
  hero-corp/      # @ndg/hero-corp: the company site
  bones/          # @ndg/bones: design system site for neverdie.design
packages/
  ai-engine/      # @ndg/ai-engine: the dice engine, NPC data and chatbase
  tokens/         # @neverdieguy/tokens: public design tokens
  ui/             # @neverdieguy/ui: public MUI component library
```

The `@neverdieguy/*` packages are the published design system. The `@ndg/*` packages stay private.

Every package builds with plain `tsc` to `dist/`, and consumers import the built output. After editing `packages/ai-engine`, `tokens` or `ui`, rebuild that package (`pnpm --filter <name> build`) before its changes reach the apps.

### HERO CORP

HERO CORP has its own app and hostname. Everything on that site exists inside the fiction.

It does not acknowledge the comic, reader, issue guides, creator or print shop. The game can advertise the company. The company does not advertise the comic. Running the site as a separate app with no shared shell or navigation makes the boundary structural; `pnpm test:hero-corp` guards the copy.

## Development

```bash
pnpm install         # Install dependencies
pnpm dev             # Run the web app and its workspace dependencies
pnpm dev:hero-corp   # Run the company site on port 5176
pnpm dev:bones       # Run the design system site on port 5177
pnpm build           # Build all packages
pnpm typecheck       # Check types
```

Tests use `node --test`:

```bash
pnpm test                    # Run the standard test suite
pnpm test:dependencies       # Dependency compatibility
pnpm test:wiki               # Wiki and reader checks
pnpm test:wiki:sources       # Wiki source packets against the content pipeline
pnpm test:web                # Web app checks
pnpm test:engine             # Game engine checks
pnpm test:hero-corp          # Company site and editorial boundaries
pnpm test:release            # Public export checks
```

The web checks include a route test that builds the app and mounts every route in jsdom at desktop and phone widths, as a preview build and as a production build, and fails on any throw or missing page title.

The workspace sets `minimumReleaseAge: 1440`. New npm releases wait a day before installation. This is a supply-chain cooldown, not a break: an install that fails on a fresh release will pass tomorrow.

`main` deploys production. `staging` is `main` plus the wiki's staging snapshot and deploys the preview.

### Out for art

Set `VITE_VACATION=1` at build time to replace every route with the "out for art" screen.

The variable lives in the Vercel project settings. Remove it and redeploy to reopen the site. Leave it unset for local development.

The closure covers routes. Files under `apps/web/public/` remain available at their URLs. The build also adds a `noindex` robots tag to the page, so a crawler that never runs scripts still knows the site is closed.

### Public export

The public repository is cut from this one by `scripts/release/export-public.mjs` following `scripts/release/public-manifest.json`. The export leaves out the private artwork ledgers, the font kit, the chatbase and the planning documents, and rewrites the lines that pointed at them. `pnpm test:release` checks that nothing private travels. Links below marked private point at files that stay here.

## Type

The sites set NEVER DIE GUY's own typefaces, the NDG suite, drawn in `scripts/fonts/`.

| Use | Typeface |
| --- | --- |
| Reading (the Diepedia's articles) | NDG Sans Light |
| Body text | NDG Sans Book |
| Headings | NDG Sans Semibold |
| Numbers and specifications | NDG Mono |
| Pixel interface elements | NDG Pixel Bold |
| Comic lettering | NDG Comic and NDG Comic Compact (loaded by no route yet) |

The sans has no 700 cut, so bold in the interface is Semibold 600 and a request for 700 resolves to it. Code never names a family string: it reads `tokens.fonts.*` or the `--font-*` CSS variables, and a build without the fonts falls through to the system stack.

The fonts are the publisher's own and are in this repository so the sites build. They are not part of the public packages, and the MIT licence on the code ([LICENSE](LICENSE)) does not cover them: all rights are reserved.

[Typography documentation](docs/typography/README.md) is the record. `scripts/fonts/ndg-suite/app.py` puts the cuts into each app.

## Tech stack

- **Interface:** React 19, Vite 7, MUI 7 and strict TypeScript.
- **Rendering:** DOM. No 3D library is installed.
- **State:** Pure game reducers through `useReducer`; React Context for sound and settings.
- **Dialogue:** Generated offline by the canon pipeline in `packages/ai-engine/scripts` and shipped as data. No runtime AI service.
- **Workspace:** Turborepo and pnpm.
- **Hosting:** Static Vercel deployment from `main`. No serverless functions.

## Documentation

- [Table engine](packages/ai-engine/src/games/ceelo/table.ts): reducer, house policy and rules.
- [In-app artwork](content/wiki/in-app.md): artwork inventory and release boundaries (private).
- [HERO CORP](apps/hero-corp/README.md): company site and editorial rules.
- [Current queue](docs/queue.md): remaining work (private).

---

NEVER DIE GUY™
