# Handoff: the public release and the trademark record (October 17, 2026)

A cloud session prepared the game for its public release and for the Statement of Use on the
NEVER DIE GUY application (Kevin Grzejka Design LLC, USPTO serial 99074782; Class 009,
downloadable game software; Class 041, online game services). The creator is finishing the
artwork separately; nothing here touches the art, the rules, the visual direction or the stack.
This file is the record: what was found, what was done, what the download supports, how to
build and deploy, where the evidence goes, and what waits on the creator.

Read with `docs/release/launch.md` (the launch button), `docs/release/artwork.md` (the asset map),
`docs/release/evidence/README.md` (the trademark screenshots) and `docs/release/notes-1.0.1.md`
(the release notes).

## What was found

- **The active implementation.** Production is the dice table at `/play`: the pure engine
  `packages/ai-engine/src/games/ceelo/table.ts` under `apps/web/src/screens/table/`. The battle
  is preview only (`__BATTLE__` is false on production). The comic reader and the wiki ship
  beside the game; the wiki's release snapshot is empty until the creator promotes it.
- **Deployment.** Vercel, static output from `apps/web/dist`, production from `main`
  (`vercel.json`, project `neverdieguy-26`, domain `https://neverdieguy.com`). The site is
  closed today: `VITE_VACATION=1` on the Vercel project replaces every route with the "Out for
  art" screen and adds `noindex`. `scripts/release/launch.mjs --go` lifts it; `--lock` closes it
  again. The whole launch, in order, is `docs/release/launch.md`.
- **The download before this pass.** The `/download` route and `data/releases.ts` existed with an
  empty list, so the page said "No build has been cut yet" and the home page hid its Download
  door. No downloadable build had ever been cut; nothing in the repo packaged the game.
- **Release blockers before this pass.** The two October 10 reviews list the known bugs
  (`docs/handoff/2026-10-10-logic-review.md`, `2026-10-10-second-review.md`); the ones on the
  release path are fixed below. The rest are `todo` tests or the creator's calls and none stops
  a player from starting, finishing and restarting a match.
- **What this session could not verify.** The container cannot reach `neverdieguy.com`,
  `herocorpusa.com`, `neverdie.design`, Vercel or the USPTO (the proxy refuses them), so the
  deployed site, its assets and the trademark record were not inspected from here. The
  verification of the deployed build is the creator's step, with the script below.

## Trademark: read before the Statement of Use

**The platform wording.** Class 009 reads "Downloadable game software for use on mobile
phones, home consoles, and computers". The downloadable build this pass ships runs on
**computers** (Windows, macOS and Linux, in a current browser, from a file). It is **not** phone
software and **not** console software, and the browser game at `/play` does not establish
either: a phone browser reaching the website is Class 041 use, not downloadable phone
software. Before the Statement of Use, decide with counsel whether to delete "mobile phones,
home consoles" from the Class 009 identification (an identification can be narrowed, never
broadened) or to leave the goods as filed and show use on computers only. This session did not
change the application and started no phone or console port.

**The deadline.** The creator expects May 4, 2027. The rule: a Statement of Use is due six months
from the Notice of Allowance, and each granted extension request adds six months (at most five,
thirty-six months in all). A May 4, 2027 deadline therefore means the notice in hand grants an
extension that ends that day. Check two things on the extension notice in `../brand/uspto/`
(outside this repository): the date it names as the new deadline, and that it is a grant, not
the receipt of a request. If the notice in hand is the first grant and the deadline it names is
November 4, 2026, the next extension request must be filed before that date for May 4, 2027 to
exist. This session could not reach TSDR to confirm either reading.

**Dates to keep apart.** The deployment date (when `--go` ran) and the verified first-use date
(the first day a visitor could play at the URL and download the file, as the screenshots and the
Vercel log show) are recorded separately in the evidence manifest; neither is backdated.

## What was done

Everything below is on `claude/never-die-guy-release-ki1057`, merged from three streams that
each had two adversarial reviews and a fix pass. No app rule, art file or stack changed.

**The play loop, dependable.** The dice table's findings from the two October 10 reviews are
fixed in the game's own files (`apps/web/src/screens/table/`, `components/ErrorBoundary.tsx`,
`contexts/SoundContext.tsx`): the settle counter that let the house decide before its dice
landed after a rematch (TS1); "rounds left" wrong for Player 2 (TS2); every action button
`type="button"`, and the pass-and-play form's Start its submit button so Enter in a name
field starts the match (TS3); a dropped connection at the ad break can no longer start a match
from the start screen (TS4); the bust that opens the offer sweeps its bills (TS5); a keyboard
Continue cannot skip the ad and its coupon while the ad loads (TS6); the error boundary
recovers when the route changes (S1); a sound can never throw inside a timer, Web Audio is
made in the gesture and resumed whenever it is not running, so Safari and iOS play (L8, S10);
the boot pulse obeys the stored Reduced motion choice (P6); every hashed file under `/assets/`
is cached a year (P7). The new `full-match.test.ts` plays whole sessions under jsdom on the
release channel: solo to the count, through the ad into a fresh match with scores at zero,
pause, resume and back to the start screen with the purse kept; pass and play by form submit
with the name on the count; keyboard only (Space, B, R, Escape, a held key fires nothing); the
phone viewport with the bar's menu; Sound on with and without Web Audio.

**Branding and the publisher.** `apps/web/src/data/publisher.ts` is the one record. The footer
and the phone drawer carry "© 2026 Kevin Grzejka Design LLC"; About reads "Published by
kev.studio, Kevin Grzejka Design LLC"; Terms keeps its trademark sentence from the record; the
download page carries the wordmark, the name, Runs on, How to start it and Published by; the
offline build's bar carries the wordmark and its foot the version, the copyright line and the
site. The start screen already shows the full name on the marquee, and the site's wordmark is
in the chrome of every page. Privacy's "On your device" says what the app keeps today (S9).

**The download (Class 009).** `pnpm build:offline` builds the dice table alone into one
self-contained HTML file (`apps/web/vite.offline.config.ts`, entry `offline.html`,
`src/standalone/` since November 21, 2026, when the folder was renamed and the shelf and the
reader went in beside the table), zips it with a README and records it:

| | |
| --- | --- |
| File | `apps/web/public/downloads/never-die-guy-1.0.0.zip`, served at `/downloads/never-die-guy-1.0.0.zip` |
| Holds | `NEVER DIE GUY.html` (829,949 bytes) and `README.txt` |
| Size, SHA-256 | 270,042 bytes, `f33a8c275db1745e07b59022efcb6de9cb4a5ee947c4e417e6fbfb564da66f29` (`src/data/releases.json`) |
| Cut from | commit `a5398ff` plus this pass's follow-ups, October 17, 2026 (a cut, not a release date) |
| Runs on | Windows, macOS and Linux computers, in a current Chrome, Edge, Firefox or Safari (the build targets ES2020, Chrome 87, Edge 88, Firefox 78, Safari 14; the layout's `dvh` units make a browser from 2023 or later the practical floor) |
| Launch | unzip, open `NEVER DIE GUY.html`, press New game; Space or Enter rolls and continues, B banks, R presses, Escape pauses |
| Is not | an installer, a phone app, a console app, a copy of the comic, the source, or a shortcut to the site: it makes no network request at all |
| Fonts | the licensed kit is not in it (the creator's open decision); the free m6x11plus pixel face is; the words fall through to the system stacks as the public export does |

Tested in a fresh folder outside the repository: `apps/game-computer/offline-launch-check.mjs
<zip>` (in `scripts/release/` until November 21, 2026) unzips into a temp directory and drives the file in headless Chromium from its
`file://` URL (title `The dice table · NEVER DIE GUY`, the wordmark, the publisher, New game,
Roll, five requests all `file:` or `data:`, no console error). `apps/web/src/offline.test.ts`
builds the file in memory and refuses a module script, an absolute path, a byte of the kit,
anything of the battle or the wiki, a file over 1 MB, or a release record that does not match
the committed zip. **Re-cut the zip after any change to the game and before the release is
tagged**, and commit the zip and `releases.json` together.

**The asset map.** `docs/release/artwork.md`: every picture the production game and its chrome
draw, by path, format, pixel size, where and at what size it is drawn, and what a replacement
must keep; the two ways a picture reaches the page (by URL under `public/`, or bundled under
`src/assets/`, which the offline build carries). Its last section is the short list of what is
missing and whether it blocks.

**Evidence tooling.** `scripts/release/evidence.mjs` and `docs/release/evidence/README.md`
(below). `vite.config.ts` injects `<meta name="ndg-build" content="<commit>">` into the built
page so a capture names the deployed commit. `docs/release/notes-1.0.1.md` is the release
notes `launch.mjs` reads; `CHANGELOG.md` has a 1.0.1 entry.

**Tests after this pass:** 266 web (18 todo), 92 engine (4 todo), 52 wiki (one skipped),
30 HERO CORP (8 todo), 8 release, 16 security (one skipped), 12 dependency; the production
build passes and carries the zip and the build meta and none of the offline page.

## The URLs

| | |
| --- | --- |
| The branded browser page with the playable game | `https://neverdieguy.com/play` (the door is `https://neverdieguy.com/`) |
| The branded download page | `https://neverdieguy.com/download` |
| The download itself | `https://neverdieguy.com/downloads/never-die-guy-1.0.0.zip` |
| The game's launch screen | `NEVER DIE GUY.html` from the zip, opened from disk |

All of them answer "Out for art" until `launch.mjs --go` lifts the lock, and none was reachable
from this session (see "What this session could not verify" above).

## Build and deployment, in order

1. Merge `claude/never-die-guy-release-ki1057` into `main` (one PR; CI runs the whole chain).
2. When the art and the wiki are ready, follow `docs/release/launch.md`: the wiki promoted, the
   packages at the launch version, the public repository created. If the app's version is to
   change, bump `apps/web/package.json`, run `pnpm build:offline`, commit the zip and
   `releases.json` together, and run `node apps/game-computer/offline-launch-check.mjs
   <zip>` once on each of the two zips (`apps/game-computer/README.md`).
3. `node scripts/release/launch.mjs --check`, then `--rehearse` (the preview builds behind
   deployment protection are the dress rehearsal of the open site), then `--go`, which lifts
   `VITE_VACATION`, redeploys production and prints the manual steps.
4. On the live site, the deployed-build checklist: `/` loads with the wordmark and the three
   doors, Download among them; `/play` shows the start screen, New game plays a whole match to
   the count, New match runs the ad and starts again, Game menu returns to the start screen,
   the phone bar's button pauses; `/download` lists version 1.0.0 with the size and checksum
   and the link downloads a zip whose SHA-256 matches; the zip unzips and the file opens from
   disk and plays; `/read` and `/wiki` open; the response headers for a hashed file under
   `/assets/` carry `immutable` and a wiki portrait does not (the new `vercel.json` rule has not
   been seen on a Vercel deploy from here). Chrome, Safari, Firefox and Edge on a desktop, and
   Safari on an iPhone and Chrome on an Android phone for `/play`.
5. Capture the evidence (next section) the same day, and record the deployment date and the
   verified first-use date separately.

Local commands: `pnpm --filter @ndg/web build` (the site), `pnpm build:offline` (the download),
`pnpm test` (everything), `cd apps/web && npx tsc --noEmit` (types; `npx tsc -p
tsconfig.node.json --noEmit` covers both Vite configs).

## The evidence folder

The captures go in the planning workspace, `../brand/uspto/evidence/<date>/`, outside this
repository and outside the public export; `docs/release/evidence/README.md` is the procedure.
After launch, from this repository's root on a machine with Chrome:

```bash
node scripts/release/evidence.mjs --out ../brand/uspto/evidence/$(date +%F) \
  --file ~/Downloads/"NEVER DIE GUY.html"
```

It takes `/`, `/play`, `/download`, `/read` and `/wiki` at 1440x900 and 402x874 as unaltered
PNGs of the viewport, scrolling a tall page into further files, and the launch screen of the
downloaded file from its `file://` URL, and writes `manifest.json` with each capture's URL, UTC
time, HTTP status, title, the footer's version, the build commit from the page's meta and the
PNG's SHA-256. The three the Statement of Use needs: `play-1440x900.png` (the branded page with
the playable game), `download-1440x900.png` (the branded download page with the working link,
taken the day the file is downloaded from it), `offline-launch-1440x900.png` (the goods: the
game's branded launch screen). A rehearsal against a local server is refused without
`--rehearsal`, and a rehearsal's files all carry the word; the rehearsal run here is in the
session's scratch folder and is not evidence. Keep the deployment date (Vercel's record and the
build meta) and the first-use date (the day the goods were obtained under the mark) as two
fields; never backdate, stage or substitute a mockup.

## Remaining blockers and the creator's actions

Completed above; these need the creator:

1. **The deadline.** Read the extension notice in `../brand/uspto/` and confirm the date it
   grants to; if it is November 4, 2026, file the next extension request before that day.
2. **The Class 009 wording.** The download supports computers only. Decide with counsel whether
   to delete "mobile phones, home consoles" from the identification before the Statement of Use.
   This session did not change the application and started no phone or console port.
3. **The fonts in the download.** The default zip carries no byte of the licensed kit. If the
   licence scope record (docs/queue.md, Type) allows app distribution, re-cut with
   `NDG_OFFLINE_LICENSED_FONTS=1`; otherwise leave it, the look is the public export's.
4. **The launch itself** waits on the artwork and the wiki promotion, as before this pass
   (`docs/release/launch.md`): the site is locked until `--go`.
5. **The deployed build** has not been inspected from here; step 4 of the order above is the
   verification, and the evidence capture follows it.
6. **Small, not blocking:** a raster favicon and an apple-touch-icon, a 1200 x 630 PNG social
   card (the OG image is an SVG, which cards do not render), both in `docs/release/artwork.md`.
   The battle stays preview only. The `vercel.json` rule for hashed images is checked by the
   bundle test, not yet by a deploy.

Nothing in this pass is a staged date or a mockup: the zip's date is the day it was cut, the
site is still closed, and the first-use date is whatever the live record shows when it exists.
