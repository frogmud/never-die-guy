# Type

The three apps set NEVER DIE GUY's own typefaces, the NDG suite. The licensed Pangram Pangram kit
that stood here from September 24 to November 21, 2026 is gone from the repository: its fonts, its
sheets, `scripts/fonts/build-kit.py`, its manifest, its specimen and its proofs. Git has them, and
the purchase archive is in the private workspace (`../fonts/`). **Do not bring a file of it back**:
`scripts/release/export-public.test.mjs` fails a tracked file under any `fonts/pp/` folder.

- **The record of the suite, round by round:** `ndg-suite-plan.md`, and
  `docs/handoff/2026-11-21-ndg-type-suite.md` for the state.
- **The fonts:** `ndg-sans/` (eight cuts), `ndg-mono/` (two), `ndg-pixel/` (one) and `ndg-comic/`
  (six: Comic and Comic Compact, 0.103 from the creator's final pack, with the drawn 0.100 build in
  `ndg-comic/drawn/`). Each holds the TTFs to install and the WOFF2s the apps load. The
  `proofs/` folders, pictures from the rounds, were removed on December 5, 2026: some set a face
  beside the licensed one, and all were shot from specimen pages that loaded the kit.
- **The drawings and builds:** `scripts/fonts/ndg-pixel/` and `scripts/fonts/ndg-suite/`
  (`build.py sans|comic|mono [--check]`).
- **Into the apps:** `python3 scripts/fonts/ndg-suite/app.py [--check]` copies each app's cuts into
  its `public/fonts/ndg/` and writes its `src/styles/ndg-faces.css` and the preloads in its
  `index.html`, every address with its file's hash. Run it after any build of a face.
- **In code:** never a family string. `tokens.fonts.*` in TypeScript, `var(--font-*)` in CSS; the
  role ramp is `tokens.type`, mirrored as `--type-*` in each app's `styles/type-tokens.css`.
  Weights are 300 (the Diepedia's prose), 350, 400, 500 and 600; there is no 700 and a request for
  one resolves to 600. `font-synthesis: none` everywhere.
- **Copy:** sentence case, no em dashes, Never Die Guy in text and HERO CORP as a name.
