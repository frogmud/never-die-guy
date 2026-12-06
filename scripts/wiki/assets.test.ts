import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { compileContent, repo } from "./content.mjs";
import { artworkFor, articleArt, galleryArt } from "../../apps/web/src/screens/wiki/comic/wiki-art.ts";
import selected from "../../content/wiki/subject-art.json" with { type: "json" };
import equipment from "../../content/wiki/equipment.json" with { type: "json" };
import {
  validateProject,
  splitCrops,
  type ArtworkProject,
} from "../../content/wiki/assets.ts";
const project = (): ArtworkProject => ({
  version: 1,
  assets: [
    {
      id: "sample",
      revision: 1,
      name: "Sample",
      sha256: "a".repeat(64),
      width: 5,
      height: 3,
      original: "data:image/png;base64,AAAA",
      image: "data:image/png;base64,AAAA",
      crop: { x: 0, y: 0, width: 5, height: 3 },
    },
  ],
  assignments: { "reader:v1-012": "sample" },
});
test("odd-width splits preserve every pixel without overlapping the center", () => {
  const [left, right] = splitCrops(5, 3);
  assert.equal(left.width, 2);
  assert.equal(right.x, 2);
  assert.equal(right.width, 3);
  assert.equal(left.width + right.width, 5);
  assert.throws(() => splitCrops(1, 3));
});
test("a browser project can route a page to a matter slot but not to a made-up one", () => {
  const p = project();
  // Front and back matter are drawn pages outside the numbered 107, so they
  // route by name rather than by spread number.
  p.assignments["matter:v1-bm03"] = "sample";
  assert.equal(validateProject(JSON.parse(JSON.stringify(p))).assignments["matter:v1-bm03"], "sample");
  for (const slot of ["matter:bm03", "matter:v1-BM03", "matter:v1-"]) {
    const invalid = project();
    invalid.assignments[slot] = "sample";
    assert.throws(() => validateProject(invalid));
  }
});
test("project roundtrip keeps original, revision, crop, and routing identity", () => {
  const p = project();
  p.assets[0].crop = { x: 2, y: 0, width: 3, height: 3 };
  p.assets[0].revision = 2;
  assert.deepEqual(validateProject(JSON.parse(JSON.stringify(p))), p);
});
test("CMS headshots and infobox images are independent and preserve category identity", () => {
  const p = project();
  p.assignments = { "portrait:travelers:stitch-up-girl": "sample" };
  assert.equal(artworkFor(p, "travelers", "stitch-up-girl", "portrait"), p.assets[0].image);
  assert.match(artworkFor(p, "travelers", "stitch-up-girl", "thumbnail")!, /-headshot\.webp$/);
  // The issue guide of the same id never takes the traveler's picture: it shows its own cover
  // (built from the creator's inks, November 16, 2026).
  assert.equal(artworkFor(p, "issues", "stitch-up-girl", "portrait"), "/assets/wiki/subjects/issue-3.webp");
  assert.match(artworkFor(p, "places", "the-crater", "portrait")!, /\/subjects\//);
  p.assignments = { "thumbnail:travelers:stitch-up-girl": "sample" };
  const restored = validateProject(JSON.parse(JSON.stringify(p)));
  assert.equal(artworkFor(restored, "travelers", "stitch-up-girl", "thumbnail"), p.assets[0].image);
  assert.match(artworkFor(restored, "travelers", "stitch-up-girl", "portrait")!, /-portrait\.webp$/);
});
// Articles with no lead yet. They render the placeholder until art lands, so they
// are listed here rather than weakening the check for every other article. Remove
// an entry when its art lands.
const pendingArt = new Set<string>([
  // Empty from November 16, 2026 (the issue covers, the comic panels and the last four place
  // studies were in) until December 4, 2026, when Hell got its own article. No drawing of his
  // shows Hell itself: the gate study shows the filing site on Earth and may not stand for it
  // (docs/handoff/2026-12-03-diepedia-print-canon-refresh.md).
  "places:hell",
]);
// The spreads the creator has marked finished. A wiki picture cut from the comic
// comes only from these (creator, October 23, 2026); a panel from any other spread
// shows the placeholder naming its pages.
const finished = new Set<string>(JSON.parse(readFileSync(resolve(repo, "content/wiki/finished-spreads.json"), "utf8")).finished);
test("every selected article has available browsing and infobox art; gallery destinations resolve", () => {
  const { articles } = compileContent({ review: true });
  const available = (url: string | undefined) => {
    assert.ok(url?.startsWith("/assets/wiki/"), url);
    assert.ok(existsSync(resolve(repo, "apps/web/public", url.slice(1))), url);
  };
  for (const a of articles) {
    const art = articleArt(a.category, a.id);
    if (pendingArt.has(`${a.category}:${a.id}`)) {
      assert.equal(art, undefined, `${a.category}:${a.id} has art now; drop it from pendingArt`);
      continue;
    }
    available(art?.thumbnail);
    available(art?.portrait);
    if (art && "wide" in art && art.wide) available(art.wide);
    if (art?.portraitFull) {
      available(art.portraitFull);
      assert.ok((art.portraitFullWidth ?? 0) >= (art.portraitWidth ?? 0), `${a.category}:${a.id}: the portrait's full tier is smaller than the shown file`);
    }
    if (a.category === 'travelers') {
      for (const scene of a.gallery) {
        if (finished.has(scene.id)) available(galleryArt(a.category, a.id, scene.id)?.image);
        else assert.equal(galleryArt(a.category, a.id, scene.id), undefined, `${a.id}: ${scene.id} is not finished`);
      }
    }
  }
  for (const key of Object.keys(selected.galleries)) {
    const [category, id, spread] = key.split(":");
    const article = articles.find(a => a.category === category && a.id === id);
    assert.ok(article?.gallery.some(g => g.id === spread), key);
    available(galleryArt(category, id, spread)?.image);
  }
});
test("every in-comic picture comes from a finished spread", () => {
  for (const key of Object.keys(selected.galleries)) {
    const spread = key.split(":")[2];
    assert.ok(finished.has(spread), `${key}: ${spread} is not marked finished`);
  }
  const provenance = JSON.parse(readFileSync(resolve(repo, "content/wiki/subject-art-provenance.json"), "utf8"));
  for (const asset of provenance.assets) {
    const spread = /^volume-1\/wiki-sources\/(v1-\d{3})\.png$/.exec(asset.source)?.[1];
    if (spread) assert.ok(finished.has(spread), `${asset.id}: ${spread} is not marked finished`);
  }
});
test("a traveler's turnaround sheet, where one is recorded, is a real file with its full tier", () => {
  const characters = JSON.parse(readFileSync(resolve(repo, "content/wiki/character-art.json"), "utf8"));
  for (const [id, art] of Object.entries<Record<string, string | number>>(characters)) {
    if (!art.turnaround) continue;
    for (const url of [art.turnaround, art.turnaroundFull] as string[]) assert.ok(existsSync(resolve(repo, "apps/web/public", url.slice(1))), `${id}: ${url}`);
    assert.ok(art.turnaroundFullWidth >= art.turnaroundWidth && art.turnaroundFullHeight >= art.turnaroundHeight, `${id}: the turnaround's full tier is smaller`);
  }
});
test("reject invalid sources, crops, duplicate assets, and orphan destinations", () => {
  for (const edit of [
    (p: ArtworkProject) => {
      p.assets[0].image = "javascript:alert(1)";
    },
    (p: ArtworkProject) => {
      p.assets[0].original = "data:image/svg+xml;base64,AAAA";
    },
    (p: ArtworkProject) => {
      p.assets[0].crop.width = 6;
    },
    (p: ArtworkProject) => {
      p.assets.push(p.assets[0]);
    },
    (p: ArtworkProject) => {
      p.assignments["reader:v1-012"] = "missing";
    },
    (p: ArtworkProject) => {
      p.assignments["invalid-slot"] = "sample";
    },
  ]) {
    const p = project();
    edit(p);
    assert.throws(() => validateProject(p));
  }
});
// The full tier's file and size guard lives in hosted-art.test.ts, which CI runs (W4, October 17, 2026).
