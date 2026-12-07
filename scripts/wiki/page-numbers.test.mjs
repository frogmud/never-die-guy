import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { numberPages, repo } from "./content.mjs";

const read = (file) => JSON.parse(fs.readFileSync(path.join(repo, file), "utf8"));
const slots = read("content/wiki/hosted-art.json").slots;
const release = read("content/wiki/published.json").content.spreads;
const staging = read("content/wiki/staging/published.json").content.spreads;
const strip = (spreads) => spreads.map(({ page, pages, ...rest }) => rest);

test("a snapshot that carries page numbers comes back exactly as it is", () => {
  assert.equal(numberPages(staging, slots), staging);
});

test("renumbering the staging snapshot from scratch gives the numbers compileContent wrote", () => {
  assert.deepEqual(numberPages(strip(staging), slots), staging);
});

test("the release snapshot gets whole page numbers, one count through each chapter", () => {
  // Since December 6, 2026 the book is read a chapter at a time and each
  // chapter numbers its pages from 1; counted from scratch, as an older
  // snapshot would be, the snapshot comes back with the numbers it carries.
  assert.equal(numberPages(release, slots), release);
  const numbered = numberPages(strip(release), slots);
  assert.deepEqual(numbered.map((s) => s.id), release.map((s) => s.id));
  const byOrder = [...numbered].sort((a, b) => a.order - b.order);
  let next = 1;
  let chapter;
  for (const s of byOrder) {
    if (s.issue !== chapter) { chapter = s.issue; next = 1; }
    assert.equal(s.page, next, `${s.id} starts on page ${next}`);
    assert.ok(s.pages === 1 || s.pages === 2, `${s.id} is one or two pages`);
    next += s.pages;
  }
  // The rest of each spread is the snapshot's, untouched.
  assert.deepEqual(numbered, release);
});

test("spreads are counted in reading order, not array order, and a carried number holds", () => {
  const spreads = [
    { id: "c", order: 3, issue: 1, width: 1000, height: 1400 },
    { id: "a", order: 1, issue: 1, width: 3000, height: 1400 },
    { id: "b", order: 2, issue: 1, width: 1200, height: 1000, page: 10, pages: 1 },
    { id: "d", order: 4, issue: 1, width: 1000, height: 1000 },
  ];
  assert.deepEqual(
    numberPages(spreads, {}).map(({ id, page, pages }) => [id, page, pages]),
    [["c", 11, 1], ["a", 1, 2], ["b", 10, 1], ["d", 12, 1]]
  );
});

test("each chapter counts its pages from 1", () => {
  const spreads = [
    { id: "a", order: 1, issue: 1, width: 3000, height: 1400 },
    { id: "b", order: 2, issue: 1, width: 3000, height: 1400 },
    { id: "c", order: 3, issue: 2, width: 3000, height: 1400 },
  ];
  assert.deepEqual(numberPages(spreads, {}).map(({ id, page }) => [id, page]), [["a", 1], ["b", 3], ["c", 1]]);
});

test("the hosted derivative's size decides the page count where one exists", () => {
  // Portrait master, landscape derivative: numbered as the reader shows it.
  const spreads = [{ id: "x", order: 1, issue: 1, width: 1000, height: 1400 }];
  assert.equal(numberPages(spreads, {})[0].pages, 1);
  assert.equal(numberPages(spreads, { "reader:x": { width: 2048, height: 1536 } })[0].pages, 2);
});
