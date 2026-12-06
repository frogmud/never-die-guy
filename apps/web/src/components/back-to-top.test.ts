/**
 * Back to top under Reduced motion (November 21, 2026 review, A2). The
 * button scrolled the window smoothly whatever the switch said: Root's
 * reduced-motion rule shortens animations and transitions, and a smooth
 * scroll is neither, so a reader who asked for less motion watched the page
 * run its whole length. The real component under the site's settings in
 * jsdom: with the switch on the scroll is instant, with it off smooth, and
 * the button shows only once the page has scrolled.
 *
 * NEVER DIE GUY
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h, act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DESKTOP, installBrowser } from '../test/dom.ts';
import { registerLoaders } from '../test/components.ts';

registerLoaders();
const browser = installBrowser();
(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
const { BackToTop } = await import('./BackToTop.tsx');
const { SettingsProvider } = await import('../contexts/SettingsContext.tsx');

let root: Root | null = null;
after(async () => { await act(async () => { root?.unmount(); }); browser.close(); });

function scrollTo(y: number) {
  for (const key of ['scrollY', 'pageYOffset']) Object.defineProperty(window, key, { configurable: true, writable: true, value: y });
  window.dispatchEvent(new window.Event('scroll'));
}

async function mount(settings: Record<string, unknown> | null) {
  browser.reset('/help', DESKTOP);
  if (settings) localStorage.setItem('ndg_settings', JSON.stringify(settings));
  await act(async () => { root?.unmount(); });
  root = createRoot(document.body.appendChild(document.createElement('div')));
  const r = root;
  await act(async () => { r.render(h(SettingsProvider, null, h(BackToTop))); });
}

const button = () => document.querySelector('[aria-label="Back to top"]') as HTMLElement | null;

/** The next call to window.scrollTo, as the component makes it. */
function nextScroll(): { calls: ScrollToOptions[] } {
  const calls: ScrollToOptions[] = [];
  window.scrollTo = ((options: ScrollToOptions) => { calls.push(options); }) as typeof window.scrollTo;
  return { calls };
}

test('with Reduced motion on, Back to top goes at once', async () => {
  await mount({ motion: 'reduced' });
  assert.equal(button(), null, 'at the top there is no button');
  await act(async () => { scrollTo(900); });
  assert.ok(button(), 'scrolled down, the button shows');
  const { calls } = nextScroll();
  await act(async () => { button()!.click(); });
  assert.deepEqual(calls, [{ top: 0, behavior: 'instant' }]);
  assert.equal(browser.failures.length, 0, browser.failures.join('\n'));
});

test('with Reduced motion off, it scrolls smoothly as before', async () => {
  await mount({ motion: 'full' });
  await act(async () => { scrollTo(900); });
  const { calls } = nextScroll();
  await act(async () => { button()!.click(); });
  assert.deepEqual(calls, [{ top: 0, behavior: 'smooth' }]);
});

test('with no choice stored, it follows the system', async () => {
  await mount(null);
  await act(async () => { scrollTo(900); });
  const { calls } = nextScroll();
  await act(async () => { button()!.click(); });
  assert.deepEqual(calls, [{ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }]);
});
