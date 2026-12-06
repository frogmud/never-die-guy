/**
 * The settlement of a run (settle.ts, cloud task 86): paid into the tab's
 * purse once, a clear weighed against the tab's best for its lead, and
 * nothing of either past the tab. The cabinet's own test (play.test.ts) plays
 * the runs; this holds the rules with figures chosen by hand.
 *
 * NEVER DIE GUY
 */
import test from 'node:test';
import assert from 'node:assert/strict';

// A sessionStorage for node, installed before the modules are loaded.
const backing = new Map<string, string>();
(globalThis as Record<string, unknown>).sessionStorage = {
  getItem: (k: string) => backing.get(k) ?? null,
  setItem: (k: string, v: string) => { backing.set(k, v); },
  removeItem: (k: string) => { backing.delete(k); },
  clear: () => backing.clear(),
  key: () => null,
  get length() { return backing.size; },
};

const { openTill, bestLine, walletLine } = await import('./settle.ts');
const { readPurse, forgetPurse } = await import('../../data/player/wallet.ts');
const { readBests, forgetBests } = await import('../../data/player/bests.ts');

const PURSE = 'ndg_session_purse';
const BESTS = 'ndg_session_bests';
type Lead = 'ndg' | 'sug' | 'keith';
const receipt = (lead: Lead, cleared: boolean, bills: number, continues: number, frames: number, time: string) => ({ lead, cleared, bills, continues, frames, time });
/** A new tab: nothing stored, and the modules as a fresh page has them. */
const newTab = () => { backing.clear(); forgetPurse(); forgetBests(); };
/** A refresh in the same tab: the page's memory is gone, the tab's storage is not. */
const refresh = () => { forgetPurse(); forgetBests(); };

test('a run is paid once, at its first receipt', () => {
  newTab();
  const till = openTill();
  // A receipt with no run before it (the till was never opened) pays nothing.
  assert.equal(till.receipt(receipt('sug', true, 9, 0, 3000, '0:50')), null);
  assert.equal(readPurse().bills, 0);
  till.ready();
  assert.deepEqual(till.receipt(receipt('sug', true, 9, 0, 3000, '0:50')), { paid: 9, best: { bills: 9, continues: 0, frames: 3000, time: '0:50' } });
  assert.equal(readPurse().bills, 9);
  // The game tells of the same receipt again when a menu closes over it.
  assert.equal(till.receipt(receipt('sug', true, 9, 0, 3000, '0:50')), null);
  assert.equal(readPurse().bills, 9, 'a receipt told twice paid twice');
  assert.equal(backing.get(PURSE), JSON.stringify({ bills: 9 }));
  // Play again: ready, and the next run is paid beside the first.
  till.ready();
  // The lead is changed at ready, which the game also tells: still one run to come.
  till.ready();
  assert.deepEqual(till.receipt(receipt('sug', true, 7, 0, 2800, '0:46'))?.paid, 7);
  assert.equal(readPurse().bills, 16);
});

test('a fall pays what it picked up and is never a best', () => {
  newTab();
  const till = openTill();
  till.ready();
  assert.deepEqual(till.receipt(receipt('ndg', false, 4, 2, 5000, '1:23')), { paid: 4, best: null });
  assert.equal(readPurse().bills, 4);
  assert.deepEqual(readBests(), {});
  assert.equal(backing.has(BESTS), false, 'a fall wrote a best');
  // A clear by the same lead is the best, and a later fall shows it and leaves it.
  till.ready();
  assert.deepEqual(till.receipt(receipt('ndg', true, 2, 3, 9000, '2:30'))?.best, { bills: 2, continues: 3, frames: 9000, time: '2:30' });
  till.ready();
  assert.deepEqual(till.receipt(receipt('ndg', false, 30, 0, 100, '0:01')), { paid: 30, best: { bills: 2, continues: 3, frames: 9000, time: '2:30' } });
  assert.equal(readPurse().bills, 36);
});

test('the best on a second receipt: fewest continues, then most bills, then the fastest, each lead their own', () => {
  newTab();
  const till = openTill();
  const play = (...figures: Parameters<typeof receipt>) => { till.ready(); return till.receipt(receipt(...figures))!.best; };
  assert.deepEqual(play('keith', true, 5, 1, 4000, '1:06'), { bills: 5, continues: 1, frames: 4000, time: '1:06' });
  // More bills on more continues does not beat it.
  assert.deepEqual(play('keith', true, 20, 2, 3000, '0:50'), { bills: 5, continues: 1, frames: 4000, time: '1:06' });
  // Fewer continues does, with fewer bills and a slower time.
  assert.deepEqual(play('keith', true, 1, 0, 6000, '1:40'), { bills: 1, continues: 0, frames: 6000, time: '1:40' });
  // The same continues: more bills.
  assert.deepEqual(play('keith', true, 2, 0, 7000, '1:56'), { bills: 2, continues: 0, frames: 7000, time: '1:56' });
  // The same continues and bills: the faster.
  assert.deepEqual(play('keith', true, 2, 0, 6999, '1:56'), { bills: 2, continues: 0, frames: 6999, time: '1:56' });
  assert.deepEqual(play('keith', true, 2, 0, 7200, '2:00'), { bills: 2, continues: 0, frames: 6999, time: '1:56' });
  // Another lead starts from nothing.
  assert.deepEqual(play('sug', true, 0, 9, 20000, '5:33'), { bills: 0, continues: 9, frames: 20000, time: '5:33' });
  assert.deepEqual(Object.keys(readBests()).sort(), ['keith', 'sug']);
});

test('a refresh keeps the purse and the bests, a refresh during a fight pays nothing, and a new tab starts at nothing', () => {
  newTab();
  let till = openTill();
  till.ready();
  till.receipt(receipt('sug', true, 9, 0, 3000, '0:50'));
  // A fight is under way when the page is refreshed: the run never reaches a receipt.
  till.ready();
  refresh();
  till = openTill();
  till.ready();
  assert.equal(readPurse().bills, 9, 'a refresh during a fight changed the purse');
  assert.deepEqual(readBests(), { sug: { bills: 9, continues: 0, frames: 3000, time: '0:50' } });
  // A refresh at the receipt: the run was paid, and the page that comes back owes nothing for it.
  till.receipt(receipt('sug', true, 3, 0, 3100, '0:51'));
  refresh();
  till = openTill();
  till.ready();
  assert.equal(readPurse().bills, 12);
  // Only the tab's two records are stored, and a new tab has neither.
  assert.deepEqual([...backing.keys()].sort(), [BESTS, PURSE]);
  newTab();
  assert.equal(readPurse().bills, 0);
  assert.deepEqual(readBests(), {});
});

test('the receipt\'s two lines', () => {
  assert.equal(bestLine({ bills: 38, continues: 0, frames: 4320, time: '1:12' }), 'Session best $38 · 0 continues · 1:12');
  assert.equal(bestLine({ bills: 0, continues: 1, frames: 4320, time: '1:12' }), 'Session best $0 · 1 continue · 1:12');
  assert.equal(walletLine(46, 8), 'Wallet 46, 8 from this run');
  // A run that picked up nothing paid nothing: the purse stands alone.
  assert.equal(walletLine(46, 0), 'Wallet 46');
});
