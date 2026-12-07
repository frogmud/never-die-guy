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
import { MATTER } from './screens/wiki/comic/reader-matter.ts';
import { HOLD_LIMIT_MS } from './screens/wiki/comic/reader-preload.ts';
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

/**
 * The book is read a chapter at a time (December 6, 2026), so the only way on
 * from a chapter's last page is the Next thread button. Each chapter is opened
 * at its last page and left by it; on a phone the last page is two halves, and
 * the button waits for the second.
 */
for (const viewport of [DESKTOP, PHONE]) test(`each chapter ends on Next thread, which opens the next chapter's cover (${viewport.name})`, async () => {
  const { window, failures } = browser;
  const doc = window.document;
  const chapters = [...new Set(MATTER.map((m) => m.chapter!))].sort((a, b) => a - b);
  assert.equal(chapters.length, 8);
  const at = () => new URL(window.location.href).searchParams.get('spread');
  const nextThread = () => doc.querySelector<HTMLButtonElement>('button.book-next-chapter');
  const nextPage = () => doc.querySelector<HTMLButtonElement>('button.book-turn[aria-label="Next page"]');
  for (const chapter of chapters) {
    const last = MATTER.filter((m) => m.chapter === chapter).at(-1)!.id;
    const page = await mount(`/read/window?spread=${last}`, viewport);
    const where = `chapter ${chapter}, ${viewport.name}`;
    try {
      assert.equal(at(), last, where);
      if (viewport.phone) {
        assert.equal(nextThread() === null, true, `${where}: the button shows on the last page's first half`);
        nextPage()!.click();
        await page.settle();
        assert.equal(at(), last, `${where}: the second half is the same page`);
      }
      assert.equal(nextPage()?.disabled, true, `${where}: Next page turns past the chapter's end`);
      if (chapter === chapters.at(-1)) {
        assert.equal(nextThread() === null, true, `${where}: the last chapter offers another`);
        continue;
      }
      const button = nextThread();
      assert.ok(button !== null, `${where}: no Next thread on the last page`);
      assert.match(accessibleName(button).name, /^Next thread, \S/, `${where}: the button names the chapter it opens`);
      button.click();
      await page.settle();
      assert.equal(at(), `v1-c${chapter + 1}-cover`, `${where}: where Next thread lands`);
      assert.equal(nextThread() === null, true, `${where}: the button is still there on the next cover`);
      assert.equal(nextPage()?.disabled, false, `${where}: the next chapter does not turn`);
      assert.equal(failures.length, 0, `${where} threw:\n${failures.join('\n')}`);
    } finally {
      await page.unmount();
    }
  }
});

/**
 * The same button with "Scroll single pages" on (the creator saw it in the
 * reader's window, December 6, 2026: Next thread went back to the start of
 * the chapter he had just finished). Scrolling keeps where every row sits,
 * measured once; Next thread puts the next chapter's rows in the stage and
 * scrolls them to the top, and that scroll, read against the last chapter's
 * rows, said the first page of the last chapter was showing.
 *
 * jsdom lays nothing out and scrolls nothing, so this test gives the stage a
 * size and stacks its rows one stage tall, and plays the frame a browser
 * plays after the click: the scroll event, then the animation frames, before
 * the router's own update lands (it is a transition, and comes after).
 */
function layOutReader(viewport: Viewport): { frame(): void; restore(): void } {
  const { window } = browser;
  const proto = window.Element.prototype;
  const kept = (['clientWidth', 'clientHeight'] as const).map((key) => [key, Object.getOwnPropertyDescriptor(proto, key)!] as const);
  const rect = proto.getBoundingClientRect;
  const raf = window.requestAnimationFrame;
  const caf = window.cancelAnimationFrame;
  const isStage = (el: Element) => el.classList.contains('book-stage');
  Object.defineProperty(proto, 'clientWidth', { configurable: true, get(this: Element) { return isStage(this) ? viewport.width : 0; } });
  Object.defineProperty(proto, 'clientHeight', { configurable: true, get(this: Element) { return isStage(this) ? viewport.height : 0; } });
  proto.getBoundingClientRect = function (this: Element) {
    const stage = this.closest('.book-stage');
    if (!stage || !this.matches('[data-spread]')) return rect.call(this);
    const top = [...stage.querySelectorAll('[data-spread]')].indexOf(this) * viewport.height - stage.scrollTop;
    return { x: 0, y: top, top, bottom: top + viewport.height, left: 0, right: viewport.width, width: viewport.width, height: viewport.height, toJSON() {} } as DOMRect;
  };
  // Frames run when the test says, in the order they were asked for.
  let next = 1;
  const queue = new Map<number, FrameRequestCallback>();
  window.requestAnimationFrame = (callback) => { queue.set(next, callback); return next++; };
  window.cancelAnimationFrame = (id) => { queue.delete(id); };
  return {
    frame() { for (const [id, callback] of [...queue]) { if (queue.delete(id)) callback(performance.now()); } },
    restore() {
      for (const [key, descriptor] of kept) Object.defineProperty(proto, key, descriptor);
      proto.getBoundingClientRect = rect;
      window.requestAnimationFrame = raf;
      window.cancelAnimationFrame = caf;
    },
  };
}

for (const route of ['/read/window', '/read']) for (const viewport of [DESKTOP, PHONE]) test(`Next thread with Scroll single pages on opens the next chapter's cover and stays there (${route}, ${viewport.name})`, async () => {
  const { window, failures } = browser;
  const doc = window.document;
  const at = () => new URL(window.location.href).searchParams.get('spread');
  const layout = layOutReader(viewport);
  const last = MATTER.filter((m) => m.chapter === 1).at(-1)!.id;
  const page = await mount(`${route}?spread=${last}`, viewport, { 'ndg-reader-preferences-v1': JSON.stringify({ mode: 'scroll' }) });
  const where = `${route}, ${viewport.name}`;
  try {
    const stage = doc.querySelector<HTMLElement>('.book-stage')!;
    assert.equal(stage.dataset.mode, 'scroll', `${where}: the reader did not open scrolling`);
    const rows = () => [...stage.querySelectorAll<HTMLElement>('[data-spread]')].map((row) => row.dataset.spread!);
    const scrollTo = async (top: number) => {
      stage.scrollTop = top;
      stage.dispatchEvent(new window.Event('scroll'));
      layout.frame();
      await page.settle();
    };
    // The reader scrolls: first the place follows, then the rows are measured and kept.
    layout.frame();
    await scrollTo(rows().lastIndexOf(last) * viewport.height - 2);
    await scrollTo(rows().lastIndexOf(last) * viewport.height);
    assert.equal(at(), last, `${where}: the place after scrolling to the chapter's last page`);
    const button = doc.querySelector<HTMLButtonElement>('button.book-next-chapter');
    assert.ok(button !== null, `${where}: no Next thread on the last page`);
    // One frame of a browser: the click, the scroll its jump made, the animation frames.
    // React renders the click's own update in a microtask; the router's waits for a task, as in a browser.
    button.click();
    for (let turn = 0; turn < 100 && rows()[0] !== 'v1-c2-cover'; turn++) await null;
    assert.equal(rows()[0], 'v1-c2-cover', `${where}: the next chapter's rows are not in the stage`);
    stage.dispatchEvent(new window.Event('scroll'));
    layout.frame();
    await page.settle();
    layout.frame();
    await page.settle();
    assert.equal(at(), 'v1-c2-cover', `${where}: where Next thread lands`);
    assert.equal(stage.scrollTop, 0, `${where}: the next chapter opens at its top`);
    // And the place still follows the scroll in the new chapter.
    await scrollTo(viewport.height);
    assert.equal(at(), rows()[1], `${where}: the place after scrolling one page down the next chapter`);
    assert.equal(failures.length, 0, `${where} threw:\n${failures.join('\n')}`);
  } finally {
    await page.unmount();
    layout.restore();
  }
});

/**
 * One portrait on every screen (the creator's preflight of December 6, 2026).
 * A traveler's gallery showed the same picture twice: the portrait's strip
 * thumbnail was the square headshot, and the headshot's own item stood beside
 * it with the same file. A phone swapped the infobox portrait for a 16:9 crop
 * of the drawing. Now the infobox draws the portrait file at every width with
 * no alternate source, the strip never repeats a file, the headshot is no
 * picture of the gallery, and an old ?art=headshot link opens the portrait.
 * The headshot stays where it is a face: the Characters cards.
 */
const travelers = () => (readJson('content/wiki/staging/published.json') as { content: WikiContent }).content.articles.filter((a) => a.category === 'travelers').map((a) => a.id);

for (const viewport of [DESKTOP, PHONE]) test(`a traveler's infobox is the portrait, whole, and the gallery shows no picture twice (${viewport.name})`, async () => {
  const { window, failures } = browser;
  const doc = window.document;
  const file = (img: Element | null) => (img?.getAttribute('src') ?? '').replace(/\?.*$/, '');
  const ids = travelers();
  assert.equal(ids.length, 6);
  for (const id of ids) {
    const where = `${id}, ${viewport.name}`;
    const page = await mount(`/wiki/travelers/${id}`, viewport);
    try {
      const media = doc.querySelector('.infobox__media');
      assert.equal(file(media?.querySelector('img') ?? null), `/assets/wiki/characters/${id}-portrait.webp`, `${where}: the infobox picture`);
      assert.equal(media?.querySelectorAll('source').length, 0, `${where}: the infobox offers a second file to some screens`);
      assert.equal(media?.hasAttribute('data-tall'), true, `${where}: the portrait does not say it is taller than wide, so a phone would crop it to the 4:3 box`);
      doc.querySelector<HTMLButtonElement>('.infobox__media .artwork-open')!.click();
      await page.settle();
      assert.equal(file(doc.querySelector('.lightbox__stage img')), `/assets/wiki/characters/${id}-portrait.webp`, `${where}: the picture the infobox opens`);
      const strip = [...doc.querySelectorAll('.lightbox__thumb img')].map(file);
      assert.ok(strip.length > 1, `${where}: the gallery has no strip`);
      assert.equal(strip[0], `/assets/wiki/characters/${id}-portrait.webp`, `${where}: the portrait's thumbnail is another picture`);
      assert.deepEqual(strip.filter((src, at) => strip.indexOf(src) !== at), [], `${where}: the strip shows a picture twice`);
      assert.deepEqual(strip.filter((src) => /-(headshot|wide)\.webp$/.test(src)), [], `${where}: the headshot or the wide crop is in the gallery`);
      assert.equal(failures.length, 0, `${where} threw:\n${failures.join('\n')}`);
    } finally {
      await page.unmount();
    }
  }
});

test('a shared ?art=headshot link opens the portrait, and the headshot is still the face on a card', async () => {
  const { window, failures } = browser;
  const doc = window.document;
  const page = await mount('/wiki/travelers/keith-man?art=headshot', DESKTOP);
  try {
    assert.equal((doc.querySelector('.lightbox__stage img')?.getAttribute('src') ?? '').replace(/\?.*$/, ''), '/assets/wiki/characters/keith-man-portrait.webp');
    assert.equal(new URL(window.location.href).searchParams.get('art'), 'portrait', 'the address still names a picture the gallery does not have');
    assert.equal(failures.length, 0, failures.join('\n'));
  } finally {
    await page.unmount();
  }
  const index = await mount('/wiki/travelers', DESKTOP);
  try {
    const faces = [...doc.querySelectorAll('img')].map((img) => img.getAttribute('src') ?? '').filter((src) => /-headshot\.webp/.test(src));
    assert.equal(faces.length >= 6, true, `the Characters cards draw ${faces.length} headshots`);
  } finally {
    await index.unmount();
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

// ---------------------------------------------------------------------------
// Flashing between pictures (the preflight before launch, December 6, 2026)
// ---------------------------------------------------------------------------

/**
 * `decode()` under the test's hand: each call waits until the test settles
 * it, as a 2560 px page waits on a slow processor. The test browser's own
 * answers at once.
 */
function holdDecodes() {
  const proto = browser.window.HTMLImageElement.prototype;
  const own = proto.decode;
  const asked: { img: HTMLImageElement; resolve(): void; reject(error: Error): void }[] = [];
  proto.decode = function (this: HTMLImageElement) {
    return new Promise<void>((resolve, reject) => { asked.push({ img: this, resolve, reject }); });
  };
  return { asked, restore() { proto.decode = own; } };
}

/** Waits for `seen` to hold, a few milliseconds at a time: far inside the hold's own limit. */
async function until(seen: () => boolean, what: string) {
  for (let i = 0; i < 200 && !seen(); i++) await sleep(5);
  assert.ok(seen(), what);
}

for (const viewport of [DESKTOP, PHONE]) test(`a turn keeps the page showing until the next can be painted (${viewport.name})`, async () => {
  const { window, failures } = browser;
  const doc = window.document;
  const decodes = holdDecodes();
  const page = await mount('/read/window?spread=v1-002', viewport);
  try {
    const at = () => new URL(window.location.href).searchParams.get('spread')!;
    const pictures = () => [...doc.querySelectorAll<HTMLElement>('.book-canvas > .book-artwork')];
    const fileOf = (art: HTMLElement) => art.querySelector('img')?.getAttribute('src')?.split('?')[0].split('/').pop() ?? '';
    const showing = () => pictures().filter((art) => !art.hasAttribute('data-waiting'));
    const behind = () => pictures().filter((art) => art.hasAttribute('data-waiting'));
    const turn = (label: 'Next page' | 'Previous page') => doc.querySelector<HTMLButtonElement>(`button.book-turn[aria-label="${label}"]`)!.click();
    /** Turns until the address names another spread: twice on an upright phone, whose first turn is the spread's other half. */
    const nextSpread = async () => {
      const from = at();
      for (let i = 0; i < 2 && at() === from; i++) {
        turn('Next page');
        for (let spin = 0; spin < 20 && at() === from; spin++) await sleep(5);
      }
      assert.notEqual(at(), from, `${viewport.name}: two turns did not leave ${from}`);
      return at();
    };
    const first = at();
    assert.deepEqual(showing().map(fileOf), [`reader-${first}.webp`]);
    assert.equal(behind().length, 0, 'on arrival nothing waits behind the page');

    if (viewport.phone) {
      // One half of a spread is the same picture as the other: nothing to decode, nothing held.
      const side = showing()[0].dataset.side;
      turn('Next page');
      await until(() => showing()[0].dataset.side !== side, 'the half-page turn did not show the other half');
      assert.equal(at(), first);
      assert.equal(pictures().length, 1, 'a half-page turn mounted a second picture');
      assert.equal(decodes.asked.length, 0, 'a half-page turn asked for a decode');
    }

    // A turn: the address and the page line move at once, and the picture stays until the next has decoded.
    const second = await nextSpread();
    await until(() => behind().length === 1, 'the page turned to is not waiting behind the page showing');
    assert.deepEqual(showing().map(fileOf), [`reader-${first}.webp`], 'the outgoing page left before the incoming one decoded');
    assert.ok(showing()[0].querySelector('.book-artwork__placeholder') === null, 'the page showing wears a loading card');
    assert.deepEqual(behind().map(fileOf), [`reader-${second}.webp`]);
    assert.equal(decodes.asked.length, 1, 'one page is decoded ahead: the one turned to');
    const decoded = decodes.asked[0].img;
    decodes.asked.shift()!.resolve();
    await until(() => behind().length === 0, 'the decoded page did not take the stage');
    assert.deepEqual(showing().map(fileOf), [`reader-${second}.webp`]);
    assert.ok(showing()[0].querySelector('img') === decoded, 'the element shown is not the element that decoded');

    // A second turn while the first is still decoding: that page finishes and shows, then the latest.
    const third = await nextSpread();
    await until(() => behind().length === 1 && decodes.asked.length === 1, 'the third page is not decoding');
    const fourth = await nextSpread();
    await sleep(20);
    assert.deepEqual(behind().map(fileOf), [`reader-${third}.webp`], 'a turn made meanwhile started the decode over');
    assert.deepEqual(showing().map(fileOf), [`reader-${second}.webp`]);
    decodes.asked.shift()!.resolve();
    await until(() => showing().map(fileOf)[0] === `reader-${third}.webp`, 'the page that decoded did not show');
    await until(() => behind().map(fileOf)[0] === `reader-${fourth}.webp` && decodes.asked.length === 1, 'the page the address names is not decoding next');
    decodes.asked.shift()!.resolve();
    await until(() => behind().length === 0, 'the last page did not take the stage');
    assert.deepEqual(showing().map(fileOf), [`reader-${fourth}.webp`]);
    assert.equal(at(), fourth);

    // Back to the page showing while another decodes: there is nothing to wait for.
    await nextSpread();
    await until(() => behind().length === 1, 'the fifth page is not waiting');
    const side = showing()[0].dataset.side;
    turn('Previous page');
    await until(() => at() === fourth, 'Previous page did not come back');
    await until(() => behind().length === 0, 'a page still waits behind the one the reader came back to');
    assert.deepEqual(showing().map(fileOf), [`reader-${fourth}.webp`]);
    if (viewport.phone) assert.equal(showing()[0].dataset.side, side, 'coming back changed the half showing');
    decodes.asked.length = 0;

    // A page that cannot be decoded gives way at once: the page turned to shows as it is.
    const fifth = await nextSpread();
    await until(() => decodes.asked.length === 1, 'the fifth page is not decoding');
    decodes.asked.shift()!.reject(new Error('EncodingError'));
    await until(() => behind().length === 0 && showing().map(fileOf)[0] === `reader-${fifth}.webp`, 'a failed decode left the old page up');
    assert.equal(failures.length, 0, `${viewport.name} threw:\n${failures.join('\n')}`);
  } finally {
    decodes.restore();
    await page.unmount();
  }
});

test('a page that never decodes is not held past the limit', async () => {
  const { window, failures } = browser;
  const doc = window.document;
  const decodes = holdDecodes();
  const page = await mount('/read/window?spread=v1-002', DESKTOP);
  try {
    const showing = () => [...doc.querySelectorAll<HTMLElement>('.book-canvas > .book-artwork:not([data-waiting]) img')].map((img) => img.getAttribute('src')?.split('?')[0].split('/').pop());
    doc.querySelector<HTMLButtonElement>('button.book-turn[aria-label="Next page"]')!.click();
    await until(() => doc.querySelector('.book-canvas > .book-artwork[data-waiting]') !== null, 'the page turned to is not waiting');
    const to = new URL(window.location.href).searchParams.get('spread');
    assert.deepEqual(showing(), ['reader-v1-002.webp']);
    await sleep(HOLD_LIMIT_MS + 150);
    assert.deepEqual(showing(), [`reader-${to}.webp`], `the old page is still up ${HOLD_LIMIT_MS} ms after the turn`);
    assert.ok(doc.querySelector('.book-canvas > .book-artwork[data-waiting]') === null, 'a page still waits behind the stage');
    assert.equal(failures.length, 0, failures.join('\n'));
  } finally {
    decodes.restore();
    await page.unmount();
  }
});

test('a step of the lightbox to a picture the browser holds shows it at once: no skeleton, no fade', async () => {
  const { window, failures } = browser;
  const doc = window.document;
  // The browser holds every picture: an element is complete the moment it has a source, as one the article or the neighbours' preload already fetched is.
  const proto = window.HTMLImageElement.prototype;
  const owns = (['complete', 'naturalWidth'] as const).map((key) => [key, Object.getOwnPropertyDescriptor(proto, key)!] as const);
  for (const [key, own] of owns) Object.defineProperty(proto, key, { ...own, get(this: HTMLImageElement) { return this.getAttribute('src') ? (key === 'complete' ? true : 1200) : own.get!.call(this); } });
  const page = await mount('/wiki/travelers/keith-man', DESKTOP);
  try {
    doc.querySelector<HTMLButtonElement>('.infobox__media .artwork-open')!.click();
    await until(() => doc.querySelector('.lightbox__stage > img') !== null, 'the lightbox did not open');
    const stage = () => doc.querySelector<HTMLImageElement>('.lightbox__stage > img')!;
    const looks = () => ({ skeleton: doc.querySelector('.lightbox__stage .MuiSkeleton-root') !== null, opacity: stage().style.opacity, transition: stage().style.transition });
    assert.deepEqual(looks(), { skeleton: false, opacity: '1', transition: 'none' }, 'the picture the article already showed opened under a skeleton or a fade');
    const count = doc.querySelectorAll('.lightbox__thumb').length;
    assert.ok(count >= 3, `the article's gallery has ${count} pictures`);
    for (let i = 0; i < count; i++) {
      const from = stage().getAttribute('src');
      doc.querySelector<HTMLButtonElement>('.lightbox__nav--next')!.click();
      // Looked at in the same turn of the loop that renders the step: no timer has run, so no load event has spoken.
      for (let spin = 0; spin < 50 && stage().getAttribute('src') === from; spin++) await Promise.resolve();
      assert.notEqual(stage().getAttribute('src'), from, `step ${i + 1} did not change the picture`);
      assert.deepEqual(looks(), { skeleton: false, opacity: '1', transition: 'none' }, `step ${i + 1}: ${stage().getAttribute('src')}`);
    }
    assert.equal(failures.length, 0, failures.join('\n'));
  } finally {
    for (const [key, own] of owns) Object.defineProperty(proto, key, own);
    await page.unmount();
  }
});
