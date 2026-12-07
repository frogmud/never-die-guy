// The site shows the creator's own drawings and nothing else (November 11,
// 2026). content/wiki/creator-art.json lists the hashes of his checked pages
// and of the masters cut from his sheets; every picture the reader and the
// wiki serve must be cut from one of them, and every file in the served
// folders must be named by a ledger, so a stray picture cannot ride along.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { repo } from './content.mjs';

const read = (file: string) => JSON.parse(readFileSync(resolve(repo, file), 'utf8'));
// The two provenance ledgers are private records. A checkout that carries
// neither skips the one case that reads them; the other two hold everywhere.
const kept = (file: string) => (existsSync(resolve(repo, file)) ? read(file) : null);
const creator = read('content/wiki/creator-art.json');
const pages = new Set<string>(creator.pages);
const masters = new Set<string>(creator.masters);
const hosted = read('content/wiki/hosted-art.json');
const workshop = read('content/wiki/hosted-art-workshop.json');
const subjects = kept('content/wiki/subject-art-provenance.json');
const subjectArt = read('content/wiki/subject-art.json');
const app = kept('content/wiki/app-artwork-provenance.json');
const equipment = read('content/wiki/equipment.json');
const characterArt = read('content/wiki/character-art.json');
const publicDir = resolve(repo, 'apps/web/public');

test('every page the reader serves is cut from a page the creator checked', () => {
  assert.ok(pages.size > 100 && masters.size > 40, 'creator-art.json is not written; run the intake');
  for (const edition of [hosted, workshop]) {
    for (const [slot, entry] of Object.entries<{ source: string }>(edition.slots)) {
      assert.ok(pages.has(entry.source), `${slot} is not cut from a checked page`);
    }
  }
});

test('every wiki picture is cut from a checked page or from a master of his own sheets', { skip: !subjects && !app && 'the provenance ledgers are not in this checkout' }, () => {
  assert.ok(subjects && app, 'one provenance ledger is here without the other');
  const allowed = /^(volume-1\/wiki-sources\/v1-\d{3}\.png|art\/NDG App Artwork\/masters\/places\/(Place|Lead) - [a-z-]+ - v\d{3}\.png|art\/NDG App Artwork\/masters\/comic\/covers-2026-11-16\/Issue [1-8] - [A-Za-z ]+ - cover\.png)$/;
  for (const asset of subjects.assets) {
    assert.equal(asset.root, 'workspace', `${asset.id} resolves outside the workspace`);
    if (asset.source === 'volume-1/reader-set-2026-12-06/matter-v1-bm00.png') {
      assert.equal(asset.sha256, hosted.slots['matter:v1-bm00'].source);
    } else {
      assert.match(asset.source, allowed, `${asset.id} is cut from ${asset.source}`);
    }
    assert.ok(pages.has(asset.sha256) || masters.has(asset.sha256), `${asset.id}: its source is not one of his drawings`);
  }
  for (const item of app.equipment) {
    assert.ok(masters.has(item.sourceSha256), `${item.id}: its drawing is not from his equipment sheet`);
  }
  for (const character of app.characters) {
    for (const tier of ['portrait', 'thumbnail', 'wide', 'turnaround']) {
      if (character[tier]) assert.ok(masters.has(character[tier].sourceSha256), `${character.id} ${tier} is not cut from his sheets`);
    }
  }
});

test('nothing sits in the served art folders that no ledger names', () => {
  const named = new Set<string>();
  const add = (url?: string) => { if (url) named.add(url.split('?')[0]); };
  for (const entry of Object.values<Record<string, string>>(hosted.slots)) { add(entry.image); add(entry.thumbnail); add(entry.sliver); }
  for (const entries of [subjectArt.articles, subjectArt.galleries]) {
    for (const entry of Object.values<Record<string, string>>(entries)) { add(entry.image); add(entry.thumbnail); add(entry.full); }
  }
  for (const slot of equipment.articles.flatMap((a: { assets: Record<string, string>[] }) => a.assets)) { add(slot.image); add(slot.full); }
  for (const [id, art] of Object.entries<Record<string, string>>(characterArt)) {
    for (const tier of ['portrait', 'headshot', 'wide']) add(`/assets/wiki/characters/${id}-${tier}.webp`);
    add(art.portraitFull); add(art.turnaround); add(art.turnaroundFull);
  }
  const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(resolve(dir, e.name)) : [resolve(dir, e.name)]);
  for (const folder of ['comic/v1', 'assets/wiki/subjects', 'assets/wiki/equipment', 'assets/wiki/characters']) {
    for (const file of walk(resolve(publicDir, folder))) {
      if (basename(file).startsWith('.')) continue;
      assert.ok(named.has(file.slice(publicDir.length)), `${file.slice(publicDir.length)} is served but no ledger names it`);
    }
  }
  for (const url of named) assert.ok(existsSync(resolve(publicDir, url.slice(1))), `${url} is named but missing`);
});
