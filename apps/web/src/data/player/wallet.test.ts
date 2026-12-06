import test from 'node:test';
import assert from 'node:assert/strict';

// A sessionStorage for node, installed before the module is loaded.
const backing = new Map<string, string>();
(globalThis as Record<string, unknown>).sessionStorage = {
  getItem: (k: string) => backing.get(k) ?? null,
  setItem: (k: string, v: string) => { backing.set(k, v); },
  removeItem: (k: string) => { backing.delete(k); },
  clear: () => backing.clear(),
  key: () => null,
  get length() { return backing.size; },
};

const { readPurse, writePurse, payPurse, subscribePurse, forgetPurse } = await import('./wallet.ts');

test('an empty session is an empty purse', () => {
  backing.clear(); forgetPurse();
  assert.deepEqual(readPurse(), { bills: 0 });
});

test('a write survives a fresh read and the store carries the bills alone', () => {
  backing.clear(); forgetPurse();
  writePurse({ bills: 12 });
  forgetPurse();
  assert.deepEqual(readPurse(), { bills: 12 });
  assert.equal(backing.get('ndg_session_purse'), JSON.stringify({ bills: 12 }));
});

test('an old tab\'s purse keeps its bills and its retired coupon is ignored', () => {
  // The shape `main` wrote until the battle left the repository (December 5, 2026): `{ bills, coupon }`, the
  // coupon an item of B's Hits and the bills off it, or null. These are that code's own bytes.
  for (const [stored, bills] of [
    ['{"bills":12,"coupon":{"item":"thread","off":2}}', 12],
    ['{"bills":7,"coupon":{"item":"badge","off":3}}', 7],
    ['{"bills":5,"coupon":null}', 5],
    ['{"bills":0,"coupon":{"item":"paperwork","off":2}}', 0],
  ] as const) {
    backing.clear(); forgetPurse();
    backing.set('ndg_session_purse', stored);
    const purse = readPurse();
    assert.deepEqual(purse, { bills }, `${stored} read as ${JSON.stringify(purse)}`);
    assert.ok(!('coupon' in purse), 'the purse still hands a coupon on');
    // Reading changes nothing in the tab's storage; the next deposit stores the bills alone.
    assert.equal(backing.get('ndg_session_purse'), stored);
    writePurse({ bills: bills + 3 });
    assert.equal(backing.get('ndg_session_purse'), JSON.stringify({ bills: bills + 3 }));
    forgetPurse();
    assert.deepEqual(readPurse(), { bills: bills + 3 });
  }
});

test('bad data reads as an empty purse and odd numbers are made whole', () => {
  backing.clear(); forgetPurse();
  backing.set('ndg_session_purse', '{not json');
  assert.deepEqual(readPurse(), { bills: 0 });
  forgetPurse();
  backing.set('ndg_session_purse', JSON.stringify({ bills: -4, coupon: { item: 'boots', off: '1.9' } }));
  assert.deepEqual(readPurse(), { bills: 0 });
  forgetPurse();
  backing.set('ndg_session_purse', JSON.stringify({ bills: 7.8, coupon: 'no' }));
  assert.deepEqual(readPurse(), { bills: 7 });
});

test('listeners hear a change and not a repeat', () => {
  backing.clear(); forgetPurse();
  let heard = 0;
  const off = subscribePurse(() => { heard++; });
  writePurse({ bills: 3 });
  writePurse({ bills: 3 });
  writePurse({ bills: 4 });
  off();
  writePurse({ bills: 5 });
  assert.equal(heard, 2);
});

test('a payment adds to the purse in one write, and nothing that is not whole bills is paid', () => {
  backing.clear(); forgetPurse();
  let heard = 0;
  const off = subscribePurse(() => { heard++; });
  assert.deepEqual(payPurse(8), { bills: 8 });
  assert.deepEqual(payPurse(5), { bills: 13 });
  assert.equal(backing.get('ndg_session_purse'), JSON.stringify({ bills: 13 }));
  assert.equal(heard, 2);
  // Nothing, less than nothing and no number at all pay nothing and write nothing.
  for (const bills of [0, -3, Number.NaN, Number.POSITIVE_INFINITY]) assert.deepEqual(payPurse(bills), { bills: 13 });
  assert.equal(heard, 2);
  assert.deepEqual(payPurse(2.9), { bills: 15 });
  off();
  // It pays beside what the tab already holds.
  forgetPurse();
  backing.set('ndg_session_purse', '{"bills":40}');
  assert.deepEqual(payPurse(1), { bills: 41 });
});
