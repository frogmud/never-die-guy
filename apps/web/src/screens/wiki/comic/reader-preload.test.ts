import test from 'node:test';
import assert from 'node:assert/strict';
import { HANDHELD_AHEAD, backgroundAhead, clearReaderQueue, isReaderImageReady, issueFrom, preloadReaderImage, preloadReaderImages, queueReaderImages, turnWindow } from './reader-preload.ts';

// A stand-in for the browser's Image: setting src loads (or fails) on the next
// task, or when the test releases it for a src marked held. Every decode() is
// counted, and so is the most requests in flight at once.
const created: FakeImage[] = [];
const held = new Map<string, () => void>();
let decodes = 0;
let inFlight = 0;
let mostInFlight = 0;
class FakeImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  naturalWidth = 0;
  fetchPriority = 'auto';
  #src = '';
  constructor() { created.push(this); }
  get src() { return this.#src; }
  set src(value: string) {
    this.#src = value;
    inFlight += 1;
    mostInFlight = Math.max(mostInFlight, inFlight);
    const settle = () => {
      inFlight -= 1;
      if (value.includes('missing')) { this.onerror?.(); return; }
      this.naturalWidth = 2048;
      this.onload?.();
    };
    if (value.includes('held')) held.set(value, settle);
    else setTimeout(settle);
  }
  decode() { decodes += 1; return Promise.resolve(); }
}
(globalThis as { Image?: unknown }).Image = FakeImage;

test('a warmed page is loaded and never decoded', async () => {
  decodes = 0;
  assert.equal(await preloadReaderImage('/comic/v1/reader-v1-001.webp?v=1'), true);
  assert.equal(isReaderImageReady('/comic/v1/reader-v1-001.webp?v=1'), true);
  assert.equal(decodes, 0);
});

test('a page that fails to load stays off the ready set', async () => {
  assert.equal(await preloadReaderImage('/comic/v1/missing.webp'), false);
  assert.equal(isReaderImageReady('/comic/v1/missing.webp'), false);
});

test('an issue warms each page once and counts every page in its progress', async () => {
  decodes = 0;
  const before = created.length;
  const pages = ['/a.webp', '/b.webp', '/c.webp'];
  const progress: [number, number][] = [];
  await preloadReaderImages([pages[0], undefined, ...pages, pages[1]], {
    concurrency: 2,
    onProgress: (done, total) => progress.push([done, total]),
  });
  assert.deepEqual(created.slice(before).map((image) => image.src), pages);
  assert.deepEqual(progress, [[0, 3], [1, 3], [2, 3], [3, 3]]);
  assert.ok(pages.every(isReaderImageReady));
  assert.equal(decodes, 0);
});

/** Every task the fake images and the queue have scheduled, run out. */
async function drain() {
  for (let turn = 0; turn < 20; turn += 1) await new Promise((resolve) => setTimeout(resolve));
}

/** The srcs of images created since `before`, in the order they were requested. */
const requested = (before: number) => created.slice(before).map((image) => image.src);

const page = (id: string, issue: number) => ({ id, issue });
const book = [
  page('cover', 1), page('v1-001', 1), page('contents', 1), page('v1-002', 1), page('v1-003', 1),
  page('v1-004', 2), page('v1-005', 2), page('v1-006', 2), page('bm00', 2),
];
const ids = (pages: { id: string }[]) => pages.map((entry) => entry.id);

test('where the reader starts is the landing page, three ahead and one behind', () => {
  assert.deepEqual(ids(turnWindow(book, 3)), ['v1-002', 'v1-003', 'v1-004', 'v1-005', 'contents']);
  assert.deepEqual(ids(turnWindow(book, 1)), ['v1-001', 'contents', 'v1-002', 'v1-003', 'cover']);
  assert.deepEqual(ids(turnWindow(book, 0)), ['cover', 'v1-001', 'contents', 'v1-002']);
  assert.deepEqual(ids(turnWindow(book, 7)), ['v1-006', 'bm00', 'v1-005']);
  assert.deepEqual(turnWindow(book, -1), []);
});

test('an issue is queued in reading order from the landing page, then from its start', () => {
  assert.deepEqual(ids(issueFrom(book, 'v1-002')), ['v1-002', 'v1-003', 'cover', 'v1-001', 'contents']);
  assert.deepEqual(ids(issueFrom(book, 'v1-004')), ['v1-004', 'v1-005', 'v1-006', 'bm00']);
  assert.deepEqual(ids(issueFrom(book, 'bm00')), ['bm00', 'v1-004', 'v1-005', 'v1-006']);
  assert.deepEqual(issueFrom(book, 'nowhere'), []);
});

test('the queue loads in the order given, two at a time, at low priority, skipping loaded pages', async () => {
  await preloadReaderImage('/q1/loaded.webp');
  const before = created.length;
  mostInFlight = inFlight;
  queueReaderImages(['/q1/a.webp', '/q1/loaded.webp', undefined, '/q1/b.webp', '/q1/c.webp', '/q1/d.webp', '/q1/a.webp']);
  assert.deepEqual(requested(before), ['/q1/a.webp', '/q1/b.webp']);
  await drain();
  assert.deepEqual(requested(before), ['/q1/a.webp', '/q1/b.webp', '/q1/c.webp', '/q1/d.webp']);
  assert.equal(mostInFlight, 2);
  assert.ok(created.slice(before).every((image) => image.fetchPriority === 'low'));
  assert.ok(['a', 'b', 'c', 'd'].every((name) => isReaderImageReady(`/q1/${name}.webp`)));
  assert.equal(decodes, 0);
});

test('a turn or a jump moves the queue: its pages go first and the rest keep their order behind', async () => {
  const before = created.length;
  queueReaderImages(['/q2/held-1.webp', '/q2/held-2.webp', '/q2/3.webp', '/q2/4.webp', '/q2/5.webp', '/q2/6.webp']);
  // The jump lands on 5: it and what follows it go first. The two requests
  // already in flight finish; nothing is requested twice.
  queueReaderImages(['/q2/5.webp', '/q2/6.webp', '/q2/held-1.webp']);
  held.get('/q2/held-1.webp')!();
  held.get('/q2/held-2.webp')!();
  await drain();
  assert.deepEqual(requested(before), ['/q2/held-1.webp', '/q2/held-2.webp', '/q2/5.webp', '/q2/6.webp', '/q2/3.webp', '/q2/4.webp']);
});

test('the queue waits while the overlay or the turn window is loading', async () => {
  const before = created.length;
  const start = preloadReaderImages(['/q3/held-start.webp']);
  queueReaderImages(['/q3/rest-1.webp', '/q3/rest-2.webp']);
  await drain();
  assert.deepEqual(requested(before), ['/q3/held-start.webp']);
  held.get('/q3/held-start.webp')!();
  await start;
  await drain();
  assert.deepEqual(requested(before), ['/q3/held-start.webp', '/q3/rest-1.webp', '/q3/rest-2.webp']);
  assert.equal(created[before].fetchPriority, 'auto');
});

test('a phone and a slow connection cap how far the reader loads ahead; a desk takes the issue', () => {
  assert.equal(backgroundAhead({ handheld: false }), undefined);
  assert.equal(backgroundAhead({ handheld: true }), HANDHELD_AHEAD);
  assert.equal(backgroundAhead({ handheld: false, saveData: true }), 0);
  assert.equal(backgroundAhead({ handheld: true, effectiveType: '2g' }), 0);
  assert.equal(backgroundAhead({ handheld: true, effectiveType: '4g' }), HANDHELD_AHEAD);
});

test('a capped queue is replaced on a turn, so pages behind the reader are never fetched', async () => {
  const before = created.length;
  queueReaderImages(['/q4/held-1.webp', '/q4/held-2.webp', '/q4/3.webp', '/q4/4.webp'], { replace: true });
  queueReaderImages(['/q4/7.webp', '/q4/8.webp'], { replace: true });
  held.get('/q4/held-1.webp')!();
  held.get('/q4/held-2.webp')!();
  await drain();
  assert.deepEqual(requested(before), ['/q4/held-1.webp', '/q4/held-2.webp', '/q4/7.webp', '/q4/8.webp']);
});

test('leaving the reader clears the queue: what is in flight finishes and nothing more is asked for', async () => {
  const before = created.length;
  queueReaderImages(['/q5/held-1.webp', '/q5/held-2.webp', '/q5/3.webp', '/q5/4.webp']);
  clearReaderQueue();
  held.get('/q5/held-1.webp')!();
  held.get('/q5/held-2.webp')!();
  await drain();
  assert.deepEqual(requested(before), ['/q5/held-1.webp', '/q5/held-2.webp']);
});
