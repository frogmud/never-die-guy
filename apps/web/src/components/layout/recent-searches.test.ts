import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRecents, withRecent, RECENT_SEARCHES_MAX } from './recent-searches';

test('a broken or foreign value reads as no recents', () => {
  assert.deepEqual(parseRecents(null), []);
  assert.deepEqual(parseRecents('not json'), []);
  assert.deepEqual(parseRecents('{"a":1}'), []);
  assert.deepEqual(parseRecents('[1, null, "x", "  stitch  "]'), ['stitch']);
});

test('a new search goes first, once, whatever its case', () => {
  assert.deepEqual(withRecent(['Clausen', 'stitch'], 'Stitch'), ['Stitch', 'Clausen']);
  assert.deepEqual(withRecent(['Clausen'], ' k '), ['Clausen']);
});

test('the list keeps the newest few', () => {
  let list: string[] = [];
  for (const word of ['aa', 'bb', 'cc', 'dd', 'ee', 'ff', 'gg']) list = withRecent(list, word);
  assert.equal(list.length, RECENT_SEARCHES_MAX);
  assert.deepEqual(list.slice(0, 2), ['gg', 'ff']);
});
