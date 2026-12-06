# The release's asset map

Every picture the production game and its chrome draw, so the creator can
replace artwork without touching game logic (October 17, 2026). Paths are from
the repository root; "drawn at" is in CSS pixels (a device at 2x draws twice
as many, and the desktop machine is zoomed down to fit, never up, by
`useFitZoom`). Nothing here is recoloured by CSS: every picture is drawn in
its own colours. A component changes its opacity, and one draws a shadow under
the picture, which a replacement is drawn under too: the bill's skull a
zero-offset drop shadow in the ink colour (`MoneyPile.tsx:166`).

A picture reaches the page one of two ways, and the way decides how it is
replaced:

- **By URL** (`/logos/...`, `/assets/...`): served from `apps/web/public/`.
  Replace the file under the same name; `vercel.json` caches `/logos/` and
  `/assets/` for a day and then stale-while-revalidate, so a visitor may see
  the old one for a day. The offline build cannot reach these.
- **Bundled** (`apps/web/src/assets/...`): imported by a component, so Vite
  hashes the file into the bundle (or inlines it as a data URL under 4 kB),
  and the offline build carries it. Replace the file under the same name, or
  change the import.

## The company skull: `ndg-skull-dome.svg`

Two identical copies (SHA-256 `e3f9c1dd...a145a` for both; keep them
identical): `apps/web/public/logos/ndg-skull-dome.svg`, by URL, and
`apps/web/src/assets/ndg-skull-dome.svg`, bundled, so the ad card and the
machines draw it from a file:// URL.

SVG, 903 bytes, `viewBox="0 0 50 56"` (25:28), one path with `fill="white"`
on a transparent ground, clipped to 48.6 x 54.97.

| Where | Drawn at | Notes |
|---|---|---|
| `apps/web/index.html:5` | the browser's tab icon | `rel="icon" type="image/svg+xml"` |
| `apps/web/index.html:19`, `:27` | social cards | `og:image` and `twitter:image`; see Missing |
| `apps/web/index.html:32`, `:130` | 56 x 56 | preloaded; the boot pulse before React mounts |
| `apps/web/src/components/layout/AppFooter.tsx:55` | 16 x 16, opacity 0.7 | beside "Property of HERO CORP", by URL |
| `apps/web/src/components/ErrorBoundary.tsx:67` | 80 x 80, opacity 0.6 | the error page, alt "Never Die Guy", by URL |
| `apps/web/src/screens/Vacation.tsx:35` | 96 x 96, opacity 0.9 | the closed-site page (`VITE_VACATION=1` only), by URL |
| `apps/web/src/components/HeroCorpAdCard.tsx:47` | 40 x 40, opacity 0.85 | every HERO CORP ad, bundled |
| `apps/web/src/screens/table/TableSidebar.tsx:71` | 40 x 44 | beside "Never Die Guy" on the sidebar's lobby tab, bundled |
| `apps/web/src/screens/table/MoneyPile.tsx:164` | 14 x 16, opacity 0.7, an ink-coloured zero-offset drop shadow (`:166`) | inside every bill's 26 px round face slot, when `BILL_FACES` has no face |
| `apps/web/src/screens/table/BillIcon.tsx:36` | half the icon's height | the wallet on the start screen and the bill's rungs on the Rules card |
| `apps/game-ios/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png` | 500 x 560 on a 1024 x 1024 `#0a0a0a` ground, no alpha | the iPhone app's icon, a PNG drawn from the bundled file by `apps/game-ios/scripts/art.py` |
| `apps/web/public/icons/icon-192.png`, `icon-512.png`, `apple-touch-icon.png` | the iPhone app's icon brought down to 192, 512 and 180 square | the installed site's icon, PNGs cut by `scripts/install/icons.py` |
| `apps/game-ios/ios/App/App/Assets.xcassets/LaunchSkull.imageset/` | 50 x 56 points (PNGs at one, two and three times) | the iPhone app's launch screen, centred on `#0a0a0a`; drawn by the same script |

A replacement keeps: white on a transparent ground (it sits on `#0a0a0a` and
on the green paper, dimmed by opacity in three places and never recoloured);
a mark that reads at 14 x 16 inside the bill and at 16 x 16 in the footer;
the name, which `index.html`, the `/logos/(.*)` cache rule and five
components spell out. The boxes are mostly square and the SVG centres in
them (`preserveAspectRatio` meet), so the 25:28 proportion is a choice, not a
requirement; the bill and the sidebars draw it 14 x 16 and 40 x 44, so a
squarer mark will sit a little narrower there.

The iPhone app's two pictures are copies in PNG, not references: after the
skull changes, run `python3 apps/game-ios/scripts/art.py` (`--check` fails
while they differ from what the file draws). The script draws straight lines
only and stops at a curve.

## The wordmarks

Both are the drawn lettering, white on a transparent ground, and both are
drawn as CSS backgrounds or `object-fit: contain` images, so a different
proportion letterboxes rather than stretches. They are the two heaviest
pictures on the first screen (about 58 kB gzipped each); a replacement should
be no heavier. Chrome lays a selectable text overlay over `<img>` lettering
and misreads it, which is why the stacked one is a background (`role="img"`
with the name as its label); keep that.

**`apps/web/public/logos/never-die-guy-stacked-tm-white.svg`**: SVG, 159,556
bytes, `viewBox="0 0 1233.28 722"` (1.708:1), two white groups
(`<g fill="#FFFFFF">`, the fill sits on the groups) of 380 paths in all.

| Where | Drawn at |
|---|---|
| `apps/web/src/screens/home/Home.tsx:92` | the home page's `h1`: full width up to 300 (phone) or 380 (from 600 px), with `aspectRatio: '1233.28 / 722'` hard-coded on line 91 |
| `apps/web/index.html` | preloaded on every route (the second review's P1 asks for a `media` attribute) |

A replacement with another proportion must also change `Home.tsx:91`, or the
box keeps the old ratio and the mark sits inside it with space above and
below.

**`apps/web/public/logos/never-die-guy-horizontal-tm-white.svg`**: SVG,
167,891 bytes, `viewBox="0 0 2307.56 402.53"` (5.73:1), four white groups
(`<g fill="#FFFFFF">`) of 381 paths in all.

| Where | Drawn at |
|---|---|
| `apps/web/src/components/HeroCorpAdCard.tsx`, `apps/web/src/standalone/StandaloneShell.tsx` | the copy in `src/assets/`: the dice game's billboard and the download's shell |

**The chrome's cuts, without the TM** (November 20, 2026): at the chrome's
sizes the TM falls under its minimum size, so the site's chrome draws the same
lettering without it. Each file is its TM file with the last group (the TM)
removed and the viewBox cropped to the lettering; rebuild both from the TM
files if the lettering changes.

| File | Where | Drawn at |
|---|---|---|
| `never-die-guy-stacked-white.svg` (`viewBox="0 0 1167 722"`) | `AppSidebar.tsx` | the desktop rail: a 112 x 66 box expanded, 44 x 32 collapsed; the phone drawer: 112 x 66; preloaded from 769 px wide |
| `never-die-guy-horizontal-white.svg` (`viewBox="0 0 2242.6 402.53"`) | `AppTopbar.tsx` | the phone's top bar: an `<img>` 184 x 32, `object-fit: contain`, alt "Never Die Guy"; preloaded under 768 px wide |

## The studio's mark: `apps/web/public/logos/kev-studio-k.png`

kev.studio's k in a box: the 96 by 96 picture out of the studio site's own
`favicon.ico`, unchanged (November 21, 2026). PNG, a black k on a white
square. It follows the words "Site by" in the footer and in the phone's
drawer (`components/layout/StudioMark.tsx`), drawn at 14 px with the link's
label carrying the name. There is no vector of it in the workspace; a
replacement goes in under the same name.

## The token: `apps/web/src/assets/token.svg`

SVG, 7,700 bytes, `viewBox="0 0 57 57"`, a coin in `#82774D` with `#3D382F`,
`#2A2A2A` and `#1F1F1F`, transparent ground. Bundled through
`apps/web/src/components/TokenIcon.tsx` (an `<img>` with `width` and
`height` set to `size`, decorative). It marks a score or a name, never money:
the bills are the money.

| Where | Drawn at |
|---|---|
| `apps/web/src/screens/table/TableSidebar.tsx:134` | 28, beside the score to beat (Display 1) on the playing tab |
| `apps/web/src/screens/table/TableSidebar.tsx:174` | 22, beside each seat's score |
| `apps/web/src/screens/table/TableMachine.tsx:361` | 20, beside the active seat's name on the felt |

A replacement keeps: a square, a transparent ground, its own colours, and a
shape that reads at 20 px.

## The items: `apps/web/src/assets/items/*.svg`

Ten sprites from the old BONES item board. **Nothing draws them today.** The
battle's shop and its cards drew them until the battle left the repository on
December 5, 2026 (`docs/handoff/2026-12-05-battle-retired.md`), and they stay
by the creator's word: his Play route requirements name the BONES item
sprites as what the brawler's gear draws next. No build of the site carries a
file nothing imports, so none of them is in a download today. What each stood
for is the battle's mapping (`item-art.ts` at `ebb20ba`), kept here as a note
for whoever draws them next.

| File | viewBox | Stood for, in the battle |
|---|---|---|
| `badge.svg` | 160 x 173 | the badge; the shield hook |
| `gold-ingot.svg` | 156 x 160 | the double jackpot hook |
| `guardian-angel.svg` | 169 x 160 | the revive |
| `heart-full.svg` | 167 x 167 | the never-dies hook (a stray dashed `rect` from the Figma export sits with its edges outside the viewBox and never draws) |
| `hero-boots.svg` | 160 x 162 | the boots; the luck hook |
| `long-distance-mail.svg` | 166 x 160 | the paperwork |
| `medkit.svg` | 161 x 160 | the thread; the stitch hook |
| `rsvp-no.svg` | 133 x 160 | the waiver; the contract hook |
| `tombstone.svg` | 160 x 165 | the casket; the grit hook |
| `traders-talisman.svg` | 160 x 160 | the chain; the swap-low hook |

A replacement keeps: a near-square viewBox, a transparent ground, its own
colours, and its file name.

## The money's face slots: `BILL_FACES` in `MoneyPile.tsx`

`apps/web/src/screens/table/MoneyPile.tsx:36`: `BILL_FACES` is a record by
denomination (the paper comes in 1, 2, 5 and 10; the record lists 1 and 10,
both `undefined`, which draws the skull). Every bill of a denomination with a
face draws it at `MoneyPile.tsx:164`: a 26 x 26 round slot (`border-radius:
50%`, `overflow: hidden`), `object-fit: cover`, full opacity, no filter. A
bill is 96 x 42; the seat stacks are 84 tall and the table's pile 120
(`TableMachine.tsx:260`, `:276`), the desktop cabinet is zoomed down to fit,
and the phone fits by its tiers, so a face is never drawn larger than 26 CSS
pixels, 52 device pixels at 2x and 78 at 3x.

What a face must be: a square image imported from `apps/web/src/assets/` so
it bundles and the offline build carries it (`import keith from
'../../assets/faces/keith.png'`, then `10: keith`); at least 128 x 128
pixels; PNG, WebP or SVG (`vite-env.d.ts` types `*.svg`, and `vite/client`
types the raster formats); the subject centred, since the circle crops the
corners; an opaque ground, or the slot's tint shows through (`MONEY.highlight`
at 20% over the paper). `BillIcon` (the shop and the receipt, preview only)
does not read `BILL_FACES` and always draws the skull.

## The HERO CORP ad card

`apps/web/src/components/HeroCorpAdCard.tsx` draws one picture, the bundled
skull at 40 x 40 (line 47) above the product line. The presenter
(`screens/table/mascots.ts`) is words only, and the ads
(`data/hero-corp-ads.ts`) carry no artwork. Replacing the skull replaces this.

## The Help pictures: `apps/web/public/assets/help/`

One clip and its poster today (November 21, 2026; the WebP export of cloud
task 19, September 30, 2026, is in git). The battle's clip and its poster
went with the battle on December 5, 2026. The two reader pictures and the
battle mat showed the earlier comic and portrait art and were removed on
November 11, 2026; the reader's figures draw the placeholder until they are captured again from
the creator's pages. `Figure` in
`apps/web/src/screens/help/HelpCenter.tsx:51` draws each as an `<img
width="1920" height="1080" loading="lazy">` at the reading column's width
(640 CSS pixels at most, so 640 x 360), with a 1 px border and 12 px corners
(an sx radius of 2 on the 3 px ramp),
and the placeholder when `src` is left out.

| File | Bytes | Where |
|---|---|---|
| `reader-toolbar.webp` | to come | the reader figure, a placeholder for now |
| `reader-filmstrip.webp` | to come | the filmstrip figure, a placeholder for now |
| `dice-table.mp4`, `dice-table-poster.webp` | 162,357 and 33,200 | the dice table figure since November 21, 2026: a 9.2 second muted loop, 1280 x 932 H.264, recorded from the live table (a pair scores 1, a press beats it for 12, the bank), with its poster frame. `HelpClip.tsx` plays it, waits on the poster under Reduced motion, and has a pause button |

A replacement keeps 16:9, at least 1280 wide, any format the browser draws,
and the names. Another ratio is not stretched (`Figure` sets `height: auto`,
so the picture draws at its own ratio), but the hard-coded `width` and
`height` reserve a 16:9 space until the lazy picture loads, and the page then
shifts.

## The Open Graph image and the favicon

`apps/web/index.html` names one file for all three: `/logos/ndg-skull-dome.svg`
as the tab icon (line 5), `og:image` (line 19) and `twitter:image` (line 27).
There is no `favicon.ico`, no PNG icon, no `apple-touch-icon` and no web app
manifest in `apps/web/public/`. See Missing.

## Preview and wiki art, not the production game

- `apps/web/public/assets/wiki/`: 257 files, 46 MB, `characters/` and
  `subjects/` cut from the private ledgers (`content/wiki/character-art.json`,
  `subject-art.json`) by `scripts/wiki/prepare-subject-art.mjs` and
  `prepare-full-art.mjs`; drawn by the wiki (empty on production). Not the
  production game.

## Pages that draw no picture

- **The download page** (`apps/web/src/screens/download/Download.tsx`): a
  Material icon and words. The file it links is `/downloads/<file>` from
  `apps/web/public/downloads/`, which does not exist until the offline build
  is cut (`data/releases.ts` is empty and the page says so).
- **The reader** (`apps/web/src/screens/wiki/comic/`): no logo. The spreads
  under `apps/web/public/comic/v1/` are the book, cut by
  `scripts/wiki/prepare-hosted-art.mjs` from the private selection ledger, not
  chrome.
- **The sidebar's destinations** use Material icons; `navItems.ts` has an
  `iconSrc` field nothing sets.

## Missing, and whether it blocks the release

- **A raster favicon** (`favicon.ico`, or a PNG `rel="icon"`): absent. Chrome,
  Firefox and Edge draw the SVG; Safari before 26 (and iOS Safari before 26)
  does not draw SVG tab icons and shows a blank one. Does not block.
- **`apple-touch-icon`** (a 180 x 180 PNG): absent, so an iPhone's home-screen
  bookmark gets a screenshot tile instead of the skull. Does not block.
- **The social card image is an SVG at a relative URL.** Facebook, X, Discord,
  Slack and iMessage do not render SVG, and Open Graph wants an absolute URL,
  so a shared link shows no picture today; `summary_large_image` wants a PNG
  or JPEG of 1200 x 630 or more. Does not block the release of the game;
  worth doing before the launch posts.
- **The bill faces are empty slots by design**: `BILL_FACES` has no face, and
  the skull is the face until HERO CORP prints someone. Does not block.
- **Help's clip of the dice table exists**, in `public/assets/help/`. The
  reader's two pictures are still to come.
- **The download itself**: cut on October 17, 2026 (`apps/web/public/downloads/`
  and `src/data/releases.json`, by `pnpm build:offline`), so `/download` lists
  it. Re-cut it after any change to the game, before the release is tagged;
  `offline.test.ts` fails CI when the record and the file disagree.
- **The stacked wordmark's preload on phones** (finding P1): a cost, not a
  gap. Does not block.
