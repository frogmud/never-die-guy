import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isSheetEntry, sheetEntry } from './citations';

test('the citation sheet\'s history entry is the article\'s own, one step on, with a mark', () => {
  const article = { usr: { fromArticle: true }, key: 'abc123', idx: 4 };
  const entry = sheetEntry(article);
  assert.deepEqual(entry, { usr: { fromArticle: true }, key: 'abc123', idx: 5, citeSheet: true });
  assert.equal(isSheetEntry(entry), true);
  assert.equal(isSheetEntry(article), false);
  assert.deepEqual(article, { usr: { fromArticle: true }, key: 'abc123', idx: 4 }, 'the article\'s state is left alone');
});

test('a history state the router did not write still makes a sheet entry', () => {
  assert.deepEqual(sheetEntry(null), { citeSheet: true });
  assert.deepEqual(sheetEntry('x'), { citeSheet: true });
  assert.equal(isSheetEntry(null), false);
  assert.equal(isSheetEntry({ citeSheet: 'yes' }), false);
});
