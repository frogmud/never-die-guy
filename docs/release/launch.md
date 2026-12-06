# The launch

The launch runs in two stages, by the creator's word of December 5, 2026. One
script does the parts a script can do and prints the rest.

- **`ds`, the design system.** The code in a public repository and the two
  packages on npm. neverdie.design and the BONES file on Figma Community went
  out ahead of it on December 5, 2026, so until this stage runs the open site's
  install line and its npm and Source links lead nowhere.
- **`site`, neverdieguy.com.** The comic, the wiki, the game and the download,
  with the tag and the release. It waits for the final pages of the book and
  the wiki's promotion.

```bash
node scripts/release/launch.mjs --check ds|site      # read-only preflight; every line must pass
node scripts/release/launch.mjs --rehearse ds|site   # everything that can be undone
node scripts/release/launch.mjs --go ds|site         # the real thing
node scripts/release/launch.mjs --lock [both]        # rollback: close neverdieguy.com again, or both sites
```

`--check` runs `pnpm test` and `pnpm typecheck`, and `--rehearse` and `--go`
install and build the export in a temporary folder before anything is pushed.

## What leaves

`scripts/release/public-manifest.json` is the list of what stays private. By the
creator's word of December 5, 2026 the brawler's sources (`apps/game-brawler/`)
leave with the site, which cannot build `/play` without them, and the NDG faces
leave too: they are the publisher's own, all rights reserved, and the root
README says the MIT licence covers the code and not them. The handheld dice
build and the Switch build stay home.

The Code Connect workflow stays home too. It publishes the components'
mappings to the working Figma file with a token only the private repository
holds, and in the public one it would fail on every push and every Monday.

The public repository is reached over HTTPS (`remote` in the manifest), signed
in through `gh`, as this repository is.

## Before `--go ds`

- `packages/tokens` and `packages/ui` at the launch version with
  `repository.url` pointing at the public repo and no
  `publishConfig.dependencies`.
- The public repository created private (`gh repo create frogmud/never-die-guy
  --private`), with an `NPM_TOKEN` secret from a granular npm publish token for
  the `neverdieguy` org. The token must be able to publish with no one-time
  code, since a workflow uses it.
- neverdieguy.com locked (`VITE_VACATION=1`), which is its state before launch.
- A CI run for `main`'s HEAD: `gh workflow run ci.yml --ref main`. CI runs on a
  pull request and not again on the merge.

## What `--go ds` does, in order

1. Exports `main` minus the private parts as one commit to the public repository
   (`scripts/release/export-public.mjs --push`), then makes that repository
   public.
2. Runs `publish.yml` there by hand with `dry_run` off, and waits for npm to
   show both packages at the version. No tag is made: the tag is the site's.
3. Confirms neverdie.design answers, and prints what is left for hands.

## Before `--go site`

- The final pages of the book in the reader (`content/wiki/in-app.md`).
- Every wiki source that ships at `publicationStatus: published`, the release
  allowlist copied from staging, both snapshots re-cut, merged (`--check site`
  verifies).
- The download cut again with the comic beside it, each zip run through
  `apps/game-computer/offline-launch-check.mjs`, and `releases.json` committed.
- `docs/release/notes-1.0.0.md` read by the creator: the release is made from it.
- `--go ds` done: `--check site` stops unless the public repository is public
  and both packages are on npm.

## What `--go site` does, in order

1. Brings the public repository up to `main` as one commit on top of its
   history (`export-public.mjs --push --on-top`).
2. Tags `v1.0.0` here and there and creates a GitHub release on both. The public
   release fires `publish.yml`, which finds both packages on npm already and
   publishes nothing.
3. Removes `VITE_VACATION` from the game's production project, redeploys it from
   git, waits, and confirms both domains answer without `noindex` or the closed
   card and that the game bundle carries the wiki routes.
4. Prints the manual steps: the deployed-build checklist, the trademark
   evidence, posts.

## What `--rehearse` does

- `ds`: the same export and push, to the repository while it is still private,
  and the publish workflow in dry-run mode. No npm, no visibility change.
- `site`: the export verified and not pushed, and a preview build of `main` for
  the game's project, which is the open site behind deployment protection, read
  through `vercel curl`. No tag, no production change.

## Rollback

`--lock` puts `VITE_VACATION=1` back on the game's project and redeploys;
`--lock both` closes neverdie.design as well. The public repository can be made
private again or deleted (`gh repo edit --visibility private`). npm allows
`unpublish` for 72 hours with no dependents; after that, `deprecate`. That is
why the rehearsal packs and never publishes.

## After launch

`node scripts/release/export-public.mjs --push --on-top` syncs the private
`main` to the public repository as one commit on top of its history, same scrub,
same scan. `pnpm test:release` keeps the tree exportable.

## Figma Community

Published on December 5, 2026 under the organization's profile (`@kevstudio`):
the BONES file, whose address is `FIGMA_LIBRARY` in
`apps/bones/src/site/content.ts`, and the written guide, Using BONES, in
`FIGMA_GUIDE`. Publishing a file to Community from an organization needs three
things the dialog does not name: the organization's profile handle (Admin,
Settings, Community profile), the file in a team of the organization, and that
team's visibility set to Visible, not Hidden.
