/**
 * The installed layout: every route, in a tab and installed, at 1440 and 402.
 *
 * Installed (utils/installed.ts: the root carries `installed`, put there
 * before paint by index.html), the site wears a layout for reading: the tabs
 * are Comic, Diepedia, Saved and Search, the rail drops the game and gains
 * Saved, the footer and the phone's drawer go, `/` opens on the shelf, a
 * spread opens in the reader's own route, and the chrome carries a Back
 * wherever the history has somewhere to go. In a tab nothing changes.
 *
 * Every address mounts twice at each viewport, once as a tab and once
 * installed, on the staging snapshot (test/build-app.ts,
 * test/dom.ts). The accessibility audit (test/a11y.ts) runs on both, and the
 * installed layout may show no line the tab's does not: the lines the tab
 * still shows are the `todo` rules of robustness.test.ts, each with its
 * finding, and they are that test's to hold.
 *
 * Never hand a DOM node to an assertion here: a failure would inspect the
 * whole jsdom graph and run the memory out.
 *
 * NEVER DIE GUY
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import type { ComponentType } from 'react';
import type { WikiContent } from '../../../content/wiki/types';
import { ownTitle } from './data/title-rule.ts';
import { browseGroups } from './screens/wiki/comic/groups.ts';
import { routePaths, srcDir } from './test/route-table.ts';
import { buildApp } from './test/build-app.ts';
import { DESKTOP, PHONE, installBrowser, stackOf, type Browser, type Viewport } from './test/dom.ts';
import { audit, type Violation } from './test/a11y.ts';
import { INSTALLED_CLASS } from './utils/installed.ts';

const readJson = (file: string) => JSON.parse(readFileSync(join(srcDir, '../../..', file), 'utf8'));
const { articles, spreads } = (readJson('content/wiki/staging/published.json') as { content: WikiContent }).content;
const first = [...spreads].sort((a, b) => a.order - b.order)[0];
const leads = new Map<string, string>();
for (const { route } of articles) if (!leads.has(route.split('/')[2])) leads.set(route.split('/')[2], route);

/** One address for every route in App.tsx. */
function addresses(): string[] {
  const examples: Record<string, string[]> = {
    '/read': ['/read', `/read?spread=${first.id}`],
    '/read/window': [`/read/window?spread=${first.id}`],
    '/wiki/:category': Object.keys(browseGroups).map((group) => `/wiki/${group}`),
    '/wiki/:category/:id': [...leads.values()],
    '/help/guide/*': ['/help/guide/table'],
    '*': ['/no-such-page'],
  };
  return [...new Set(routePaths.flatMap((path) => examples[path] ?? [path]))];
}

const ROUTE_LOADERS = ['Loading', 'Opening Volume 1'];
const QUIET_MS = 60;
const LIMIT_MS = 5000;

let browser: Browser;
let Root: ComponentType;
let reactIdle: (ms: number) => Promise<void>;
const consoleError = console.error;

before(async () => {
  process.env.VITE_VACATION = '0';
  process.env.NDG_WIKI_CHANNEL = 'staging';
  const url = await buildApp('installed-staging');
  process.env.NODE_ENV = 'production';
  browser = installBrowser();
  console.error = () => {};
  Root = ((await import(url)) as { Root: ComponentType }).Root;
  const scheduler = createRequire(createRequire(import.meta.url).resolve('react-dom'))('scheduler') as { unstable_scheduleCallback(p: number, cb: () => void): unknown; unstable_IdlePriority: number };
  reactIdle = (ms) => new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms);
    scheduler.unstable_scheduleCallback(scheduler.unstable_IdlePriority, () => { clearTimeout(timer); resolve(); });
  });
});

after(() => {
  console.error = consoleError;
  browser?.close();
});

interface Mounted { container: HTMLElement; settle(): Promise<void>; unmount(): Promise<void> }

async function mount(address: string, viewport: Viewport, installed: boolean): Promise<Mounted> {
  const { window, failures } = browser;
  const { createElement } = await import('react');
  const { createRoot } = await import('react-dom/client');
  browser.reset(address, viewport);
  window.document.title = '';
  // What index.html's script does before paint.
  window.document.documentElement.classList.toggle(INSTALLED_CLASS, installed);
  const container = window.document.createElement('div');
  container.id = 'root';
  window.document.body.appendChild(container);
  const root = createRoot(container, {
    onCaughtError: (error, info) => failures.push(`error boundary: ${stackOf(error)}${info.componentStack ?? ''}`),
    onUncaughtError: (error, info) => failures.push(`uncaught: ${stackOf(error)}${info.componentStack ?? ''}`),
    onRecoverableError: (error) => failures.push(`recovered: ${stackOf(error)}`),
  });
  const loaderShowing = () => [...container.querySelectorAll('*')].some((el) => el.childElementCount === 0 && ROUTE_LOADERS.includes(el.textContent?.trim() ?? ''));
  const settle = async () => {
    const deadline = performance.now() + LIMIT_MS;
    let seen = '';
    let quietSince = performance.now();
    while (performance.now() < deadline && failures.length === 0) {
      await sleep(10);
      await reactIdle(Math.max(0, deadline - performance.now()));
      const now = window.location.href + container.innerHTML;
      if (now !== seen || loaderShowing()) { seen = now; quietSince = performance.now(); }
      else if (performance.now() - quietSince >= QUIET_MS) return;
    }
  };
  root.render(createElement(Root));
  await settle();
  return {
    container,
    settle,
    async unmount() {
      root.unmount();
      container.remove();
      window.document.documentElement.classList.remove(INSTALLED_CLASS);
      await sleep(20);
      await reactIdle(200);
    },
  };
}

/** The chrome's links and buttons, as words: the tabs, the rail, the bar. */
interface Chrome { tabs: string[]; rail: string[]; footer: boolean; drawerButton: boolean; back: boolean; settings: boolean; hrefs: string[] }
function chromeOf(container: HTMLElement): Chrome {
  const doc = container.ownerDocument;
  const labels = (selector: string) => [...doc.querySelectorAll(selector)].map((el) => el.textContent?.trim() ?? '');
  const bar = container.querySelector('header');
  return {
    tabs: labels('nav[aria-label="Primary"] a'),
    rail: labels('nav[aria-label="Site"] a').filter(Boolean),
    // The site's footer; an article has a footer of its own, inside the page.
    footer: [...container.querySelectorAll('footer')].some((f) => !f.closest('main')),
    drawerButton: Boolean(doc.querySelector('[aria-label="Open navigation"]')),
    back: Boolean(doc.querySelector('button[aria-label="Back"]')),
    settings: Boolean(bar?.querySelector('a[aria-label="Settings"]')),
    // Every address the chrome offers: the bar, the tabs and the rail. The page's own links are its own.
    hrefs: [...doc.querySelectorAll('header a, nav[aria-label="Primary"] a, nav[aria-label="Site"] a')].map((a) => a.getAttribute('href') ?? ''),
  };
}

const click = (el: Element) => el.dispatchEvent(new browser.window.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
const landed = () => browser.window.location.pathname + browser.window.location.search;

const tabLines: Violation[] = [];
const installedLines: Violation[] = [];
let mounted = 0;

test('every route mounts in both layouts at both sizes, and the installed one wears the reading chrome', async (t) => {
  const started = performance.now();
  for (const viewport of [DESKTOP, PHONE]) for (const address of addresses()) {
    for (const installed of [false, true]) {
      const where = `${address} (${viewport.name}, ${installed ? 'installed' : 'tab'})`;
      const page = await mount(address, viewport, installed);
      try {
        assert.equal(browser.failures.length, 0, `${where} threw:\n${browser.failures.join('\n')}`);
        const text = page.container.textContent ?? '';
        assert.ok(text.trim(), `${where} rendered nothing`);
        assert.doesNotMatch(text, /\bNaN\b|\bundefined\b/, `${where} shows NaN or undefined`);
        const path = browser.window.location.pathname;
        assert.equal(ownTitle(browser.window.document.title, path === '/' || path === '/home'), true, `${where} landed on ${landed()} without a title of its own (${JSON.stringify(browser.window.document.title)})`);
        (installed ? installedLines : tabLines).push(...audit(browser.window.document, where));

        const chrome = chromeOf(page.container);
        // The two routes outside the shell: the reader's own, and the bare 404.
        const shell = path !== '/read/window' && path !== '/404';
        const play = path === '/play' || path.startsWith('/play/');
        if (!installed) {
          // A tab is as it was.
          assert.equal(Boolean(browser.window.document.querySelector('nav[aria-label="Article"], button[aria-label="Reader menu"]')), false, `${where} wears an installed dock`);
          assert.equal(browser.window.document.documentElement.dataset.dock, undefined, `${where} says it has a dock`);
          if (address === '/') assert.equal(landed(), '/', `${where} left the door page`);
          if (address.startsWith('/read?spread=')) assert.equal(landed(), address, `${where} left the shell's reader`);
          if (shell && viewport.phone) {
            assert.equal(chrome.drawerButton, true, `${where} lost the drawer's button`);
            if (!play) assert.deepEqual(chrome.tabs, ['Home', 'Comic', 'Play', 'Wiki'], `${where} changed its tabs`);
          }
          if (shell && !viewport.phone) {
            assert.deepEqual(chrome.rail.slice(0, 3), ['Comic', 'Play', 'Wiki'], `${where} changed its rail`);
            assert.equal(chrome.footer, !play && path !== '/', `${where} changed its footer`);
          }
          assert.equal(chrome.back, false, `${where} shows the installed Back`);
          assert.equal(chrome.settings, false, `${where} shows the installed Settings`);
        } else {
          if (address === '/' || address === '/home') assert.equal(landed(), '/read', `${where} did not open on the shelf`);
          if (address.startsWith('/read?spread=')) assert.equal(landed(), `/read/window?spread=${first.id}`, `${where} did not open the reader to the glass edge`);
          if (path === '/read/window') {
            // The reader's bar is one button at its foot, and its sheet has the way out.
            const doc = browser.window.document;
            assert.equal(Boolean(doc.querySelector('.book-toolbar-zone')), false, `${where} still wears the reader's top bar`);
            const menu = doc.querySelector('.book-reader[data-standalone="true"] button[aria-label="Reader menu"]');
            assert.ok(Boolean(menu), `${where} has no reader menu`);
            click(menu!);
            await page.settle();
            const rows = [...doc.querySelectorAll('[role="dialog"][aria-label="Reader menu"] .book-sheet__rows > *')].map((el) => el.textContent?.trim());
            assert.deepEqual(rows, ['Contents', 'Bookmark this spread', 'Back to the shelf'], `${where} has the wrong reader menu`);
            assert.ok(Boolean(doc.querySelector('[role="dialog"][aria-label="Reader menu"] a[href="/read"]')), `${where} has no way back to the shelf`);
            // Closed again, so the next mount starts clean.
            const shut = doc.querySelector('[role="dialog"][aria-label="Reader menu"] .book-sheet__head button');
            if (shut) click(shut);
            await page.settle();
            assert.equal(Boolean(browser.window.document.querySelector('[aria-label="Return to website"]')), false, `${where} still offers Return to website`);
          }
          // The bare 404 is a page of its own, footer and all, reached only by its address.
          if (shell) assert.equal(chrome.footer, false, `${where} shows the footer`);
          assert.equal(chrome.drawerButton, false, `${where} shows the drawer's button`);
          // Nothing has been opened yet, so the history has nowhere to go.
          assert.equal(chrome.back, false, `${where} offers Back on the first entry`);
          if (shell) for (const href of chrome.hrefs) assert.doesNotMatch(href, /^\/(?:play|download)(?:\/|$)/, `${where} offers ${href} in its chrome`);
          if (shell && viewport.phone) {
            assert.equal(chrome.settings, true, `${where} has no Settings in its bar`);
            if (!play) assert.deepEqual(chrome.tabs, ['Comic', 'Diepedia', 'Saved', 'Search'], `${where} does not wear the reading tabs`);
            // An article wears its own bar and says so on the root, which puts the tabs away.
            const dock = [...browser.window.document.querySelectorAll('nav[aria-label="Article"] button')].map((b) => b.textContent?.trim());
            const reading = path.split('/').length === 4 && path.startsWith('/wiki/');
            assert.deepEqual(dock, reading ? ['Save', 'Contents', 'Text size', 'More'] : [], `${where} has the wrong article bar`);
            assert.equal(browser.window.document.documentElement.dataset.dock, reading ? 'article' : undefined, `${where} says the wrong thing about its dock`);
            assert.equal(Boolean(browser.window.document.querySelector('.MuiDrawer-root')), false, `${where} still mounts the drawer`);
          }
          if (shell && !viewport.phone) assert.deepEqual(chrome.rail.slice(0, 3), ['Comic', 'Wiki', 'Saved'], `${where} does not wear the reading rail`);
          if (path === '/settings') for (const to of ['/about', '/help', '/terms', '/privacy']) assert.ok(Boolean(page.container.querySelector(`main a[href="${to}"]`)), `${where} does not reach ${to}`);
        }
      } finally {
        await page.unmount();
      }
      assert.equal(browser.failures.length, 0, `${where} threw while unmounting:\n${browser.failures.join('\n')}`);
      mounted += 1;
    }
  }
  t.diagnostic(`${mounted} mounts in ${Math.round(performance.now() - started)} ms; audit lines: ${tabLines.length} in a tab, ${installedLines.length} installed`);
});

test('the audit finds nothing in the installed layout that a tab does not show', () => {
  assert.ok(mounted > 0, 'the pages were not mounted');
  // A line is its rule and what it caught; the installed layout lands some
  // addresses elsewhere (the shelf for the door page), so the page is not part of it.
  // React's generated ids differ from one mount to the next and are dropped.
  const line = (v: Violation) => `${v.rule}: ${v.detail.replace(/#_r_\w+_/g, '')}`;
  const known = new Set(tabLines.map(line));
  const fresh = installedLines.filter((v) => !known.has(line(v))).map((v) => `${v.where}: ${v.rule}: ${v.detail}`);
  assert.deepEqual(fresh, [], `${fresh.length} new audit lines:\n${fresh.join('\n')}`);
});

test('installed, the play and download routes still open by address', async () => {
  // The brawler's cabinet is /play and the dice table a detour at its own address (cloud task 80, December 5, 2026).
  for (const [address, lands] of [['/play', '/play'], ['/play/table', '/play/table'], ['/download', '/download']]) {
    const page = await mount(address, PHONE, true);
    try {
      assert.equal(browser.window.location.pathname, lands, `${address} moved`);
      assert.doesNotMatch(page.container.textContent ?? '', /Page not found/, `${address} is the 404 page`);
    } finally { await page.unmount(); }
  }
});

for (const viewport of [PHONE, DESKTOP]) {
  test(`installed, Back appears once the history has somewhere to go, and goes there (${viewport.name})`, async () => {
    const page = await mount('/wiki', viewport, true);
    try {
      const doc = browser.window.document;
      assert.equal(Boolean(doc.querySelector('button[aria-label="Back"]')), false, 'Back shows on the first entry');
      const link = [...page.container.querySelectorAll('main a[href^="/wiki/"]')].find((a) => a.getAttribute('href')!.split('/').length === 4);
      assert.ok(link, 'the index has no link to an article');
      const article = link.getAttribute('href')!;
      click(link);
      await page.settle();
      assert.equal(browser.window.location.pathname, article, 'the article did not open');
      const back = doc.querySelector('button[aria-label="Back"], nav[aria-label="Site"] [aria-label="Back"]');
      assert.ok(back, 'no Back on the article');
      click(back);
      await page.settle();
      assert.equal(browser.window.location.pathname, '/wiki', 'Back did not return to the index');
      assert.equal(Boolean(doc.querySelector('[aria-label="Back"]')), false, 'Back still shows on the first entry');
    } finally { await page.unmount(); }
    assert.equal(browser.failures.length, 0, browser.failures.join('\n'));
  });
}

test('installed on a phone, the tabs say where the reader is, and Search opens the Diepedia on its search', async () => {
  const selected = () => [...browser.window.document.querySelectorAll('nav[aria-label="Primary"] a[aria-current="page"]')].map((a) => a.textContent?.trim());
  const tab = (label: string) => [...browser.window.document.querySelectorAll('nav[aria-label="Primary"] a')].find((a) => a.textContent?.trim() === label)!;
  const page = await mount('/read', PHONE, true);
  try {
    assert.deepEqual(selected(), ['Comic']);
    click(tab('Diepedia'));
    await page.settle();
    assert.equal(landed(), '/wiki');
    assert.deepEqual(selected(), ['Diepedia']);
    assert.equal(Boolean(browser.window.document.querySelector('.MuiDrawer-root input')), false, 'the search sheet is open before Search is pressed');
    click(tab('Saved'));
    await page.settle();
    assert.equal(landed(), '/wiki/saved');
    assert.deepEqual(selected(), ['Saved']);
    click(tab('Search'));
    await page.settle();
    assert.equal(landed(), '/wiki');
    assert.deepEqual(selected(), ['Search']);
    assert.ok(Boolean(browser.window.document.querySelector('.MuiDrawer-root input')), 'Search did not open the search sheet');
    // Back to the Search entry returns to the page, not to the sheet over it.
    const close = browser.window.document.querySelector('.MuiDrawer-root button[aria-label="Close"]');
    assert.ok(Boolean(close), 'the search sheet has no Close');
    click(close!);
    await page.settle();
    assert.equal(Boolean(browser.window.document.querySelector('.MuiDrawer-root input')), false, 'Close left the search sheet open');
    click(tab('Saved'));
    await page.settle();
    browser.window.history.back();
    await sleep(50);
    await page.settle();
    assert.equal(landed(), '/wiki');
    assert.deepEqual(selected(), ['Search']);
    assert.equal(Boolean(browser.window.document.querySelector('.MuiDrawer-root input')), false, 'Back reopened the search sheet');
  } finally { await page.unmount(); }
  assert.equal(browser.failures.length, 0, browser.failures.join('\n'));
});
