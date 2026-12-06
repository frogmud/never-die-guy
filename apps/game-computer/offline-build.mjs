#!/usr/bin/env node
/**
 * The computer build: the dice table built into one HTML file
 * (apps/web/vite.offline.config.ts), cut as two zips. The game alone is the
 * page and a README. The game with the comic is the same two files with a
 * comic/ folder beside them: the reader's pages, as apps/web/public/comic/v1/
 * holds them, each checked against content/wiki/hosted-art.json on its way in
 * and none of them re-encoded.
 *
 *   node apps/game-computer/offline-build.mjs                 cut apps/web/package.json's version, dated today
 *   node apps/game-computer/offline-build.mjs --date 2026-10-17 --note "What changed." --note "And this."
 *   node apps/game-computer/offline-build.mjs --pages         the pages changed and the game did not: record the zip with the comic again
 *
 * What it leaves:
 *   apps/web/public/downloads/never-die-guy-<version>.zip     the game alone, committed
 *   apps/game-computer/dist/never-die-guy-<version>/          the package as it unzips, to open from disk
 *   apps/game-computer/dist/never-die-guy-<version>-with-comic.zip
 *   apps/web/src/data/releases.json                           both zips' sizes and hashes, for the download page
 *
 * The zip with the comic is about 125 MB, over what a git host takes in one
 * file, so it is never committed. It is the committed zip's two entries, byte
 * for byte, and the pages, stored: the same parts give the same file on any
 * machine, so the website's build writes it again (site-download.mjs) and
 * apps/web/src/offline.test.ts holds its record to what the parts give.
 *
 * An entry of the same version is replaced; its notes are kept unless new
 * ones are given. The file carries the company's own faces and none of the
 * licensed kit (see the Vite config). Node only (October 17, 2026; moved here
 * with the comic's folder on November 21, 2026).
 */

import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { contents, entry, readZip, writeZip } from './zip.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
export const repo = path.resolve(here, '../..');
const webRoot = path.join(repo, 'apps/web');
export const OFFLINE_FILE = 'NEVER DIE GUY.html';
/** The folder of pages beside the file, and where the build lays the package out. */
export const COMIC_FOLDER = 'comic';
/** The start screen's way into the comic, as apps/web/src/standalone/StandaloneRoot.tsx words it. */
export const COMIC_LINK = 'Read Volume 1';
export const outRoot = path.join(here, 'dist');
export const downloads = path.join(webRoot, 'public/downloads');
export const recordPath = path.join(webRoot, 'src/data/releases.json');

export const gameZipName = (version) => `never-die-guy-${version}.zip`;
export const comicZipName = (version) => `never-die-guy-${version}-with-comic.zip`;
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

// ---------------------------------------------------------------- the facts

/** The version the footer and the file carry. */
export function readVersion() {
  return JSON.parse(fs.readFileSync(path.join(webRoot, 'package.json'), 'utf8')).version;
}

/**
 * The publisher, read from the strings of apps/web/src/data/publisher.ts, so
 * the README says what the footer and the download page say. A field that
 * moves in that file fails here rather than drifting.
 */
export function readPublisher() {
  const source = fs.readFileSync(path.join(webRoot, 'src/data/publisher.ts'), 'utf8');
  const field = (name) => {
    const m = new RegExp(`\\b${name}:\\s*'([^']+)'`).exec(source) ?? new RegExp(`\\b${name}:\\s*(\\d+)`).exec(source);
    if (!m) throw new Error(`publisher.ts has no ${name}`);
    return m[1];
  };
  return {
    legalName: field('legalName'),
    tradeName: field('tradeName'),
    url: field('url'),
    mark: field('mark'),
    site: field('site'),
    copyrightYear: Number(field('copyrightYear')),
  };
}

/** The README beside the game in both zips. Plain ASCII, so every editor on every platform reads it. */
export function readmeText(version, publisher) {
  return [
    `${publisher.mark}`,
    `Version ${version}`,
    '',
    `The dice table from ${publisher.mark}, as one file you keep. Published by`,
    `${publisher.legalName}, doing business as ${publisher.tradeName} (${publisher.url}).`,
    '',
    'What this is',
    `  ${OFFLINE_FILE} is the whole game: a dice table on cee-lo rules, played`,
    '  against the house or pass and play. It runs in your browser from this',
    '  folder and needs no connection.',
    '',
    'The comic',
    `  The download with the comic has a ${COMIC_FOLDER} folder beside the game: the`,
    '  pages of Volume 1. Keep the folder beside the file and the start',
    `  screen has a link, ${COMIC_LINK}. Without the folder the game is the`,
    '  same and the link is not there.',
    '',
    'What you need',
    '  A Windows, macOS or Linux computer with a current Chrome, Edge, Firefox',
    '  or Safari. Nothing to install.',
    '',
    'How to start it',
    '  1. Unzip the folder, if your computer has not already.',
    `  2. Open ${OFFLINE_FILE}. It opens in your browser and runs offline.`,
    '  3. Press New game.',
    '',
    'Keys',
    '  Space or Enter   roll, and continue',
    '  B                bank',
    '  R                press',
    '  Escape           pause',
    '',
    'Nothing of the game is saved past the window: close it and the match is',
    'gone. The settings you change and your place in the comic stay in the',
    'browser.',
    '',
    `Website: ${publisher.site}`,
    '',
    'The code is MIT licensed (LICENSE in the source repository). The artwork',
    `and the ${publisher.mark} mark are ${publisher.legalName}'s.`,
    `Copyright ${publisher.copyrightYear} ${publisher.legalName}`,
    '',
  ].join('\n');
}

// ---------------------------------------------------------------- the comic's folder

/**
 * The pages that go beside the file, as hosted-art.json releases them: every
 * slot's page, thumbnail and sliver, named as the standalone reader asks for
 * them (the manifest's base, /comic/v1, becomes the comic/ folder). A page the
 * manifest does not name is not in the list, so a file left in the folder by
 * hand never ships.
 */
export function comicPages(manifest = JSON.parse(fs.readFileSync(path.join(repo, 'content/wiki/hosted-art.json'), 'utf8'))) {
  const base = `${manifest.base}/`;
  const pages = [];
  for (const [slot, e] of Object.entries(manifest.slots)) {
    for (const [served, hash] of [[e.image, e.sha256], [e.thumbnail, e.thumbnailSha256], [e.sliver, e.sliverSha256]]) {
      if (!served) continue;
      if (!hash) throw new Error(`${slot}: ${served} has no hash in hosted-art.json`);
      if (!served.startsWith(base) || served.includes('..')) throw new Error(`${slot}: ${served} is served outside ${manifest.base}`);
      pages.push({ slot, name: `${COMIC_FOLDER}/${served.slice(base.length)}`, file: path.join(webRoot, 'public', served.slice(1)), sha256: hash });
    }
  }
  return pages.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

/** One page's bytes, refused unless they are the file the manifest recorded. */
export function readPage(page) {
  if (!fs.existsSync(page.file)) throw new Error(`${page.slot}: ${path.relative(repo, page.file)} is in hosted-art.json and not on disk`);
  const data = fs.readFileSync(page.file);
  if (sha256(data) !== page.sha256) throw new Error(`${page.slot}: ${path.relative(repo, page.file)} is not the file hosted-art.json recorded`);
  return data;
}

/**
 * The zip with the comic: the entries of the zip of the game alone, as that
 * zip holds them, then every page, stored. Null while no page is hosted.
 */
export function withComic(gameZip, pages = comicPages()) {
  if (!pages.length) return null;
  const game = readZip(gameZip);
  if (!game.some((e) => e.name === OFFLINE_FILE)) throw new Error(`the zip of the game holds no ${OFFLINE_FILE}`);
  return writeZip([...game, ...pages.map((page) => entry(page.name, readPage(page), { store: true }))], { time: game[0].time, day: game[0].day });
}

/**
 * Whether the page this cut builds has a book on its shelf, by the page's own
 * rule (apps/web/src/standalone/comic-beside.ts): an issue is on the shelf
 * when its guide is released on the build's channel and it has a spread. The
 * start screen offers the comic only then, so only then is there a zip with
 * the comic to cut: pages beside a page that never opens them are 125 MB of
 * nothing. Read in this process, which hands its environment to the build,
 * so NDG_WIKI_CHANNEL means the same to both.
 */
export async function shelfOf() {
  const { channel, compileContent, readerContent } = await import('../../scripts/wiki/content.mjs');
  const content = readerContent(compileContent({ review: false }));
  const shelved = content.issues.filter((issue) => content.spreads.some((spread) => spread.issue === issue.issue));
  return { channel, issues: shelved.length, spreads: content.spreads.length };
}

/**
 * The package as it unzips, under apps/game-computer/dist/: the page, the
 * README and the comic's folder, each page copied as it is. This is the
 * folder to open from disk when looking at a build.
 */
export function layOut(version, gameZip, pages = comicPages()) {
  const dir = path.join(outRoot, `never-die-guy-${version}`);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  for (const e of readZip(gameZip)) fs.writeFileSync(path.join(dir, e.name), contents(e));
  for (const page of pages) {
    readPage(page);
    const to = path.join(dir, page.name);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(page.file, to);
  }
  return dir;
}

// ---------------------------------------------------------------- the build

/** Runs the offline Vite build and returns the one file it leaves. */
export function buildOffline() {
  const vite = path.join(webRoot, 'node_modules/vite/bin/vite.js');
  if (!fs.existsSync(vite)) throw new Error(`vite is not installed under apps/web (${vite}); run pnpm install`);
  const env = { ...process.env };
  // The offline build has no site switches; a stray one from a shell must not reach it.
  for (const key of ['VITE_VACATION', 'VITE_WORKSHOP_ART']) delete env[key];
  // The download is the computer's one file, whatever target a shell was last building (vite.offline.config.ts).
  env.NDG_TARGET = 'computer';
  execFileSync(process.execPath, [vite, 'build', '--config', 'vite.offline.config.ts'], { cwd: webRoot, stdio: 'inherit', env });
  const file = path.join(webRoot, 'dist/offline', OFFLINE_FILE);
  if (!fs.existsSync(file)) throw new Error(`the build left no ${OFFLINE_FILE} under apps/web/dist/offline`);
  return fs.readFileSync(file);
}

const value = (args, flag) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
};
const values = (args, flag) => args.flatMap((a, i) => (a === flag && args[i + 1] !== undefined ? [args[i + 1]] : []));

export async function main(args = process.argv.slice(2)) {
  const version = readVersion();
  const records = fs.existsSync(recordPath) ? JSON.parse(fs.readFileSync(recordPath, 'utf8')) : [];
  const previous = records.find((r) => r.version === version);
  const fileName = gameZipName(version);
  const pagesOnly = args.includes('--pages');

  let zip;
  let date;
  let offerComic;
  let why = '';
  if (pagesOnly) {
    // The pages moved and the game did not: the committed zip stands, and only the zip with the comic is recorded again.
    if (!previous || !fs.existsSync(path.join(downloads, fileName))) throw new Error(`--pages needs version ${version} cut already; run the build without it`);
    zip = fs.readFileSync(path.join(downloads, fileName));
    date = previous.date;
    // The committed page is not built again, so it offers the comic or not as it did when it was cut.
    offerComic = Boolean(previous.withComic);
    why = 'the committed zip was cut without one';
  } else {
    date = value(args, '--date') ?? new Date().toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) throw new Error(`--date must be an ISO day, not ${date}`);
    const shelf = await shelfOf();
    offerComic = shelf.issues > 0;
    why = `the ${shelf.channel} channel's shelf has no issue on it, so this page never offers the comic (NDG_WIKI_CHANNEL=staging cuts from the staging snapshot)`;
    console.log(`the ${shelf.channel} channel: ${shelf.issues} issue(s) on the shelf, ${shelf.spreads} spreads`);
    const html = buildOffline();
    const readme = Buffer.from(readmeText(version, readPublisher()), 'utf8');
    // Every entry is stamped with the release day at noon, so the same content zips to the same bytes.
    zip = writeZip([{ name: OFFLINE_FILE, data: html }, { name: 'README.txt', data: readme }], new Date(`${date}T12:00:00Z`));
    fs.mkdirSync(downloads, { recursive: true });
    fs.writeFileSync(path.join(downloads, fileName), zip);
    console.log(`${OFFLINE_FILE}: ${html.length} bytes`);
  }

  const pages = offerComic ? comicPages() : [];
  const comicZip = withComic(zip, pages);
  const dir = layOut(version, zip, pages);
  const comicName = comicZipName(version);
  fs.mkdirSync(outRoot, { recursive: true });
  fs.rmSync(path.join(outRoot, comicName), { force: true });
  if (comicZip) fs.writeFileSync(path.join(outRoot, comicName), comicZip);

  const notes = values(args, '--note');
  const record = {
    version,
    date,
    file: fileName,
    size: zip.length,
    sha256: sha256(zip),
    ...(comicZip ? { withComic: { file: comicName, size: comicZip.length, sha256: sha256(comicZip) } } : {}),
    notes: notes.length ? notes : previous?.notes ?? [],
  };
  // Only this version's zip with the comic can be built from the pages as they are now, so no other record keeps one.
  const others = records.filter((r) => r.version !== version).map(({ withComic: _gone, ...r }) => r);
  const next = [record, ...others].sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1));
  fs.writeFileSync(recordPath, JSON.stringify(next, null, 2) + '\n');

  console.log(`${path.relative(repo, path.join(downloads, fileName))}: ${zip.length} bytes, sha256 ${record.sha256}${pagesOnly ? ' (as committed)' : ''}`);
  if (comicZip) console.log(`${path.relative(repo, path.join(outRoot, comicName))}: ${comicZip.length} bytes, sha256 ${record.withComic.sha256}, ${pages.length} files in ${COMIC_FOLDER}/`);
  else console.log(`no zip with the comic: ${offerComic ? 'no page is hosted' : why}`);
  console.log(`${path.relative(repo, dir)}/: the package as it unzips`);
  console.log(`${path.relative(repo, recordPath)}: ${previous ? 'replaced' : 'added'} ${version} dated ${date}`);
  return record;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => { console.error(error.message); process.exit(1); });
}
