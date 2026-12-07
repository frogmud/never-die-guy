import test from 'node:test';
import assert from 'node:assert/strict';
import { lightboxSubtitle, resolveArt, wrapIndex, needsFullTier } from './lightbox-step.ts';

test('the gallery wraps at both ends', () => {
  assert.equal(wrapIndex(0, 1, 5), 1);
  assert.equal(wrapIndex(4, 1, 5), 0);
  assert.equal(wrapIndex(0, -1, 5), 4);
  assert.equal(wrapIndex(0, 1, 1), 0);
  assert.equal(wrapIndex(0, -1, 0), 0);
});

test('the subtitle names the place, the issue and the pages it has', () => {
  assert.equal(lightboxSubtitle(2, 9, 2, '79–80'), '3 of 9 · Issue 2 · Pages 79–80');
  assert.equal(lightboxSubtitle(0, 3, undefined, '12'), '1 of 3 · Page 12');
  assert.equal(lightboxSubtitle(0, 1), '1 of 1');
  assert.equal(lightboxSubtitle(4, 31, undefined, undefined, '1997 · South River, NJ'), '5 of 31 · 1997 · South River, NJ');
});

test('a shared link opens on its key, or on the index an older link carries', () => {
  const keys = ['portrait', 'turnaround', 'v1-012', 'v1-012-2'];
  assert.equal(resolveArt('turnaround', keys), 1);
  assert.equal(resolveArt('v1-012-2', keys), 3);
  assert.equal(resolveArt('2', keys), 2);
  assert.equal(resolveArt('9', keys), null);
  assert.equal(resolveArt('no-such-picture', keys), null);
  assert.equal(resolveArt(null, keys), null);
  assert.equal(resolveArt('', keys), null);
});

test('a shared headshot link opens the portrait, since the headshot left the gallery', () => {
  assert.equal(resolveArt('headshot', ['portrait', 'turnaround', 'v1-012']), 0);
  // A gallery with no portrait has nothing for it to open.
  assert.equal(resolveArt('headshot', ['v1-012', 'v1-013']), null);
  // A set that still carried the key would open it as itself.
  assert.equal(resolveArt('headshot', ['portrait', 'headshot']), 1);
  // Names an object carries by itself are not keys.
  assert.equal(resolveArt('constructor', ['portrait']), null);
});

test('the full tier is fetched only where the stage outgrows the 1200 px file', () => {
  // A landscape picture on a 402 px phone at 3x: 1206 device px across a 1200 px file.
  assert.equal(needsFullTier({ width: 1200, height: 900 }, { width: 402, height: 620 }, 3), false);
  // A portrait picture on the same phone is drawn 620 tall, 1860 device px of a 1200 px file.
  assert.equal(needsFullTier({ width: 795, height: 1200 }, { width: 402, height: 620 }, 3), true);
  // A desk at 2x.
  assert.equal(needsFullTier({ width: 1200, height: 900 }, { width: 1100, height: 760 }, 2), true);
  // Unknown size: the old rule.
  assert.equal(needsFullTier({}, { width: 402, height: 620 }, 3), true);
});
