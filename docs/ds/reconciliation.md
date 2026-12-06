# Design system reconciliation ledger

Worklist for converging the BONES Figma design system and the code design system
(`@neverdieguy/tokens` + `@neverdieguy/ui`). Seeded during the Code Connect pass.

## Source of truth

- **Token values:** code wins. Canonical set lives in `packages/tokens/src/index.ts`,
  which the apps' themes read (`apps/web/src/theme.ts`, `apps/bones/src/site/theme.ts`).
  `design-system/tokens/*.json` was the original brand export (Inter and the 4/8/12 radii);
  nothing read it, and it was deleted on September 30, 2026 (git has it). The live site runs the package's values.
- **Structure / tightness:** Figma (BONES) is the reference for which tokens are
  load-bearing. The curated package deliberately drops game-only tokens.
- When code and Figma disagree on a value, **correct the Figma variable** to match the
  canonical value (a cheap structural edit in a `use_figma` session). Do not change code
  to match Figma unless a row below is explicitly marked as a deliberate redesign.
- **Deliberate redesigns toward Figma so far: two.** The rarity ramp (settled September 19,
  adopted in code September 30) and the 3px radius ramp (creator, September 30). Both are
  recorded under "The September 30 sync" below.

## Status: Code Connect entitlement (resolved)

Code Connect requires a Dev/Full seat on a Figma Organization or Enterprise plan. The
workspace was upgraded to Organization (Dev seat) on 2026-06-19, unblocking it.

`DataBadge` (60:16) is mapped and `figma connect parse`-validated; `@figma/code-connect` is
a devDep of `@neverdieguy/ui`. The one remaining step is `figma connect publish` with a
Figma token to push the mapping to Dev Mode - see "Go live" at the bottom.

## Token drift

**Resolved 2026-09-14.** The BONES column below was working notes; the live variables have
now been read directly and the notes were wrong twice - `primary` was actually `#0064df`
(not `#3b82f6`) and `error` was `#f02d2d` (not `#ff4444`). Figma was also disagreeing with
itself: the Foundations swatch captions are unbound text layers and had drifted from the
variables they label.

Every colour row below except the rarity ramp has been pushed into Figma, and the captions
are regenerated from the variables. What follows is the record of that pass, not a to-do.

| Token | Canonical (code) | BONES (per notes) | Status |
|-------|------------------|-------------------|--------|
| bg / default | `#0a0a0a` | `#0a0a0a` | match |
| bg / paper | `#1a1a1a` | `#141414` | **done** |
| bg / elevated | `#242424` | `#1e1e1e` | **done** |
| border | `rgba(255,255,255,0.12)` | `#2a2a2a` | **done** |
| text / primary | `#ffffff` | `#f5f5f5` | **done** |
| text / secondary | `rgba(255,255,255,0.7)` | `#a0a0a0` | **done** |
| text / disabled | `rgba(255,255,255,0.5)` | `#5c5c5c` | **done** |
| primary | `#E90441` (red) | `#0064df` (blue, live) | **done** - consumers rebound to `info` first, see below |
| success | `#30d158` | `#22c55e` | **done** |
| warning | `#ffd60a` | `#ffaa00` | **done** |
| error | `#ff453a` | `#f02d2d` (live) | **done** |
| secondary | `#00e5ff` (cyan) | `#a855f7` (purple) | **done** - cyan, per the code-wins rule |
| rarity / common | was `#9e9e9e` | `#9aa3ad` | **adopted in code** 2026-09-30 |
| rarity / uncommon | was `#4caf50` | `#22c55e` | **adopted in code** |
| rarity / rare | was `#2196f3` (blue) | `#06b6d4` (cyan) | **adopted in code** |
| rarity / epic | was `#9c27b0` | `#c850e0` | **adopted in code** |
| rarity / legendary | was `#ff9800` (orange) | `#f3d24a` (gold) | **adopted in code** |
| rarity / unique | was `#e91e63` | `#ec4899` (alias of accent/pink) | **adopted in code** |

### Decisions

- **`info` accent (the blue). Settled.** The blue was never a primary rebrand: in BONES it
  painted the Button's Ghost and Text variants and the whole Link component, which is the
  job the code calls `info`. `primary` could not simply be set to red while those pointed at
  it, so the order mattered - an `info` variable (`#3b82f6`) was created, all 12 consumers
  were rebound to it, and only then did `primary` become `#E90441`. The Button set is
  pixel-identical afterwards: Ghost and Text kept their blue, and Contained kept its white
  because it binds no variable at all.
- **`secondary` cyan vs purple. Settled** as cyan `#00e5ff`, by the code-wins rule. Note this
  closes a row previously marked "decision needed" rather than deferring it again.
- Still open: `info` (blue) vs the legacy `secondary` (cyan) vs `status.info` (cyan) is a
  redundancy in the *code's* vocabulary - three names, one interactive accent. Figma now has
  one `info`, so the cleanup is code-side.
- **Rarity ramp. Settled toward Figma.** The BONES ramp (cyan rare, gold legendary) was
  settled as the source on September 19, 2026 and adopted by `@neverdieguy/tokens` on
  September 30; the neverdie.design Colour page says so.

## Prop-model drift

| Component | Figma (BONES) | Code (before) | Resolution |
|-----------|---------------|---------------|------------|
| DataBadge (60:16) | `Rarity` variant: Common..Legendary | `color`: primary/secondary/... | **Done.** Added optional `rarity` prop to `@neverdieguy/ui` DataBadge; when set it tints from the rarity ramp and overrides `color`. Backward compatible. Code Connect maps `figma.enum('Rarity', ...)` -> `rarity`. |
| StatCard (62:1032) | no variants; value over uppercase label | `value`, `label`, `icon` | **Done.** Static mapping; value/label read via `figma.string`. |
| ListItemRow (62:6) | no variants; name + meta + trailing value | `primary`, `secondary`, `action` | **Done.** Static mapping; `primary`/`secondary` via `figma.string`, trailing value as `action`. |
| SettingRow (71:25) | `Control`: Switch / Chevron / Value | `title`, `description`, `checked`, Switch | **Partial.** Mapped only `Control=Switch` (matches code). Chevron + Value controls have no code home yet - see below. |
| Page Header (71:1165) | `Breadcrumb=Show\|Hide` x `Action=None\|Button`; breadcrumb + page title + Button | none previously | **Done.** Built `PageHeader` in `@neverdieguy/ui` (breadcrumb trail + bold title + `action` slot). Code Connect maps `figma.enum('Breadcrumb', ...)` -> `breadcrumbs` and `figma.enum('Action', ...)` -> `action`. The Figma display name keeps the space ("Page Header", intentional); the code identifier is `PageHeader` - the mapping binds by node id, so the names need not match. |

### Core interactive components (built + mapped)

New `@neverdieguy/ui` components, each a thin MUI wrapper styled from canonical tokens,
mapped to its BONES node:

| Component | BONES node | Variant -> prop mapping |
|-----------|------------|-------------------------|
| Button | 6:10 | `Style` -> `variant` (Contained/Outlined/**Ghost**/Text/Destructive; Figma says Ghost, the code prop is still `subtle`, and the mapping bridges them); `Size` -> `size`; `State=Disabled` -> `disabled`. Start/End icon booleans left to code `startIcon`/`endIcon` slots. |
| Switch | 22:7 | `State=On` -> `checked`; `Size` -> `size`. Red when on (brand primary), not green. |
| Checkbox | 83:12 | `State` -> `checked` / `indeterminate` / `disabled`. Checked = primary red. |
| IconButton | 84:1409 | `State=Disabled` -> `disabled`; icon is a code child. |
| Link | 102:1373 | interaction-state variants -> one static example; uses the `info` accent. |
| Tab | 60:857 | `State` -> `active` / `disabled`. Single tab item; compose a row for a bar. |
| Textarea | 86:16 | `State=Error` -> `error`; multi-line field. |
| Select | 84:42 | `State` -> `error` / `disabled`; options are a code concern. |
| LinearProgress | 60:813 | `Color` -> `color` (Primary/Success/Warning/Error). |
| Chip | 8:22 | `Style` -> `variant` (solid/outline); `Color` -> `color`. |
| TextField | 10:17 | `State=Error` -> `error`; single-line input (BONES renamed Input -> "Text Field"). |
| BaseCard | 9:8 | `Surface` -> `surface` (paper/elevated); `State=Hover` -> `hover`. Added `surface` prop. |
| MenuButton | 32:25 | `Color` -> `color` (red/yellow/neutral/blue); `State=Disabled` -> `disabled`. Two-line action button. |
| MenuItem | 85:15 | `State` -> `selected` / `disabled`. Paired with a `Menu` container. |
| Autocomplete | 87:21 | static example (Default/Open are runtime states). |
| Drawer | 73:867 | side-panel shell; body is a code slot. |
| DataTable | 89:225 | `State=Loading` -> `loading`; generic columns/rows table. |

### Gotcha: `figma.string` needs a real text property

`figma.string('X')` binds to a Figma component **text property** named `X`, not to an arbitrary
text layer's contents. None of the BONES components expose text properties, so every
`figma.string` call failed server-side validation ("property ... does not exist"), and because
`figma connect publish` is **all-or-nothing**, one bad mapping aborted the entire batch (the
batch-2 publish failed this way - only DataBadge, which uses `figma.enum`, was live). Fix: use
`figma.enum` for variant props and inline sample text directly in the `example`. The workflow now
runs `figma connect publish --dry-run` on PRs so this is caught before merge, not after.

### Prop-model gaps
- **SettingRow Chevron / Value controls. Done** (September 30): `control?: 'switch' |
  'chevron' | 'value'` with `value` and `onClick`, and one mapping per `Control` variant.
- **PageHeader action slot.** The BONES `Action=Button` variant renders the BONES Button; code
  `PageHeader` takes `action` as a `ReactNode` slot so the page owns its button. The mapping's
  example still passes a raw `<button>`; it can pass the ui `Button` now that it exists.
- **Button icons.** `Start icon?` / `End icon?` stay unmapped: the icon is whatever the screen
  passes to `startIcon` / `endIcon`, and Code Connect must not hardcode one.

The draft mapping lives in `packages/ui/src/DataBadge.figma.tsx` (Figma property names are
per the documented spec, to be confirmed against the live component post-upgrade).

## Go live

- [x] Upgrade to Organization + Dev seat (2026-06-19).
- [x] `@figma/code-connect` added as a devDep of `@neverdieguy/ui`.
- [x] Confirmed live props via `get_context_for_code_connect`: node 60:16 has one `Rarity`
      variant (Common..Legendary); the label is the rarity word, mapped from the same variant.
- [x] `DataBadge.figma.tsx` authored and `figma connect parse`-validated (source resolves to
      the private-repo blob URL).
- [x] **Publish:** CI publishes on merge to `main` (`.github/workflows/code-connect.yml`), with a
      dry run on PRs and a weekly scheduled dry run that watches the token.
- [x] Correct the Figma variables per the token-drift table (2026-09-14; the rarity ramp went the other way on 2026-09-30).
- [x] Map every `@neverdieguy/ui` component (28, 32 mappings; MenuButton's second, the Sans face as a link, on September 30, 2026).

## The September 30 sync

A pass over the three surfaces (Figma, the packages, neverdie.design), from a cloud session.

- **Radius: the 3px ramp, toward Figma.** The creator restored an earlier decision: `sm 3, md 6,
  lg 9, xl 12, full`. `tokens.radius` took those values (it had drifted to 4/8/12), the ui
  components moved onto them (Button and fields `md`, BaseCard `lg` instead of a literal 30px,
  DataTable and MenuButton `xl`, IconButton round and DataBadge a pill as in BONES), and the
  apps' MUI shape unit is `md`, so every `sx` radius of 1, 1.5, 2 lands on 6, 9, 12. In Figma,
  266 corners across 37 components were bound to `radius/*` (4 to sm, 6 and 8 to md, 9 to lg,
  12 and 16 to xl, anything round to full). Left unbound on purpose, because their code corners
  are literal pixels in app CSS or game art and binding would move them off what ships:
  Infobox, Wiki Article Card, Link Preview, Cite Mark, Bill, Table Button, Marquee Sign, D6.
- **Space.** The Figma `space` collection held misnamed values (`space/15` was 16, `space/32` was
  48) and bound nothing. It now holds the code contract exactly, `space/4` to `space/64`.
- **Code syntax.** Every Figma variable with a package token carries it as its WEB code syntax
  (`tokens.colors.background.paper`, `tokens.space[24]`, `tokens.radius.md`), so Dev Mode names
  the token. `color/rarity/unique` lost its stray prefix.
- **Text styles.** Renamed from Heading 0 to 6 to the roles (`Role / Page title`, `Role /
  Article title`, `Role / Section title`, `Role / Subheading`, `Role / Control`, `Role / Label`,
  the Display tiers, `Role / Mobile / …`); Heading 1 had been the article title while the theme's
  `h1` is the page title. Each style's description names its token, CSS variable and MUI
  variant. `Theme / h4`, `Theme / h6` and `Mono / Label` are the three with no role.
- **Figma-only variables, kept.** `accent/bone`, `accent/lime`, `accent/cyan`, `accent/pink`,
  `accent/gold` are design-side accents with no package token, and `game/*` mirrors app-local
  constants (`MONEY` in `screens/table/MoneyPile.tsx`, `BUTTON_COLORS.go` in `TableMachine.tsx`).
- **Code Connect gaps closed.** DataBadge `Unique`, LinearProgress `Secondary` (the code gained a
  `secondary` colour), IconButton `Size`, Button's `Text` property as the label, MenuButton's
  `Button` and `Subtitle` layers with `Subtitle?`, SettingRow's three controls.

## Next components to map

Every `@neverdieguy/ui` component is mapped. Since September 30, 2026 (cloud task 7) so are the
published BONES components whose code lives only in the app, from `apps/web` with its own
`figma.config.json` and its own dry run and publish step in `code-connect.yml` (20 mappings,
beside each component as `*.figma.tsx`):

- **Chrome:** Footer (57:15, `AppFooter`), Top Bar Mobile (57:17, `AppTopbar`), Nav Rail
  (49:6073, `AppSidebar`, `Property 1` Default or Collapsed as `expanded`), Drawer / Mobile
  (455:1591, `AppSidebar` with `isMobile`), all in `apps/web/src/components/layout/`.
- **Wiki:** Infobox (440:1637, `ArticleInfobox` in `ComicWiki.tsx`; `Status` is the reader's
  toggle, state and not a prop, so unmapped), Wiki Article Card (440:1658, `WikiArticleCard`,
  `Chip` as `showCategory`), Link Preview (361:1168, `LinkPreview`; `Kind` is chosen by the link
  hovered, so unmapped), Cite Mark (361:1192: Page is `SpreadCite` in `ComicWiki.tsx`, Note is
  the inline note mark and names no component).
- **Game UI:** Bill (318:918, `MoneyPile` with one bill: the Figma bill, with its corner
  denominations and face, is the felt's bill, internal to the pile; `BillIcon` is the shop's
  icon-size bill), Table Button (318:927, `ActionButton`, one mapping per `Color`), Marquee Sign
  (318:928, `MarqueeSign`), Beat Chip (318:1407, `Pill`, one mapping per `Beat`, `State` as
  `active`), D6 (326:1463, `DiceShape` with six sides, `Value` as `value`). Since cloud task 24 the
  table draws its dice as the battle's shapes (`DieShape`); the D6 mapping moves there when BONES
  redraws the D6 set, and `DiceShape` goes.

What is left, with no code home in the package and no mapping yet:

- **Dialog** (335:1677) and **Tooltip** (335:1703): raw MUI in the app (`TablePauseDialog`,
  `SoulOfferDialog`, `StitchDialog`; the MoneyPile tooltip). Candidates for the package.
- **Item Card** (230:1579) and **Full Art Card** (234:1575): the shop shelf in `BsHits.tsx` and
  the portrait card in `DraftScreen.tsx`.
- **Retired, nothing to map:** HaloIcon, Dice, the run's HUD pieces, Game Dialogue, NPC Dialog,
  and the `(retired) *-cards` sprite sets.

## The November 19 sync

A pass over the three surfaces before release, on this machine, with the creator's four
decisions: neverdie.design mirrors the index of the Figma file; the brand red is `primary`
(`#E90441`); the public version is 1.0.0 everywhere; the file keeps the name BONES v2.

**Values.** All 46 variables were read and compared with `packages/tokens`: every one with a
token matches. `apps/bones/src/site/figma-index.json` now holds that reading, and
`registry.test.ts` (`pnpm test:bones`, in CI) fails when the tokens move away from it.

**Bindings corrected in Figma, toward the code.** A component bound the wrong variable in four
places, and each showed the wrong red or yellow:

| Component | Was | Is | Why |
|---|---|---|---|
| `ndg-brand-wordmark`, `ndg-brand-skull-icon`, `hero-corp-brand-lockup`, the 11 `Color=Red` variants | `error` (`#ff453a`) | `primary` | The creator: the brand red is `#E90441` |
| Switch, `State=On` | `error`, and a raw `#ff4444` | `primary` | `Switch.tsx`: red when on is the brand primary |
| Base Card, `State=Hover` border | `error` | `primary` | `BaseCard.tsx` hover border |
| Menu Button, `Color=Yellow` | `accent/gold` (`#f3d24a`) | `warning` (`#ffd60a`) | `MenuButton.tsx`: yellow is `warning` |
| Nav Rail, the selected item | raw `#e90441` | `primary` | Same value, now bound |

Button's Destructive is `error` in both, which is right; the Colour page said `primary` and
was corrected.

**Structure, toward Figma.** The site's registry (`apps/bones/src/site/nav.ts`) takes the
index's five groups (Input, Surfaces and layout, Navigation, Data display, Play), its names
(Tabs for the export `Tab`) and its order. The eight indexed pieces with no export in the
package (Infobox, Wiki Card, Chrome, Dialog, Tooltip, Link Preview, Cite Mark, Game UI) have
pages built from exports of their component sets (`apps/bones/public/figma/`, at 1x). The
Icons and Logo pages mirror the index's raw assets: the icons are the `Sharp` modules of
`@mui/icons-material`, which is what the set's description says it is drawn in, and the site's
own icons moved from Rounded to Sharp to obey that.

**Added to the file.** On Foundations, a swatch for each of the 15 colour variables that had
none (the rarity ramp, `accent/bone`, `accent/gold`, `game/*`), bound to its variable, and a
Space section with one square per `space/*` variable, sized by binding. On the index, a docs
link on the ten rows whose pages now exist. On 19 component sets, the documentation link to
their neverdie.design page; on seven, the dead `neverdieguy.com/design-system` link removed.
The cover and the index's meta chip read v1.0.0.

**Removed from the file.** A hidden text layer on Foundations (`309:13`) that was not part of
the library.

**Marked retired, the creator the same day.** Game Dialogue and NPC Dialog stay in the file,
marked as the other retired pieces are: `(retired)` in the name, 35 percent opacity, a
description that opens "Retired.", and the word on their index rows. The three loose scraps on
the Game Dialogue page (`239:912`, `240:954`, `240:957`) are kept, named and dimmed the same
way. His reason: the comic has portraits now, so dialogue is no longer held to these two frames.

**Left for the creator, each a decision.**

- **Sample copy from the nine-room run. Settled** (the creator, the same day: "any old stuff like
  that lets aim to get rid of it"). Item Card, Full Art Card, Select, Autocomplete, Textarea, Page
  Header, List Item Row, Data Table, Status Banner and Setting Row now carry copy from the battle's
  real cards (`packages/ai-engine/src/games/ceelo/cards.ts`) and the site's own examples. Drawer is
  the shell the code is, a title, a close and a body slot; the NPC chat it held sits beside the
  set as `(retired) Eternal Stream`. On Examples, the Home, Wiki Inner, Diepedia Table and B's
  Hits Shop screens moved to the Retired section. What still shows the old game is the cover
  (Die, Restart, DEATHS, THROW, TRADE and the polyhedral dice), which is the creator's to redraw.
- **Looks that differ. Settled toward the code** (the creator: "whatever is closest to the STAGING
  app is the truth there"). In Figma: Menu Item selected is red text and a check with no fill;
  Stat Card is `Role / Stat` over a sentence-case `Role / Label` on the paper card with the `lg`
  radius; Status Banner is a tint of its color with no border, at the code's paddings; Icon Button
  has no ring; Text Field has the label resting in an empty field and on the top border when
  focused or filled, with the help line indented under it. The focus color of Text Field,
  Textarea, Select and Autocomplete is `info` in Figma now, as in code. One fix went the other
  way: a focused Text Field drew a red label over its blue outline, and the label follows the
  outline now (`TextField.tsx`).
- **Icon cut in the app. Settled** (the creator, the same day: "sharp is correct"). The 41 Rounded
  and plain imports in `apps/web`, `apps/hero-corp` and `packages/ui` are Sharp now, and
  `registry.test.ts` holds every import to it. Three hollow glyphs stay Outlined, because the
  Sharp cut would fill them: `BookmarksOutlined`, `LightModeOutlined`, `DarkModeOutlined`.
- **Names.** The sets `IconButton`, `DataTable`, `LinearProgress` and `MenuItem` are spelled as
  code; the index and every other set use spaced names. `Wiki Article Card` is `Wiki Card` in
  the index.
- **Stale lines in the file.** The Infobox sample reads "Volume 1, through Issue 7"; the index
  says Linear Progress has four colours (it has five).
- **Item sprites and retired screens.** Whether the three Item Sprites pages and the Retired
  section of Examples go out with the Community file.
- **Motion.** The file has no motion variables; the site's Motion page is code only.

## The November 21 type swap

BONES v2's 25 text styles and every text layer that set a face directly moved from the licensed Pangram
Pangram families to the company's own, cut for cut (NDG Sans, NDG Mono, NDG Pixel), with size, line height and
tracking unchanged. The three apps set the same cuts (`scripts/fonts/ndg-suite/app.py`). The style names, the
roles and `tokens.fonts` did not change: the aliases were already the NDG names. Left: one retired quote box in
PP Migra Italic, the library's publish, and new exports of the site's Figma pictures. The record is
`docs/handoff/2026-11-21-ndg-type-suite.md`.

The same evening's component sweep brought three pieces up to the app: D6 (a shape per number as a sprite,
with a `Role` property for its colour), the Marquee Sign's ring of whole bulbs, and a new Bottom Nav set for
the phone's tab bar. Bottom Nav is not in the index, the site's registry or Code Connect yet; the handoff has
the node ids and what was left alone.

Then the rail and the retired pieces. `tokens.opacity` is new (`selected`, `selectedHover`) with an `opacity`
variable collection in Figma, because a paint's own opacity over a colour variable is dropped in an instance:
a tint is a layer with a bound opacity. The Nav Rail's properties are `Expanded` and `Current`
(`AppSidebar.figma.tsx` reads `Expanded`). Everything named retired is deleted, the Game Dialogue page with it.

Later that day the article title moved to the pixel face, on the creator's word: `tokens.type.articleTitle`
is NDG Pixel 700 at 48 on a desk and 36 on a phone (two screen pixels to a font pixel at 48), 100% line
height and Display 0's 2% tracking, the sizes of the pixel page titles. `--type-article-title` follows in
both apps' `type-tokens.css`, with `--tracking-display` for its tracking; the reader's "The book is on its
way" title reads the same role. **Figma is behind:** `Role / Article title` and `Role / Mobile / Article
title` in BONES v2 are still NDG Sans Semibold at 40 and 32 until they are changed to match.

That evening the wiki's headings grew and lost their tracking, on the creator's word: `tokens.type.articleTitle`
is 56 on a desk and 42 on a phone with no tracking (`--type-article-title` in both apps), and the Diepedia's
own title reads the same role. Inside an article the section headings are 32/38 (28/34 on a phone) and the
subsections 22/28, set in `comic-wiki.css` over `--type-h2` and `--type-h3`, which stay the site's. 56 is not
a whole multiple of the pixel face's grid, so the title's pixels are no longer square to the screen's.
**Figma is behind** on all of it.

Later the same day the section headings came back down, on the creator's word, because the sans at 32 competed
with the pixel title: a section is 1.6rem, 25.6/32, on a desk and a phone alike, and a subsection reads `--type-h3` as
it is, 20/26 (18/24 on a phone), still with no tracking and still set in `comic-wiki.css`. The fourth level
stays the prose size at Medium.

On November 21, 2026 the Empty State (639:718) took two properties, on the creator's word. `Direction`
(Column, Row) is a variant: Row sets the skull beside the words, the words left, for a table, whose rows read
across, and the Diepedia's index turns its empty state on its side in the table view. `Suggestions` is a
boolean over a row of Try and three Chips (Solid, Neutral): the index offers three articles with his drawing,
picked at random, as link chips. Moving the words into the Row variants' `Words` frame dropped their property
bindings, which were set again by hand. The Data Table's `State=Empty` (89:5) draws the Empty State at
Direction=Row with Suggestions on, and `DataTable` in code draws it on its side (`emptySuggestions` is new).
`EmptyState.figma.tsx` maps both properties.

Later on November 21, 2026 the tracked pixel titles lost their tracking, on the creator's word: the 2% is for
the game's all-caps buttons and figures, not for a page's one big word. The web app's `type.pixelTitle` and
`--type-pixel-title` are gone, and About, Help, Settings, Terms, Privacy, Download, Before Never Die Guy, the
Diepedia and the shelf's Volume 1 all read the article title (56/56, 42/42 on a phone, no tracking). On
neverdie.design the BONES wordmark in the shell, on the home page and on the closed page is untracked too.
`display0` and the game's `hero` keep their 2%. The Empty State takes `replay` in code, which moves the jaw
again under the same skull; it is behaviour, with no Figma property. **Not yet done in Figma:** if a tracked
pixel page title style exists in the BONES file, it should lose its tracking to match.
