/**
 * A wiki route that moved lands with what the link carried (November 21,
 * 2026 review, W2): the section (`#artwork`) and the shared picture
 * (`?art=`). The redirect used to be `<Navigate to={to}>` with the live
 * route alone, so a link to a heading of the renamed chapter landed at its
 * top, and a shared picture from the old address opened the article closed.
 *
 * NEVER DIE GUY
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WIKI_MOVED, movedAddress } from './moved';

test('a moved route keeps its hash and its search on the way to the live route', () => {
  assert.deepEqual(movedAddress(WIKI_MOVED['/wiki/issues/put-it-on-their-tabs'], { search: '', hash: '#artwork' }), { pathname: '/wiki/issues/throw-bones', search: '', hash: '#artwork' });
  assert.deepEqual(movedAddress(WIKI_MOVED['/wiki/events/hero-corp-massacre'], { search: '?art=portrait', hash: '' }), { pathname: '/wiki/events/hell-gate', search: '?art=portrait', hash: '' });
  assert.deepEqual(movedAddress(WIKI_MOVED['/wiki/reading-paths'], { search: '', hash: '' }), { pathname: '/wiki/issues', search: '', hash: '' });
  // The doorway's place article was folded into the event on December 4, 2026; a link to its section lands on the event's.
  assert.deepEqual(movedAddress(WIKI_MOVED['/wiki/places/bad-door'], { search: '', hash: '#opening' }), { pathname: '/wiki/events/hell-gate', search: '', hash: '#opening' });
});

test('no moved route points at another moved route, and none at itself', () => {
  for (const [from, to] of Object.entries(WIKI_MOVED)) {
    assert.notEqual(from, to);
    assert.equal(WIKI_MOVED[to], undefined, `${from} lands on ${to}, which moved too`);
  }
});
