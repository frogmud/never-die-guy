/**
 * The plain-text helper and the committed snapshots it guards. Runs in CI,
 * where the private parent workspace is absent: the fixture proves the helper
 * and the snapshots prove no shipped summary carries a note letter. The two
 * sweeps at the end hold the September 24 copy rules: no em dash in anything
 * a reader sees, and nothing uppercased by style (a name written in capitals
 * is a name; a label shouted by CSS is not).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NO_BREAK, glueMarks, glueTail, leadText, plainText } from '../../content/wiki/text.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const summaryShape = /[.!?"”][a-z]$|\s[a-z]$|·\s*$|(?:^|[\s.!?])\?$/;

test('plainText drops note marks and reader citations and trims the separators they leave', () => {
  const nodes = [
    { text: 'Done.' },
    { text: 'a', note: 'pagination' },
    { text: ' · ' },
    { text: '[12]', href: '/read?spread=v1-012' },
    { text: ' · ' },
  ];
  assert.equal(plainText(nodes), 'Done.');
  assert.equal(plainText([{ text: 'See ' }, { text: 'Clausen', href: '/wiki/travelers/clausen' }, { text: '.' }]), 'See Clausen.');
  assert.equal(leadText({ blocks: [{ type: 'heading', level: 2, id: 'x', text: 'X' }, { type: 'paragraph', content: nodes }] }), 'Done.');
  assert.equal(leadText({ blocks: [] }), '');
});

test('no shipped summary ends in a footnote letter', () => {
  for (const snapshot of ['content/wiki/published.json', 'content/wiki/staging/published.json']) {
    const file = path.join(root, snapshot);
    if (!fs.existsSync(file)) continue;
    const { content } = JSON.parse(fs.readFileSync(file, 'utf8'));
    for (const article of content.articles) {
      const lead = leadText(article);
      assert.doesNotMatch(lead, summaryShape, `${snapshot} ${article.route}: ${lead.slice(-40)}`);
      if (article.category === 'issues') assert.ok(lead.length > 0, `${snapshot} ${article.route}`);
      for (const item of article.gallery ?? []) {
        for (const text of [item.caption, item.status]) assert.doesNotMatch(String(text ?? ''), /\s[a-z]$|\?$/, `${snapshot} ${article.route}: ${text}`);
      }
    }
  }
});

// The trees a reader sees: the game site, the shared components, the company
// site, and the wiki snapshots. Fonts, dist, tests and the comic builder stay out.
const readerFacing = ['apps/web/src', 'apps/web/index.html', 'packages/ui/src', 'apps/hero-corp/src', 'apps/hero-corp/index.html', 'content/wiki'];
const textFile = /\.(tsx?|css|html|json|md)$/;
function* walk(dir: string): Generator<string> {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) { if (!/node_modules|dist|fonts|\.test\./.test(entry.name)) yield* walk(full); }
    else if (textFile.test(entry.name) && !/\.test\.|\.figma\./.test(entry.name)) yield full;
  }
}
const readerFacingFiles = () => readerFacing.flatMap(rel => {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) return [];
  return fs.statSync(full).isDirectory() ? [...walk(full)] : [full];
});

test('no em dash in anything a reader sees', () => {
  const hits: string[] = [];
  for (const file of readerFacingFiles()) {
    fs.readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
      if (line.includes('\u2014') || /&mdash;|&#8212;/.test(line)) hits.push(`${path.relative(root, file)}:${i + 1}`);
    });
  }
  assert.deepEqual(hits, []);
});

// Interaction states are drawn, never animated (quiet interaction states;
// cloud task 36, October 10, 2026): a hover changes a colour, a fill, a border
// or an underline, at once. The block after every `:hover` (an sx object or a
// stylesheet rule, braces matched) may not set a filter, a transform, an
// opacity or a transition. The game's motion is keyframes on results, not on
// hovers, so its folders are scanned too. The money pile's `--fan` is a custom
// property and passes; task 37 removes it.
const hoverFiles = ['apps/web/src', 'packages/ui/src', 'apps/hero-corp/src', 'apps/bones/src'];
const ANIMATED = /\b(filter|transform|opacity|transition|translate[XY]?|scale)\s*[:(]/;
function hoverBlocks(source: string): { line: number; body: string }[] {
  const blocks: { line: number; body: string }[] = [];
  const re = /:hover/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(source))) {
    const open = source.indexOf('{', m.index);
    if (open < 0) break;
    let depth = 0;
    let end = open;
    for (; end < source.length; end++) {
      if (source[end] === '{') depth++;
      else if (source[end] === '}' && --depth === 0) break;
    }
    blocks.push({ line: source.slice(0, m.index).split('\n').length, body: source.slice(open, end + 1) });
    re.lastIndex = m.index + 6;
  }
  return blocks;
}

test('a hover changes a colour, never a filter, a transform, an opacity or a transition', () => {
  const hits: string[] = [];
  for (const rel of hoverFiles) {
    const dir = path.join(root, rel);
    if (!fs.existsSync(dir)) continue;
    for (const file of walk(dir)) {
      if (!/\.(tsx?|css)$/.test(file)) continue;
      for (const block of hoverBlocks(fs.readFileSync(file, 'utf8'))) {
        if (ANIMATED.test(block.body)) hits.push(`${path.relative(root, file)}:${block.line}`);
      }
    }
  }
  assert.deepEqual(hits, []);
});

// The chrome's transitions, chosen one by one (cloud task 38, October 10,
// 2026, the last PR of the interaction-states plan). Motion is for what
// happens: a picture arriving, a page turning, a download moving. Never for a
// hover, a focus or an open state, which change at once (the theme's 0ms
// transitions do that for every stock control). Every `transition` in the
// app's stylesheets and in the chrome's sx is on this list with its reason,
// or the build fails; an entry nothing uses fails too. A `transition: none`
// removes motion and passes. The game's folder (screens/table) keeps its own
// motion and is outside the guard.
const CHROME_TRANSITIONS: { file: string; value: string; why: string }[] = [
  { file: 'apps/web/src/screens/wiki/comic/comic-reader.css', value: 'opacity 400ms ease', why: "the book title's crossfade on a page turn: a content change, kept by the creator (decision 3)" },
  { file: 'apps/web/src/screens/wiki/comic/WikiImage.tsx', value: 'opacity 160ms ease', why: 'a wiki picture arriving: the fade-in hides the decode pop' },
  { file: 'apps/web/src/screens/wiki/WikiArticleCard.tsx', value: 'opacity 120ms ease-out', why: "a card's portrait arriving: the same fade-in at the grid's size" },
  { file: 'apps/web/src/screens/wiki/comic/wiki-lightbox.css', value: 'opacity 160ms ease', why: "the lightbox's picture arriving over its skeleton" },
  { file: 'apps/web/src/screens/wiki/WikiIndex.tsx', value: 'opacity 120ms ease', why: "the Diepedia grid dimming for its settle beat: a content change, not a pointer" },
  { file: 'apps/web/src/screens/wiki/comic/reader-preparing.css', value: 'width 120ms linear', why: "the preparing overlay's bar following the download" },
  // The installed layout (utils/installed.ts) moves as the well known readers
  // do, by the creator's word of November 22, 2026: the stillness rule is for
  // the site in a browser, where it stays. Each of these is behind the
  // installed check and stops under Reduced motion.
  { file: 'apps/web/src/components/layout/AppTopbar.tsx', value: 'transform 200ms ease', why: 'installed only: the top bar leaving while the page is read down and returning on the way back up' },
  { file: 'apps/web/src/components/layout/BottomNav.tsx', value: 'transform 200ms ease', why: 'installed only: the tabs leaving and returning with the top bar' },
  { file: 'apps/web/src/screens/wiki/comic/comic-reader.css', value: 'transform 200ms ease', why: 'installed only: a page dragged by the finger gliding to rest, and the next one in behind it' },
  { file: 'apps/web/src/screens/wiki/comic/comic-wiki.css', value: 'transform 200ms ease', why: "installed only: an article's own bar leaving and returning with the rest of the chrome" },
  { file: 'apps/web/src/Root.tsx', value: '0.001ms !important', why: "the site's Reduced motion switch cutting every transition short" },
];
const GAME_FOLDERS = /apps\/web\/src\/screens\/table\//;
// The shorthand, a longhand (`transition-duration`) or the sx key (`transitionDuration`); never `transitions:`, the theme's config.
const TRANSITION = /\btransition(?:-[a-z]+|[A-Z]\w*)?\s*:/;
function transitionValue(rest: string): string {
  const text = rest.trimStart();
  const quoted = /^(['"`])(.*?)\1/.exec(text);
  return (quoted ? quoted[2] : text.split(/[;},]/)[0]).trim();
}

test('every transition in the chrome is on the allowlist with its reason', () => {
  const hits: string[] = [];
  const used = new Set<number>();
  for (const file of walk(path.join(root, 'apps/web/src'))) {
    const rel = path.relative(root, file);
    if (!/\.css$/.test(rel) && (!/\.tsx?$/.test(rel) || GAME_FOLDERS.test(rel))) continue;
    fs.readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
      if (/^\s*(\/\/|\/?\*)/.test(line)) return;
      const m = TRANSITION.exec(line);
      if (!m) return;
      const value = transitionValue(line.slice(m.index + m[0].length));
      if (/^none\b/.test(value)) return;
      const entry = CHROME_TRANSITIONS.findIndex((t) => t.file === rel && t.value === value);
      if (entry < 0) hits.push(`${rel}:${i + 1}: ${value}`);
      else used.add(entry);
    });
  }
  assert.deepEqual(hits, [], 'a transition in the chrome that is not on the allowlist');
  const stale = CHROME_TRANSITIONS.filter((_, i) => !used.has(i)).map((t) => `${t.file}: ${t.value}`);
  assert.deepEqual(stale, [], 'an allowlist entry nothing uses');
});

test('nothing is uppercased by style', () => {
  const hits: string[] = [];
  for (const file of readerFacingFiles()) {
    fs.readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
      if (/text-transform:\s*uppercase|textTransform:\s*['"]uppercase['"]/.test(line)) hits.push(`${path.relative(root, file)}:${i + 1}`);
    });
  }
  assert.deepEqual(hits, []);
});

test('glueMarks ties the two words before a mark and the last two of a paragraph', () => {
  const NB = NO_BREAK;
  const cite = { text: '79–80', href: '/read?spread=v1-040' };
  // A citation after a space: two words and the mark hold together.
  assert.deepEqual(glueMarks([{ text: 'He sits on the shore. ' }, cite]), [{ text: `He sits on the${NB}shore.${NB}` }, cite]);
  // A note tight to its word: the two words before it.
  const note = { text: 'a', note: 'pagination' };
  assert.deepEqual(glueMarks([{ text: 'plans to finish the retrieval.' }, note]), [{ text: `plans to finish the${NB}retrieval.` }, note]);
  // A link right before the mark is glued through, into the text before it.
  const link = { text: 'Boots', href: '/wiki/reference/boots' };
  assert.deepEqual(glueMarks([{ text: 'he names it ' }, link, { text: '. ' }, cite]), [{ text: `he names it${NB}` }, link, { text: `.${NB}` }, cite]);
  // Two marks in a row glue once, before the first; the gap is untouched.
  const cite2 = { text: '81–82', href: '/read?spread=v1-041' };
  assert.deepEqual(glueMarks([{ text: 'one two three ' }, cite, { text: ' · ' }, cite2]), [{ text: `one two${NB}three${NB}` }, cite, { text: ' · ' }, cite2]);
  // No mark: only the last two words.
  assert.deepEqual(glueMarks([{ text: 'A cat at the wreckage.' }]), [{ text: `A cat at the${NB}wreckage.` }]);
  // A mark then a closing word: the word ties to the mark and the tail glue stops there.
  assert.deepEqual(glueMarks([{ text: 'first second third ' }, cite, { text: ' done.' }]), [{ text: `first second${NB}third${NB}` }, cite, { text: `${NB}done.` }]);
  // Marks keep their text, the input is left alone, and the summary stays plain.
  const input = [{ text: 'Done here. ' }, cite];
  const glued = glueMarks(input);
  assert.equal(glued[1].text, '79–80');
  assert.equal(input[0].text, 'Done here. ');
  assert.doesNotMatch(plainText(input), /\u00a0/);
  assert.equal(glueTail('Study from the comic. '), `Study from the${NB}comic.`);
  assert.equal(glueTail('Study'), 'Study');
});
