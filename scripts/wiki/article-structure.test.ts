import test from 'node:test';
import assert from 'node:assert/strict';
import { compileContent } from './content.mjs';
import { articleStructure } from '../../apps/web/src/screens/wiki/comic/article-structure.ts';
import { chapterCoverId, collectExternalLinks, collectReferences, collectSources } from '../../apps/web/src/screens/wiki/comic/citations.ts';
import type { Article } from '../../content/wiki/types';

test('panels render once and navigation leaves no empty end-matter heading', () => {
  for (const article of compileContent({ review: true }).articles as Article[]) {
    const structure = articleStructure(article);
    const displayed = [...structure.passages.flatMap(p => p.panels), ...structure.gallery];
    assert.deepEqual(displayed.map(p => p.id).sort(), article.gallery.map(p => p.id).sort());
    for (const passage of structure.passages) {
      for (const panel of passage.panels) assert.equal(panel.section, passage.heading?.id);
    }
  }
  const fixture = {
    blocks: [
      { type: 'heading', level: 2, id: 'overview', text: 'Overview' },
      { type: 'paragraph', content: [{ text: 'A complete lead.' }] },
      { type: 'heading', level: 2, id: 'keep-reading', text: 'Keep reading' },
      { type: 'paragraph', content: [{ text: 'Someone', href: '/wiki/travelers/never-die-guy' }] },
    ], gallery: [],
  } as unknown as Article;
  const { headings, related, passages, keepReading } = articleStructure(fixture);
  assert.equal(passages.length, 1);
  assert.equal(headings.length, 0);
  assert.equal(related.length, 1);
  assert.equal(keepReading?.id, 'keep-reading');
});

test('Keep reading lifts out whole: cards for links, "[link]: why" leads the row and heads the section, prose for the rest', () => {
  const fixture = {
    blocks: [
      { type: 'heading', level: 2, id: 'overview', text: 'Overview' },
      { type: 'paragraph', content: [{ text: 'A complete lead.' }] },
      { type: 'heading', level: 2, id: 'keep-reading', text: 'Keep reading' },
      { type: 'paragraph', content: [{ text: 'Crater', href: '/wiki/places/the-crater' }, { text: ' · ' }, { text: 'Boots', href: '/wiki/reference/boots' }] },
      { type: 'paragraph', content: [{ text: 'The issue guides are in reading order.' }] },
      { type: 'paragraph', content: [{ text: 'Keith Man', href: '/wiki/travelers/keith-man' }, { text: ': Follow the retrieval into the arena.' }] },
      { type: 'paragraph', content: [{ text: 'Browse characters', href: '/wiki/travelers' }, { text: '.' }] },
    ], gallery: [],
  } as unknown as Article;
  const { passages, related, lede, notes, keepReading } = articleStructure(fixture);
  assert.equal(passages.length, 1);
  assert.equal(keepReading?.text, 'Keep reading');
  assert.deepEqual(related.map(link => link.href), ['/wiki/travelers/keith-man', '/wiki/places/the-crater', '/wiki/reference/boots', '/wiki/travelers']);
  assert.equal(lede, 'Follow the retrieval into the arena.');
  assert.equal(notes.length, 1);
  assert.match(JSON.stringify(notes[0]), /reading order/);
  // Every real article still routes each end-matter link somewhere.
  for (const article of compileContent({ review: true }).articles as Article[]) {
    const structure = articleStructure(article);
    assert.ok(structure.related.every(link => link.href), article.route);
  }
});

test('In the comic is a body section with its table, and no article keeps the appearances as a footer note', () => {
  const fixture = {
    blocks: [
      { type: 'heading', level: 2, id: 'overview', text: 'Overview' },
      { type: 'paragraph', content: [{ text: 'A complete lead.' }] },
      { type: 'heading', level: 2, id: 'in-the-comic', text: 'In the comic' },
      { type: 'table', rows: [[[{ text: 'Issue' }], [{ text: 'In this issue' }]], [[{ text: '6 - Service Time', href: '/wiki/issues/service-time' }], [{ text: 'Clausen leaves under escort.' }]]] },
      { type: 'heading', level: 2, id: 'keep-reading', text: 'Keep reading' },
      { type: 'paragraph', content: [{ text: 'Crater', href: '/wiki/places/the-crater' }] },
    ], gallery: [],
  } as unknown as Article;
  const structure = articleStructure(fixture);
  assert.deepEqual(structure.headings.map(h => h.id), ['in-the-comic']);
  assert.equal(structure.passages.find(p => p.heading?.id === 'in-the-comic')?.blocks[0]?.type, 'table');
  assert.equal(structure.notes.length, 0);
  assert.deepEqual(structure.related.map(link => link.href), ['/wiki/places/the-crater']);
  for (const article of compileContent({ review: true }).articles as Article[]) {
    const notes = articleStructure(article).notes;
    assert.ok(!notes.some(b => b.type === 'paragraph' && /^In the comic/.test(b.content[0]?.text ?? '')), `${article.route} keeps its appearances as a footer note`);
  }
});

test('references number each cited spread once in reading order and count its uses; sources lead with the comic', () => {
  const content = compileContent({ review: true });
  const clausen = content.articles.find(a => a.id === 'clausen') as Article;
  const refs = collectReferences(clausen, content);
  assert.ok(refs.length >= 4);
  assert.deepEqual(refs.map(r => r.n), refs.map((_, i) => i + 1));
  assert.equal(new Set(refs.map(r => r.href)).size, refs.length);
  for (const r of refs) { assert.match(r.pages, /^\d+(–\d+)?$/); assert.ok(r.issue && r.issueName, r.href); assert.ok(r.uses >= 1); }
  const sources = collectSources(refs, content);
  assert.ok(sources.length >= 2, 'one source per cited issue');
  assert.ok(sources.every(s => s.kind === 'comic'));
  // Each issue is its own source, named as the guide names it, opening the
  // reader at that chapter's own cover (since December 6, 2026 each chapter
  // is a booklet that opens on its cover) rather than the front of the volume.
  const issues = [...new Set(refs.map(r => r.issue))].sort((a, b) => a! - b!);
  assert.deepEqual(sources.map(s => s.detail), issues.map(n => `NEVER DIE GUY, Volume 1, Issue ${n}, digital edition (2026)`));
  for (const [i, s] of sources.entries()) {
    assert.equal(s.url, `/read?spread=${chapterCoverId(issues[i]!)}`);
    assert.equal(s.title, content.articles.find(a => a.category === 'issues' && a.issue === issues[i])!.name);
  }
  assert.ok(collectExternalLinks(clausen).some(s => s.kind === 'hero-corp' && s.url.startsWith('https://herocorpusa.com/')));
  for (const article of content.articles as Article[]) {
    const r = collectReferences(article, content);
    for (const ref of r) assert.ok(content.spreads.some(s => s.id === ref.spreadId), `${article.route} cites ${ref.spreadId}`);
  }
});
