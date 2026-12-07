import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { awaitingArt as awaitingIds, repo } from './content.mjs';
import { artFor, hostedArt, hostedArtFor, hostedSliverFor, sliverFor, versioned, type HostedArtManifest } from '../../content/wiki/hosted-art.ts';
import { slimHostedArt } from './hosted-art-bundle.mjs';
import { IMAGE_MAX } from './hosted-encode.mjs';
import { readWorkshopManifest, workshopFilesRoot } from './workshop-art.mjs';
import spreads from '../../content/wiki/spreads.json' with { type: 'json' };
import selected from '../../content/wiki/subject-art.json' with { type: 'json' };
import equipment from '../../content/wiki/equipment.json' with { type: 'json' };

const publicDir = resolve(repo, 'apps/web/public');
const sha256 = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');
const HOSTED_SLOT = /^(reader|matter):v1-[a-z0-9-]+$/;

/**
 * The two hosted sets: v1, the book production serves from public/, and the
 * workshop edition, a partial second set outside public/ that only previews
 * and staging carry (scripts/wiki/workshop-art.mjs). Each is checked the same
 * way against the folder that serves its base.
 */
const workshop = readWorkshopManifest();
const editions: { name: string; manifest: HostedArtManifest; root: string }[] = [
  { name: 'v1', manifest: hostedArt, root: resolve(publicDir, hostedArt.base.slice(1)) },
  ...(workshop ? [{ name: 'workshop', manifest: workshop, root: workshopFilesRoot }] : []),
];
const onDisk = (edition: typeof editions[number], served: string) => resolve(edition.root, served.slice(edition.manifest.base.length + 1));

// The manifest is what production serves. Until the derivatives are prepared
// it is empty, and an empty manifest is a build with no comic, not a broken
// one, so the coverage check only runs once anything has been hosted.
const prepared = Object.keys(hostedArt.slots).length > 0;

test('every hosted entry is a real file under its folder with the recorded hash', () => {
  for (const edition of editions) {
    for (const [slot, entry] of Object.entries(edition.manifest.slots)) {
      assert.match(slot, HOSTED_SLOT, `${edition.name} ${slot} is not a reader or matter slot`);
      const files: [string, string | undefined, string | undefined][] = [['image', entry.image, entry.sha256], ['thumbnail', entry.thumbnail, entry.thumbnailSha256], ['sliver', entry.sliver, entry.sliverSha256]];
      for (const [key, served, hash] of files) {
        if (key === 'sliver' && !served) continue;
        assert.ok(served && hash, `${edition.name} ${slot} ${key} has no path or hash`);
        assert.ok(served.startsWith(`${edition.manifest.base}/`), `${edition.name} ${slot} ${key} is served outside ${edition.manifest.base}`);
        assert.ok(!served.includes('..'), `${edition.name} ${slot} ${key} escapes the folder`);
        const file = onDisk(edition, served);
        assert.ok(existsSync(file), `${edition.name} ${slot} ${key} is missing on disk: ${served}`);
        assert.equal(sha256(file), hash, `${edition.name} ${slot} ${key} does not match its recorded hash`);
      }
      assert.ok(entry.width > 0 && entry.height > 0, `${edition.name} ${slot} has no dimensions`);
      assert.ok(entry.width <= IMAGE_MAX && entry.height <= IMAGE_MAX, `${edition.name} ${slot} is larger than the web size`);
    }
  }
});

test('served URLs carry the file hash as a version, so the folders can be cached as immutable', () => {
  assert.equal(versioned('/comic/v1/x.webp', 'abcdef0123456789'), '/comic/v1/x.webp?v=abcdef01');
  for (const edition of editions) {
    for (const [slot, entry] of Object.entries(edition.manifest.slots)) {
      assert.equal(artFor(edition.manifest, slot), `${entry.image}?v=${entry.sha256.slice(0, 8)}`);
      assert.equal(artFor(edition.manifest, slot, true), `${entry.thumbnail}?v=${entry.thumbnailSha256.slice(0, 8)}`);
      const sliver = sliverFor(edition.manifest, slot);
      assert.ok(sliver && /\?v=[0-9a-f]{8}$/.test(sliver), `${edition.name} ${slot} sliver is not versioned`);
    }
  }
  for (const slot of Object.keys(hostedArt.slots)) {
    assert.equal(hostedArtFor(slot), artFor(hostedArt, slot));
    assert.equal(hostedSliverFor(slot), sliverFor(hostedArt, slot));
  }
});

test('the web app imports a slim manifest that serves the same URLs', () => {
  const app = ['image', 'thumbnail', 'sliver', 'width', 'height', 'sha256', 'thumbnailSha256', 'sliverSha256'];
  for (const edition of editions) {
    const slim = slimHostedArt(edition.manifest);
    for (const [slot, entry] of Object.entries(edition.manifest.slots)) {
      const kept = slim.slots[slot];
      assert.deepEqual(Object.keys(kept).sort(), app.filter((key) => key in entry).sort(), `${edition.name} ${slot} does not keep exactly the fields the app reads`);
      assert.equal(versioned(kept.image, kept.sha256), artFor(edition.manifest, slot));
      assert.equal(versioned(kept.thumbnail, kept.thumbnailSha256), artFor(edition.manifest, slot, true));
      assert.equal(kept.sliver && kept.sliverSha256 ? versioned(kept.sliver, kept.sliverSha256) : versioned(kept.thumbnail, kept.thumbnailSha256), sliverFor(edition.manifest, slot));
      assert.equal(kept.width, entry.width);
      assert.equal(kept.height, entry.height);
    }
    assert.ok(!/[0-9a-f]{9}/.test(JSON.stringify(slim)), `${edition.name}: a hash longer than its version reaches the browser`);
  }
});

test('a build with its own base reads every page from under it, at the same version', () => {
  // The standalone game: the pages are a folder beside the file (vite.offline.config.ts).
  const beside = slimHostedArt(hostedArt, { base: './comic/' });
  assert.equal(beside.base, './comic');
  assert.deepEqual(Object.keys(beside.slots), Object.keys(hostedArt.slots));
  for (const slot of Object.keys(hostedArt.slots)) {
    for (const thumbnail of [false, true]) {
      const served = artFor(hostedArt, slot, thumbnail)!;
      assert.equal(artFor(beside, slot, thumbnail), `./comic${served.slice(hostedArt.base.length)}`);
    }
    assert.equal(sliverFor(beside, slot), `./comic${sliverFor(hostedArt, slot)!.slice(hostedArt.base.length)}`);
  }
  assert.ok(!/"\//.test(JSON.stringify(beside.slots)), 'an address from the root remains');
  // The ledger is not written to, and a page outside its base is refused, never served from the wrong folder.
  assert.equal(hostedArt.base, '/comic/v1');
  const [slot, entry] = Object.entries(hostedArt.slots)[0];
  assert.throws(() => slimHostedArt({ ...hostedArt, slots: { [slot]: { ...entry, image: '/elsewhere/page.webp' } } }, { base: './comic' }), /not under \/comic\/v1/);
});

test('nothing private leaks into the manifests', () => {
  for (const edition of editions) {
    const text = JSON.stringify(edition.manifest);
    assert.ok(!/Desktop|Procreate|Handover|\.jpg|\.png|Bodnar/.test(text), `${edition.name} manifest carries source paths or names`);
  }
});

// Awaiting art: released as placeholders (content.mjs `awaitingArt`), never hosted.
const awaitingArt = new Set<string>(awaitingIds);

test('once prepared, every numbered spread is hosted or awaiting, never both, and each chapter opens and closes on drawn matter', { skip: !prepared }, () => {
  for (const id of awaitingArt) {
    assert.ok(spreads.some(s => s.id === id), `${id} is awaiting art but is not a spread`);
    assert.ok(!hostedArt.slots[`reader:${id}`], `${id} is hosted now; remove it from awaitingArt`);
  }
  for (const spread of spreads) {
    if (awaitingArt.has(spread.id)) continue;
    assert.ok(hostedArtFor(`reader:${spread.id}`), `reader:${spread.id} has no hosted image`);
    assert.ok(hostedArtFor(`reader:${spread.id}`, true), `reader:${spread.id} has no hosted thumbnail`);
    assert.ok(hostedArt.slots[`reader:${spread.id}`]?.sliver, `reader:${spread.id} has no filmstrip sliver`);
  }
  // A matter page exists only while its slot holds a drawn page (reader-matter.ts).
  // Since December 6, 2026 each chapter is a booklet of his: its cover and leaf
  // open it and two leaves close it, chapter 1 has the contents, chapter 8 the
  // end of the volume and two page breaks.
  const chapters = [1, 2, 3, 4, 5, 6, 7, 8];
  const matter = [...chapters.flatMap((c) => ['cover', 'leaf', 'back1', 'back2'].map((p) => `c${c}-${p}`)), 'contents', 'bm00', 'c8-break1', 'c8-break2'];
  for (const page of matter) assert.ok(hostedArtFor(`matter:v1-${page}`), `matter:v1-${page} has no hosted image`);
  for (const gone of ['cover', 'fm01', 'fm02']) assert.ok(!hostedArt.slots[`matter:v1-${gone}`], `matter:v1-${gone} is the volume's, retired with the chapters`);
  for (const slot of Object.keys(hostedArt.slots)) {
    if (slot.startsWith('reader:')) assert.ok(spreads.some(s => `reader:${s.id}` === slot), `${slot} is hosted but is not a spread`);
  }
});

// The workshop edition re-cuts pages the book already has; the reader takes a
// slot's shape, numbering and order from v1, so a workshop page must keep the
// orientation of the page it stands in for.
test('the workshop edition only re-cuts pages of the book, in their orientation, outside public/', { skip: !workshop }, () => {
  assert.equal(workshop!.edition, 'workshop');
  assert.equal(workshop!.base, '/comic/workshop');
  assert.ok(!existsSync(resolve(publicDir, 'comic/workshop')), 'workshop pages are under public/, so production would ship them');
  for (const [slot, entry] of Object.entries(workshop!.slots)) {
    const v1 = hostedArt.slots[slot];
    assert.ok(v1, `${slot} is in the workshop edition but not in the book`);
    assert.equal(entry.width > entry.height, v1.width > v1.height, `${slot} is turned against its v1 page`);
  }
});

// The full tier (prepare-full-art.mjs) is additive: where an entry names one, the
// file exists and is never smaller than the picture it sharpens. Here and not in
// assets.test.ts because that suite needs the private sources and CI never runs
// it (W4, October 17, 2026); this reads the three manifests and the disk only.
test("every full-resolution file exists and is at least as large as the picture it sharpens", () => {
  const onDisk = (url: string) => assert.ok(existsSync(resolve(repo, "apps/web/public", url.slice(1))), url);
  const entries: { image: string; width: number; height: number; full?: string; fullWidth?: number; fullHeight?: number }[] = [
    ...Object.values(selected.articles),
    ...Object.values(selected.galleries),
    ...equipment.articles.flatMap((entry) => entry.assets).filter((slot): slot is typeof slot & { image: string; width: number; height: number } => !!slot.image),
  ];
  let fulls = 0;
  for (const entry of entries) {
    if (!entry.full) continue;
    fulls++;
    onDisk(entry.full);
    assert.ok(entry.full.endsWith("-full.webp"), entry.full);
    assert.ok((entry.fullWidth ?? 0) >= entry.width && (entry.fullHeight ?? 0) >= entry.height, `${entry.full} is smaller than ${entry.image}`);
  }
  assert.ok(fulls > 0, "no entry carries a full tier; run prepare-full-art.mjs");
});
