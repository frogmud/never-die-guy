import assert from 'node:assert/strict';
import test from 'node:test';
import type { Block } from '../../../../../../content/wiki/types';
import { isPictureTable, pictureRows, picturedSpreads } from './picture-table.ts';

const cite = (id: string, pages: string) => [{ text: pages, href: `/read?spread=${id}` }];
const table: Block = {
  type: 'table',
  rows: [
    [[{ text: 'Picture' }], [{ text: 'Hero' }], [{ text: 'Power' }]],
    [cite('v1-095', '249–250'), [{ text: 'Never Die Guy', href: '/wiki/travelers/never-die-guy' }], [{ text: 'Great strength' }]],
    [[{ text: 'Source reference pending' }], [{ text: 'The General' }], [{ text: 'Strength' }]],
    [cite('v1-095', '249–250'), [{ text: 'Again' }], [{ text: 'Same spread' }]],
  ],
};

test('a table headed Picture is a picture table, and no other', () => {
  assert.equal(isPictureTable(table), true);
  assert.equal(isPictureTable({ type: 'table', rows: [[[{ text: 'Issue' }], [{ text: 'Title' }]], [[{ text: '1' }], [{ text: 'Supply Drop' }]]] }), false);
  assert.equal(isPictureTable({ type: 'table', rows: [[[{ text: 'Picture' }], [{ text: 'Hero' }]]] }), false);
  assert.equal(isPictureTable({ type: 'paragraph', content: [{ text: 'Picture' }] }), false);
});

test('each row names its spread and keeps the cells after the picture', () => {
  const rows = pictureRows(table as Extract<Block, { type: 'table' }>);
  assert.deepEqual(rows.map(r => r.spread), ['v1-095', undefined, 'v1-095']);
  assert.equal(rows[0].cite?.text, '249–250');
  assert.equal(rows[0].cells.length, 2);
  assert.equal(rows[0].cells[0][0].text, 'Never Die Guy');
});

test('the spreads a table draws are listed once, in order', () => {
  assert.deepEqual(picturedSpreads([{ type: 'paragraph', content: cite('v1-001', '1') }, table]), ['v1-095']);
});

test('a wiki link in the Picture cell names the article whose picture the row shows', () => {
  const rows = pictureRows({
    type: 'table',
    rows: [
      [[{ text: 'Picture' }], [{ text: 'Facility' }], [{ text: 'Function' }]],
      [[{ text: 'Recovery lab', href: '/wiki/places/recovery-lab#layout' }], [{ text: 'Recovery lab', href: '/wiki/places/recovery-lab' }], [{ text: 'Repair.' }]],
      [[{ text: 'Nothing' }], [{ text: 'Orientation' }], [{ text: 'Classes.' }]],
    ],
  });
  assert.deepEqual(rows.map(r => r.subject), ['/wiki/places/recovery-lab', undefined]);
  assert.deepEqual(rows.map(r => r.spread), [undefined, undefined]);
  assert.equal(rows[0].cells.length, 2);
});
