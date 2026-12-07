/**
 * A wiki picture's first state (the preflight before launch, December 6,
 * 2026). WikiImage and the card's portrait each began as "loading" and asked
 * the element in an effect, so a picture the browser already held was painted
 * once at zero opacity under its skeleton and then faded in. In Chromium that
 * was a flash on every return to an article and to the Diepedia's grid.
 *
 * The real components in jsdom, with the element's own answer under the
 * test's hand: a file named in `HELD` is complete the moment its element is
 * attached, as a picture the document already holds is in a browser, and any
 * other waits for its load event. A held picture has no skeleton, full
 * opacity and no transition from its first commit; one that arrives keeps the
 * fade, which is what the fade is for; and a new file never borrows the last
 * one's state.
 *
 * NEVER DIE GUY
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { createElement as h, act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DESKTOP, installBrowser } from '../../../test/dom.ts';
import { registerLoaders } from '../../../test/components.ts';

registerLoaders();
const browser = installBrowser();
(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
const { WikiImage } = await import('./WikiImage.tsx');
const { WikiArtworkCell } = await import('../WikiArticleCard.tsx');

/** The files the browser holds. The test browser's own images load a tick after their source is set; these are complete at once and say nothing more. */
const HELD = new Set<string>();
const proto = window.HTMLImageElement.prototype;
for (const [key, value] of [['complete', true], ['naturalWidth', 1200], ['naturalHeight', 900]] as const) {
  const own = Object.getOwnPropertyDescriptor(proto, key)!;
  Object.defineProperty(proto, key, { ...own, get(this: HTMLImageElement) { return HELD.has(this.getAttribute('src') ?? '') ? value : own.get!.call(this); } });
}

let root: Root | null = null;
after(async () => { await act(async () => { root?.unmount(); }); browser.close(); });

async function mount(element: ReturnType<typeof h>) {
  browser.reset('/wiki', DESKTOP);
  await act(async () => { root?.unmount(); });
  root = createRoot(document.body.appendChild(document.createElement('div')));
  const r = root;
  // Synchronous, so nothing but the commit has happened when the test looks: no timer, so no load event.
  act(() => { r.render(element); });
}
const rerender = (element: ReturnType<typeof h>) => act(() => { root!.render(element); });

const img = () => document.querySelector('img') as HTMLImageElement;
const skeleton = () => document.querySelector('.MuiSkeleton-root');
const look = () => { const style = window.getComputedStyle(img()); return { opacity: style.opacity, transition: style.transition || style.getPropertyValue('transition') }; };

test('a wiki picture the browser holds shows from its first commit: no skeleton, no fade', async () => {
  HELD.add('/held.webp');
  await mount(h(WikiImage, { src: '/held.webp', alt: 'Held', width: 1200, height: 900 }));
  assert.equal(skeleton(), null, 'a held picture is under a skeleton');
  assert.equal(look().opacity, '1', 'a held picture starts hidden');
  assert.match(look().transition, /^none\b/, 'a held picture can still be seen fading in');
  assert.equal(browser.failures.length, 0, browser.failures.join('\n'));
});

test('a wiki picture that has to arrive waits under its skeleton and fades in when it does', async () => {
  await mount(h(WikiImage, { src: '/arrives.webp', alt: 'Arrives', width: 1200, height: 900 }));
  assert.ok(skeleton() !== null, 'a picture still loading has no skeleton');
  assert.equal(look().opacity, '0');
  await act(async () => { img().dispatchEvent(new window.Event('load')); });
  assert.equal(skeleton(), null, 'the skeleton stays after the picture arrives');
  assert.equal(look().opacity, '1');
  assert.match(look().transition, /opacity/, 'a picture that arrives no longer fades in');
});

test('a new file is its own picture from the render that brings it', async () => {
  HELD.add('/first.webp');
  await mount(h(WikiImage, { src: '/first.webp', alt: 'First', width: 1200, height: 900 }));
  assert.equal(look().opacity, '1');
  // The next article's picture, which the browser does not hold: it must not be shown as the last one stood.
  rerender(h(WikiImage, { src: '/second.webp', alt: 'Second', width: 1200, height: 900 }));
  assert.equal(img().getAttribute('src'), '/second.webp');
  assert.equal(look().opacity, '0', 'the new picture borrowed the last one\'s state');
  assert.ok(skeleton() !== null, 'the new picture has no skeleton while it loads');
  // And back to one it holds: shown at once again.
  rerender(h(WikiImage, { src: '/first.webp', alt: 'First', width: 1200, height: 900 }));
  assert.equal(look().opacity, '1');
  assert.equal(skeleton(), null);
  assert.match(look().transition, /^none\b/);
});

test('a file that fails shows the named placeholder, and a late load event does not undo a held picture', async () => {
  await mount(h(WikiImage, { src: '/missing.webp', alt: 'Missing', width: 1200, height: 900 }));
  // The test browser loads every source a tick after it is set; that tick first, so the error is the last word, as it is in a browser.
  await act(async () => { await sleep(5); });
  await act(async () => { img().dispatchEvent(new window.Event('error')); });
  assert.match(document.body.textContent ?? '', /This picture could not load\./);
  HELD.add('/late.webp');
  await mount(h(WikiImage, { src: '/late.webp', alt: 'Late', width: 1200, height: 900 }));
  await act(async () => { img().dispatchEvent(new window.Event('load')); });
  assert.match(look().transition, /^none\b/, 'the load event of a held picture started a fade');
});

test('the card\'s portrait follows the same rule, and a failed one stays failed', async () => {
  HELD.add('/portrait.webp');
  await mount(h(WikiArtworkCell, { src: '/portrait.webp', alt: 'Keith Man', fallback: 'KM' }));
  assert.equal(skeleton(), null, 'a held portrait is under a skeleton');
  assert.equal(look().opacity, '1');
  assert.match(look().transition, /^none\b/, 'a held portrait can still be seen fading in');
  await mount(h(WikiArtworkCell, { src: '/no-portrait.webp', alt: 'Nobody', fallback: 'NB' }));
  assert.ok(skeleton() !== null);
  await act(async () => { img().dispatchEvent(new window.Event('error')); });
  assert.equal(document.querySelector('img'), null);
  assert.match(document.body.textContent ?? '', /NB/);
  assert.equal(browser.failures.length, 0, browser.failures.join('\n'));
});
