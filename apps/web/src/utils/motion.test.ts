import { test } from 'node:test';
import assert from 'node:assert/strict';
import { motionField, storedReducedMotion } from './motion.ts';

test('a stored motion choice wins, either way', () => {
  assert.equal(storedReducedMotion({ motion: 'reduced' }), true);
  assert.equal(storedReducedMotion({ motion: 'full' }), false);
  assert.equal(storedReducedMotion({ motion: 'full', reducedMotion: true }), false);
});

test('without a choice the system decides', () => {
  for (const stored of [null, undefined, 'x', {}, { largeText: true }, { motion: 'fast' }]) {
    assert.equal(storedReducedMotion(stored), null);
  }
});

test('an older build stored its default on every visit: true is a choice, false is not', () => {
  assert.equal(storedReducedMotion({ analyticsEnabled: true, largeText: false, reducedMotion: true }), true);
  assert.equal(storedReducedMotion({ analyticsEnabled: true, largeText: false, reducedMotion: false }), null);
});

test('only a choice is written, and it reads back as itself', () => {
  assert.deepEqual(motionField(null), {});
  for (const choice of [true, false]) assert.equal(storedReducedMotion(JSON.parse(JSON.stringify(motionField(choice)))), choice);
});
