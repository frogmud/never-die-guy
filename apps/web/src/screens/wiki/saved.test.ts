import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SAVED_ARTICLES_KEY, parseSaved, toggleSaved } from './saved';
import { BOOKMARKS_KEY, BOOKMARK_SIDES_KEY, POSITION_KEY, SIDE_KEY } from './comic/reader-state';

const known = new Set(['/wiki/travelers/mr-kevin', '/wiki/travelers/stitch', '/wiki/issues/vacation']);

test('the saved list is read leniently: known routes, each once, in order', () => {
  assert.deepEqual(parseSaved(JSON.stringify(['/wiki/travelers/stitch', '/wiki/travelers/mr-kevin', '/wiki/travelers/stitch']), known), ['/wiki/travelers/stitch', '/wiki/travelers/mr-kevin']);
  assert.deepEqual(parseSaved(JSON.stringify(['/wiki/gone/article', 7, null, '/wiki/issues/vacation']), known), ['/wiki/issues/vacation'], 'an article that left the wiki drops out');
  for (const raw of [null, '', 'not json', '{}', '"/wiki/travelers/stitch"', '42']) assert.deepEqual(parseSaved(raw, known), []);
});

test('saving adds at the end and saving again takes it out, leaving the rest in place', () => {
  const one = toggleSaved([], '/wiki/travelers/mr-kevin');
  const two = toggleSaved(one, '/wiki/travelers/stitch');
  assert.deepEqual(two, ['/wiki/travelers/mr-kevin', '/wiki/travelers/stitch']);
  assert.deepEqual(toggleSaved(two, '/wiki/travelers/mr-kevin'), ['/wiki/travelers/stitch']);
  assert.deepEqual(one, ['/wiki/travelers/mr-kevin'], 'the list handed in is not changed');
});

test('saved articles have a key of their own, apart from every key the reader keeps', () => {
  assert.equal(new Set([SAVED_ARTICLES_KEY, BOOKMARKS_KEY, BOOKMARK_SIDES_KEY, POSITION_KEY, SIDE_KEY]).size, 5);
});

test('a bookmark opened from the Saved tab names its spread and the page it was made on', async () => {
  const { arrivalSide, bookmarkArrival } = await import('./comic/reader-state');
  assert.equal(arrivalSide(bookmarkArrival('v1-034', 'right'), 'v1-034'), 'right');
  assert.equal(arrivalSide(bookmarkArrival('v1-034', 'left'), 'v1-034'), 'left');
  assert.equal(arrivalSide(bookmarkArrival('v1-034', 'right'), 'v1-035'), undefined, 'it never sides another spread');
  assert.equal(bookmarkArrival('v1-034', undefined), undefined, 'a whole spread says nothing');
  for (const state of [null, undefined, 'right', {}, { bookmark: 'right' }, { bookmark: { id: 'v1-034', side: 'top' } }, { fromArticle: true }]) assert.equal(arrivalSide(state, 'v1-034'), undefined);
});

test('the bookmark\'s word is spent at the first turn, and whatever else the entry carried is kept', async () => {
  const { withoutArrival, arrivalSide, bookmarkArrival } = await import('./comic/reader-state');
  assert.equal(withoutArrival(bookmarkArrival('v1-034', 'right')), null);
  assert.deepEqual(withoutArrival({ fromArticle: true, ...bookmarkArrival('v1-034', 'right') }), { fromArticle: true });
  const article = { fromArticle: true };
  assert.equal(withoutArrival(article), article, 'an entry with no word is handed back as it is');
  assert.equal(withoutArrival(null), null);
  assert.equal(arrivalSide(withoutArrival(bookmarkArrival('v1-034', 'right')), 'v1-034'), undefined);
});

test('an article saved under a route that has since moved is read as the live one', () => {
  // Chapter 4 was saved as Put It on Their Tabs before its rename (November 21, 2026 review, W3).
  const live = new Set([...known, '/wiki/issues/throw-bones']);
  assert.deepEqual(parseSaved(JSON.stringify(['/wiki/issues/put-it-on-their-tabs', '/wiki/travelers/stitch']), live), ['/wiki/issues/throw-bones', '/wiki/travelers/stitch']);
  assert.deepEqual(parseSaved(JSON.stringify(['/wiki/issues/put-it-on-their-tabs', '/wiki/issues/throw-bones']), live), ['/wiki/issues/throw-bones'], 'saved under both names, it is listed once');
  assert.deepEqual(parseSaved(JSON.stringify(['/wiki/issues/put-it-on-their-tabs']), known), [], 'and still only when this build has the live article');
});
