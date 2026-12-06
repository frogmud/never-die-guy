/**
 * The Search popover opened empty (November 21, 2026): the recent searches,
 * the characters with their pictures and Surprise me, and none of it once a
 * word is typed. The real component in jsdom, without a build.
 *
 * NEVER DIE GUY
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h, act } from 'react';
import type { Root } from 'react-dom/client';
import { DESKTOP, installBrowser } from '../../test/dom.ts';
import { registerLoaders } from '../../test/components.ts';

registerLoaders();
const browser = installBrowser();
(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
// React DOM after the browser: loaded first it finds no DOM and falls back to
// an old input-event shim that throws once the field takes focus.
const { createRoot } = await import('react-dom/client');
const { SearchPopover } = await import('./SidebarSearch.tsx');
const { MemoryRouter } = await import('react-router-dom');

let root: Root | null = null;
after(async () => { await act(async () => { root?.unmount(); }); browser.close(); });

const suggestions = ['never-die-guy', 'clausen'].map((id) => ({ key: `travelers/${id}`, name: id, route: `/wiki/travelers/${id}`, category: 'Characters', thumbnail: `/assets/wiki/characters/${id}-headshot.webp` }));

async function mount(value: string, calls: string[]) {
  browser.reset('/', DESKTOP);
  await act(async () => { root?.unmount(); });
  const anchor = document.body.appendChild(document.createElement('button'));
  root = createRoot(document.body.appendChild(document.createElement('div')));
  const r = root;
  await act(async () => {
    r.render(h(MemoryRouter, null, h(SearchPopover, {
      anchor, value, results: [], onChange: () => undefined, onSubmit: () => undefined, onClose: () => calls.push('close'),
      recents: ['stitch', 'skyway'],
      onPickRecent: (query: string) => calls.push(`pick:${query}`),
      onClearRecents: () => calls.push('clear'),
      suggestions,
      onSurprise: () => calls.push('surprise'),
    })));
  });
}

const buttons = () => [...document.querySelectorAll('button')].map((b) => b.textContent?.trim() ?? '');

test('opened empty, it offers the recents, the characters and Surprise me', async () => {
  const calls: string[] = [];
  await mount('', calls);
  const labels = buttons();
  for (const label of ['stitch', 'skyway', 'Clear', 'Surprise me']) assert.ok(labels.includes(label), `${label} is a button`);
  const chips = [...document.querySelectorAll('a')].map((a) => a.getAttribute('href'));
  assert.deepEqual(chips, ['/wiki/travelers/never-die-guy', '/wiki/travelers/clausen']);
  // Chips, as the index's empty state offers them: a name and no picture.
  assert.equal(document.querySelectorAll('a img').length, 0, 'a character is still a picture tile');
  assert.equal(document.querySelectorAll('a.MuiChip-root').length, 2);
  const pick = [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'skyway')!;
  await act(async () => { pick.click(); });
  const clear = [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Clear')!;
  await act(async () => { clear.click(); });
  const surprise = [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Surprise me')!;
  await act(async () => { surprise.click(); });
  assert.deepEqual(calls, ['pick:skyway', 'clear', 'surprise']);
  assert.equal(browser.failures.length, 0, browser.failures.join('\n'));
});

test('with words in the field, the offers step aside', async () => {
  await mount('st', []);
  const labels = buttons();
  assert.ok(!labels.includes('stitch') && !labels.includes('Surprise me'));
  assert.equal(document.querySelectorAll('a[href^="/wiki/travelers/"]').length, 0);
});
