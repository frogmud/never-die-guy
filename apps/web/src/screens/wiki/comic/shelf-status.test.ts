import test from 'node:test';
import assert from 'node:assert/strict';
import { statusFor, type ShelfSpread } from './shelf-status.ts';

/**
 * The shelf's labels from the one saved place (QA proposal A7, October 17,
 * 2026). The reader keeps a single spread id; the shelf reads every issue's
 * New, `n of m` or Finished off it, counting pages the way the reader and the
 * wiki count them, so a wrong label here is a wrong place in the book.
 */

/** Three issues of the book: a two-page spread each except the last, which ends on a portrait page. */
const spread = (order: number, page: number, pages: 1 | 2 = 2): ShelfSpread => ({ order, page, pages });
const issue1 = [spread(1, 1), spread(2, 3), spread(3, 5)];
const issue2 = [spread(4, 7), spread(5, 9)];
const issue3 = [spread(6, 11), spread(7, 13, 1)];

test('with no saved place every issue is New', () => {
  for (const issue of [issue1, issue2, issue3]) assert.deepEqual(statusFor(issue), { kind: 'new', label: 'New' });
  assert.deepEqual(statusFor([], spread(1, 1)), { kind: 'new', label: 'New' }, 'an issue with no spreads has nothing to stand on');
});

test('the saved place finishes the issues before it, reads the one it is in, and leaves the rest New', () => {
  const place = issue2[1];
  assert.deepEqual(statusFor(issue1, place), { kind: 'done', label: 'Finished' });
  assert.deepEqual(statusFor(issue2, place), { kind: 'reading', label: '3 of 4' });
  assert.deepEqual(statusFor(issue3, place), { kind: 'new', label: 'New' });
});

test('the count is in pages, as the reader and the wiki count them', () => {
  // The first spread of an issue reads as page 1 of its pages, whatever its number in the volume.
  assert.equal(statusFor(issue2, issue2[0]).label, '1 of 4');
  // A portrait page at the end counts one page, not two.
  assert.equal(statusFor(issue3, issue3[0]).label, '1 of 3');
  assert.equal(statusFor(issue3, issue3[1]).label, '3 of 3');
  // The last spread of an issue is still reading it: Finished needs a place past it.
  assert.equal(statusFor(issue1, issue1[2]).kind, 'reading');
  assert.equal(statusFor(issue1, issue2[0]).kind, 'done');
});
