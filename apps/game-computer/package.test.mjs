/**
 * The computer build's packaging: the zip this folder writes and reads, the
 * comic's folder as hosted-art.json releases it, and the zip with the comic
 * as the committed parts give it. The launch itself is offline-launch-check.mjs,
 * which needs a browser; this needs node alone (November 21, 2026).
 *
 *   node --test apps/game-computer/package.test.mjs
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { contents, crc32, entry, readZip, writeZip } from './zip.mjs';
import { COMIC_FOLDER, COMIC_LINK, OFFLINE_FILE, comicPages, comicZipName, downloads, gameZipName, readPage, readPublisher, readVersion, readmeText, recordPath, repo, withComic } from './offline-build.mjs';
import { comicDownload, comicRecord } from './site-download.mjs';

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const noon = new Date('2026-11-21T12:00:00Z');
const manifest = JSON.parse(fs.readFileSync(path.join(repo, 'content/wiki/hosted-art.json'), 'utf8'));
const records = JSON.parse(fs.readFileSync(recordPath, 'utf8'));

test('a zip reads back as the files that went in, and the same parts give the same bytes', () => {
  const page = Buffer.from('<!doctype html><title>NEVER DIE GUY</title>'.repeat(400));
  const picture = Buffer.from(Array.from({ length: 4096 }, (_, i) => (i * 131) % 251));
  const zip = writeZip([{ name: OFFLINE_FILE, data: page }, entry('comic/a.webp', picture, { store: true })], noon);
  const [first, second] = readZip(zip);
  assert.deepEqual([first.name, second.name], [OFFLINE_FILE, 'comic/a.webp']);
  assert.equal(first.method, 8, 'the page is deflated');
  assert.equal(second.method, 0, 'a picture is stored');
  assert.ok(first.body.length < page.length);
  assert.ok(contents(first).equals(page) && contents(second).equals(picture));
  // A stored entry is the file itself, wherever it sits in the zip.
  assert.ok(second.body.equals(picture));
  assert.ok(zip.includes(picture));
  // The same parts, the same bytes; and entries read from a zip write back as that zip.
  assert.ok(writeZip([{ name: OFFLINE_FILE, data: page }, entry('comic/a.webp', picture, { store: true })], noon).equals(zip));
  assert.ok(writeZip(readZip(zip), readZip(zip)[0]).equals(zip));
  assert.equal(crc32(Buffer.from('123456789')), 0xcbf43926);
  assert.throws(() => writeZip([{ name: 'a', data: page }, { name: 'a', data: page }], noon), /twice/);
});

test('a zip that was tampered with is refused when its file is read', () => {
  const zip = writeZip([entry('comic/a.webp', Buffer.from('a page of the book'), { store: true })], noon);
  const at = zip.indexOf('a page of the book');
  zip[at] ^= 1;
  assert.throws(() => contents(readZip(zip)[0]), /checksum/);
  assert.throws(() => readZip(Buffer.from('not a zip')), /not a zip/);
});

test("the comic's folder is hosted-art.json's pages, each one the recorded file", { skip: Object.keys(manifest.slots).length === 0 }, () => {
  const pages = comicPages(manifest);
  const slots = Object.entries(manifest.slots);
  assert.equal(pages.length, slots.reduce((n, [, e]) => n + [e.image, e.thumbnail, e.sliver].filter(Boolean).length, 0));
  assert.equal(new Set(pages.map((p) => p.name)).size, pages.length, 'two pages land on one name');
  for (const page of pages) {
    assert.ok(page.name.startsWith(`${COMIC_FOLDER}/`) && !page.name.includes('..'), page.name);
    assert.ok(page.file.startsWith(path.join(repo, 'apps/web/public/comic/v1') + path.sep), `${page.name} is read from outside the reader's folder`);
  }
  // The manifest's own addresses, with its base become the folder: what the standalone reader asks for.
  const [slot, first] = slots[0];
  assert.ok(pages.some((p) => p.slot === slot && p.name === `${COMIC_FOLDER}/${first.image.slice(manifest.base.length + 1)}`));
  // Every page is read whole and is the file the manifest recorded.
  for (const page of pages) assert.equal(sha256(readPage(page)), page.sha256, page.name);
});

test('a page that is not the recorded file never reaches the folder', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ndg-computer-'));
  try {
    const file = path.join(dir, 'page.webp');
    fs.writeFileSync(file, 'a page');
    const page = { slot: 'reader:v1-001', name: 'comic/page.webp', file, sha256: sha256(Buffer.from('a page')) };
    assert.ok(readPage(page).equals(Buffer.from('a page')));
    fs.writeFileSync(file, 'a page, drawn over');
    assert.throws(() => readPage(page), /not the file hosted-art\.json recorded/);
    fs.rmSync(file);
    assert.throws(() => readPage(page), /not on disk/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  const outside = { version: 1, base: '/comic/v1', slots: { 'reader:v1-001': { image: '/logos/x.webp', thumbnail: '/comic/v1/thumbs/x.webp', sha256: 'a', thumbnailSha256: 'b' } } };
  assert.throws(() => comicPages(outside), /served outside/);
  assert.equal(withComic(writeZip([{ name: OFFLINE_FILE, data: Buffer.from('x') }], noon), []), null, 'no page hosted, no second zip');
});

test('the zip with the comic is the committed zip and the pages, none of them changed', { skip: Object.keys(manifest.slots).length === 0 }, () => {
  const record = records.find((r) => r.version === readVersion());
  assert.ok(record, `version ${readVersion()} is not recorded; run pnpm build:offline`);
  const game = fs.readFileSync(path.join(downloads, record.file));
  const zip = withComic(game);
  const entries = readZip(zip);
  const pages = comicPages(manifest);
  assert.deepEqual(entries.map((e) => e.name), [...readZip(game).map((e) => e.name), ...pages.map((p) => p.name)]);
  assert.equal(entries[0].name, OFFLINE_FILE, 'the page is the first thing in the folder');
  // The game's two files are the committed zip's own entries, byte for byte.
  readZip(game).forEach((e, i) => {
    assert.ok(entries[i].body.equals(e.body) && entries[i].crc === e.crc && entries[i].time === e.time && entries[i].day === e.day, e.name);
  });
  // Every page is stored, so what unzips is the file apps/web/public/comic/v1 holds.
  for (const [i, page] of pages.entries()) {
    const e = entries[readZip(game).length + i];
    assert.equal(e.method, 0, `${page.name} was compressed`);
    assert.equal(sha256(e.body), page.sha256, `${page.name} is not the recorded file`);
  }
  assert.ok(withComic(game).equals(zip), 'the same parts gave two different zips');
});

test('a record of the zip with the comic is the newest release, and the site would build the file it lists', () => {
  // A cut whose shelf has no book records the game alone (shelfOf in offline-build.mjs); then there is nothing to hold.
  const record = comicRecord(records);
  if (!record) return;
  assert.equal(record, records[0], 'only the newest release can list the zip with the comic');
  assert.equal(record.file, gameZipName(record.version));
  assert.equal(record.withComic.file, comicZipName(record.version));
  assert.ok(!fs.existsSync(path.join(downloads, record.withComic.file)), 'the zip with the comic is under public/downloads; it is never committed, the site build writes it');
  const zip = comicDownload(record);
  assert.equal(zip.file, record.withComic.file);
  assert.equal(zip.bytes.length, record.withComic.size);
});

test("the site's build refuses a zip with the comic that its record does not match", { skip: Object.keys(manifest.slots).length === 0 }, () => {
  const [latest] = records;
  const game = fs.readFileSync(path.join(downloads, latest.file));
  const zip = withComic(game);
  const record = { ...latest, withComic: { file: comicZipName(latest.version), size: zip.length, sha256: sha256(zip) } };
  assert.equal(comicDownload(record).bytes.length, zip.length);
  // A record that fell behind the pages stops the build, with the command that mends it.
  assert.throws(() => comicDownload({ ...record, withComic: { ...record.withComic, size: zip.length + 1 } }), /offline-build\.mjs --pages/);
  assert.throws(() => comicDownload({ ...record, withComic: { ...record.withComic, sha256: 'f'.repeat(64) } }), /offline-build\.mjs --pages/);
  // A release of the game alone lists no second zip, and the build writes none.
  assert.equal(comicRecord([{ ...latest, withComic: undefined }]), undefined);
  assert.equal(comicDownload(null), null);
});

test('the README says what is in the folder, in plain ASCII', () => {
  const publisher = readPublisher();
  const text = readmeText('9.9.9', publisher);
  assert.ok(text.includes('Version 9.9.9') && text.includes(OFFLINE_FILE) && text.includes(publisher.legalName));
  assert.ok(text.includes(`${COMIC_FOLDER} folder`) && text.includes(COMIC_LINK), 'the comic folder and the way into it are not explained');
  // The link's words are the page's own: a start screen that renames it must rename it here.
  assert.ok(fs.readFileSync(path.join(repo, 'apps/web/src/standalone/StandaloneRoot.tsx'), 'utf8').includes(`COMIC_LINK = '${COMIC_LINK}'`), 'the start screen no longer calls the link that');
  assert.match(text, /^[\x0a\x20-\x7e]*$/, 'a character outside ASCII');
  for (const line of text.split('\n')) assert.ok(line.length <= 78, `a line of ${line.length} characters: ${line}`);
});
