/**
 * The article's arrival effect reads the element its hash names. A hash
 * that is not valid percent-encoding made decodeURIComponent throw inside
 * requestAnimationFrame, an uncaught error on arrival (November 21, 2026
 * review, W4); now it is read as written and simply finds nothing.
 *
 * NEVER DIE GUY
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hashTargetId } from './article-structure';

test('a hash names its element, decoded', () => {
  assert.equal(hashTargetId('#artwork'), 'artwork');
  assert.equal(hashTargetId('#ref-3'), 'ref-3');
  assert.equal(hashTargetId('#the%20skyway'), 'the skyway');
  assert.equal(hashTargetId('#%C3%A9'), 'é');
  assert.equal(hashTargetId(''), '');
});

test('a hash that cannot be decoded is read as it is written, and throws nothing', () => {
  for (const hash of ['#%E0%A4%A', '#%', '#100%25%', '#%zz']) assert.doesNotThrow(() => hashTargetId(hash), hash);
  assert.equal(hashTargetId('#%'), '%');
  assert.equal(hashTargetId('#%E0%A4%A'), '%E0%A4%A');
});
