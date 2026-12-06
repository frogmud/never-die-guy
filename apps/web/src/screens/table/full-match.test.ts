/**
 * A new player's whole session on the dice table, at /play/table: the
 * release build, mounted under jsdom the way start-settings.test.ts mounts
 * the staging one (test/build-app.ts under its own cache name, test/dom.ts),
 * with Animations off in storage so the house steps at once.
 *
 * Six sessions, each failing on any throw the page reports: a solo match to
 * the count and through the ad into the next, then the pause and the start
 * screen, all by mouse at 1440; pass and play with two names; a match by
 * keyboard alone; a match on a phone with the bar's button; and Sound on
 * twice, once with Web Audio missing (L8 in the second review) and once with
 * the harness's silent context, so the synth runs.
 *
 * Every session carries a purse of five bills from before (a reload keeps
 * it), so the wallet shows on the screens that draw it. The built app caches
 * its read of the purse for the tab, so the later sessions in this file see
 * what the earlier ones left; only the first counts on the number.
 *
 * Since December 5, 2026, when the battle left Play, the file builds a
 * preview too (the staging snapshot, the workshop switch on) and plays a match
 * to its count on each build at 1440 and at 402. Since the brawler took /play
 * (cloud task 80, the same day) the table is a detour at /play/table on both:
 * the count pays the winner's stack into the purse once, Done on the count and
 * Leave game in the pause both land on the lead standing ready at /play, and
 * the battle's old addresses land there with one replace (the tests at the
 * foot).
 *
 * Never hand a DOM node to an assertion: a failure then inspects the whole
 * jsdom graph and runs the memory out.
 *
 * NEVER DIE GUY
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import type { ComponentType } from 'react';
import { buildApp } from '../../test/build-app.ts';
import { DESKTOP, PHONE, installBrowser, stackOf, type Browser, type Viewport } from '../../test/dom.ts';

/** App.tsx's Suspense fallbacks, by their text. */
const ROUTE_LOADERS = ['Loading', 'Opening Volume 1'];
const QUIET_MS = 100;
// Ten seconds: a step is quiet in a tenth of that, but three builds beside this one slow a cascade down.
const LIMIT_MS = 10000;
/** Steps a match may take before the test gives up on it: five rounds of two seats, with rerolls and presses, is well under this. */
const STEP_LIMIT = 120;

/** The two builds a host makes: production's, and a preview's with the staging snapshot and the workshop switch. */
const BUILDS = {
  release: { channel: 'release', workshop: '0' },
  preview: { channel: 'staging', workshop: '1' },
} as const;
type BuildName = keyof typeof BUILDS;

let browser: Browser | null = null;
let built: Promise<Record<BuildName, ComponentType>> | null = null;
const consoleError = console.error;

/** Both builds, then the browser, then the imports: the order the route test keeps. The sessions play the release build unless they ask for the preview. */
async function ready(build: BuildName = 'release') {
  if (!built) {
    built = (async () => {
      process.env.VITE_VACATION = '0';
      const urls = {} as Record<BuildName, string>;
      for (const name of Object.keys(BUILDS) as BuildName[]) {
        process.env.NDG_WIKI_CHANNEL = BUILDS[name].channel;
        process.env.VITE_WORKSHOP_ART = BUILDS[name].workshop;
        urls[name] = await buildApp(name === 'release' ? 'full-match' : `full-match-${name}`);
      }
      process.env.NODE_ENV = 'production';
      browser = installBrowser();
      console.error = () => {};
      const roots = {} as Record<BuildName, ComponentType>;
      for (const name of Object.keys(urls) as BuildName[]) roots[name] = ((await import(urls[name])) as { Root: ComponentType }).Root;
      return roots;
    })();
  }
  const roots = await built;
  return { browser: browser!, Root: roots[build] };
}

after(() => {
  console.error = consoleError;
  browser?.close();
});

/**
 * Waits until the page has not changed for a moment, or `until` holds on a
 * look that found the page as the look before left it. The second condition
 * matters: React's deferred work (a dialog leaving, an effect's state) runs
 * between two looks and never before the first, so `until` seen at the first
 * look after a click left a closed dialog on the page under load, once in
 * three runs (October 17, 2026).
 */
async function settle(browser: Browser, container: HTMLElement, until: () => boolean = () => false) {
  const { window, failures } = browser;
  const loaderShowing = () => [...container.querySelectorAll('*')].some((el) => el.childElementCount === 0 && ROUTE_LOADERS.includes(el.textContent?.trim() ?? ''));
  // An address that forwards shows neither a loader nor a page while the page it lands on loads: the router
  // keeps the screen it is leaving until the next one is ready, and a forward draws nothing. So an empty main
  // (`MAIN_ID` in components/SkipLink.tsx) is a page still arriving, never a settled one. On a busy machine
  // that moment outlasts the quiet this waits for.
  const mainEmpty = () => { const main = container.querySelector('#main'); return main !== null && (main.textContent ?? '').trim() === '' && main.querySelector('img, svg, canvas, video') === null; };
  const deadline = performance.now() + LIMIT_MS;
  let seen = '';
  let quietSince = performance.now();
  while (performance.now() < deadline && failures.length === 0) {
    await sleep(20);
    const now = window.location.href + container.innerHTML + window.document.body.lastElementChild?.outerHTML;
    if (now !== seen || loaderShowing() || mainEmpty()) { seen = now; quietSince = performance.now(); continue; }
    if (until() || performance.now() - quietSince >= QUIET_MS) break;
  }
  assert.equal(failures.length, 0, `threw:\n\n${failures.join('\n\n')}`);
}

/** Waits for `holds`, up to the limit, whatever the page does meanwhile. Returns whether it held. */
async function waitFor(browser: Browser, holds: () => boolean): Promise<boolean> {
  const { failures } = browser;
  const deadline = performance.now() + LIMIT_MS;
  while (!holds() && performance.now() < deadline && failures.length === 0) await sleep(20);
  assert.equal(failures.length, 0, `threw:\n\n${failures.join('\n\n')}`);
  return holds();
}

/** Mounts the app at `address`; `prepare` runs on the fresh page before React does (storage, the window). */
async function mountApp(browser: Browser, Root: ComponentType, address: string, viewport: Viewport, prepare: (window: Window & typeof globalThis) => void = () => {}) {
  const { window, failures } = browser;
  const { createElement } = await import('react');
  const { createRoot } = await import('react-dom/client');
  browser.reset(address, viewport);
  // Animations off, so the house steps at once and the dice settle in an effect.
  window.localStorage.setItem('ndg-animations-enabled', 'false');
  // Five bills from before (data/player/wallet.ts keeps the purse in sessionStorage).
  window.sessionStorage.setItem('ndg_session_purse', JSON.stringify({ bills: 5 }));
  prepare(window);
  const container = window.document.createElement('div');
  container.id = 'root';
  window.document.body.appendChild(container);
  const root = createRoot(container, {
    onCaughtError: (error, info) => failures.push(`error boundary: ${stackOf(error)}${info.componentStack ?? ''}`),
    onUncaughtError: (error, info) => failures.push(`uncaught: ${stackOf(error)}${info.componentStack ?? ''}`),
  });
  root.render(createElement(Root));
  await settle(browser, container);
  return {
    container,
    async unmount() { root.unmount(); container.remove(); await sleep(0); },
  };
}

// ---------------------------------------------------------------------------
// Reading the page. Everything returns text, numbers or booleans.
// ---------------------------------------------------------------------------

const trimmed = (el: Element) => el.textContent?.trim() ?? '';
const buttons = (scope: ParentNode) => [...scope.querySelectorAll('button')];
const buttonNamed = (scope: ParentNode, name: string) => buttons(scope).find((b) => trimmed(b) === name) ?? null;
const buttonMatching = (scope: ParentNode, re: RegExp) => buttons(scope).find((b) => re.test(trimmed(b))) ?? null;
const dialogNamed = (document: Document, name: string) =>
  [...document.querySelectorAll('[role="dialog"]')].find((d) => {
    const id = d.getAttribute('aria-labelledby');
    return id !== null && document.getElementById(id)?.textContent?.trim() === name;
  }) ?? null;

/** The machine's screen-reader status, which reads the headline, or null when no machine is on the stage. */
function machineStatus(container: HTMLElement): string | null {
  const machine = [...container.querySelectorAll('[role="region"]')].find((r) => trimmed(r.querySelector('h1') ?? r) === 'Dice table');
  const status = machine?.querySelector('[role="status"]');
  return status ? trimmed(status) : null;
}

/** The feed's lines, newest first; null where the feed is not on the page (a phone outside its menu). */
function feedLines(scope: ParentNode): string[] | null {
  const feed = scope.querySelector('[role="region"][aria-label="Game feed"]');
  return feed ? [...feed.children].map(trimmed) : null;
}

/** The roll lines in the feed: "2-2-5  Point 5" and the like. */
const rollLines = (lines: string[] | null) => (lines ?? []).filter((line) => /\d-\d-\d/.test(line));

/** The count's headline, or null while a match runs. */
function overHeadline(container: HTMLElement): string | null {
  const h1 = [...container.querySelectorAll('h1')].map(trimmed).find((text) => /^(You win|House wins|\S+ wins)$/.test(text));
  return h1 ?? null;
}

/**
 * A seat's total as the felt captions it ("You 0", "House 12"), read from the
 * caption's own element: the flattened page text runs captions together.
 * Null when the seat has no caption on the page.
 */
function seatTotal(scope: ParentNode, name: string): number | null {
  const re = new RegExp(`^${name} (\\d+)$`);
  for (const el of scope.querySelectorAll('*')) {
    if (el.childElementCount !== 0) continue;
    const m = trimmed(el).match(re);
    if (m) return Number(m[1]);
  }
  return null;
}

/** The buttons a person presses on the stage during a match. */
const STAGE_BUTTON = /^(Roll|Bank \d+|Press|Next|House rolls|Result|Pass to .+)$/;

/** Something for the person to do: the count, the offer, or a live button on the stage. */
const turnOf = (browser: Browser, container: HTMLElement) => () =>
  overHeadline(container) !== null
  || buttonNamed(browser.window.document.body, 'No thanks') !== null
  || buttons(container).some((b) => !b.disabled && STAGE_BUTTON.test(trimmed(b)));

/** What the stage offers, for a stall's message: every button by name, a disabled one in brackets, and the headline. */
function stageReport(container: HTMLElement): string {
  const names = buttons(container).map((b) => (b.disabled ? `[${trimmed(b)}]` : trimmed(b))).filter((name) => name !== '' && name !== '[]');
  return `buttons: ${names.join(', ') || 'none'}; headline: ${machineStatus(container) ?? 'no machine on the stage'}`;
}

/** The progress strip's width in percent, or null when it is not on the page. */
function progressWidth(container: HTMLElement): number | null {
  const bar = [...container.querySelectorAll<HTMLElement>('div[style]')].find((el) => /%$/.test(el.style.width) && el.style.backgroundColor !== '');
  return bar ? parseFloat(bar.style.width) : null;
}

/** No hole in anything the page says: the headline, the sidebar's numbers, the felt's captions. */
function assertWhole(container: HTMLElement, where: string) {
  const text = container.textContent ?? '';
  assert.equal(/NaN|undefined/.test(text), false, `${where}: the page text reads NaN or undefined`);
  const status = machineStatus(container);
  if (status !== null) {
    assert.ok(status.length > 0, `${where}: the headline is empty`);
    const captions = [...container.querySelectorAll('*')].filter((el) => el.childElementCount === 0 && /^\S+ \d+$/.test(trimmed(el))).length;
    assert.ok(captions >= 2, `${where}: the felt captions fewer than two seat totals`);
    // The mat's board leads with the same two totals the stacks caption (November 19, 2026).
    const board = container.querySelector('[data-score]');
    assert.ok(board !== null, `${where}: no score board on the mat`);
    const seats = [...container.querySelectorAll('*')].filter((el) => el.childElementCount === 0 && /^\S+ \d+$/.test(trimmed(el))).map((el) => trimmed(el).match(/(\d+)$/)![1]);
    const figures = [trimmed(board.querySelector('[data-score-you]')!), trimmed(board.querySelector('[data-score-them]')!)];
    for (const figure of figures) assert.ok(seats.includes(figure), `${where}: the board reads ${figures.join(' to ')}, the stacks ${seats.join(' and ')}`);
  }
  const panel = container.querySelector('[role="tabpanel"]');
  if (panel && status !== null) {
    const sidebar = trimmed(panel);
    assert.match(sidebar, /Presses\d+/, `${where}: the sidebar's press count is not a number`);
    assert.match(sidebar, /Rounds left\d+|Sudden death1/, `${where}: the sidebar's rounds left is not a number`);
  }
}

// ---------------------------------------------------------------------------
// Driving the page.
// ---------------------------------------------------------------------------

/** A mouse press focuses the button before the click; a programmatic click does not. */
function click(button: HTMLButtonElement) {
  button.focus();
  button.click();
}

/** A keydown on the focused element, as a browser sends one. A focused button takes Space and Enter as a click, which jsdom leaves out. */
function pressKey(browser: Browser, key: string, init: KeyboardEventInit = {}) {
  const { window } = browser;
  const target = (window.document.activeElement ?? window.document.body) as HTMLElement;
  const event = new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  if (!event.defaultPrevented && !init.repeat && (key === ' ' || key === 'Enter') && target instanceof window.HTMLButtonElement) target.click();
}

/** Types into a controlled input the way a person does: the native setter, then the input event React listens for. */
function type(browser: Browser, input: HTMLInputElement, value: string) {
  const { window } = browser;
  Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!.call(input, value);
  input.dispatchEvent(new window.Event('input', { bubbles: true }));
}

type Decision = 'bank' | 'press';

interface PlayOptions {
  /** What to do at each decision, in order; bank once the list runs out. */
  decisions?: Decision[];
  /** What to do at a decision, by the score on the Bank button; asked instead of the list. */
  decide?: (score: number) => Decision;
  /** By keys instead of the mouse: Space rolls, B banks, R presses, Space on the focused button goes on. */
  keys?: boolean;
  /** Runs once, the first time the human's round has settled (the Next button is up). */
  atFirstSettle?: () => Promise<void>;
}

/**
 * Plays the match on the stage to the count: Roll, then Bank or Press, then
 * Next as the buttons appear, and waits through the house's turns. Reads the
 * whole page after every step. Returns the count's headline.
 */
async function playMatch(browser: Browser, container: HTMLElement, { decisions = [], decide, keys = false, atFirstSettle }: PlayOptions = {}): Promise<string> {
  const { document } = browser.window;
  const queue = [...decisions];
  let settledOnce = false;
  for (let step = 0; step < STEP_LIMIT; step++) {
    await awaitTurn(browser, container, `step ${step}`);
    assertWhole(container, `step ${step}`);
    const over = overHeadline(container);
    if (over) return over;

    const offer = buttonNamed(document.body, 'No thanks');
    if (offer) { click(offer); continue; }

    const roll = buttonNamed(container, 'Roll');
    if (roll && !roll.disabled) {
      if (keys) pressKey(browser, ' '); else click(roll);
      continue;
    }
    const bank = buttonMatching(container, /^Bank \d+$/);
    const press = buttonNamed(container, 'Press');
    if (bank && press && !bank.disabled) {
      const decision = decide ? decide(Number(trimmed(bank).replace(/\D/g, ''))) : queue.shift() ?? 'bank';
      if (keys) pressKey(browser, decision === 'press' ? 'r' : 'b');
      else click(decision === 'press' ? press : bank);
      continue;
    }
    const next = buttonMatching(container, /^(Next|House rolls|Result|Pass to .+)$/);
    if (next) {
      if (trimmed(next) === 'Result') assert.equal(progressWidth(container), 100, 'the progress strip reaches the count');
      if (!settledOnce && atFirstSettle) { settledOnce = true; await atFirstSettle(); continue; }
      if (keys) pressKey(browser, ' '); else click(next);
      continue;
    }
    throw new Error(`step ${step}: something to do, but none of the stage's buttons (${stageReport(container)})`);
  }
  throw new Error(`the match did not end within ${STEP_LIMIT} steps (${stageReport(container)})`);
}

/**
 * Settles the page and, where it left nothing to press, waits through the
 * house's turn: it plays by itself in a cascade of effects, each a task
 * apart, so a quiet moment inside it is not its end. A stall is the whole
 * limit with nothing to press, and the message says what the stage held.
 */
async function awaitTurn(browser: Browser, container: HTMLElement, where: string) {
  const turn = turnOf(browser, container);
  await settle(browser, container);
  if (turn()) return;
  assert.ok(await waitFor(browser, turn), `${where}: nothing to press and nothing moving for ${LIMIT_MS / 1000} s (${stageReport(container)})`);
  await settle(browser, container);
}

/** Through the start screen into the house's match. */
async function newGame(browser: Browser, container: HTMLElement) {
  const start = buttonNamed(container, 'New game');
  assert.ok(start !== null, 'the start screen has New game');
  click(start!);
  await settle(browser, container, () => buttonNamed(container, 'Roll') !== null);
  assert.ok(buttonNamed(container, 'Roll') !== null, 'the match opens on Roll');
}

// ---------------------------------------------------------------------------
// The sessions.
// ---------------------------------------------------------------------------

test('a solo match to the count, through the ad into the next, the pause, and Leave game back to the lead at /play', async () => {
  const { browser, Root } = await ready();
  const { document } = browser.window;
  const page = await mountApp(browser, Root, '/play/table', DESKTOP);
  try {
    const { container } = page;
    assert.ok((container.textContent ?? '').includes('Wallet 5'), 'the start screen shows the purse');
    await newGame(browser, container);
    assert.deepEqual(feedLines(container), ['No rolls yet'], 'the feed is empty before the first roll');

    // Two clicks on Roll before the page moves: one throw counted. The guard
    // is the reducer's, which refuses a throw past the turn (table.ts, ROLL);
    // the feed writes one line per render whose roll number changed, so the
    // line count reads the feed's shape, and the stage says which way it went.
    const roll = buttonNamed(container, 'Roll')!;
    click(roll);
    roll.click();
    await settle(browser, container);
    assert.equal(rollLines(feedLines(container)).length, 1, 'two Roll clicks in one turn made one roll line');
    assert.ok(buttonMatching(container, /^Bank \d+$/) !== null || buttonNamed(container, 'Roll') !== null, 'the throw scored and waits on the decision, or found no pair and waits to go again');
    assertWhole(container, 'after the first roll');

    const first = await playMatch(browser, container, { decisions: ['press', 'bank'] });
    assert.match(first, /^(You win|House wins)$/, 'the count names a winner');
    assert.equal(progressWidth(container), null, 'the progress strip leaves with the match');
    const wallet = (container.textContent ?? '').match(/Wallet (\d+)/)?.[1] ?? null;
    assert.ok(wallet !== null, 'the count shows the wallet');
    if (first === 'You win') assert.ok(Number(wallet) > 5, 'a won match pays the score into the purse');
    else assert.equal(wallet, '5', 'a lost match leaves the purse as it was');

    // Play again: the ad, then a fresh match at nothing.
    click(buttonNamed(container, 'Play again')!);
    await settle(browser, container, () => container.querySelector('[role="group"][aria-label="HERO CORP advertisement"] h1') !== null);
    assert.ok(container.querySelector('[role="group"][aria-label="HERO CORP advertisement"] h1') !== null, 'the ad break shows HERO CORP\'s advertisement with its title');
    assertWhole(container, 'the ad break');
    click(buttonNamed(container, 'Continue')!);
    await settle(browser, container, () => buttonNamed(container, 'Roll') !== null);
    assert.ok(buttonNamed(container, 'Roll') !== null, 'Continue opens the next match');
    assert.equal(seatTotal(container, 'You'), 0, 'the fresh match reads You 0');
    assert.equal(seatTotal(container, 'House'), 0, 'the fresh match reads House 0');
    assert.deepEqual(feedLines(container), ['No rolls yet'], 'the fresh match has an empty feed');

    // Escape pauses, Resume goes on.
    pressKey(browser, 'Escape');
    await settle(browser, container, () => dialogNamed(document, 'Paused') !== null);
    assert.ok(dialogNamed(document, 'Paused') !== null, 'Escape opens the pause dialog');
    click(buttonNamed(document.body, 'Resume')!);
    await settle(browser, container, () => dialogNamed(document, 'Paused') === null);
    assert.equal(dialogNamed(document, 'Paused') === null, true, 'Resume closes it');
    assert.ok(buttonNamed(container, 'Roll') !== null, 'the match is still up');

    // Leave game from the pause dialog: the lead at /play, Head out focused, and nothing paid for the match left unfinished.
    pressKey(browser, 'Escape');
    await settle(browser, container, () => dialogNamed(document, 'Paused') !== null);
    click(buttonNamed(document.body, 'Leave game')!);
    await settle(browser, container, () => buttonNamed(container, 'Head out') !== null && dialogNamed(document, 'Paused') === null);
    const start = buttonNamed(container, 'Head out');
    assert.ok(start !== null, 'Leave game returns to the lead standing ready');
    assert.equal(browser.window.location.pathname, '/play', 'Leave game lands on /play');
    assert.equal(document.activeElement === start, true, 'Head out has the focus');
    assert.equal(dialogNamed(document, 'Paused') === null, true, 'the pause dialog is gone');
    assert.equal(String(storedBills(browser)), wallet, 'a match left unfinished paid into the purse');
  } finally {
    await page.unmount();
  }
});

test('pass and play: two names, a whole match, and the name on the count', async () => {
  const { browser, Root } = await ready();
  const page = await mountApp(browser, Root, '/play/table', DESKTOP);
  try {
    const { container } = page;
    click(buttonNamed(container, 'Pass and play')!);
    await settle(browser, container, () => buttonNamed(container, 'Start') !== null);
    const inputs = [...container.querySelectorAll('input')];
    assert.equal(inputs.length, 2, 'the names form has two fields');
    type(browser, inputs[0], 'Ana');
    type(browser, inputs[1], 'Bo');
    await settle(browser, container);
    // Enter in a name field submits the form, as a click on Start does: Start
    // is the form's submit button and Back is not, so the form has one path
    // and jsdom's requestSubmit() takes it the way a browser's Enter would
    // (TS3's follow-up, October 17, 2026).
    const form = inputs[0].closest('form');
    assert.equal(form !== null, true, 'the names are in a form');
    assert.equal(buttonNamed(container, 'Start')?.type, 'submit', 'Start is the submit button');
    assert.equal(buttonNamed(container, 'Back')?.type, 'button', 'Back is a plain button');
    form!.requestSubmit();
    await settle(browser, container, () => buttonNamed(container, 'Roll') !== null);
    assert.equal(seatTotal(container, 'Ana'), 0, 'Ana is seated');
    assert.equal(seatTotal(container, 'Bo'), 0, 'Bo is seated');
    assert.equal((container.textContent ?? '').includes('House'), false, 'the house is not at the table');

    const over = await playMatch(browser, container, { decisions: ['press', 'bank', 'press'] });
    assert.match(over, /^(Ana|Bo) wins$/, 'the count names the winner by name');
  } finally {
    await page.unmount();
  }
});

test('a match by keyboard alone: Space rolls, B banks, R presses, Escape pauses, a repeat fires nothing', async () => {
  const { browser, Root } = await ready();
  const { document } = browser.window;
  const page = await mountApp(browser, Root, '/play/table', DESKTOP);
  try {
    const { container } = page;
    assert.equal(trimmed(document.activeElement ?? document.body), 'New game', 'the start screen focuses New game');
    pressKey(browser, 'Enter');
    await settle(browser, container, () => buttonNamed(container, 'Roll') !== null);
    assert.ok(buttonNamed(container, 'Roll') !== null, 'Enter on New game opens the match');
    assert.equal(document.activeElement instanceof browser.window.HTMLButtonElement, false, 'the focus is on the machine, not a button');

    // A held key fires nothing.
    pressKey(browser, ' ', { repeat: true });
    await settle(browser, container);
    assert.deepEqual(feedLines(container), ['No rolls yet'], 'a repeated Space did not roll');
    assert.ok(buttonNamed(container, 'Roll') !== null, 'still waiting to roll');

    // Space rolls.
    pressKey(browser, ' ');
    await settle(browser, container);
    assert.equal(rollLines(feedLines(container)).length, 1, 'Space rolled once');
    assertWhole(container, 'after Space');

    // R presses at a decision, B banks; R does nothing once the round is settled.
    let pressed = false;
    let banked = false;
    for (let step = 0; step < STEP_LIMIT && !(pressed && banked); step++) {
      const bank = buttonMatching(container, /^Bank \d+$/);
      if (bank && !bank.disabled) {
        const before = rollLines(feedLines(container)).length;
        if (!pressed) {
          pressKey(browser, 'r');
          await settle(browser, container);
          assert.equal(rollLines(feedLines(container)).length, before + 1, 'R pressed: the dice were thrown again');
          pressed = true;
        } else {
          pressKey(browser, 'b');
          await settle(browser, container);
          assert.equal(rollLines(feedLines(container)).length, before, 'B banked: no new throw');
          assert.ok(buttonMatching(container, /^(Next|House rolls|Result)$/) !== null, 'B banked: the round is settled');
          banked = true;
        }
        continue;
      }
      const roll = buttonNamed(container, 'Roll');
      if (roll && !roll.disabled) { pressKey(browser, ' '); await settle(browser, container); continue; }
      const next = buttonMatching(container, /^(Next|House rolls|Result)$/);
      if (next) {
        const lines = feedLines(container);
        pressKey(browser, 'r');
        await settle(browser, container);
        assert.deepEqual(feedLines(container), lines, 'R outside a decision changed nothing');
        assert.ok(buttonMatching(container, /^(Next|House rolls|Result)$/) !== null, 'R outside a decision left the settle up');
        pressKey(browser, ' ');
        await settle(browser, container);
        continue;
      }
      await awaitTurn(browser, container, `key step ${step}`);
    }
    assert.ok(pressed && banked, 'the keys pressed and banked');

    // Escape pauses, Escape resumes.
    pressKey(browser, 'Escape');
    await settle(browser, container, () => dialogNamed(document, 'Paused') !== null);
    assert.ok(dialogNamed(document, 'Paused') !== null, 'Escape pauses');
    pressKey(browser, 'Escape');
    await settle(browser, container, () => dialogNamed(document, 'Paused') === null);
    assert.equal(dialogNamed(document, 'Paused') === null, true, 'Escape resumes');

    const over = await playMatch(browser, container, { keys: true, decisions: ['bank'] });
    assert.match(over, /^(You win|House wins)$/, 'the match played out by keys');
  } finally {
    await page.unmount();
  }
});

test('a phone: a whole match, the bar\'s button opening the pause menu and Resume closing it', async () => {
  const { browser, Root } = await ready();
  const { document } = browser.window;
  const page = await mountApp(browser, Root, '/play/table', PHONE);
  try {
    const { container } = page;
    await newGame(browser, container);
    assert.equal(feedLines(container), null, 'the phone has no sidebar beside the stage');
    assert.ok(container.querySelector('button[aria-label="Pause"]') !== null, 'the bar carries the pause button during a match');

    const over = await playMatch(browser, container, {
      decisions: ['bank', 'press'],
      atFirstSettle: async () => {
        click(container.querySelector<HTMLButtonElement>('button[aria-label="Pause"]')!);
        await settle(browser, container, () => dialogNamed(document, 'Paused') !== null);
        const menu = dialogNamed(document, 'Paused');
        assert.ok(menu !== null, 'the bar\'s button opens the menu as Paused');
        assert.ok(rollLines(feedLines(menu!)).length >= 1, 'the menu carries the feed with the rolls so far');
        assertWhole(menu as HTMLElement, 'the phone menu');
        click(buttonNamed(menu!, 'Resume')!);
        await settle(browser, container, () => dialogNamed(document, 'Paused') === null);
        assert.equal(dialogNamed(document, 'Paused') === null, true, 'Resume closes the menu');
      },
    });
    assert.match(over, /^(You win|House wins)$/, 'the phone match reached the count');
    assert.ok(container.querySelector('button[aria-label="Menu"]') !== null, 'the bar reads Menu once the match is over');
  } finally {
    await page.unmount();
  }
});

test('Sound on with Web Audio missing: Roll and Bank play through without a throw', async () => {
  const { browser, Root } = await ready();
  const { window } = browser;
  const Silent = window.AudioContext;
  const page = await mountApp(browser, Root, '/play/table', DESKTOP, (w) => {
    w.localStorage.setItem('ndg-sound-enabled', 'true');
    delete (w as { AudioContext?: unknown }).AudioContext;
  });
  try {
    assert.equal(typeof window.AudioContext, 'undefined', 'the page has no AudioContext');
    await newGame(browser, page.container);
    const over = await playMatch(browser, page.container, { decisions: ['press', 'bank'] });
    assert.match(over, /^(You win|House wins)$/);
    // The sounds' timers run past the last press; give them their window.
    await sleep(400);
    assert.equal(browser.failures.length, 0, `a sound threw:\n\n${browser.failures.join('\n\n')}`);
  } finally {
    await page.unmount();
    Object.assign(window, { AudioContext: Silent });
  }
});

test('Sound on with the silent AudioContext: the synth plays a whole match', async () => {
  const { browser, Root } = await ready();
  const page = await mountApp(browser, Root, '/play/table', DESKTOP, (w) => {
    w.localStorage.setItem('ndg-sound-enabled', 'true');
  });
  try {
    assert.equal(typeof browser.window.AudioContext, 'function', 'the harness supplies an AudioContext');
    await newGame(browser, page.container);
    const over = await playMatch(browser, page.container, { decisions: ['press', 'press', 'bank'] });
    assert.match(over, /^(You win|House wins)$/);
    await sleep(1200);
    assert.equal(browser.failures.length, 0, `a sound threw:\n\n${browser.failures.join('\n\n')}`);
  } finally {
    await page.unmount();
  }
});

/**
 * The iPhone app's taps (utils/haptics.ts, apps/game-ios). The app's shell
 * puts a bridge on the window; here the test holds one and reads what crosses
 * it. A browser has no bridge, which is every other session in this file.
 */
type Tap = [plugin: string, method: string, options: unknown];
const THROW_TAP: Tap = ['Haptics', 'impact', { style: 'MEDIUM' }];
const BUST_TAP: Tap = ['Haptics', 'notification', { type: 'ERROR' }];

function holdBridge(): { taps: Tap[]; release: () => void } {
  const taps: Tap[] = [];
  const host = globalThis as { Capacitor?: unknown };
  host.Capacitor = { nativePromise: (...tap: Tap) => { taps.push(tap); return Promise.resolve(); } };
  return { taps, release: () => { delete host.Capacitor; } };
}

test('in the iPhone app a throw of the player\'s knocks and a bust of theirs buzzes, and the house\'s do neither', async () => {
  const { browser, Root } = await ready();
  const bridge = holdBridge();
  // Animations on: the taps sit behind that switch. The house then waits for its dice, so three rounds are enough.
  const page = await mountApp(browser, Root, '/play/table', DESKTOP, (w) => w.localStorage.setItem('ndg-animations-enabled', 'true'));
  try {
    await newGame(browser, page.container);
    let throws = 0;
    let rounds = 0;
    let pressed = false;
    for (let step = 0; step < STEP_LIMIT && rounds < 3; step++) {
      await awaitTurn(browser, page.container, `step ${step}`);
      if (overHeadline(page.container)) break;
      const offer = buttonNamed(browser.window.document.body, 'No thanks');
      if (offer) { click(offer); continue; }
      const roll = buttonNamed(page.container, 'Roll');
      if (roll && !roll.disabled) { click(roll); throws++; continue; }
      const bank = buttonMatching(page.container, /^Bank \d+$/);
      const press = buttonNamed(page.container, 'Press');
      if (bank && press && !bank.disabled) {
        // One press, so a pressed throw is counted too.
        if (!pressed) { pressed = true; click(press); throws++; } else click(bank);
        continue;
      }
      const next = buttonMatching(page.container, /^(Next|House rolls|Result|Pass to .+)$/);
      assert.ok(next !== null, `step ${step}: something to do, but none of the stage's buttons (${stageReport(page.container)})`);
      click(next!);
      rounds++;
    }
    assert.ok(throws >= 3, `the player threw ${throws} times`);
    const busts = (feedLines(page.container) ?? []).filter((line) => /^You bust/.test(line)).length;
    assert.deepEqual(bridge.taps.filter((tap) => tap[1] === 'impact'), Array.from({ length: throws }, () => THROW_TAP), 'one knock for each throw of the player\'s, and none for the house\'s');
    assert.deepEqual(bridge.taps.filter((tap) => tap[1] !== 'impact'), Array.from({ length: busts }, () => BUST_TAP), 'one buzz for each bust of the player\'s');
  } finally {
    await page.unmount();
    bridge.release();
  }
});

test('with Animations off the iPhone app\'s taps stay off for a whole match', async () => {
  const { browser, Root } = await ready();
  const bridge = holdBridge();
  const page = await mountApp(browser, Root, '/play/table', DESKTOP);
  try {
    await newGame(browser, page.container);
    const over = await playMatch(browser, page.container, { decisions: ['press', 'bank'] });
    assert.match(over, /^(You win|House wins)$/);
    assert.deepEqual(bridge.taps, []);
  } finally {
    await page.unmount();
    bridge.release();
  }
});

// ---------------------------------------------------------------------------
// The cabinet at /play on every build (cloud task 76, December 5, 2026).
// ---------------------------------------------------------------------------

/** The purse as the tab's storage holds it (data/player/wallet.ts). */
const storedBills = (browser: Browser) => Number((JSON.parse(browser.window.sessionStorage.getItem('ndg_session_purse') ?? '{}') as { bills?: number }).bills ?? 0);
const walletShown = (container: HTMLElement) => Number((container.textContent ?? '').match(/Wallet (\d+)/)?.[1] ?? 0);
/** A seat's total on the count's card: the number under its name (MatchOverCard.tsx). */
function countScore(container: HTMLElement, name: string): number | null {
  const label = [...container.querySelectorAll('[role="status"] div')].find((d) => d.childElementCount === 0 && trimmed(d) === name);
  const score = label?.nextElementSibling;
  return score ? Number(trimmed(score)) : null;
}
/** Matches a session may play before one is won, by a player who presses a low score as the house does. */
const MATCH_LIMIT = 12;
const likeTheHouse = (score: number): Decision => (score <= 3 ? 'press' : 'bank');

for (const build of Object.keys(BUILDS) as BuildName[]) {
  for (const viewport of [DESKTOP, PHONE]) {
    test(`the ${build} build at ${viewport.name}: /play/table is the table, a match reaches its count, the count pays once, and Done lands on the lead with the payout in the purse`, async () => {
      const { browser, Root } = await ready(build);
      const page = await mountApp(browser, Root, '/play/table', viewport);
      try {
        const { container } = page;
        const text = () => container.textContent ?? '';
        assert.equal(browser.window.location.pathname, '/play/table');
        assert.match(text(), /Dice game/, 'the start screen is the dice table\'s');
        assert.doesNotMatch(text(), /battle|Soon|Clausen|Stitch-Up Girl/i, 'the start screen offers the battle or draws the arcade floor');
        let purse = walletShown(container);
        await newGame(browser, container);
        let paid = 0;
        for (let match = 0; match < MATCH_LIMIT && !paid; match++) {
          const over = await playMatch(browser, container, { decide: likeTheHouse });
          assert.match(over, /^(You win|House wins)$/, 'the count names a winner');
          assert.doesNotMatch(text(), /Battle with/, 'the count offers the battle');
          const deposit = Number(text().match(/Wallet \d+, (\d+) from this match/)?.[1] ?? 0);
          if (over === 'You win') {
            assert.equal(deposit, countScore(container, 'You'), 'a won count pays the winner\'s stack');
            assert.equal(walletShown(container), purse + deposit, 'the count paid something other than the stack');
            paid = deposit;
          } else {
            assert.equal(deposit, 0, 'a lost count paid in');
            assert.equal(walletShown(container), purse, 'a lost count moved the purse');
          }
          purse = walletShown(container);
          // The purse module writes the tab's storage only when the purse changes, and a paying count changes it.
          if (paid) assert.equal(storedBills(browser), purse, 'the tab\'s purse is not what the count shows');
          if (paid) break;
          // On through the ad, which prints no coupon and hands none on.
          click(buttonNamed(container, 'Play again')!);
          await settle(browser, container, () => buttonNamed(container, 'Continue') !== null);
          assert.doesNotMatch(text(), /coupon| off (a|an|the) /i, 'the table\'s ad prints a coupon');
          click(buttonNamed(container, 'Continue')!);
          await settle(browser, container, () => buttonNamed(container, 'Roll') !== null);
          assert.equal((JSON.parse(browser.window.sessionStorage.getItem('ndg_session_purse') ?? '{}') as { coupon?: unknown }).coupon ?? null, null, 'the ad handed the purse a coupon');
        }
        assert.ok(paid > 0, `no match was won in ${MATCH_LIMIT}`);
        // Once: the count left standing, then left for the lead at /play, pays nothing more.
        await settle(browser, container);
        assert.equal(walletShown(container), purse, 'the count paid again while it stood');
        assert.equal(buttonNamed(container, 'Game menu'), null, 'the count still offers the table\'s start screen where it offers Done');
        click(buttonNamed(container, 'Done')!);
        await settle(browser, container, () => buttonNamed(container, 'Head out') !== null);
        assert.equal(browser.window.location.pathname, '/play', 'Done on the count did not land on /play');
        assert.equal(storedBills(browser), purse, 'leaving the count moved the purse');
        // The shop shows the purse the count left.
        click(buttonNamed(container, 'Shop')!);
        await settle(browser, container, () => buttonNamed(container, 'Done') !== null);
        assert.equal(walletShown(container), purse, 'the shop shows a purse the count did not leave');
      } finally {
        await page.unmount();
      }
    });
  }

  test(`the ${build} build: the battle's old addresses land on /play with one replace, and the table's own stays put with its way back`, async () => {
    const { browser, Root } = await ready(build);
    // The tab's history is the file's own by now (the shop above took an entry), so an entry added is read against the count before.
    for (const address of ['/play/battle', '/battle']) {
      const before = browser.window.history.length;
      const page = await mountApp(browser, Root, address, DESKTOP);
      try {
        assert.equal(browser.window.location.pathname, '/play', `${address} did not land on /play`);
        assert.equal(browser.window.history.length, before, `${address} added a history entry on its way to /play`);
        assert.ok(buttonNamed(page.container, 'Head out') !== null, `${address} does not open on the lead standing ready`);
      } finally {
        await page.unmount();
      }
    }
    // A straight visit to the table: its start screen, and one plain way back that replaces the entry.
    for (const viewport of [DESKTOP, PHONE]) {
      const before = browser.window.history.length;
      const page = await mountApp(browser, Root, '/play/table', viewport);
      try {
        assert.equal(browser.window.location.pathname, '/play/table');
        assert.ok(buttonNamed(page.container, 'New game') !== null, 'the table\'s address does not open its start screen');
        const back = buttonNamed(page.container, 'Back to the K-Crew');
        assert.ok(back !== null, `the table's start screen has no way back to ready at ${viewport.name}`);
        click(back!);
        await settle(browser, page.container, () => buttonNamed(page.container, 'Head out') !== null);
        assert.equal(browser.window.location.pathname, '/play', 'the way back did not land on /play');
        assert.equal(browser.window.history.length, before, 'the way back from a straight visit added a history entry');
      } finally {
        await page.unmount();
      }
    }
  });
}
