/**
 * Which bills on a stack drop (cloud task 35). A seat's stack makes
 * change, so a new bill can land without the count going up; `settledBills`
 * keeps the bills the two stacks share from the bottom and drops the rest.
 *
 * NEVER DIE GUY
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { billsFor, settledBills, stakeBills } from './bills.ts';

/** The bills that drop going from one amount to the next: new keys at or past `settled`, as `MoneyPile` mounts them. */
function drops(before: number, after: number): number[] {
  const a = billsFor(before);
  const b = billsFor(after);
  const settled = settledBills(a, b);
  return b.filter((bill, i) => i >= settled && a[i] !== bill);
}

test('bills make change, largest first', () => {
  assert.deepEqual(billsFor(0), []);
  assert.deepEqual(billsFor(7), [5, 2]);
  assert.deepEqual(billsFor(18), [10, 5, 2, 1]);
  assert.deepEqual(stakeBills(3, 2), [2, 2, 2]);
});

test('a bill added on top drops alone', () => {
  assert.equal(settledBills([2], [2, 1]), 1);
  assert.deepEqual(drops(2, 3), [1]);
  assert.deepEqual(drops(15, 17), [2]);
});

test('change that keeps the count still lands a new bill', () => {
  // 4 is two 2s, 7 a 5 and a 2: counting bills would drop nothing.
  assert.equal(settledBills(billsFor(4), billsFor(7)), 0);
  assert.deepEqual(drops(4, 7), [5]);
  assert.deepEqual(drops(3, 4), [2]);
});

test('change that shrinks the count still lands a new bill', () => {
  assert.deepEqual(drops(9, 10), [10]);
  assert.deepEqual(drops(4, 5), [5]);
});

test('an unchanged stack drops nothing', () => {
  assert.equal(settledBills(billsFor(12), billsFor(12)), 2);
  assert.deepEqual(drops(12, 12), []);
  assert.deepEqual(drops(0, 0), []);
});

test('every change on a stack that grows drops at least one bill', () => {
  for (let before = 0; before <= 60; before++) {
    for (let after = before + 1; after <= 60; after++) {
      assert.ok(drops(before, after).length > 0, `${before} to ${after}`);
    }
  }
});

test('a pile that only grows at one stake settles on its count, as the table has it', () => {
  for (let points = 0; points < 12; points++) {
    assert.equal(settledBills(stakeBills(points, 2), stakeBills(points + 1, 2)), points);
  }
});
