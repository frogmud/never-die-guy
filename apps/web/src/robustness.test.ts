/**
 * What every page must hold once it is up, and what a random player cannot break.
 *
 * Three passes over the built app in jsdom (test/build-app.ts, test/dom.ts),
 * the staging snapshot, as the previews build it:
 *
 * 1. An accessibility audit of every route at both viewports (test/a11y.ts):
 *    every control has a name, every id is unique, every aria reference
 *    resolves, nothing reachable hides under aria-hidden, no nested controls,
 *    no positive tabindex, one main and one h1, headings in order, dialogs
 *    and tablists named, valid roles and aria attributes, images with alt,
 *    the first picture not lazy. Layout, colour and real focus are a
 *    browser's; this is the part node can see.
 * 2. A leak check on the same mounts: every listener a page adds to the
 *    window or the document, every interval, every observer, is gone once
 *    the page unmounts, and no animation frame loop outlives it. A page that
 *    leaks a keydown listener rolls the dice twice after the third visit.
 * 3. A monkey on the machine: a few hundred random clicks and keys at each
 *    viewport, one run with animations on (the settle events dispatched as a
 *    browser would) and one with them off, failing on any throw, any NaN or
 *    undefined on the page, a machine with no live region, and any leak
 *    afterwards.
 *
 * Each rule is its own test. A rule the app breaks today runs as `todo`
 * (node reports the failure without failing the run) and names the finding
 * in docs/handoff/2026-10-10-second-review.md; drop the option when the fix
 * lands and the rule guards it from then on. Never hand a DOM node to an
 * assertion here: a failure would inspect the whole jsdom graph and run the
 * memory out.
 *
 * Until December 5, 2026 the monkey played a second machine and thirteen
 * tests here walked the battle through the app: its four phases from each
 * side, B's Hits, and the timers and holds of the third review. They went
 * when the battle left Play (docs/handoff/2026-12-05-battle-leaves-play.md
 * names each).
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
import { browseGroups } from './screens/wiki/comic/groups.ts';
import { routePaths, srcDir } from './test/route-table.ts';
import { buildApp } from './test/build-app.ts';
import { DESKTOP, PHONE, installBrowser, stackOf, type Browser, type Viewport } from './test/dom.ts';
import { RULES, accessibleName, audit, describe, hiddenFromAT, type Rule, type Violation } from './test/a11y.ts';
import { installLedger, leaksOf, snapshot, type Ledger } from './test/ledger.ts';

// ---------------------------------------------------------------------------
// The pages
// ---------------------------------------------------------------------------

const readJson = (file: string) => JSON.parse(readFileSync(join(srcDir, '../../..', file), 'utf8'));

/** One address for every route in App.tsx, on the staging snapshot. */
function addresses(): string[] {
  const { articles, spreads } = (readJson('content/wiki/staging/published.json') as { content: WikiContent }).content;
  const first = [...spreads].sort((a, b) => a.order - b.order)[0];
  const leads = new Map<string, string>();
  for (const { route } of articles) if (!leads.has(route.split('/')[2])) leads.set(route.split('/')[2], route);
  const examples: Record<string, string[]> = {
    '/read': ['/read', `/read?spread=${first.id}`],
    '/read/window': [`/read/window?spread=${first.id}`],
    '/wiki/:category': Object.keys(browseGroups).map((group) => `/wiki/${group}`),
    '/wiki/:category/:id': [...leads.values(), '/wiki/travelers/no-such-article'],
    '/help/guide/*': ['/help/guide/table'],
    '*': ['/no-such-page'],
  };
  return [...new Set(routePaths.flatMap((path) => examples[path] ?? [path]))];
}

const ROUTE_LOADERS = ['Loading', 'Opening Volume 1'];
const QUIET_MS = 60;
const LIMIT_MS = 5000;

// ---------------------------------------------------------------------------
// The browser, once
// ---------------------------------------------------------------------------

let browser: Browser;
let ledger: Ledger;
let Root: ComponentType;
let reactIdle: (ms: number) => Promise<void>;
const consoleError = console.error;

before(async () => {
  process.env.VITE_VACATION = '0';
  process.env.NDG_WIKI_CHANNEL = 'staging';
  const url = await buildApp('robustness-staging');
  process.env.NODE_ENV = 'production';
  browser = installBrowser();
  ledger = installLedger(browser);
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

async function mount(address: string, viewport: Viewport, storage: Record<string, string> = {}): Promise<Mounted> {
  const { window, failures } = browser;
  const { createElement } = await import('react');
  const { createRoot } = await import('react-dom/client');
  browser.reset(address, viewport);
  for (const [k, v] of Object.entries(storage)) window.localStorage.setItem(k, v);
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
    async unmount() { root.unmount(); container.remove(); await sleep(20); await reactIdle(200); },
  };
}

// ---------------------------------------------------------------------------
// Pass 1 and 2: every page, audited and reconciled
// ---------------------------------------------------------------------------

const violations: Violation[] = [];
const leaks: string[] = [];
const pages: string[] = [];

test('every page mounts, is audited and unmounts clean', async (t) => {
  const started = performance.now();
  for (const viewport of [DESKTOP, PHONE]) for (const address of addresses()) {
    const where = `${address} (${viewport.name})`;
    const before = snapshot(ledger);
    const page = await mount(address, viewport);
    assert.equal(browser.failures.length, 0, `${where} threw:\n${browser.failures.join('\n')}`);
    violations.push(...audit(browser.window.document, where));
    await page.unmount();
    assert.equal(browser.failures.length, 0, `${where} threw while unmounting:\n${browser.failures.join('\n')}`);
    const framesBefore = ledger.frames;
    await sleep(80);
    if (ledger.frames > framesBefore + 2) leaks.push(`${where}: ${ledger.frames - framesBefore} animation frames requested after unmount`);
    for (const leak of leaksOf(ledger, before)) leaks.push(`${where}: ${leak}`);
    pages.push(where);
  }
  t.diagnostic(`${pages.length} pages in ${Math.round(performance.now() - started)} ms; ${violations.length} audit lines, ${leaks.length} leaks`);
  for (const rule of [...new Set(violations.map((v) => v.rule))]) t.diagnostic(`${rule}: ${violations.filter((v) => v.rule === rule).length}`);
});

/**
 * The rules the app breaks today, each naming its finding in the second
 * October 10 review. Drop a line when its fix lands.
 */
const TODO: Partial<Record<Rule, string>> = {
  name: 'A7 in the second review: the Help contact message is a Textarea with a placeholder and no label',
  landmarks: 'A5, A6 and A10 in the second review: /read/window has no main landmark, the article not-found page has no h1, and the article breadcrumb is one of five navigations with no name',
  headings: 'A8 in the second review: each Help question is an h3 inside the accordion\'s button inside its h3',
  tablist: 'A9 in the second review: the sidebars\' and Diepedia\'s MUI Tabs carry no aria-label',
  lcp: 'P4 in the second review: the shelf\'s covers, Diepedia\'s first cards and Help\'s first figure are loading="lazy"',
};

/** One test per rule, each listing every page and element it caught. */
for (const [name, title] of Object.entries(RULES) as [Rule, string][]) {
  const todo = TODO[name];
  test(`audit: ${title}`, todo ? { todo } : {}, () => {
    const hits = violations.filter((v) => v.rule === name).map((v) => `${v.where}: ${v.detail}`);
    assert.ok(pages.length > 0, 'the pages were not mounted');
    assert.deepEqual(hits, [], `${hits.length} on ${new Set(violations.filter((v) => v.rule === name).map((v) => v.where)).size} pages:\n${hits.join('\n')}`);
  });
}

test('every page unmounts without leaving a listener, an interval, an observer or a frame loop behind', () => {
  assert.ok(pages.length > 0, 'the pages were not mounted');
  assert.deepEqual(leaks, [], `${leaks.length} leaks:\n${leaks.join('\n')}`);
});

// ---------------------------------------------------------------------------
// Pass 3: the monkey
// ---------------------------------------------------------------------------

/** mulberry32, so a failing run names its seed. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const KEYS = [' ', 'Enter', 'b', 'r', 't', 'Escape', 'ArrowLeft', 'ArrowRight', 'B', 'R', 'x'];
const HOLES = /\b(NaN|undefined|\[object Object\])\b/;
/** Once a match is running the machine reads its headline to a screen reader: a live region in main, beside the dice. */
const LIVE = 'main [role="status"], main [aria-live="polite"]';
const diceOut = (doc: Document) => doc.querySelector('.table-die') !== null;
const diceRead = (doc: Document) => diceOut(doc) && doc.querySelector(LIVE) !== null;

interface MonkeyRun { steps: number; clicks: number; keys: number; pressed: Map<string, number>; pages: Set<string>; count: boolean; dice: boolean; live: boolean; focusLost: number }

async function monkey(machine: string, viewport: Viewport, animations: boolean, seed: number, steps: number): Promise<MonkeyRun> {
  const { window, failures } = browser;
  const before = snapshot(ledger);
  const page = await mount(machine, viewport, { 'ndg-animations-enabled': String(animations), 'ndg-sound-enabled': 'true' });
  const rand = seeded(seed);
  const run: MonkeyRun = { steps, clicks: 0, keys: 0, pressed: new Map(), pages: new Set(), count: false, dice: false, live: false, focusLost: 0 };
  const doc = window.document;
  const where = `${machine} (${viewport.name}, animations ${animations ? 'on' : 'off'}, seed ${seed})`;
  try {
    for (let i = 0; i < steps; i++) {
      // A browser would settle the dice; here the test does, after every step, so the drivers go on.
      for (const die of doc.querySelectorAll('.table-die')) die.dispatchEvent(new window.Event('animationend', { bubbles: true }));
      // The machine's own controls (the screen sits in main; its dialogs and the phone's menu are portals), never the rail's search or the site's drawer.
      const buttons = [...doc.querySelectorAll('main button:not([disabled]), main [role="button"]:not([aria-disabled="true"]), main [role="tab"], [role="dialog"] button:not([disabled])')].filter((b) => !hiddenFromAT(b));
      if (rand() < 0.7 && buttons.length) {
        const b = buttons[Math.floor(rand() * buttons.length)] as HTMLElement;
        const label = accessibleName(b).name.replace(/\d+/g, 'N').slice(0, 40) || describe(b);
        run.pressed.set(label, (run.pressed.get(label) ?? 0) + 1);
        // Most presses are pointer presses, as a phone's are; some arrive as a keyboard's click, with no pointer behind them.
        if (rand() < 0.8) b.dispatchEvent(new window.MouseEvent('pointerdown', { bubbles: true }));
        b.click();
        run.clicks++;
      } else {
        const key = KEYS[Math.floor(rand() * KEYS.length)];
        // From the focused element, as a browser sends it: up through a dialog's own handler to the window's.
        (doc.activeElement ?? doc.body).dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
        run.keys++;
      }
      await sleep(rand() < 0.2 ? 30 : 4);
      await reactIdle(300);
      assert.equal(failures.length, 0, `${where} step ${i} threw:\n${failures.join('\n')}`);
      const text = doc.body.textContent ?? '';
      assert.ok(!HOLES.test(text), `${where} step ${i} shows a hole: ${text.match(/.{0,40}\b(NaN|undefined)\b.{0,40}/)?.[0]}`);
      const path = window.location.pathname;
      run.pages.add(path);
      if (/Play again/.test(text)) run.count = true;
      if (diceOut(doc)) run.dice = true;
      if (diceRead(doc)) run.live = true;
      // A button that leaves the machine's route is not this run's.
      if (!path.startsWith('/play')) { window.history.back(); await sleep(20); await reactIdle(300); }
    }
    // Let the last throw settle before leaving, as a player would.
    await sleep(900);
    await page.settle();
    assert.equal(failures.length, 0, `${where} threw after the last step:\n${failures.join('\n')}`);
  } finally {
    await page.unmount();
  }
  assert.equal(failures.length, 0, `${where} threw while unmounting:\n${failures.join('\n')}`);
  await sleep(100);
  const left = leaksOf(ledger, before);
  assert.deepEqual(left, [], `${where} left behind:\n${left.join('\n')}`);
  return run;
}

/** The two machines of the cabinet: the brawler at /play, and the dice table a detour from it. */
const MACHINES = ['/play', '/play/table'];

for (const machine of MACHINES) {
  for (const [viewport, animations, seed] of [[DESKTOP, true, 7], [PHONE, false, 11]] as const) {
    test(`monkey: ${machine} at ${viewport.name} with animations ${animations ? 'on' : 'off'} survives random play`, async (t) => {
      const run = await monkey(machine, viewport, animations, seed, 260);
      const pressed = [...run.pressed].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ×${n}`).join(', ');
      t.diagnostic(`${run.clicks} clicks, ${run.keys} keys, pages ${[...run.pages].join(' ')}, count ${run.count ? 'reached' : 'not reached'}, dice ${run.dice ? 'thrown' : 'never thrown'}; ${pressed}`);
      assert.ok(run.pressed.size >= 4, `the monkey found only ${run.pressed.size} different buttons`);
      // Whether a walk ever throws is its luck. The machine's own dice are not seeded here, so the same seed
      // walks differently each run, and the menus can hold it for all its steps: that failed two runs of
      // one pull request on December 4, 2026 and was no finding. So only a walk that showed dice is held
      // to the live region beside them. The scripted match below always throws, and holds it every time.
      if (run.dice) assert.ok(run.live, 'the machine never showed a live region beside its dice');
    });
  }
}

/**
 * More monkeys on demand: `NDG_MONKEY_SEEDS=3,19,204 pnpm test:web` plays each
 * seed on the machine, the viewport and the animations switch turning with
 * the seed, at twice the steps. Not in the everyday run (each is about ten
 * seconds); for a hunt after the machine changes, and a seed that fails goes
 * into the list above so it stays caught.
 */
const HUNT_SEEDS = (process.env.NDG_MONKEY_SEEDS ?? '').split(',').map((n) => Number.parseInt(n, 10)).filter((n) => Number.isFinite(n));
for (const seed of HUNT_SEEDS) {
  for (const machine of MACHINES) {
    const viewport = seed % 2 ? PHONE : DESKTOP;
    const animations = seed % 3 !== 0;
    test(`monkey hunt: ${machine} at ${viewport.name} with animations ${animations ? 'on' : 'off'}, seed ${seed}`, async (t) => {
      const run = await monkey(machine, viewport, animations, seed, 520);
      t.diagnostic(`${run.clicks} clicks, ${run.keys} keys, count ${run.count ? 'reached' : 'not reached'}`);
    });
  }
}

// ---------------------------------------------------------------------------
// A scripted walk
// ---------------------------------------------------------------------------

/** Clicks the first enabled button whose name matches, in order of preference; false when none is there. */
function press(doc: Document, names: RegExp[]): string | null {
  const buttons = [...doc.querySelectorAll('button:not([disabled])')].filter((b) => !hiddenFromAT(b));
  for (const re of names) {
    const b = buttons.find((el) => re.test(accessibleName(el).name));
    if (b) { (b as HTMLElement).click(); return accessibleName(b).name; }
  }
  return null;
}

/** Presses the machine's next obvious button until `done` matches the page, or `limit` steps pass; returns the trail. */
async function walk(doc: Document, names: RegExp[], done: RegExp, limit = 160, each?: () => void): Promise<string[]> {
  const { window, failures } = browser;
  const trail: string[] = [];
  for (let i = 0; i < limit && !done.test(doc.body.textContent ?? ''); i++) {
    for (const die of doc.querySelectorAll('.table-die')) die.dispatchEvent(new window.Event('animationend', { bubbles: true }));
    const name = press(doc, names);
    if (name) trail.push(name);
    await sleep(8);
    await reactIdle(300);
    each?.();
    assert.equal(failures.length, 0, `threw after ${trail.join(', ')}:\n${failures.join('\n')}`);
    assert.ok(!HOLES.test(doc.body.textContent ?? ''), `a hole on the page after ${trail.join(', ')}`);
  }
  return trail;
}

test('a scripted match on the table reaches the count, the ad and a second match', async (t) => {
  const page = await mount('/play/table', DESKTOP, { 'ndg-animations-enabled': 'false' });
  const doc = browser.window.document;
  try {
    // Bank every score; the house plays itself. Five rounds each, then the count.
    let read = false;
    const trail = await walk(doc, [/^Result$/, /^House rolls$/, /^Next$/, /^Bank/, /^Roll$/, /^New game/], /Play again/, 160, () => { read ||= diceRead(doc); });
    assert.ok(/Play again/.test(doc.body.textContent ?? ''), `never reached the count: ${trail.join(', ')}`);
    assert.ok(trail.filter((n) => /^Bank/.test(n)).length >= 3, `too few rounds played: ${trail.join(', ')}`);
    assert.ok(read, 'the table never showed a live region beside its dice');
    // Through the ad (its chunk is in the one module) to the next match's first roll.
    const more = await walk(doc, [/^Continue/, /^Play again/], /to roll\./);
    assert.ok(/to roll\./.test(doc.body.textContent ?? ''), `never reached the second match: ${more.join(', ')}`);
    t.diagnostic(`${trail.length + more.length} presses: ${[...trail, ...more].join(', ')}`);
  } finally {
    await page.unmount();
  }
});

test('finding A4: the shelf\'s list rows name the issue each Read button opens', { todo: 'A4 in the second review: in list view every row\'s text button is named Read, eight alike' }, async () => {
  const { window } = browser;
  const page = await mount('/read', DESKTOP);
  const doc = window.document;
  try {
    const name = press(doc, [/^List view$/]);
    assert.ok(name, 'the shelf has no List view button');
    await sleep(20);
    await reactIdle(300);
    const reads = [...doc.querySelectorAll('button.comic-shelf__read')].map((b) => accessibleName(b).name);
    assert.ok(reads.length >= 2, `the list view shows ${reads.length} Read buttons`);
    assert.equal(new Set(reads).size, reads.length, `the Read buttons are named ${[...new Set(reads)].join(', ')}`);
  } finally {
    await page.unmount();
  }
});
