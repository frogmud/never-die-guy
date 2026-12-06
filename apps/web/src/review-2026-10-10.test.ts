/**
 * QA cases from the October 10, 2026 logic review (`docs/handoff/2026-10-10-logic-review.md`).
 *
 * Each `todo` test reproduces a finding and asserts the behaviour the review
 * recommends. Node reports a todo test's failure without failing the run, so
 * the suite stays green until a fix lands; when one does, drop the `todo`
 * option on its test so the case guards the fix from then on.
 *
 * The pure cases run on the committed snapshots. The mounted cases build the
 * app the way routes-render.test.ts does (test/build-app.ts, test/dom.ts),
 * once per channel on first use and under their own cache names, so the two
 * files can build side by side. Run one case alone with
 * `--test-name-pattern="W2"`.
 *
 * NEVER DIE GUY
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import type { ComponentType } from 'react';
import type { Article, WikiContent } from '../../../content/wiki/types';
import { collectReferences } from './screens/wiki/comic/citations.ts';
import { srcDir } from './test/route-table.ts';
import { buildApp } from './test/build-app.ts';
import { DESKTOP, PHONE, installBrowser, stackOf, type Browser, type Viewport } from './test/dom.ts';

const readJson = (file: string) => JSON.parse(readFileSync(join(srcDir, '../../..', file), 'utf8'));
const snapshot = (dir: string) => (readJson(`${dir}/published.json`) as { content: WikiContent }).content;

// ---------------------------------------------------------------------------
// Pure cases, on the staging snapshot.
// ---------------------------------------------------------------------------

test('finding W5: a spread cited with two page ranges keeps both in the References list', { todo: 'W5 in the review: collectReferences keys on the spread href and keeps the first use\'s pages' }, () => {
  const content = snapshot('content/wiki/staging');
  const article = content.articles.find((a) => a.id === 'stitch-up-girl') as Article;
  assert.ok(article, 'the staging snapshot has Stitch-Up Girl');
  // Every page text the article cites for one spread, in the body.
  const cited = new Map<string, Set<string>>();
  const walk = (nodes: { href?: string; text: string }[]) => {
    for (const node of nodes) {
      if (!node.href?.startsWith('/read?spread=')) continue;
      const id = node.href.slice('/read?spread='.length);
      cited.set(id, (cited.get(id) ?? new Set()).add(node.text.trim()));
    }
  };
  for (const block of article.blocks) {
    if (block.type === 'table') block.rows.forEach((row) => row.forEach((cell) => walk(cell as never)));
    else if (block.type !== 'heading') walk(block.content as never);
  }
  const twice = [...cited].filter(([, pages]) => pages.size > 1);
  assert.ok(twice.length > 0, 'the article cites one spread with two different page ranges (v1-098 as 197–198 and as 197–216)');
  const references = collectReferences(article, content);
  for (const [id, pages] of twice) {
    const listed = references.filter((r) => r.spreadId === id).map((r) => r.pages);
    for (const text of pages) assert.ok(listed.includes(text), `${id} cited as ${text} is listed as ${listed.join(' and ')}`);
  }
});

// ---------------------------------------------------------------------------
// Mounted cases.
// ---------------------------------------------------------------------------

const CHANNELS = {
  staging: { dir: 'content/wiki/staging' },
  release: { dir: 'content/wiki' },
} as const;
type Channel = keyof typeof CHANNELS;

/** App.tsx's Suspense fallbacks, by their text. */
const ROUTE_LOADERS = ['Loading', 'Opening Volume 1'];
const QUIET_MS = 100;
const LIMIT_MS = 5000;

let browser: Browser | null = null;
let built: Promise<Record<Channel, ComponentType>> | null = null;
const consoleError = console.error;

/**
 * The same order as routes-render.test.ts: both channels built, then the
 * browser installed, then the built modules imported. Importing a built app
 * before the next build, or building under jsdom's globals, does not come
 * back (it ran the memory out at 14 GB).
 */
async function ready(channel: Channel) {
  if (!built) {
    built = (async () => {
      const urls = {} as Record<Channel, string>;
      process.env.VITE_VACATION = '0';
      for (const name of Object.keys(CHANNELS) as Channel[]) {
        process.env.NDG_WIKI_CHANNEL = name;
        urls[name] = await buildApp(`review-${name}`);
      }
      process.env.NODE_ENV = 'production';
      browser = installBrowser();
      console.error = () => {};
      const roots = {} as Record<Channel, ComponentType>;
      for (const name of Object.keys(urls) as Channel[]) roots[name] = ((await import(urls[name])) as { Root: ComponentType }).Root;
      return roots;
    })();
  }
  const roots = await built;
  return { browser: browser!, Root: roots[channel] };
}

after(() => {
  console.error = consoleError;
  browser?.close();
});

async function mountApp(browser: Browser, Root: ComponentType, address: string, viewport: Viewport) {
  const { window, failures } = browser;
  const { createElement } = await import('react');
  const { createRoot } = await import('react-dom/client');
  browser.reset(address, viewport);
  const container = window.document.createElement('div');
  container.id = 'root';
  window.document.body.appendChild(container);
  const root = createRoot(container, {
    onCaughtError: (error, info) => failures.push(`error boundary: ${stackOf(error)}${info.componentStack ?? ''}`),
    onUncaughtError: (error, info) => failures.push(`uncaught: ${stackOf(error)}${info.componentStack ?? ''}`),
  });
  root.render(createElement(Root));
  const loaderShowing = () => [...container.querySelectorAll('*')].some((el) => el.childElementCount === 0 && ROUTE_LOADERS.includes(el.textContent?.trim() ?? ''));
  const deadline = performance.now() + LIMIT_MS;
  let seen = '';
  let quietSince = performance.now();
  while (performance.now() < deadline && failures.length === 0) {
    await sleep(20);
    const now = window.location.href + container.innerHTML;
    if (now !== seen || loaderShowing()) { seen = now; quietSince = performance.now(); }
    else if (performance.now() - quietSince >= QUIET_MS) break;
  }
  assert.equal(failures.length, 0, `${address} threw:\n\n${failures.join('\n\n')}`);
  return {
    container,
    async unmount() { root.unmount(); container.remove(); await sleep(0); },
  };
}

test('finding W1: every reference mark and backlink in every staging article has a target', { todo: 'W1 in the review: the References list counts gallery panels the page filters out, so some cite-N-K backlinks point nowhere' }, async () => {
  const { browser, Root } = await ready('staging');
  const { articles } = snapshot(CHANNELS.staging.dir);
  const broken: string[] = [];
  for (const article of articles) {
    const page = await mountApp(browser, Root, article.route, DESKTOP);
    try {
      const hashOf = (a: Element) => new URL(a.getAttribute('href') ?? '', 'http://localhost/').hash.slice(1);
      const marks = [...page.container.querySelectorAll('a.spread-cite')].map(hashOf).filter((h) => h.startsWith('ref-'));
      const backlinks = [...page.container.querySelectorAll('.apparatus__back a')].map(hashOf);
      for (const id of [...marks, ...backlinks]) {
        if (!page.container.querySelector(`[id="${id}"]`)) broken.push(`${article.route} #${id}`);
      }
    } finally {
      await page.unmount();
    }
  }
  assert.deepEqual(broken, [], `${broken.length} dead apparatus links:\n${broken.join('\n')}`);
});

test('finding W2: the shelf on the release build lists the issues its spreads belong to', { todo: 'W2 in the review: the shelf is built from the issue guides, which the release snapshot does not carry, so production says the book is unreleased while every spread serves' }, async () => {
  const { browser, Root } = await ready('release');
  const { spreads, articles } = snapshot(CHANNELS.release.dir);
  assert.ok(spreads.length > 0, 'the release snapshot carries spreads');
  assert.equal(articles.length, 0, 'the release snapshot carries no articles, so no issue guides');
  const page = await mountApp(browser, Root, '/read', PHONE);
  try {
    // Never hand a DOM node to an assertion: a failure inspects the whole jsdom graph and runs the memory out.
    assert.equal(page.container.querySelector('.comic-shelf--empty') !== null, false, 'the shelf shows its unreleased state');
    const issues = new Set(spreads.map((s) => s.issue));
    const text = page.container.textContent ?? '';
    for (const issue of issues) assert.ok(text.includes(`Issue ${issue}`) || text.includes(`Chapter ${issue}`), `the shelf names issue ${issue}`);
  } finally {
    await page.unmount();
  }
});

// Fixed November 14, 2026: the index filters with the sidebar's matcher (search-match.ts).
test('finding W4: the wiki index finds what the sidebar search finds', async () => {
  const { browser, Root } = await ready('staging');
  const page = await mountApp(browser, Root, '/wiki?q=ndg', DESKTOP);
  try {
    assert.equal(page.container.querySelector('a[href="/wiki/travelers/never-die-guy"]') !== null, true, 'NDG is an alias of Never Die Guy and the sidebar finds it');
    assert.ok(!page.container.textContent?.includes('No articles match'));
  } finally {
    await page.unmount();
  }
});

test('finding W10: an unknown wiki category is a 404, not the whole index', { todo: 'W10 in the review: WikiIndex maps any unknown category to All' }, async () => {
  const { browser, Root } = await ready('staging');
  const page = await mountApp(browser, Root, '/wiki/no-such-category', DESKTOP);
  try {
    assert.ok(page.container.textContent?.includes('Page not found'), 'landed on the index instead');
  } finally {
    await page.unmount();
  }
});

/**
 * The boundary cannot be mounted from its source under node (the file reads
 * `import.meta.env`, which only a Vite build supplies) and the built app has
 * no route that crashes, so this case reads the two files for a reset path,
 * the way routes.test.ts reads App.tsx for its links. The manual case is in
 * the review: open a page that throws, press Back.
 */
test('finding S1: the error boundary resets when the route changes', () => {
  const boundary = readFileSync(join(srcDir, 'components/ErrorBoundary.tsx'), 'utf8');
  const app = readFileSync(join(srcDir, 'App.tsx'), 'utf8');
  const resetsItself = /componentDidUpdate|getDerivedStateFromProps/.test(boundary);
  const keyedOnLocation = /<ErrorBoundary[^>]*key=\{[^}]*(location|pathname)/.test(app);
  assert.ok(resetsItself || keyedOnLocation, 'nothing clears hasError after a route change: key the boundary on the location in App.tsx, or reset it in componentDidUpdate when its children change');
});
