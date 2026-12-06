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

const { beats, bestFor, readBests, recordClear, forgetBests } = await import('./bests.ts');

const KEY = 'ndg_session_bests';
const run = (bills: number, continues: number, frames: number) => ({ bills, continues, frames, time: `${Math.floor(frames / 3600)}:${String(Math.floor(frames / 60) % 60).padStart(2, '0')}` });
const fresh = () => { backing.clear(); forgetBests(); };

test('a new tab has no best for anyone', () => {
  fresh();
  assert.deepEqual(readBests(), {});
  for (const lead of ['ndg', 'sug', 'keith', 'toString', '__proto__']) assert.equal(bestFor(lead), null, `${lead} has a best in an empty tab`);
});

test('the comparison: fewest continues, then most bills, then the fastest time', () => {
  // Fewer continues wins over more bills and a faster time.
  assert.equal(beats(run(1, 0, 9000), run(40, 1, 3000)), true);
  assert.equal(beats(run(40, 1, 3000), run(1, 0, 9000)), false);
  // The same continues: more bills wins over a faster time.
  assert.equal(beats(run(12, 1, 9000), run(11, 1, 3000)), true);
  assert.equal(beats(run(11, 1, 3000), run(12, 1, 9000)), false);
  // The same continues and bills: the faster time wins.
  assert.equal(beats(run(12, 1, 2999), run(12, 1, 3000)), true);
  assert.equal(beats(run(12, 1, 3000), run(12, 1, 2999)), false);
  // A tie on all three beats nothing: the first of two equal clears stands.
  assert.equal(beats(run(12, 1, 3000), run(12, 1, 3000)), false);
});

test('a clear is kept when it beats the lead\'s best, lead by lead, and survives a fresh read', () => {
  fresh();
  assert.deepEqual(recordClear('sug', run(8, 1, 4000)), run(8, 1, 4000));
  // A worse clear leaves the best as it was, and writes nothing.
  const stored = backing.get(KEY);
  assert.deepEqual(recordClear('sug', run(30, 2, 1000)), run(8, 1, 4000));
  assert.equal(backing.get(KEY), stored);
  // A better one takes its place.
  assert.deepEqual(recordClear('sug', run(6, 0, 5000)), run(6, 0, 5000));
  // Another lead's best is their own.
  assert.equal(bestFor('ndg'), null);
  assert.deepEqual(recordClear('ndg', run(3, 4, 8000)), run(3, 4, 8000));
  assert.deepEqual(bestFor('sug'), run(6, 0, 5000));
  // A reload in the same tab reads them back.
  forgetBests();
  assert.deepEqual(readBests(), { sug: run(6, 0, 5000), ndg: run(3, 4, 8000) });
  // A new tab starts at nothing.
  fresh();
  assert.deepEqual(readBests(), {});
});

test('bad data reads as no best, and a line that is not a clear\'s figures is never kept', () => {
  for (const stored of ['{not json', '[]', '"sug"', 'null', '{"sug":null}', '{"sug":{"bills":-1,"continues":0,"frames":10,"time":"0:00"}}', '{"sug":{"bills":4.5,"continues":0,"frames":10,"time":"0:00"}}', '{"sug":{"bills":4,"continues":0,"frames":10,"time":"soon"}}', '{"sug":{"bills":"4","continues":0,"frames":10,"time":"0:00"}}']) {
    fresh();
    backing.set(KEY, stored);
    assert.equal(bestFor('sug'), null, `${stored} read as a best`);
  }
  // One bad line does not take a good one with it.
  fresh();
  backing.set(KEY, JSON.stringify({ sug: { bills: 4 }, ndg: run(9, 0, 3000) }));
  assert.deepEqual(readBests(), { ndg: run(9, 0, 3000) });
  // A run with a figure missing is not kept, and the best stands.
  assert.deepEqual(recordClear('ndg', { ...run(99, 0, 100), frames: Number.NaN }), run(9, 0, 3000));
  assert.equal(recordClear('keith', { ...run(99, 0, 100), bills: -5 }), null);
  assert.equal(bestFor('keith'), null);
});
