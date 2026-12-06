# The iPhone app

A Capacitor 8 shell over the standalone web build's `ios` target: the dice table, and the comic's shelf and reader, as an app that carries its own files and runs with no connection. Phase 2 of `docs/handoff/2026-11-21-three-builds.md`. The record of this folder's first cut is `docs/handoff/2026-11-21-ios-shell.md`.

Nothing here is a second copy of the game. The pages are built from `apps/web` and copied in at build time; this folder holds the Xcode project, the app's identity, its icon and launch screen, and the build.

## What is where

| File | What it is |
|---|---|
| `Identity.xcconfig` | The bundle identifier and the name under the icon, typed once. Xcode reads it for both configurations, `capacitor.config.ts` reads it for Capacitor. Both are placeholders until the creator gives them |
| `capacitor.config.ts` | `webDir` on the web build's output (`apps/web/dist/ios`), no `server` block, the page edge to edge on the site's ground |
| `ios/App/App.xcodeproj`, `ios/App/App/` | The Xcode project from Capacitor's template: upright only on a phone, any way up on an iPad, dark appearance so the status bar reads on the ground |
| `ios/App/App/Assets.xcassets`, `Base.lproj/LaunchScreen.storyboard` | The icon and the launch screen, both the company skull on the site's ground |
| `ios/App/CapApp-SPM/Package.swift` | Written by `cap sync`: Capacitor itself and the Haptics plugin, as Swift packages. Do not edit |
| `ios/ExportOptions.plist` | How the archive is exported for TestFlight |
| `scripts/web.mjs` | Builds the standalone source's `ios` target into `apps/web/dist/ios`, and puts the comic's pages beside it when the build's shelf has a book, with the computer download's own code (`apps/game-computer/offline-build.mjs`) |
| `scripts/read-screenshot.swift` | Run by the workflow: the words in the simulator's screenshot, with their positions, as text in the log |
| `scripts/art.py` | Draws the icon and the launch mark from `apps/web/src/assets/ndg-skull-dome.svg` (`--check` fails on drift; needs Pillow) |
| `test/shell.test.ts` | `pnpm test:ios`: what must hold before a macOS runner is asked to build |

`ios/App/App/public/` and `ios/App/App/capacitor.config.json` are written by `cap sync` and ignored.

## Building it

The creator's machine has no Xcode, so the app is built by `.github/workflows/ios.yml` on a macOS runner, and only when asked for: from the Actions tab, or `gh workflow run ios.yml --ref <branch>`. It ran on every pull request and merge that touched the app or the game until November 22, 2026, when its macOS minutes (ten times the cost of Linux ones) spent the month's allowance and stopped every check in the repository. Run it after a change to the app, the game or the reader, and on `main` after an issue guide is released. Each run leaves one artifact, **never-die-guy-ios-simulator**, with two files: the unsigned simulator build, and `simulator-start.png`, a screenshot of the app running in the runner's newest iPhone simulator. The job's last step reads that screenshot (`scripts/read-screenshot.swift`) and prints its words, where each sits and the ground's colour into the log, for a session that can read the log and cannot download the artifact.

On a Mac with Xcode 26 and Node 22 the same steps are:

```bash
pnpm install
```

```bash
pnpm --filter @neverdieguy/tokens build && pnpm --filter @neverdieguy/ui build && pnpm --filter @ndg/ai-engine build
```

```bash
pnpm --filter @ndg/game-ios web
```

(with `NDG_WIKI_CHANNEL=staging` in front for the game and the comic, for a look)

```bash
pnpm --filter @ndg/game-ios sync
```

```bash
open apps/game-ios/ios/App/App.xcodeproj
```

## The game alone, or with the comic

The app follows the computer download's rule (`apps/game-computer/README.md`), with its code: the comic's pages go into the bundle only when the build's shelf has a book, since the start screen offers the comic only then. They are the pages `content/wiki/hosted-art.json` releases, each refused unless it is the file the manifest recorded, each copied as it is (about 125 MB). `NDG_WIKI_CHANNEL` picks the shelf.

| Run | Channel | What it is |
|---|---|---|
| A pull request | staging | A preview, for a look: the game and the comic |
| A merge to `main` | release | What the site is: the game alone today, and the comic with it from the day an issue guide is released on production. This is what a TestFlight upload carries |
| By hand, with the box ticked | staging | The game and the comic, for a look |

The creator's word on the download (November 21, 2026) is that the comic waits for the issue guides. The app waits with it, by the same switch, and nothing here needs changing when they are released: the release snapshot (`content/wiki/release.json`, `published.json`) is among the workflow's paths, so the merge that releases a guide rebuilds the app with the comic in it.

## What makes it an app

- **Its own files.** No `server.url`: the web view opens the copied `index.html` from the bundle. The footer's link to the website opens in Safari.
- **Insets.** The page runs under the status bar and the home indicator (`contentInset: 'never'`, `viewport-fit=cover`) and clears them itself: the standalone shell's bar and foot take them, and tell the game and the reader between them there are none left (`--inset-top`, `--inset-bottom`); the full-screen pause menu clears the status bar itself. In a browser every inset is zero.
- **Taps.** A throw of the player's own is a medium impact and a bust of theirs the system's error pattern, both behind the Animations switch; the house's throws do neither. `apps/web/src/utils/haptics.ts` sends them across Capacitor's bridge by name (`Capacitor.nativePromise`), so the web bundle carries none of Capacitor's JavaScript and the site and the download are unchanged. `test/shell.test.ts` holds the names to the installed plugin's Swift.
- **Upright only on a phone**, and nothing of the game is saved: the web view keeps what a browser tab keeps (the settings in localStorage, the purse for the session).

## What the creator supplies for TestFlight

The archive and the upload at the end of the workflow are skipped until all of these exist. They have never run.

1. **An Apple Developer Program membership under the company.**
2. **The bundle identifier** (for example the company's reversed domain and the game's name) and **the name under the icon** (about 12 characters fit on a home screen). Both go in `Identity.xcconfig`, nowhere else. The identifier cannot change after the first upload.
3. **An app record in App Store Connect** for that identifier. Its store name must be free on the App Store.
4. **An App Store Connect API key** (Users and Access, Integrations, Team Keys) with a role that may create signing certificates, and from it four GitHub Actions secrets:

   | Secret | What |
   |---|---|
   | `APP_STORE_CONNECT_KEY_ID` | The key's ID |
   | `APP_STORE_CONNECT_ISSUER_ID` | The issuer ID above the list of keys |
   | `APP_STORE_CONNECT_PRIVATE_KEY` | The whole text of the `.p8` file, which Apple lets you download once |
   | `APPLE_TEAM_ID` | The team's ten characters, from Membership details |

5. **The export question.** TestFlight asks of every build whether it uses encryption beyond what the system provides. The app makes no network request of its own; the answer is the creator's to give, and `ITSAppUsesNonExemptEncryption` in `Info.plist` records it so it is not asked again.

With those in place a merge to `main` that touches the app, or a manual run on `main`, archives with the team's automatic signing and uploads the build. The version is the game's (`apps/web/package.json`) and the build number is the workflow's run number. The workflow refuses to sign while `Identity.xcconfig` still holds the placeholder.

## When something changes

- **A new skull:** `python3 apps/game-ios/scripts/art.py`.
- **A Capacitor or plugin update:** `pnpm install`, then `pnpm --filter @ndg/game-ios sync` so `Package.swift` follows, then `pnpm test:ios`.
- **A new tap:** add it to `HAPTIC_CALLS` in `apps/web/src/utils/haptics.ts`; the shell test checks the plugin answers it.
- **A change to anything the game or the reader is built from:** run the workflow by hand afterwards. Nothing rebuilds the app for you.
