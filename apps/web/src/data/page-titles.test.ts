/**
 * The titles in the browser's tab. By the creator's word of December 6, 2026
 * none carries a separator or the site's name tacked on behind one: each is a
 * plain phrase of its own. The route tests ask `ownTitle` of every address;
 * this holds the words themselves, and the rule the route tests lean on.
 *
 *   node --import tsx --test apps/web/src/data/page-titles.test.ts
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PAGE_TITLES, inDiepedia, pageTitle } from './page-titles.ts';
import { SITE_TITLE, TITLE_SEPARATOR, ownTitle } from './title-rule.ts';

const titles = Object.entries(PAGE_TITLES);

test('no page title carries a separator, and none is the site name with words around it', () => {
  for (const [page, title] of titles) {
    assert.equal(TITLE_SEPARATOR.test(title), false, `${page} carries a separator: ${JSON.stringify(title)}`);
    assert.equal(title.includes(SITE_TITLE), false, `${page} carries the name in capitals, which reads as a tag: ${JSON.stringify(title)}`);
    assert.equal(title, title.trim(), `${page} has a space at an end`);
    assert.doesNotMatch(title, /\s{2,}/, `${page} has two spaces together`);
    assert.equal(ownTitle(pageTitle(title), false), true, `${page} is not a title of its own`);
  }
});

test('every page has a title no other page has', () => {
  const seen = new Map<string, string>();
  for (const [page, title] of titles) {
    const key = title.toLowerCase();
    assert.equal(seen.get(key), undefined, `${page} and ${seen.get(key)} share ${JSON.stringify(title)}`);
    seen.set(key, page);
  }
});

test('a title leads with a word of its own, so narrow tabs can be told apart', () => {
  // Two pages may both start "The" or "Never"; no three may, or a row of
  // narrow tabs reads as one page.
  const firsts = new Map<string, string[]>();
  for (const [page, title] of titles) {
    const first = title.split(' ')[0].toLowerCase();
    firsts.set(first, [...(firsts.get(first) ?? []), page]);
  }
  for (const [first, pages] of firsts) assert.ok(pages.length <= 2, `${pages.join(', ')} all start with ${JSON.stringify(first)}`);
});

test('the home page is the name alone, and a page is its own words alone', () => {
  assert.equal(pageTitle(), SITE_TITLE);
  assert.equal(pageTitle(null), SITE_TITLE);
  assert.equal(pageTitle(''), SITE_TITLE);
  assert.equal(pageTitle(PAGE_TITLES.help), PAGE_TITLES.help);
});

test('an article and a category say where they are in words', () => {
  assert.equal(inDiepedia('Throw Bones'), 'Throw Bones in the Diepedia');
  assert.equal(ownTitle(inDiepedia('Hell Gate (event)'), false), true);
});

test('ownTitle turns away the shapes the titles had before', () => {
  assert.equal(ownTitle(SITE_TITLE, true), true);
  assert.equal(ownTitle(PAGE_TITLES.help, true), false);
  for (const old of ['Help · NEVER DIE GUY', 'NEVER DIE GUY · Volume 1', 'Help | NEVER DIE GUY', 'Help - NEVER DIE GUY', 'Help – NEVER DIE GUY', 'Help \u2014 NEVER DIE GUY', SITE_TITLE, '', '  ']) {
    assert.equal(ownTitle(old, false), false, `${JSON.stringify(old)} passed as a page's own title`);
  }
  // A hyphen inside a word separates nothing.
  assert.equal(ownTitle('Stitch-Up Girl in the Diepedia', false), true);
});
