/**
 * Every HERO CORP page mounts, is audited and unmounts clean.
 *
 * The site had no test that mounts a page. This one builds the app with its
 * own Vite config through the web app's harness (apps/web/src/test/build-app.ts,
 * dom.ts) and mounts the home page and every page in the site map at both
 * viewports in jsdom, failing on any throw, any NaN or undefined, or a page
 * that lands on the corporate 404 when it should not. The same accessibility
 * audit the web app runs (apps/web/src/test/a11y.ts) runs here, one test per
 * rule; a rule the site breaks today is `todo` and names its finding in
 * docs/handoff/2026-10-10-second-review.md. Every listener, interval and
 * observer a page adds must be gone once it unmounts.
 *
 * Runs with `pnpm --filter @ndg/hero-corp test`; the build takes about ten
 * seconds and the mounts a few more.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import type { ComponentType } from 'react';
import { siteMap } from '../src/site/siteMap.ts';
import { buildApp } from '../../web/src/test/build-app.ts';
import { DESKTOP, PHONE, installBrowser, stackOf, type Browser, type Viewport } from '../../web/src/test/dom.ts';
import { RULES, audit, type Rule, type Violation } from '../../web/src/test/a11y.ts';
import { installLedger, leaksOf, snapshot } from '../../web/src/test/ledger.ts';

const appRoot = join(import.meta.dirname, '..');
const NOT_FOUND = 'Page not found';

let browser: Browser;
let ledger: ReturnType<typeof installLedger>;
let App: ComponentType;
let reactIdle: (ms: number) => Promise<void>;
const consoleError = console.error;

before(async () => {
  const url = await buildApp('pages', { root: appRoot, entry: 'src/App.tsx' });
  process.env.NODE_ENV = 'production';
  browser = installBrowser();
  ledger = installLedger(browser);
  console.error = () => {};
  App = ((await import(url)) as { App: ComponentType }).App;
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

async function mount(address: string, viewport: Viewport) {
  const { window, failures } = browser;
  const { createElement, StrictMode } = await import('react');
  const { createRoot } = await import('react-dom/client');
  browser.reset(address, viewport);
  const container = window.document.createElement('div');
  container.id = 'root';
  window.document.body.appendChild(container);
  const root = createRoot(container, {
    onCaughtError: (error, info) => failures.push(`error boundary: ${stackOf(error)}${info.componentStack ?? ''}`),
    onUncaughtError: (error, info) => failures.push(`uncaught: ${stackOf(error)}${info.componentStack ?? ''}`),
    onRecoverableError: (error) => failures.push(`recovered: ${stackOf(error)}`),
  });
  root.render(createElement(StrictMode, null, createElement(App)));
  const deadline = performance.now() + 5000;
  let seen = '';
  let quietSince = performance.now();
  while (performance.now() < deadline && failures.length === 0) {
    await sleep(10);
    await reactIdle(Math.max(0, deadline - performance.now()));
    const now = window.location.href + container.innerHTML;
    if (now !== seen) { seen = now; quietSince = performance.now(); }
    else if (performance.now() - quietSince >= 60) break;
  }
  return {
    container,
    async unmount() { root.unmount(); container.remove(); await sleep(20); await reactIdle(200); },
  };
}

const violations: Violation[] = [];
const leaks: string[] = [];
const pages: string[] = [];

test('every page mounts, is audited and unmounts clean', async (t) => {
  const addresses = ['/', ...siteMap.flatMap((s) => s.pages.map((p) => `/${p.path}`)), '/no-such-page'];
  for (const viewport of [DESKTOP, PHONE]) for (const address of addresses) {
    const where = `${address} (${viewport.name})`;
    const before = snapshot(ledger);
    const page = await mount(address, viewport);
    const text = page.container.textContent ?? '';
    assert.equal(browser.failures.length, 0, `${where} threw:\n${browser.failures.join('\n')}`);
    assert.ok(text.trim(), `${where} rendered nothing`);
    assert.doesNotMatch(text, /\b(NaN|undefined)\b/, `${where} shows a hole`);
    assert.equal(text.includes(NOT_FOUND), address === '/no-such-page', `${where} ${address === '/no-such-page' ? 'is not the 404 page' : 'landed on the 404 page'}`);
    violations.push(...audit(browser.window.document, where));
    await page.unmount();
    assert.equal(browser.failures.length, 0, `${where} threw while unmounting:\n${browser.failures.join('\n')}`);
    for (const leak of leaksOf(ledger, before)) leaks.push(`${where}: ${leak}`);
    pages.push(where);
  }
  t.diagnostic(`${pages.length} pages; ${violations.length} audit lines, ${leaks.length} leaks`);
  for (const rule of [...new Set(violations.map((v) => v.rule))]) t.diagnostic(`${rule}: ${violations.filter((v) => v.rule === rule).length}`);
});

/** The rules the site breaks today, each naming its finding in the second October 10 review. */
const TODO: Partial<Record<Rule, string>> = {
  name: 'C5 in the second review: the enquiry form\'s Details textarea is named by its placeholder',
  'aria-ref': 'C8 in the second review: the desktop nav buttons carry aria-controls for panels that exist only while open',
  headings: 'C9 in the second review: section headings are h3 under the page\'s h1',
  tablist: 'H9 in the October 10 review: the ui Tab is a div with a role, not focusable, in a tablist with no name',
  landmarks: 'C10 in the second review: the corporate 404 has no h1',
  lcp: 'C11 in the second review: the photograph at the top of a page is loading="lazy"',
};

for (const [name, title] of Object.entries(RULES) as [Rule, string][]) {
  const todo = TODO[name];
  test(`audit: ${title}`, todo ? { todo } : {}, () => {
    const hits = violations.filter((v) => v.rule === name).map((v) => `${v.where}: ${v.detail}`);
    assert.ok(pages.length > 0, 'the pages were not mounted');
    assert.deepEqual(hits, [], `${hits.length} on ${new Set(violations.filter((v) => v.rule === name).map((v) => v.where)).size} pages:\n${hits.join('\n')}`);
  });
}

test('every page unmounts without leaving a listener, an interval or an observer behind', () => {
  assert.ok(pages.length > 0, 'the pages were not mounted');
  assert.deepEqual(leaks, [], `${leaks.length} leaks:\n${leaks.join('\n')}`);
});
