import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activeSection } from './article-structure';

const tops = [{ id: 'biography', top: -900 }, { id: 'powers', top: 40 }, { id: 'appearance', top: 620 }, { id: 'references', top: 1400 }];

test('the contents mark the last section that has passed under the header', () => {
  assert.equal(activeSection(tops, 96), 'powers');
  assert.equal(activeSection(tops, 20), 'biography');
});

test('in the lead, above every section, nothing is marked', () => {
  assert.equal(activeSection(tops.map(t => ({ ...t, top: t.top + 2000 })), 96), undefined);
  assert.equal(activeSection([], 96), undefined);
  assert.equal(activeSection([], 96, true), undefined);
});

test('at the foot of the page the last section is marked, though it never reached the line', () => {
  assert.equal(activeSection(tops, 96, true), 'references');
});
