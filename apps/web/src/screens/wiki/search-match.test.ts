import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Article } from '../../../../../content/wiki/types';
import { buildEntry, matchArticles, matchSections, sectionsOf, snippetAt } from './search-match';

const article = (id: string, name: string, aliases: string[], blocks: Article['blocks']): Article => ({
  id, category: 'travelers', name, route: `/wiki/travelers/${id}`, spoilerScope: '', aliases, affiliations: [], worksWith: [], review: false, notes: [], blocks, gallery: [],
});
const p = (text: string) => ({ type: 'paragraph' as const, content: [{ text }] });
const h = (id: string, text: string, level = 2) => ({ type: 'heading' as const, level, id, text });

const kevin = article('mr-kevin', 'Mr. Kevin', ['Kevin'], [
  p('Mr. Kevin is a member of the K-Crew.'),
  h('biography', 'Biography'),
  p('He fell with the Dying Saucer at Point Pleasant.'),
  h('appearance', 'Appearance'),
  p('He wears a K chain and a respirator he borrowed.'),
  { type: 'table', rows: [[[{ text: 'Issue 4' }], [{ text: 'Service Time' }]]] },
]);
const guy = article('never-die-guy', 'Never Die Guy', ['NDG'], [p('The Fixer.'), h('equipment', 'Equipment'), p('Sunglasses and a return anchor.')]);
const entries = [kevin, guy].map(a => buildEntry(a, a.id, 'Travelers'));

test('an article splits into its lead and one section per heading, tables included', () => {
  assert.deepEqual(sectionsOf(kevin).map(s => [s.id, s.title]), [[undefined, undefined], ['biography', 'Biography'], ['appearance', 'Appearance']]);
  assert.match(sectionsOf(kevin)[2].text, /respirator.*Issue 4 Service Time/);
});

test('name, alias and lead rank ahead of a heading, and a heading ahead of the prose', () => {
  assert.deepEqual(matchArticles(entries, 'never').map(x => [x.result, x.rank]), [['never-die-guy', 0]]);
  assert.deepEqual(matchArticles(entries, 'ndg').map(x => [x.result, x.rank]), [['never-die-guy', 2]]);
  assert.deepEqual(matchArticles(entries, 'k-crew').map(x => [x.result, x.rank]), [['mr-kevin', 2]]);
  assert.deepEqual(matchArticles(entries, 'equip').map(x => [x.result, x.rank, x.route, x.section]), [['never-die-guy', 3, '/wiki/travelers/never-die-guy#equipment', 'Equipment']]);
  assert.deepEqual(matchArticles(entries, 'travelers').map(x => x.result), ['mr-kevin', 'never-die-guy'], 'the category is searchable and ties keep their order');
});

test('a word in the body finds the article and lands on its section, with the words around it', () => {
  const [hit] = matchArticles(entries, 'Service Time');
  assert.equal(hit.result, 'mr-kevin');
  assert.equal(hit.rank, 4);
  assert.equal(hit.route, '/wiki/travelers/mr-kevin#appearance');
  assert.equal(hit.section, 'Appearance');
  assert.equal(hit.snippet?.[1], 'Service Time');
});

test('within articles lists every section that carries the words', () => {
  assert.deepEqual(matchSections(entries, 'a').length, 0, 'one letter is not a search');
  assert.deepEqual(matchSections(entries, 'respirator').map(x => [x.route, x.section, x.snippet[1]]), [['/wiki/travelers/mr-kevin#appearance', 'Appearance', 'respirator']]);
  assert.deepEqual(matchSections(entries, 'biography').map(x => [x.route, x.snippet[1]]), [['/wiki/travelers/mr-kevin#biography', '']], 'a heading match shows the section\'s opening, nothing marked');
  assert.deepEqual(matchSections(entries, 'anchor').map(x => x.route), ['/wiki/travelers/never-die-guy#equipment']);
  assert.deepEqual(matchSections(entries, 'zzz'), []);
});

test('a snippet is cut at word ends and says where it was cut', () => {
  const text = 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twentyone twentytwo twentythree';
  const at = text.indexOf('fourteen');
  const [before, match, after] = snippetAt(text, at, 8);
  assert.equal(match, 'fourteen');
  assert.match(before, /^…\S/);
  assert.match(after, /\S…$/);
  assert.ok(text.includes((before + match + after).replace(/…/g, '')), 'nothing invented');
  assert.deepEqual(snippetAt('short line', 0, 5), ['', 'short', ' line']);
});

test('an opening Introduction heading is the lead: no anchor, and no second row for an article found by name', () => {
  const clausen = article('clausen', 'Clausen', [], [h('introduction', 'Introduction'), p('Clausen carries the case.'), p('She smokes at the crater.'), h('biography', 'Biography'), p('Clausen walked to the crater.')]);
  const set = [buildEntry(clausen, 'clausen', 'Travelers')];
  assert.deepEqual(sectionsOf(clausen).map(s => s.id), [undefined, 'biography']);
  assert.deepEqual(matchSections(set, 'clausen').map(x => x.route), ['/wiki/travelers/clausen#biography']);
  assert.deepEqual(matchSections(set, 'smokes').map(x => [x.route, x.section]), [['/wiki/travelers/clausen', undefined]], 'words further into the lead still find it');
  assert.deepEqual(matchArticles(set, 'smokes').map(x => [x.rank, x.route]), [[4, '/wiki/travelers/clausen']]);
});
