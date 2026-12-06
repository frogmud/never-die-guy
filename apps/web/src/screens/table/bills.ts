/**
 * The money as bills, pure so the tests can run it under node. `MoneyPile`
 * draws what these return; which bills drop is the caller's `settled`.
 *
 * NEVER DIE GUY
 */

/** Banked money as bills: tens, fives, twos, ones, largest first. */
export function billsFor(amount: number): number[] {
  const out: number[] = [];
  let left = Math.max(0, Math.floor(amount));
  for (const denomination of [10, 5, 2, 1]) {
    while (left >= denomination) {
      out.push(denomination);
      left -= denomination;
    }
  }
  return out;
}

/**
 * How many bills at the bottom of a pile were already there: the run the two
 * piles share from the bottom. It is a `MoneyPile`'s `settled` for a stack
 * that makes change, where 4 (two 2s) going to 7 (a 5 and a 2) keeps its
 * count but lands a new bill. Counting only the bills would drop nothing
 * there, and on the battle's stacks that was a third of every change.
 */
export function settledBills(before: readonly number[], after: readonly number[]): number {
  let i = 0;
  while (i < before.length && i < after.length && before[i] === after[i]) i++;
  return i;
}

/** A round's money as bills: the points, each a bill of the current stake. */
export function stakeBills(points: number, stake: number): number[] {
  return Array(Math.max(0, points)).fill(stake);
}
