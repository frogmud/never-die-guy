#!/usr/bin/env node
/**
 * The game, built for the app: the folder Capacitor copies into the Xcode
 * project (`webDir` in capacitor.config.ts, apps/web/dist/ios).
 *
 * It is the standalone build's `ios` target (apps/web/vite.offline.config.ts,
 * NDG_TARGET=ios): the dice table, the shelf and the reader as an ordinary
 * folder. The comic's pages go in beside index.html, under comic/, by the
 * computer download's own rule and with its own code
 * (apps/game-computer/offline-build.mjs): only when the build's shelf has a
 * book, since the start screen offers the comic only then; only the pages
 * hosted-art.json releases; each refused unless it is the file the manifest
 * recorded; and each copied as it is, never re-encoded or resized.
 *
 * `NDG_WIKI_CHANNEL` picks the shelf, as for any build. The release channel's
 * is empty until an issue guide is released, so today that build is the game
 * alone, and `NDG_WIKI_CHANNEL=staging` builds the game and the comic from the
 * staging snapshot, for a look.
 *
 *   node apps/game-ios/scripts/web.mjs
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { comicPages, readPage, shelfOf } from '../../game-computer/offline-build.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const web = join(repo, 'apps/web');
const out = join(web, 'dist/ios');

// This process hands its environment to the build, so the channel means the same to both.
const shelf = await shelfOf();
console.log(`the ${shelf.channel} channel: ${shelf.issues} issue(s) on the shelf, ${shelf.spreads} spreads`);

execFileSync('pnpm', ['exec', 'vite', 'build', '--config', 'vite.offline.config.ts'], {
  cwd: web,
  stdio: 'inherit',
  env: { ...process.env, NDG_TARGET: 'ios' },
});
if (!existsSync(join(out, 'index.html'))) throw new Error('the ios target left no index.html in apps/web/dist/ios');

if (shelf.issues > 0) {
  const pages = comicPages();
  if (!pages.length) throw new Error('the shelf has a book and content/wiki/hosted-art.json releases no page');
  for (const page of pages) {
    const file = join(out, page.name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, readPage(page));
  }
  console.log(`the comic: ${pages.length} files, each the one the manifest records, beside the game`);
}

/** Every file under a folder, as paths from it. */
const filesUnder = (dir, at = '') => readdirSync(join(dir, at), { withFileTypes: true })
  .flatMap((entry) => (entry.isDirectory() ? filesUnder(dir, join(at, entry.name)) : [join(at, entry.name)]));
const files = filesUnder(out);
const bytes = files.reduce((sum, file) => sum + statSync(join(out, file)).size, 0);
console.log(`apps/web/dist/ios: ${files.length} files, ${bytes.toLocaleString('en-US')} bytes${shelf.issues > 0 ? '' : ', the game alone'}`);
