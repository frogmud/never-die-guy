import test from 'node:test';
import assert from 'node:assert/strict';
import { arrival, entryKey, forLoad, hasScrollMemory, landedAt, parseMemory, recallScroll, rememberScroll, rememberUnscrolled, replaceScrollEntry, resetScrollMemory } from './scroll-memory.ts';

const at = (key: string, pathname: string, hash = '', search = '') => ({ key, pathname, search, hash });

test('a new page lands at the top; Back and Forward land where the reader was', () => {
  assert.equal(arrival('PUSH', undefined, true), 'top');
  assert.equal(arrival('REPLACE', 400, true), 'top');
  assert.deepEqual(arrival('POP', 1840, true), { restore: 1840 });
  assert.deepEqual(arrival('POP', 0, false), { restore: 0 });
});

test('a first load and a change of hash or query on the same page leave the scroll alone', () => {
  assert.equal(arrival('POP', undefined, false), null);
  assert.equal(arrival('PUSH', undefined, false), null);
  assert.equal(arrival('REPLACE', 12, false), null);
});

test('the sentence a citation was tapped in is remembered apart from the reference it jumped to', () => {
  resetScrollMemory();
  const article = at('k1', '/wiki/places/the-dying-saucer');
  const reference = at('k2', '/wiki/places/the-dying-saucer', '#ref-3');
  rememberScroll(article, 1840.4);
  rememberScroll(reference, 5200);
  assert.equal(recallScroll(article), 1840);
  assert.equal(recallScroll(reference), 5200);
  assert.equal(hasScrollMemory(at('k3', '/wiki/places/the-dying-saucer')), false);
  assert.notEqual(entryKey(at('default', '/wiki')), entryKey(at('default', '/read')));
});

test('Back to a page that never scrolled lands where it was, not where the next page was left', () => {
  resetScrollMemory();
  // The index at its top, an article read far down, then Back.
  const index = at('k1', '/wiki');
  const landed = landedAt(arrival('PUSH', recallScroll(index), true), 3000);
  assert.equal(landed, 0);
  rememberUnscrolled(index, landed);
  assert.deepEqual(arrival('POP', recallScroll(index), true), { restore: 0 });
  // A citation in an article's first screen, its reference, then Back.
  const article = at('default', '/wiki/places/the-dying-saucer');
  rememberUnscrolled(article, landedAt(arrival('POP', recallScroll(article), false), 0));
  assert.deepEqual(arrival('POP', recallScroll(article), false), { restore: 0 });
  // A page that did scroll keeps its own number.
  rememberScroll(index, 640);
  rememberUnscrolled(index, 0);
  assert.equal(recallScroll(index), 640);
  // Nothing remembered at all (storage blocked across a reload): another page lands at the top.
  assert.equal(arrival('POP', undefined, true), 'top');
});

test('a picture opened over an article rewrites the address under the entry; the place holds', () => {
  resetScrollMemory();
  rememberScroll(at('k1', '/wiki/travelers/stitch-up-girl'), 4200);
  assert.equal(recallScroll(at('k1', '/wiki/travelers/stitch-up-girl', '', '?art=portrait')), 4200);
});

test('the memory keeps the most recent entries and reads a damaged store as empty', () => {
  resetScrollMemory();
  for (let n = 0; n < 80; n += 1) rememberScroll(at(`k${n}`, '/wiki'), n);
  assert.equal(recallScroll(at('k0', '/wiki')), undefined);
  assert.equal(recallScroll(at('k79', '/wiki')), 79);
  assert.equal(parseMemory('{"not":"a list"}').size, 0);
  assert.equal(parseMemory('nonsense').size, 0);
  assert.deepEqual([...parseMemory('[["a:/wiki",12],["b",null],[3,4]]')], [['a:/wiki', 12]]);
});

test('a fresh visit forgets the places named by address; a reload or a history move keeps them', () => {
  const stored = () => new Map([['default:/wiki', 1840], ['k7', 600]]);
  assert.deepEqual([...forLoad(stored(), 'navigate')], [['k7', 600]]);
  assert.deepEqual([...forLoad(stored(), undefined)], [['k7', 600]]);
  assert.deepEqual([...forLoad(stored(), 'reload')], [['default:/wiki', 1840], ['k7', 600]]);
  assert.deepEqual([...forLoad(stored(), 'back_forward')], [['default:/wiki', 1840], ['k7', 600]]);
});

test('a replaced entry moves its place to the new key on the same page, and is dropped on another', () => {
  resetScrollMemory();
  const page = at('k1', '/read', '', '?spread=v1-001');
  const turned = at('k2', '/read', '', '?spread=v1-002');
  rememberScroll(page, 240);
  replaceScrollEntry(page, turned, true);
  assert.equal(recallScroll(page), undefined);
  assert.equal(recallScroll(turned), 240);
  // Turn after turn, one entry: the place rides along and nothing else is filed.
  replaceScrollEntry(turned, at('k3', '/read', '', '?spread=v1-003'), true);
  replaceScrollEntry(at('k3', '/read', '', '?spread=v1-003'), at('k4', '/read', '', '?spread=v1-004'), true);
  assert.equal(recallScroll(at('k4', '/read', '', '?spread=v1-004')), 240);
  assert.equal(hasScrollMemory(turned), false);
  // Nothing remembered: nothing is filed.
  replaceScrollEntry(at('k8', '/wiki'), at('k9', '/wiki'), true);
  assert.equal(hasScrollMemory(at('k9', '/wiki')), false);
  // A link out of the citation sheet replaces the sheet's entry with another page: the place is dropped.
  const sheet = at('k5', '/wiki/places/the-dying-saucer');
  rememberScroll(sheet, 1840);
  replaceScrollEntry(sheet, at('k6', '/read', '', '?spread=v1-010'), false);
  assert.equal(recallScroll(sheet), undefined);
  assert.equal(hasScrollMemory(at('k6', '/read', '', '?spread=v1-010')), false);
});
