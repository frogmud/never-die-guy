# The computer build

The packaging of the game for Windows, macOS and Linux computers: `NEVER DIE GUY.html`, a `comic/`
folder of the reader's pages beside it, a README and the zip. It is the first of the three builds
in `docs/handoff/2026-11-21-three-builds.md`.

Nothing of the game is written here. The page is the standalone game, built from
`apps/web/src/standalone/` by `apps/web/vite.offline.config.ts` (the dice table, with the comic's
shelf and reader at `#/read`); this folder cuts it into the downloads and checks them.
There is no `package.json`: the scripts are plain node with no dependency of their own, and they
borrow the web app's Vite.

## What a cut leaves

| File | Where | Committed |
| --- | --- | --- |
| The game alone, `never-die-guy-<version>.zip` | `apps/web/public/downloads/` | Yes |
| The game with the comic, `never-die-guy-<version>-with-comic.zip`, when the shelf has a book | `apps/game-computer/dist/` | No |
| The package as it unzips, to open from disk | `apps/game-computer/dist/never-die-guy-<version>/` | No |
| The zips' sizes and hashes | `apps/web/src/data/releases.json` | Yes |

The zip with the comic is about 125 MB, over the 100 MB a git host takes in one file, so it is
never committed. It does not need to be: it is the committed zip's two entries, byte for byte, and
the committed pages, stored. The same parts give the same file on any machine. The website's build
writes it into `dist/downloads/` (`site-download.mjs`, a plugin in `apps/web/vite.config.ts`), the
dev server answers its address the same way, and both refuse a file that is not the size and hash
`releases.json` records.

## When the second zip is cut

The page offers the comic only when its shelf has a book and the folder is beside it
(`apps/web/src/standalone/comic-beside.ts`). The shelf lists an issue by its guide, so a build on
the release channel has an empty shelf until an issue guide is released, exactly as
neverdieguy.com/read has. Pages beside a page that never opens them are 125 MB of nothing, so
the cut follows the page: **a zip with the comic is cut and recorded only when the build's shelf
has an issue on it** (`shelfOf` in `offline-build.mjs`).

| Cut | Shelf | Leaves |
| --- | --- | --- |
| `pnpm build:offline` (the release channel, what production serves) | Empty today | The game alone. `/download` lists one file |
| `NDG_WIKI_CHANNEL=staging pnpm build:offline` | Eight issues | Both zips. `/download` lists both. For a look, never for a commit |

The page is one file, so the channel is the page's: a staging cut puts the eight issue guides'
names and lead lines in both zips. **The creator's word (November 21, 2026): the download with
the comic waits for the issue guides, so the committed cut stays the release channel's.** When a
guide is released on production, `pnpm build:offline` cuts both zips: commit the game's zip and
`releases.json`, run the launch check on both, and take the big one from a preview's `/download`.

## The comic's folder

`comic/` is what `content/wiki/hosted-art.json` releases, and nothing else: every slot's page,
thumbnail and sliver, with the manifest's base (`/comic/v1`) as the folder. Each file is read
whole and refused unless its SHA-256 is the one the manifest records, then copied or stored as it
is. No page is re-encoded, resized or recompressed on its way in, and a file left in
`apps/web/public/comic/v1/` by hand that the manifest does not name never ships.

## Commands

```bash
pnpm build:offline                                        # cut the version in apps/web/package.json, dated today
node apps/game-computer/offline-build.mjs --date 2026-11-21 --note "What changed."
node apps/game-computer/offline-build.mjs --pages         # the pages changed and the game did not
node apps/game-computer/offline-launch-check.mjs apps/web/public/downloads/never-die-guy-1.0.0.zip
node apps/game-computer/offline-launch-check.mjs apps/game-computer/dist/never-die-guy-1.0.0-with-comic.zip
pnpm test:computer                                        # the zip, the folder and the record, node alone
```

**After an intake of pages** (anything that changes `hosted-art.json`), while `releases.json`
records a zip with the comic, run the `--pages` line and commit `releases.json`. It leaves the
committed zip alone and records the zip with the comic again. Until then `pnpm test:computer`
and `apps/web/src/offline.test.ts` fail, and so would the site's build, each naming that command.
A release of the game alone has nothing to record again.

**After a change to the game**, run `pnpm build:offline` on the channel the last cut used, commit
the zip and `releases.json` together, and run the launch check on each zip. With the folder the
check opens the shelf from the start screen and holds the page on the reader's stage to a file of
`comic/`; without it, the start screen must say nothing of the comic.

## The files

| File | What it is |
| --- | --- |
| `offline-build.mjs` | The cut: the Vite build, the README, both zips, the laid-out package, the record |
| `zip.mjs` | The zip, written and read with node alone. Pages are stored, never deflated |
| `site-download.mjs` | The website's side: the zip with the comic in the site's build and on the dev server |
| `offline-launch-check.mjs` | A zip unzipped into a fresh folder and opened from disk in a headless Chrome |
| `package.test.mjs` | The tests of the three above that need no browser |
