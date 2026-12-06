/**
 * The download page lists what releases.json records (November 21, 2026):
 * the game alone, and beside it the game with the comic, each a link to its
 * zip with its size and checksum. The real page in jsdom, against the
 * committed record, so a zip that is recorded and not offered fails here,
 * and so does a record the page would misread.
 *
 * NEVER DIE GUY
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h, act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { DESKTOP, installBrowser } from '../../test/dom.ts';
import { registerLoaders } from '../../test/components.ts';

registerLoaders();
const browser = installBrowser();
(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
const { Download } = await import('./Download.tsx');
const { formatSize, parseReleases, releases } = await import('../../data/releases.ts');

let root: Root | null = null;
after(async () => { await act(async () => { root?.unmount(); }); browser.close(); });

const text = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

test('the page offers every zip of the newest release, with its size and checksum', async () => {
  browser.reset('/download', DESKTOP);
  root = createRoot(document.body.appendChild(document.createElement('div')));
  const r = root;
  await act(async () => { r.render(h(MemoryRouter, { initialEntries: ['/download'] }, h(Download))); });

  const [latest] = releases;
  assert.ok(latest, 'no release is recorded');
  const zips = [latest, ...(latest.withComic ? [latest.withComic] : [])];
  const links = [...document.querySelectorAll('a[download]')] as HTMLAnchorElement[];
  assert.deepEqual(links.map((a) => a.getAttribute('href')), zips.map((z) => `/downloads/${z.file}`));
  const page = text(document.body);
  for (const [i, zip] of zips.entries()) {
    assert.equal(text(links[i]), zip.file, 'the link is named for its file');
    assert.ok(page.includes(formatSize(zip.size)), `${zip.file}: its size, ${formatSize(zip.size)}, is not on the page`);
    assert.ok(page.includes(`SHA-256 ${zip.sha256}`), `${zip.file}: its checksum is not on the page`);
  }
  // One row each under the version, in one pattern.
  const rows = [...document.querySelectorAll('h3')].map(text);
  assert.deepEqual(rows.slice(0, zips.length), ['The game', 'The game with the comic'].slice(0, zips.length));
  assert.equal(text(document.querySelector('h2')), `Version ${latest.version}`);
  assert.equal(browser.failures.length, 0, browser.failures.join('\n'));
});

test('a record of the zip with the comic is checked like the other', () => {
  const sha = 'a'.repeat(64);
  const base = { version: '1.2.3', date: '2026-11-21', file: 'never-die-guy-1.2.3.zip', size: 10, sha256: sha, notes: [] };
  const comic = { file: 'never-die-guy-1.2.3-with-comic.zip', size: 20, sha256: 'b'.repeat(64) };
  assert.deepEqual(parseReleases([{ ...base, withComic: comic }])[0].withComic, comic);
  assert.equal(parseReleases([base])[0].withComic, undefined, 'a release without the comic is still a release');
  for (const bad of [{ ...comic, file: base.file }, { ...comic, size: 0 }, { ...comic, sha256: 'short' }, { ...comic, file: '../x.zip' }, 'never-die-guy.zip', null]) {
    assert.throws(() => parseReleases([{ ...base, withComic: bad }]), /not a release record/, JSON.stringify(bad));
  }
  assert.equal(formatSize(125159283), '119.4 MB');
});
