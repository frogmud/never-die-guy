import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { refuseUnresolved } from './content.mjs';

/**
 * No shipped wiki link may lose its target (QA proposal A10, October 17, 2026).
 *
 * `compileContent` records every wiki link whose target is not in the build
 * as `unresolved` (its href is dropped and the words ship as plain text). The
 * one check on that list sat in the private sources suite, which CI does not
 * run, and read the release snapshot with `?? []` (finding W3 in
 * docs/handoff/2026-10-10-logic-review.md). This file runs in `test:wiki`, on
 * the committed snapshots, with no private workspace: the staging snapshot
 * must carry an empty list; the production snapshot predates the field and
 * is checked when it carries one (a re-cut adds it). `prepare-release.mjs`
 * refuses to write a snapshot with a non-empty list, through the helper the
 * last case exercises.
 */

const root = path.resolve(import.meta.dirname, '../../content/wiki');
const snapshot = (dir) => JSON.parse(fs.readFileSync(path.join(root, dir, 'published.json'), 'utf8')).content;

test('every "Main article" line under a heading names an article in the snapshot, and never its own', () => {
  for (const dir of ['staging', '.']) {
    const { articles } = snapshot(dir);
    const routes = new Set(articles.map((a) => a.route));
    for (const article of articles)
      for (const block of article.blocks) {
        if (block.type !== 'heading' || block.main === undefined) continue;
        const where = `${article.route}#${block.id}`;
        assert.ok(Array.isArray(block.main) && block.main.length > 0, where);
        assert.equal(new Set(block.main).size, block.main.length, `${where} names an article twice`);
        // The line is the heading's: prose that says it again prints it twice.
        const after = article.blocks[article.blocks.indexOf(block) + 1];
        const words = after?.content?.map((n) => n.text).join('') ?? '';
        assert.doesNotMatch(words, /^\s*Main articles?:/i, `${where} repeats its line in the prose`);
        for (const route of block.main) {
          assert.ok(routes.has(route), `${where} names ${route}, which is not in the snapshot`);
          assert.notEqual(route, article.route, `${where} names its own article`);
        }
      }
  }
});

test('the staging snapshot records its unresolved links, and there are none', () => {
  const staging = snapshot('staging');
  assert.ok(Array.isArray(staging.unresolved), 'the staging snapshot was cut before unresolved links were recorded: re-cut it with NDG_WIKI_CHANNEL=staging');
  assert.deepEqual(staging.unresolved, []);
});

test('the production snapshot ships no unresolved link', () => {
  const release = snapshot('.');
  // The release snapshot predates the field; a re-cut records it. Until then there is nothing to drop: it carries no articles.
  if (!Array.isArray(release.unresolved)) {
    assert.equal(release.articles.length, 0, 'a production snapshot with articles must record its unresolved links');
    return;
  }
  assert.deepEqual(release.unresolved, []);
});

test('prepare-release refuses a snapshot with an unresolved link', () => {
  assert.doesNotThrow(() => refuseUnresolved({ unresolved: [] }));
  assert.doesNotThrow(() => refuseUnresolved({}));
  assert.throws(
    () => refuseUnresolved({ unresolved: ['travelers/stitch-up-girl.md -> /wiki/concepts/nowhere'] }),
    /unresolved[\s\S]*stitch-up-girl[\s\S]*nowhere/,
  );
});
