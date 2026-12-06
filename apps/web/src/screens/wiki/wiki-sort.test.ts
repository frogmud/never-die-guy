import test from 'node:test';
import assert from 'node:assert/strict';
import { compareArticles, configOf, defaultSort, sameSort, sortKeyOf, sortLabel } from './wiki-sort.ts';

const rows = [
  { name: 'Clausen', category: 'travelers', firstAppearance: { number: 4 } },
  { name: 'America', category: 'organizations', firstAppearance: undefined },
  { name: 'Bad Door', category: 'places', firstAppearance: { number: 7 } },
  { name: 'Never Die Guy', category: 'travelers', firstAppearance: { number: 1 } },
] as never[];
const names = (config: Parameters<typeof compareArticles>[0]) => [...rows].sort(compareArticles(config)).map((r: { name: string }) => r.name);

test('the sort keys round-trip through the table headers', () => {
  for (const key of ['name-asc', 'name-desc', 'category', 'first'] as const) assert.equal(sortKeyOf(configOf(key)), key);
  assert.deepEqual(defaultSort('issues'), { column: 'first', direction: 'asc' });
  assert.deepEqual(defaultSort('all'), { column: 'name', direction: 'asc' });
});

test('the chip knows when the reader has left the tab default, and what to call the order', () => {
  assert.equal(sameSort(configOf('name-asc'), defaultSort('all')), true);
  assert.equal(sameSort(configOf('name-desc'), defaultSort('all')), false);
  assert.equal(sameSort(configOf('first'), defaultSort('issues')), true);
  assert.equal(sortLabel(configOf('category')), 'Category');
  assert.equal(sortLabel({ column: 'name', direction: 'desc' }), 'Name, Z to A');
});

test('name, category and first appearance order the rows, background last', () => {
  assert.deepEqual(names(configOf('name-asc')), ['America', 'Bad Door', 'Clausen', 'Never Die Guy']);
  assert.deepEqual(names(configOf('name-desc')), ['Never Die Guy', 'Clausen', 'Bad Door', 'America']);
  assert.deepEqual(names(configOf('first')), ['Never Die Guy', 'Clausen', 'Bad Door', 'America']);
  assert.deepEqual(names(configOf('category')), ['Clausen', 'Never Die Guy', 'America', 'Bad Door']);
});
