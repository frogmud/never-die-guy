import test from 'node:test';
import assert from 'node:assert/strict';
import { ARRIVAL_NOTICE_MS, fitSpread, formatSide, keepPlace, parseArrivalNotice, parseBookmarkSides, parseBookmarks, parsePreferences, parseSide, readingSequence, resolveSpread, sideIn, visibleRow, visibleSpread } from '../../apps/web/src/screens/wiki/comic/reader-state.ts';
import { issueFrom } from '../../apps/web/src/screens/wiki/comic/reader-preload.ts';
import { buildReaderPages, isMatter, nearestSpread } from '../../apps/web/src/screens/wiki/comic/reader-matter.ts';
import type { InAppAsset, InAppLibrary } from '../../content/wiki/in-app.ts';
import type { Spread } from '../../content/wiki/types.ts';

// IDs deliberately differ from order: editorial reordering must not break saved links.
const spreads: Spread[] = [
  { id: 'v1-cover', order: 1, issue: 1, width: 1200, height: 1800 },
  { id: 'v1-wide', order: 2, issue: 1, width: 3600, height: 1800 },
  { id: 'v1-return', order: 3, issue: 2, width: 2400, height: 1600 },
];

test('deep links win, invalid links recover the saved place, and an unreleased book stays empty', () => {
  assert.equal(resolveSpread(spreads, 'v1-return', 'v1-wide'), 'v1-return');
  assert.equal(resolveSpread(spreads, 'deleted-spread', 'v1-wide'), 'v1-wide');
  assert.equal(resolveSpread(spreads, null, 'deleted-spread'), 'v1-cover');
  assert.equal(resolveSpread([...spreads].reverse(), null, 'v1-wide'), 'v1-wide');
  assert.equal(resolveSpread([], 'v1-return', 'v1-wide'), '');
});

test('bookmarks survive reordering but reject stale IDs, duplicates, and corrupt storage', () => {
  assert.deepEqual(parseBookmarks('["v1-wide","missing",null,42,"v1-wide","v1-cover"]', spreads), ['v1-wide', 'v1-cover']);
  assert.deepEqual(parseBookmarks('["v1-wide"]', [...spreads].reverse()), ['v1-wide']);
  for (const value of [null, '{', 'null', '{}', '"v1-wide"']) assert.deepEqual(parseBookmarks(value, spreads), []);
});

test('an issue guide keeps the place it moves the reader off, once, and says so on arrival', () => {
  const paged: Spread[] = spreads.map((s, i) => ({ ...s, page: [0, 1, 3][i], pages: i === 0 ? 1 : 2 }));
  // Reading issue 2 and opening the guide to issue 1: the place is bookmarked and named.
  assert.deepEqual(keepPlace(paged, 'v1-return', 'v1-cover', ['v1-wide']), { bookmarks: ['v1-wide', 'v1-return'], notice: 'Your place, pages 3–4, is bookmarked.' });
  // A single page names itself as one page.
  assert.equal(keepPlace(paged, 'v1-cover', 'v1-return', [])?.notice, 'Your place, page 0, is bookmarked.');
  // Already bookmarked: the list does not grow, the line still shows.
  assert.deepEqual(keepPlace(paged, 'v1-return', 'v1-cover', ['v1-return'])?.bookmarks, ['v1-return']);
  // Nothing to keep: no place, the page the link lands on, or an id the book no longer has.
  assert.equal(keepPlace(paged, null, 'v1-cover', []), null);
  assert.equal(keepPlace(paged, 'v1-cover', 'v1-cover', []), null);
  assert.equal(keepPlace(paged, 'v1-matter', 'v1-cover', []), null);
  // The arrival line is shown while fresh and dropped when stale or malformed.
  const now = 1_700_000_000_000;
  assert.equal(parseArrivalNotice(JSON.stringify({ text: 'Kept.', at: now - 1000 }), now), 'Kept.');
  assert.equal(parseArrivalNotice(JSON.stringify({ text: 'Kept.', at: now - ARRIVAL_NOTICE_MS - 1 }), now), null);
  for (const value of [null, '{', '"Kept."', '{"text":1,"at":2}', '{"text":"x"}']) assert.equal(parseArrivalNotice(value, now), null);
});

test('reading preferences safely recover from blocked or malformed browser storage', () => {
  // Mode is the only reading preference. The background choice was removed -
  // the artwork is the light thing on the page and the surround stays dark -
  // so a `theme` left in a returning reader's storage must be ignored, not
  // carried through or allowed to break the parse.
  assert.deepEqual(parsePreferences('{"mode":"scroll","theme":"paper"}'), { mode: 'scroll' });
  assert.deepEqual(parsePreferences('{"theme":"light"}'), { mode: 'read' });
  for (const value of [null, '{', 'null', '{"mode":"sideways","theme":"neon"}']) {
    assert.deepEqual(parsePreferences(value), { mode: 'read' });
  }
});

test('fitting keeps the entire gutterless composition in portrait and landscape viewports', () => {
  for (const spread of spreads) {
    for (const viewport of [{ width: 376, height: 580 }, { width: 1216, height: 492 }]) {
      const fitted = fitSpread(spread.width, spread.height, viewport.width, viewport.height);
      assert.ok(fitted.width <= viewport.width && fitted.height <= viewport.height);
      assert.ok(Math.abs(fitted.width / fitted.height - spread.width / spread.height) < 0.0001);
    }
  }
});

test('scroll tracking keeps the reading line across uneven spreads and gaps', () => {
  assert.equal(visibleSpread([
    { id: 'previous', top: -400, bottom: 40 },
    { id: 'current', top: 58, bottom: 920 },
    { id: 'next', top: 938, bottom: 1500 },
  ], 600), 'current');
  assert.equal(visibleSpread([
    { id: 'previous', top: -10, bottom: 70 },
    { id: 'next', top: 88, bottom: 900 },
  ], 600), 'next');
  assert.equal(visibleSpread([{ id: 'last', top: -500, bottom: 100 }], 600), 'last');
  assert.equal(visibleSpread([], 600), undefined);
  assert.equal(visibleSpread([
    { id: 'selected', top: 0, bottom: 274 },
    { id: 'following', top: 292, bottom: 566 },
  ], 586), 'selected', 'switching to Scroll on a phone must retain the chosen spread');
});

test('issue preloading starts at the requested spread and stays inside that issue', () => {
  const ids = (id: string) => issueFrom(spreads, id).map((spread) => spread.id);
  assert.deepEqual(ids('v1-wide'), ['v1-wide', 'v1-cover']);
  assert.deepEqual(ids('v1-return'), ['v1-return']);
});

/** A review library holding one drawn page per assigned matter slot. */
function library(assignments: Record<string, string>): InAppLibrary {
  const asset = (id: string, width: number, height: number): InAppAsset => ({
    id, name: id, bucket: 'pages', image: `/art/${id}.jpg`, thumbnail: `/art/${id}-thumb.jpg`,
    fileName: `${id}.jpg`, width, height, sha256: 'a'.repeat(64), source: `${id}.procreate`,
    sourceSha256: 'b'.repeat(64), note: '', status: 'review',
  });
  return {
    version: 1, name: 'In-app', review: true, expectedSpreads: [], assignments,
    assets: [asset('ink-cover', 1024, 1536), asset('ink-contents', 2560, 1920), asset('ink-bm00', 1707, 2560), asset('ink-bm03', 2560, 1920)],
  };
}

const filled = library({
  'matter:v1-cover': 'ink-cover',
  'matter:v1-bm00': 'ink-bm00',
  'matter:v1-bm03': 'ink-bm03',
});

test('matter pages exist only where artwork is assigned', () => {
  // An unfilled slot is an absent page, not an empty one, so a build with no
  // private library (every hosted build) reads exactly the drawn book.
  assert.deepEqual(buildReaderPages(spreads, library({})), spreads);
  assert.deepEqual(buildReaderPages([], filled), []);
});

test('matter wraps the book in reading order and takes its shape from the artwork', () => {
  const pages = buildReaderPages(spreads, filled);
  assert.deepEqual(pages.map((page) => page.id), ['v1-cover', ...spreads.map((s) => s.id), 'v1-bm00', 'v1-bm03']);
  assert.deepEqual(pages.filter((page) => !isMatter(page)), spreads, 'the drawn book is untouched');

  const cover = pages[0];
  assert.ok(isMatter(cover) && cover.label === 'Cover' && cover.place === 'front');
  // The spread manifest describes the 107 only, so a matter page is sized by
  // the page assigned to it. A wrong size would resize the stage mid-book.
  assert.equal(cover.width, 1024);
  assert.equal(cover.height, 1536);
  // Front matter leads into the first issue, back matter follows the last, so
  // per-issue preloading always has a real issue to warm.
  assert.equal(cover.issue, spreads[0].issue);
  assert.equal(pages[pages.length - 1].issue, spreads[spreads.length - 1].issue);
});

test('a matter page resolves to the drawn spread it sits against', () => {
  const pages = buildReaderPages(spreads, filled);
  // By identity: the fixture's first spread is also called v1-cover, and the
  // point here is which page it resolves to, not which id it shares.
  assert.equal(nearestSpread(pages, 'v1-cover'), spreads[0], 'the front leads into the first spread');
  assert.equal(nearestSpread(pages, 'v1-bm00'), spreads[spreads.length - 1], 'the back follows the last spread');
  assert.equal(nearestSpread(pages, 'v1-wide')?.id, 'v1-wide');
  assert.equal(nearestSpread(pages, 'deleted-page'), undefined);
  assert.equal(nearestSpread(pages, null), undefined);
  assert.equal(nearestSpread(pages, 'v1-bm03'), spreads[spreads.length - 1], 'a retired back page answers for the end of the volume');
});

test('shared links and bookmarks reach matter as well as spreads', () => {
  const pages = buildReaderPages(spreads, filled);
  assert.equal(resolveSpread(pages, 'v1-bm03', null), 'v1-bm03');
  assert.equal(resolveSpread(pages, null, 'v1-bm00'), 'v1-bm00');
  assert.deepEqual(parseBookmarks('["v1-bm03","v1-wide"]', pages), ['v1-bm03', 'v1-wide']);
  // Matter that lost its artwork must not keep a saved place pointing at it.
  assert.equal(resolveSpread(buildReaderPages(spreads, library({})), 'v1-bm03', 'v1-bm00'), 'v1-cover');
  assert.deepEqual(parseBookmarks('["v1-bm03"]', buildReaderPages(spreads, library({}))), []);
});

test('an anchored page sits behind its own spread, or not at all', () => {
  // The title and copyright spread is itself a drawn spread, so the contents
  // that follows it in the book cannot be a block of pages before the book.
  const opening: Spread[] = [{ id: 'v1-001', order: 1, issue: 1, width: 2560, height: 1920 }, ...spreads];
  const pages = buildReaderPages(opening, library({ 'matter:v1-contents': 'ink-contents' }));
  assert.deepEqual(pages.map((page) => page.id), ['v1-001', 'v1-contents', 'v1-cover', 'v1-wide', 'v1-return']);
  assert.equal(nearestSpread(pages, 'v1-contents'), opening[0], 'it belongs to the spread it follows');
  assert.equal(pages[1].issue, opening[0].issue);

  // A build without the anchor drops the page rather than floating it to the
  // front, where it would open the book on a contents for spreads it lacks.
  assert.deepEqual(buildReaderPages(spreads, library({ 'matter:v1-contents': 'ink-contents' })), spreads);
});

test('the end of the volume sits before the epilogue when the book has one', () => {
  const epilogue: Spread[] = [...spreads, { id: 'v1-143', order: 99, issue: 8, width: 2560, height: 1920 }];
  const pages = buildReaderPages(epilogue, filled);
  assert.deepEqual(pages.map((page) => page.id), ['v1-cover', ...spreads.map((s) => s.id), 'v1-bm00', 'v1-143', 'v1-bm03']);
  assert.equal(nearestSpread(pages, 'v1-bm00'), spreads[spreads.length - 1], 'it still closes the last chapter');
  // A build without the epilogue keeps it at the back (the matter tests above).
  assert.equal(buildReaderPages(spreads, filled).find((page) => page.id === 'v1-bm00')?.before, undefined);
});

test('page layout splits landscape spreads into two stops and leaves portrait pages whole', async () => {
  const { readingSequence, stepFrom, landingSide, splitsIntoPages } = await import('../../apps/web/src/screens/wiki/comic/reader-state.ts');
  assert.equal(splitsIntoPages({ width: 2560, height: 1920 }), true);
  assert.equal(splitsIntoPages({ width: 1366, height: 2048 }), false);
  const book = [
    { id: 'v1-cover', width: 1024, height: 1536 },
    { id: 'v1-001', width: 2560, height: 1920 },
    { id: 'v1-002', width: 2560, height: 1920 },
  ];
  assert.deepEqual(readingSequence(book, 'spread').map(s => s.id), ['v1-cover', 'v1-001', 'v1-002']);
  const pages = readingSequence(book, 'page');
  assert.deepEqual(pages, [
    { id: 'v1-cover' },
    { id: 'v1-001', side: 'left' }, { id: 'v1-001', side: 'right' },
    { id: 'v1-002', side: 'left' }, { id: 'v1-002', side: 'right' },
  ]);
  // Turning walks page by page across the gutter and the spread boundary.
  assert.deepEqual(stepFrom(pages, { id: 'v1-cover' }, 1), { id: 'v1-001', side: 'left' });
  assert.deepEqual(stepFrom(pages, { id: 'v1-001', side: 'left' }, 1), { id: 'v1-001', side: 'right' });
  assert.deepEqual(stepFrom(pages, { id: 'v1-001', side: 'right' }, 1), { id: 'v1-002', side: 'left' });
  assert.deepEqual(stepFrom(pages, { id: 'v1-002', side: 'left' }, -1), { id: 'v1-001', side: 'right' });
  assert.equal(stepFrom(pages, { id: 'v1-002', side: 'right' }, 1), undefined);
  assert.equal(stepFrom(pages, { id: 'missing' }, 1), undefined);
  // A jump lands on the left page, except when arriving from further on.
  assert.equal(landingSide(pages, 'v1-001'), 'left');
  assert.equal(landingSide(pages, 'v1-001', { id: 'v1-002', side: 'left' }), 'right');
  assert.equal(landingSide(pages, 'v1-002', { id: 'v1-001', side: 'right' }), 'left');
  assert.equal(landingSide(pages, 'v1-cover', { id: 'v1-002' }), undefined);
});

test('the layout follows the mode: scrolling is single pages, reading is spreads unless upright', async () => {
  const { layoutFor } = await import('../../apps/web/src/screens/wiki/comic/reader-state.ts');
  // A `layout` saved while single pages were their own switch is ignored.
  assert.deepEqual(parsePreferences('{"mode":"scroll","layout":"spread"}'), { mode: 'scroll' });
  assert.deepEqual(parsePreferences('{"layout":"page"}'), { mode: 'read' });
  assert.equal(layoutFor('scroll', false), 'page');
  assert.equal(layoutFor('scroll', true), 'page');
  assert.equal(layoutFor('read', false), 'spread');
  assert.equal(layoutFor('read', true), 'page');
});

test('a touch on the art hides or shows the filmstrip, the margin and a mouse do nothing', async () => {
  const { stageTap } = await import('../../apps/web/src/screens/wiki/comic/reader-state.ts');
  const tap = { pointerType: 'touch', mode: 'read' as const, inToolbarZone: false, onArt: true, toolbarOpen: false };
  assert.equal(stageTap(tap), 'filmstrip');
  assert.equal(stageTap({ ...tap, pointerType: 'pen' }), 'filmstrip');
  // The margin beside the page, where a tap aimed at an arrow lands.
  assert.equal(stageTap({ ...tap, onArt: false }), null);
  // The top opens the toolbar, over the art or not.
  assert.equal(stageTap({ ...tap, inToolbarZone: true }), 'toolbar');
  assert.equal(stageTap({ ...tap, inToolbarZone: true, onArt: false }), 'toolbar');
  // A tap that closes the open toolbar does only that.
  assert.equal(stageTap({ ...tap, toolbarOpen: true }), null);
  // A mouse has Space and the hover; scroll mode keeps its taps for scrolling.
  assert.equal(stageTap({ ...tap, pointerType: 'mouse' }), null);
  assert.equal(stageTap({ ...tap, pointerType: 'mouse', inToolbarZone: true }), null);
  assert.equal(stageTap({ ...tap, mode: 'scroll' }), null);
});

test('the reader window and the tab it left speak a small, strict language', async () => {
  const { parseReaderWindowMessage, windowAnswer, tabHears, resumesHandOff, returnPlace, mergeBookmarks } = await import('../../apps/web/src/screens/wiki/comic/reader-state.ts');
  // What the channel carries, and nothing else.
  assert.deepEqual(parseReaderWindowMessage({ type: 'where' }), { type: 'where' });
  assert.deepEqual(parseReaderWindowMessage({ type: 'return', place: 'ignored' }), { type: 'return' });
  assert.deepEqual(parseReaderWindowMessage({ type: 'here', place: 'v1-wide' }), { type: 'here', place: 'v1-wide' });
  assert.deepEqual(parseReaderWindowMessage({ type: 'closing', place: 'v1-wide', bookmarks: ['v1-cover', 7, null] }), { type: 'closing', place: 'v1-wide', bookmarks: ['v1-cover'] });
  assert.deepEqual(parseReaderWindowMessage({ type: 'back', place: 'v1-wide', bookmarks: ['v1-cover'] }), { type: 'back', place: 'v1-wide', bookmarks: ['v1-cover'] });
  assert.deepEqual(parseReaderWindowMessage({ type: 'waiting' }), { type: 'waiting' });
  assert.deepEqual(parseReaderWindowMessage({ type: 'released' }), { type: 'released' });
  for (const value of [null, 'where', 42, {}, { type: 'here' }, { type: 'here', place: '' }, { type: 'closing', place: 'v1-wide' }, { type: 'back', place: 'v1-wide' }, { type: 'turn', place: 'v1-wide' }]) {
    assert.equal(parseReaderWindowMessage(value), null);
  }
  // The window says where it is when asked, to Return here says where and
  // closes, and keeps track of whether a tab is waiting for the book.
  assert.deepEqual(windowAnswer({ type: 'where' }, 'v1-wide', ['v1-cover']), { reply: { type: 'here', place: 'v1-wide' } });
  assert.deepEqual(windowAnswer({ type: 'return' }, 'v1-wide', ['v1-cover']), { reply: { type: 'closing', place: 'v1-wide', bookmarks: ['v1-cover'] }, close: true });
  assert.deepEqual(windowAnswer({ type: 'waiting' }, 'v1-wide', []), { waitedOn: true });
  assert.deepEqual(windowAnswer({ type: 'released' }, 'v1-wide', []), { waitedOn: false });
  assert.equal(windowAnswer({ type: 'here', place: 'v1-cover' }, 'v1-wide', []), null);
  assert.equal(windowAnswer({ type: 'closing', place: 'v1-cover', bookmarks: [] }, 'v1-wide', []), null);
  assert.equal(windowAnswer({ type: 'back', place: 'v1-cover', bookmarks: [] }, 'v1-wide', []), null);
  // The tab: an answer keeps the panel; a window going brings the book back,
  // unless the tab holds its handle and the handle is still open, which is a
  // page loading into the named window. Asked to return, any goodbye will do.
  const closing = { type: 'closing' as const, place: 'v1-wide', bookmarks: [] };
  assert.equal(tabHears({ type: 'here', place: 'v1-wide' }, { handle: 'none', returning: false }), 'stay');
  assert.equal(tabHears(closing, { handle: 'none', returning: false }), 'resume');
  assert.equal(tabHears(closing, { handle: 'closed', returning: false }), 'resume');
  assert.equal(tabHears(closing, { handle: 'open', returning: false }), null);
  assert.equal(tabHears(closing, { handle: 'open', returning: true }), 'resume');
  // The window's Return to website brings the book back, whatever the handle says.
  assert.equal(tabHears({ type: 'back', place: 'v1-wide', bookmarks: [] }, { handle: 'open', returning: false }), 'resume');
  assert.equal(tabHears({ type: 'where' }, { handle: 'none', returning: false }), null);
  assert.equal(tabHears({ type: 'waiting' }, { handle: 'open', returning: false }), null);
  assert.equal(tabHears({ type: 'return' }, { handle: 'open', returning: false }), null);
  // A reload asks again only on the page that handed off.
  assert.equal(resumesHandOff('v1-wide', 'v1-wide'), true);
  assert.equal(resumesHandOff('v1-wide', 'v1-return'), false);
  assert.equal(resumesHandOff(null, 'v1-wide'), false);
  assert.equal(resumesHandOff('v1-wide', null), false);
  // The tab carries on where the window got to: its word, else the stored place, else its own page.
  assert.equal(returnPlace(spreads, 'v1-return', 'v1-wide', 'v1-cover'), 'v1-return');
  assert.equal(returnPlace(spreads, undefined, 'v1-wide', 'v1-cover'), 'v1-wide');
  assert.equal(returnPlace(spreads, 'deleted-spread', null, 'v1-cover'), 'v1-cover');
  // Nothing either reader kept is lost, and nothing the book no longer has comes back.
  assert.deepEqual(mergeBookmarks(['v1-cover'], ['v1-return', 'v1-cover', 'deleted-spread'], spreads), ['v1-cover', 'v1-return']);
});

test('a Return here crosses a real channel and comes back with the window\'s place', async () => {
  const { READER_CHANNEL, parseReaderWindowMessage, windowAnswer, tabHears } = await import('../../apps/web/src/screens/wiki/comic/reader-state.ts');
  const tab = new BroadcastChannel(READER_CHANNEL);
  const readerWindow = new BroadcastChannel(READER_CHANNEL);
  let closed = false;
  readerWindow.onmessage = (event) => {
    const message = parseReaderWindowMessage(event.data);
    const answer = message && windowAnswer(message, 'v1-return', ['v1-wide']);
    if (!answer?.reply) return;
    readerWindow.postMessage(answer.reply);
    closed = !!answer.close;
  };
  const heard = new Promise<unknown>((resolve) => { tab.onmessage = (event) => resolve(event.data); });
  tab.postMessage({ type: 'return' });
  const reply = parseReaderWindowMessage(await heard);
  tab.close();
  readerWindow.close();
  assert.deepEqual(reply, { type: 'closing', place: 'v1-return', bookmarks: ['v1-wide'] });
  assert.equal(closed, true);
  assert.equal(tabHears(reply!, { handle: 'open', returning: true }), 'resume');
});

test('the window\'s Return to website goes back to a waiting tab over a real channel', async () => {
  const { READER_CHANNEL, parseReaderWindowMessage, windowAnswer, tabHears } = await import('../../apps/web/src/screens/wiki/comic/reader-state.ts');
  const tab = new BroadcastChannel(READER_CHANNEL);
  const readerWindow = new BroadcastChannel(READER_CHANNEL);
  // The window opens and says so; the tab holding the panel answers that it waits.
  let waitedOn = false;
  const heardWaiting = new Promise<void>((resolve) => {
    readerWindow.onmessage = (event) => {
      const message = parseReaderWindowMessage(event.data);
      const answer = message && windowAnswer(message, 'v1-return', ['v1-wide']);
      if (answer?.waitedOn !== undefined) { waitedOn = answer.waitedOn; resolve(); }
    };
  });
  const heardBack = new Promise<unknown>((resolve) => {
    tab.onmessage = (event) => {
      const message = parseReaderWindowMessage(event.data);
      if (message?.type === 'here' && tabHears(message, { handle: 'open', returning: false }) === 'stay') tab.postMessage({ type: 'waiting' });
      if (message?.type === 'back') resolve(message);
    };
  });
  readerWindow.postMessage({ type: 'here', place: 'v1-wide' });
  await heardWaiting;
  assert.equal(waitedOn, true);
  // Return to website in the window: the book goes back with its place and bookmarks.
  readerWindow.postMessage({ type: 'back', place: 'v1-return', bookmarks: ['v1-wide'] });
  const back = parseReaderWindowMessage(await heardBack);
  tab.close();
  readerWindow.close();
  assert.deepEqual(back, { type: 'back', place: 'v1-return', bookmarks: ['v1-wide'] });
  assert.equal(tabHears(back!, { handle: 'open', returning: false }), 'resume');
});

test('the page of the saved spread is remembered, and only for that spread', () => {
  const kept = formatSide('v1-040', 'right');
  assert.equal(parseSide(kept, 'v1-040'), 'right');
  assert.equal(parseSide(kept, 'v1-041'), undefined);
  assert.equal(parseSide(null, 'v1-040'), undefined);
  assert.equal(parseSide('{"id":"v1-040","side":"middle"}', 'v1-040'), undefined);
  assert.equal(parseSide('nonsense', 'v1-040'), undefined);
});

test('a remembered side lands where the spread is split, and nowhere when it shows whole', () => {
  const pages = [{ id: 'cover', width: 1365, height: 2048 }, { id: 'v1-040', width: 2048, height: 1536 }];
  const upright = readingSequence(pages, 'page');
  const whole = readingSequence(pages, 'spread');
  assert.equal(sideIn(upright, 'v1-040', 'right'), 'right');
  assert.equal(sideIn(upright, 'v1-040', undefined), 'left');
  assert.equal(sideIn(upright, 'cover', 'right'), undefined);
  assert.equal(sideIn(whole, 'v1-040', 'right'), undefined);
});

test('bookmark sides are read leniently', () => {
  assert.deepEqual(parseBookmarkSides('{"v1-040":"right","v1-041":"up","v1-042":"left"}'), { 'v1-040': 'right', 'v1-042': 'left' });
  assert.deepEqual(parseBookmarkSides('["v1-040"]'), {});
  assert.deepEqual(parseBookmarkSides('nonsense'), {});
});

test('scrolling keeps the page row at the top, side included', () => {
  const rows = [
    { id: 'v1-040', side: 'left', top: -700, bottom: -20 },
    { id: 'v1-040', side: 'right', top: 0, bottom: 680 },
    { id: 'v1-041', side: 'left', top: 700, bottom: 1380 },
  ];
  assert.deepEqual(visibleRow(rows, 800), rows[1]);
});

test('a place, a bookmark or a link on a retired page opens on the page that took its place', () => {
  const pages = [{ id: 'v1-080' }, { id: 'v1-082' }, { id: 'v1-090' }, { id: 'v1-096' }, { id: 'v1-106' }, { id: 'v1-bm00' }];
  assert.equal(resolveSpread(pages, 'v1-081', null), 'v1-082');
  assert.equal(resolveSpread(pages, null, 'v1-089'), 'v1-090');
  assert.equal(resolveSpread(pages, null, 'v1-108'), 'v1-096');
  assert.equal(resolveSpread(pages, 'v1-107', null), 'v1-106');
  assert.equal(resolveSpread(pages, null, 'v1-bm03'), 'v1-bm00');
  assert.deepEqual(parseBookmarks('["v1-081","v1-082","v1-bm05"]', pages), ['v1-082', 'v1-bm00']);
  // An id the book has wins over the map: a back page drawn again is itself.
  assert.equal(resolveSpread([...pages, { id: 'v1-bm03' }], null, 'v1-bm03'), 'v1-bm03');
  // The replacement must exist too, or the place falls back as before.
  assert.equal(resolveSpread([{ id: 'v1-080' }], null, 'v1-081'), 'v1-080');
});
