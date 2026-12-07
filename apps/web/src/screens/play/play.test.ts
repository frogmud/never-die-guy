/**
 * The brawler in the cabinet (cloud task 80, December 5, 2026): /play as a new
 * player meets it, the release build mounted under jsdom the way
 * full-match.test.ts mounts it (test/build-app.ts under its own cache name,
 * test/dom.ts). The game is the real one, built from apps/game-brawler/src/ by
 * the site's own plugin, and it draws on the brawler's stand-in canvas
 * (apps/game-brawler/headless.mjs, which test/dom.ts puts behind every canvas
 * element).
 *
 * What is held here, a line of the task to a test:
 * - /play opens on the lead standing ready, with no attract screen and no
 *   second Start. Head out has the focus and one confirm starts the fight.
 * - Each of the three leads can be chosen, and Roll dice and Shop both come
 *   back to the lead chosen, with the focus on the action that was opened.
 * - The browser's Back closes the shop, the phone's menu and the pause before
 *   it leaves Play.
 * - The pause is the cabinet's: its focus is trapped, Resume returns to the
 *   fight, a hidden tab opens it, Leave game returns to the same lead.
 * - On a phone the bar's button reads Pause where it read Menu, and the pad
 *   and the four buttons are the shell's.
 * - The panel carries the controls and the game's settings, and the site's
 *   Sound effects, Animations and Reduced motion reach the game.
 * - A controller chooses a lead, heads out, pauses and resumes.
 * - A run played by the game's own stand-in reaches the Stairs door, and the
 *   receipt shows the game's figures. Play again returns to the same lead.
 * - The receipt pays the run's bills into the tab's purse once (cloud task
 *   86): a receipt told a second time and Play again pay nothing more, a
 *   second run is paid beside the first, and its receipt carries the tab's
 *   best for the lead. A run that is left pays nothing.
 * - Nothing new is kept past the tab: a refresh keeps the purse, and a new tab
 *   starts at nothing, with the gore on (as the page comes since December 6,
 *   2026) and the game's record unwritten.
 *
 * The game is one for the page's life (the lead chosen lives in it), and the
 * built app is imported once for the file, so each session says which lead it
 * starts from. A browser's refresh starts from Never Die Guy. The built app is
 * one module, so importing it again under another address is a page loaded
 * again: `freshPage` is how the last test refreshes the tab and opens a new
 * one.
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
import type { BrawlerGame } from 'virtual:ndg-brawler';
import { buildApp } from '../../test/build-app.ts';
import { audit } from '../../test/a11y.ts';
import { DESKTOP, PHONE, installBrowser, stackOf, type Browser, type Viewport } from '../../test/dom.ts';
import { SCREEN } from './fit.ts';

/** App.tsx's Suspense fallbacks, by their text. */
const ROUTE_LOADERS = ['Loading', 'Opening Volume 1'];
const QUIET_MS = 100;
const LIMIT_MS = 10000;

/** The three leads, in the order ready offers them, by the game's names and the ones it draws. */
const LEADS = [['ndg', 'Never Die Guy'], ['sug', 'Stitch-Up Girl'], ['keith', 'Keith Man and Mr. Kevin']] as const;
/** The game's one record of its four settings (apps/game-brawler/src/65-keep.js). */
const GAME_RECORD = 'k-crew-through-jc.settings';
const PURSE = 'ndg_session_purse';
/** The tab's best clear for each lead (data/player/bests.ts). */
const BESTS = 'ndg_session_bests';

let browser: Browser | null = null;
let built: Promise<ComponentType> | null = null;
let builtUrl = '';
const consoleError = console.error;

/** The release build, then the browser, then the import: the order the route test keeps. */
async function ready() {
  if (!built) {
    built = (async () => {
      process.env.VITE_VACATION = '0';
      process.env.NDG_WIKI_CHANNEL = 'release';
      process.env.VITE_WORKSHOP_ART = '0';
      const url = builtUrl = await buildApp('play-cabinet');
      process.env.NODE_ENV = 'production';
      browser = installBrowser();
      console.error = () => {};
      return ((await import(url)) as { Root: ComponentType }).Root;
    })();
  }
  const Root = await built;
  return { browser: browser!, Root };
}

/** The app as a page loaded again: its modules run afresh, so nothing a page holds in memory (the purse it read, the game it booted) comes with it. */
async function freshPage(name: string): Promise<ComponentType> {
  await ready();
  return ((await import(`${builtUrl}?page=${name}`)) as { Root: ComponentType }).Root;
}

after(() => {
  console.error = consoleError;
  browser?.close();
});

/** Waits until the page has not changed for a moment, or `until` holds on a look that found the page as the look before left it. */
async function settle(browser: Browser, container: HTMLElement, until: () => boolean = () => false) {
  const { window, failures } = browser;
  const loaderShowing = () => [...container.querySelectorAll('*')].some((el) => el.childElementCount === 0 && ROUTE_LOADERS.includes(el.textContent?.trim() ?? ''));
  const mainEmpty = () => { const main = container.querySelector('#main'); return main !== null && (main.textContent ?? '').trim() === '' && main.querySelector('img, svg, canvas, video') === null; };
  const deadline = performance.now() + LIMIT_MS;
  let seen = '';
  let quietSince = performance.now();
  while (performance.now() < deadline && failures.length === 0) {
    await sleep(20);
    const now = window.location.href + container.innerHTML + window.document.body.lastElementChild?.outerHTML + (window.document.activeElement?.textContent ?? '');
    if (now !== seen || loaderShowing() || mainEmpty()) { seen = now; quietSince = performance.now(); continue; }
    if (until() || performance.now() - quietSince >= QUIET_MS) break;
  }
  assert.equal(failures.length, 0, `threw:\n\n${failures.join('\n\n')}`);
}

/** Waits for `holds`, up to the limit, whatever the page does meanwhile. Returns whether it held. */
async function waitFor(browser: Browser, holds: () => boolean, limit = LIMIT_MS): Promise<boolean> {
  const { failures } = browser;
  const deadline = performance.now() + limit;
  while (!holds() && performance.now() < deadline && failures.length === 0) await sleep(10);
  assert.equal(failures.length, 0, `threw:\n\n${failures.join('\n\n')}`);
  return holds();
}

interface Mounted { container: HTMLElement; unmount(): Promise<void> }

/** Mounts the app at `address`; `prepare` runs on the fresh page before React does (storage, the window). */
async function mountApp(browser: Browser, Root: ComponentType, address: string, viewport: Viewport, prepare: (window: Window & typeof globalThis) => void = () => {}): Promise<Mounted> {
  const { window, failures } = browser;
  const { createElement } = await import('react');
  const { createRoot } = await import('react-dom/client');
  browser.reset(address, viewport);
  prepare(window as unknown as Window & typeof globalThis);
  const container = window.document.createElement('div');
  container.id = 'root';
  window.document.body.appendChild(container);
  const root = createRoot(container, {
    onCaughtError: (error, info) => failures.push(`error boundary: ${stackOf(error)}${info.componentStack ?? ''}`),
    onUncaughtError: (error, info) => failures.push(`uncaught: ${stackOf(error)}${info.componentStack ?? ''}`),
  });
  root.render(createElement(Root));
  await settle(browser, container, () => buttonNamed(container, 'Head out') !== null || buttonNamed(container, 'New game') !== null);
  return {
    container,
    async unmount() { root.unmount(); container.remove(); await sleep(0); },
  };
}

// ---------------------------------------------------------------------------
// Reading the page. Everything returns text, numbers or booleans, or an element to press.
// ---------------------------------------------------------------------------

const trimmed = (el: Element | null | undefined) => el?.textContent?.trim() ?? '';
/** A button by its text or its label. */
const buttonNamed = (scope: ParentNode, name: string) => [...scope.querySelectorAll('button')].find((b) => trimmed(b) === name || b.getAttribute('aria-label') === name) ?? null;
const dialogNamed = (document: Document, name: string) =>
  [...document.querySelectorAll('[role="dialog"]')].find((d) => {
    const id = d.getAttribute('aria-labelledby');
    return id !== null && trimmed(document.getElementById(id)) === name;
  }) ?? null;
/** The focused control, by its text or its label. */
const focused = (document: Document) => { const el = document.activeElement; return el && el !== document.body ? el.getAttribute('aria-label') || trimmed(el) || el.tagName : ''; };
/** The game, as the cabinet leaves it on the window for a test and the pictures. */
const gameOf = (browser: Browser) => (browser.window as unknown as { __kc?: { game: BrawlerGame } }).__kc?.game ?? null;
const auditLines = (browser: Browser, where: string) => audit(browser.window.document, where).map((v) => `${v.rule}: ${v.detail}`);

function click(el: Element | null, what = 'a control') {
  assert.ok(el !== null, `${what} is not on the page`);
  (el as HTMLElement).click();
}

/** A key from the focused element, as a browser sends it: up to the window, where the game and the cabinet listen. */
function pressKey(browser: Browser, code: string, key = code) {
  const { window } = browser;
  const target = (window.document.activeElement ?? window.document.body) as HTMLElement;
  const down = new window.KeyboardEvent('keydown', { key, code, bubbles: true, cancelable: true });
  target.dispatchEvent(down);
  // A browser turns Enter or Space on a focused button into its click.
  if (!down.defaultPrevented && (code === 'Enter' || code === 'Space') && target instanceof window.HTMLButtonElement) target.click();
  ((window.document.activeElement ?? window.document.body) as HTMLElement).dispatchEvent(new window.KeyboardEvent('keyup', { key, code, bubbles: true, cancelable: true }));
}

/** Ready, with `lead` standing there: the game is asked, since it outlives a mount in this file. */
async function standAt(browser: Browser, container: HTMLElement, lead: (typeof LEADS)[number][0] = 'ndg') {
  assert.ok(await waitFor(browser, () => gameOf(browser)?.state() === 'ready'), 'the game is not at ready');
  const game = gameOf(browser)!;
  // The game as the page comes, whatever an earlier session in this file set.
  game.set({ speed: 0, buttons: 0, gore: true });
  assert.ok(game.choose(lead), `${lead} cannot be chosen`);
  await settle(browser, container, () => trimmed(container.querySelector('#play-lead')).startsWith(LEADS.find(([id]) => id === lead)![1]));
  return game;
}

/** The stage's opening card: 110 of the game's steps, during which Start skips the card and pauses nothing. */
const INTRO_MS = 2200;

/** One confirm on the focused Head out, the wait for the street, and for the stage's opening card to pass. */
async function headOut(browser: Browser, container: HTMLElement, intro = INTRO_MS) {
  const { document } = browser.window;
  assert.equal(focused(document), 'Head out', 'Head out does not have the focus');
  pressKey(browser, 'Enter');
  assert.ok(await waitFor(browser, () => gameOf(browser)?.state() === 'street'), `one confirm did not start the fight: the game is at ${gameOf(browser)?.state()}`);
  await settle(browser, container, () => buttonNamed(container, 'Head out') === null);
  await sleep(intro);
}

// ---------------------------------------------------------------------------
// The sessions.
// ---------------------------------------------------------------------------

test('/play opens on the lead standing ready, one confirm starts the fight, and the pause is the cabinet\'s', async () => {
  const { browser, Root } = await ready();
  const { document } = browser.window;
  // An empty wallet: nothing in the tab's purse. The site's sound is on, so the game's own sound key would show.
  const page = await mountApp(browser, Root, '/play', DESKTOP, (w) => w.localStorage.setItem('ndg-sound-enabled', 'true'));
  try {
    const { container } = page;
    const game = await standAt(browser, container);
    const text = () => container.textContent ?? '';

    // Ready: the game's own, through its seam. No attract screen, no floor, no second Start.
    assert.equal(browser.window.location.pathname, '/play');
    assert.equal(document.title, 'K-Crew through JC');
    assert.deepEqual([...container.querySelectorAll('h1')].map(trimmed), ['K-Crew through JC']);
    assert.equal(buttonNamed(container, 'New game'), null, 'the dice table\'s start screen is on /play');
    assert.doesNotMatch(text(), /Dice game|Press start|New game/i, 'ready stands behind an attract screen');
    assert.deepEqual([...container.querySelectorAll('main button')].map((b) => trimmed(b) || b.getAttribute('aria-label')).filter((name) => /start|play|begin/i.test(name ?? '')), [], 'ready has a second Start');
    assert.equal([...container.querySelectorAll('button')].filter((b) => trimmed(b) === 'Head out').length, 1);
    assert.equal(focused(document), 'Head out', 'Head out does not have the focus on arrival');
    assert.ok(buttonNamed(container, 'Roll dice') !== null && buttonNamed(container, 'Shop') !== null, 'ready lost one of its two quiet actions');
    assert.equal(game.lead(), 'ndg');
    assert.match(trimmed(container.querySelector('#play-lead')), /^Never Die Guy\./, 'the lead is not named for a screen reader');
    // The screen is the game's own 256 by 224, on a canvas that says what it is.
    const screen = container.querySelector('canvas')!;
    assert.deepEqual([screen.width, screen.height], [SCREEN.width, SCREEN.height]);
    assert.equal(screen.getAttribute('role'), 'img');
    assert.match(screen.getAttribute('aria-label') ?? '', /K-Crew through JC/);
    assert.deepEqual(auditLines(browser, '/play at ready'), []);
    // Escape starts nothing at ready (the game reads it as Start), and the sound key is the site's switch's.
    pressKey(browser, 'Escape');
    pressKey(browser, 'KeyM', 'm');
    await sleep(120);
    assert.equal(game.state(), 'ready', 'Escape headed out');
    assert.ok(await waitFor(browser, () => game.settings().sound === true, 1000), 'the game\'s own sound key muted it');
    // An overlay over ready keeps its Escape: the search's popover or the phone's drawer closes with it,
    // taking the key on its way up as MUI's do, and the game still starts nothing (December 5, 2026 review).
    {
      const overlay = document.body.appendChild(document.createElement('div'));
      overlay.className = 'MuiModal-root';
      overlay.innerHTML = '<button type="button">Close</button>';
      let closed = 0;
      overlay.addEventListener('keydown', (event) => { if ((event as KeyboardEvent).key === 'Escape') { closed += 1; event.stopPropagation(); } });
      overlay.querySelector('button')!.focus();
      pressKey(browser, 'Escape');
      overlay.remove();
      buttonNamed(container, 'Head out')!.focus();
      await sleep(120);
      assert.equal(closed, 1, 'an open overlay at ready never saw its Escape');
      assert.equal(game.state(), 'ready', 'an overlay\'s Escape headed out');
    }

    // One confirm.
    await headOut(browser, container);
    assert.equal(game.lead(), 'ndg');
    assert.equal(buttonNamed(container, 'Roll dice'), null, 'ready\'s actions stand over the fight');
    assert.ok(buttonNamed(container, 'Pause') !== null, 'the panel has no pause for a pointer during a fight');
    assert.equal(container.querySelector('[role="group"][aria-label="Move"]'), null, 'a desk with a keyboard draws the thumbs\' pad');
    assert.deepEqual(auditLines(browser, '/play on the street'), []);

    // Escape pauses: the cabinet's dialog, Resume focused, the page behind it put away.
    const marked = () => (browser.window.history.state as { playDetour?: boolean } | null)?.playDetour === true;
    assert.equal(marked(), false);
    pressKey(browser, 'Escape');
    await settle(browser, container, () => dialogNamed(document, 'Paused') !== null);
    assert.ok(dialogNamed(document, 'Paused') !== null, 'Escape did not open the pause');
    assert.equal(game.state(), 'pause');
    assert.equal(focused(document), 'Resume', 'Resume does not have the focus');
    assert.match(trimmed(dialogNamed(document, 'Paused')), /This ends the current run\./);
    assert.equal(container.getAttribute('aria-hidden'), 'true', 'the page behind the pause is still reachable');
    assert.equal(marked(), true, 'the pause took no history entry');
    // The game takes no key under the cabinet's pause.
    pressKey(browser, 'KeyZ', 'z');
    await sleep(60);
    assert.equal(game.state(), 'pause');
    // Resume returns to the fight.
    pressKey(browser, 'Enter');
    await settle(browser, container, () => dialogNamed(document, 'Paused') === null);
    assert.equal(dialogNamed(document, 'Paused') === null, true, 'Resume left the pause open');
    assert.ok(await waitFor(browser, () => game.state() === 'street'), 'Resume did not return to the fight');
    assert.equal(marked(), false, 'Resume left the pause\'s history entry showing');
    await sleep(120);
    assert.equal(game.state(), 'street', 'the confirm that closed the pause paused the fight again');

    // The browser's Back closes the pause before it leaves Play.
    click(buttonNamed(container, 'Pause'), 'the panel\'s Pause');
    await settle(browser, container, () => dialogNamed(document, 'Paused') !== null);
    assert.equal(game.state(), 'pause');
    browser.window.history.back();
    await settle(browser, container, () => dialogNamed(document, 'Paused') === null);
    assert.equal(dialogNamed(document, 'Paused') === null, true, 'Back left the pause open');
    assert.equal(browser.window.location.pathname, '/play', 'Back left Play with the pause open');
    assert.equal(game.state(), 'street');

    // A hidden tab pauses the fight.
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new browser.window.Event('visibilitychange'));
    await settle(browser, container, () => dialogNamed(document, 'Paused') !== null);
    Reflect.deleteProperty(document, 'hidden');
    assert.ok(dialogNamed(document, 'Paused') !== null, 'a hidden tab did not pause the fight');
    assert.equal(game.state(), 'pause');

    // Leave game: ready again, the same lead, Head out focused.
    click(buttonNamed(document.body, 'Leave game'), 'Leave game');
    await settle(browser, container, () => buttonNamed(container, 'Head out') !== null && dialogNamed(document, 'Paused') === null);
    assert.equal(game.state(), 'ready');
    assert.equal(game.lead(), 'ndg');
    assert.equal(focused(document), 'Head out');
    assert.equal(browser.window.location.pathname, '/play');
  } finally {
    await page.unmount();
  }
});

for (const [index, [lead, name]] of LEADS.entries()) {
  test(`${name}: chosen at ready, and Shop, Roll dice and the browser's Back each come back to them`, async () => {
    const { browser, Root } = await ready();
    const { document } = browser.window;
    const page = await mountApp(browser, Root, '/play', DESKTOP);
    try {
      const { container } = page;
      const game = await standAt(browser, container);
      const still = (after: string) => {
        assert.equal(browser.window.location.pathname, '/play', `${after}: not at /play`);
        assert.equal(game.state(), 'ready', `${after}: not at ready`);
        assert.equal(gameOf(browser)?.lead(), lead, `${after}: the lead moved`);
        assert.match(trimmed(container.querySelector('#play-lead')), new RegExp(`^${name}\\.`), `${after}: ready names another lead`);
      };

      // The lead, by the arrows the game draws.
      for (let step = 1; step <= index; step++) {
        click(buttonNamed(container, 'Next lead'), 'Next lead');
        assert.ok(await waitFor(browser, () => game.lead() === LEADS[step][0]), `Next lead did not choose ${LEADS[step][1]}`);
      }
      await settle(browser, container, () => trimmed(container.querySelector('#play-lead')).startsWith(name));
      still('chosen');
      if (index === 0) {
        // And round the other way.
        click(buttonNamed(container, 'Previous lead'), 'Previous lead');
        await settle(browser, container, () => game.lead() === 'keith');
        assert.equal(game.lead(), 'keith', 'Previous lead from the first does not come round to the last');
        click(buttonNamed(container, 'Next lead'), 'Next lead');
        await settle(browser, container, () => game.lead() === 'ndg');
        still('round and back');
      }

      // The shop: the purse's count and one line. Done comes back.
      const openShop = async () => {
        click(buttonNamed(container, 'Shop'), 'Shop');
        await settle(browser, container, () => container.querySelector('[role="region"][aria-labelledby="play-shop-title"]') !== null);
        const shop = container.querySelector('[role="region"][aria-labelledby="play-shop-title"]');
        assert.ok(shop !== null, 'Shop did not open the shop');
        assert.equal(focused(document), 'Done', 'the shop\'s Done does not have the focus');
        return shop!;
      };
      const shopGone = () => container.querySelector('[role="region"][aria-labelledby="play-shop-title"]') === null && buttonNamed(container, 'Head out') !== null;
      const marked = () => (browser.window.history.state as { playDetour?: boolean } | null)?.playDetour === true;
      let shop = await openShop();
      assert.equal(trimmed(shop.querySelector('h2')), 'Shop');
      // An empty purse here: the purse module reads the tab's storage once, so this file cannot fill it. The count a
      // won match leaves is read in the shop by full-match.test.ts, after Done on the table's count.
      assert.match(trimmed(shop), /Wallet\s*0/, 'the shop does not show the purse\'s count');
      assert.match(trimmed(shop), /The machine is not stocked yet\./);
      assert.deepEqual([...shop.querySelectorAll('button, a, input')].map(trimmed), ['Done'], 'the shop offers something besides Done');
      assert.equal(marked(), true, 'the shop took no history entry');
      assert.deepEqual(auditLines(browser, '/play in the shop'), []);
      click(buttonNamed(container, 'Done'), 'Done');
      await settle(browser, container, shopGone);
      still('Done in the shop');
      assert.equal(marked(), false, 'Done left the shop\'s history entry showing');
      assert.equal(focused(document), 'Shop', 'Done did not put the focus back on Shop');
      // Escape comes back.
      shop = await openShop();
      pressKey(browser, 'Escape');
      await settle(browser, container, shopGone);
      still('Escape in the shop');
      assert.equal(focused(document), 'Shop', 'Escape did not put the focus back on Shop');
      // The browser's Back comes back.
      shop = await openShop();
      browser.window.history.back();
      await settle(browser, container, shopGone);
      still('Back from the shop');
      assert.equal(focused(document), 'Shop', 'Back did not put the focus back on Shop');
      assert.equal(browser.window.sessionStorage.getItem(PURSE), null, 'the shop wrote to the purse');

      // The dice table, in the same stage. Its own way back comes back.
      const openTable = async () => {
        click(buttonNamed(container, 'Roll dice'), 'Roll dice');
        await settle(browser, container, () => buttonNamed(container, 'New game') !== null);
        assert.equal(browser.window.location.pathname, '/play/table', 'Roll dice did not open the table');
        assert.ok(buttonNamed(container, 'New game') !== null, 'the table did not open on its start screen');
        assert.equal(gameOf(browser), null, 'the brawler is still running under the table');
      };
      const tableGone = () => buttonNamed(container, 'Head out') !== null && gameOf(browser)?.state() === 'ready';
      await openTable();
      click(buttonNamed(container, 'Back to the K-Crew'), 'the table\'s way back');
      await settle(browser, container, tableGone);
      still('the table\'s way back');
      assert.equal(focused(document), 'Roll dice', 'the way back did not put the focus on Roll dice');
      // The browser's Back comes back.
      await openTable();
      browser.window.history.back();
      await settle(browser, container, tableGone);
      still('Back from the table');
      assert.equal(focused(document), 'Roll dice', 'Back did not put the focus on Roll dice');
      // Leaving a match unfinished comes back, with nothing paid.
      await openTable();
      click(buttonNamed(container, 'New game'), 'New game');
      await settle(browser, container, () => buttonNamed(container, 'Roll') !== null);
      pressKey(browser, 'Escape');
      await settle(browser, container, () => dialogNamed(document, 'Paused') !== null);
      click(buttonNamed(document.body, 'Leave game'), 'Leave game');
      await settle(browser, container, tableGone);
      still('Leave game at the table');
      assert.equal(focused(document), 'Roll dice', 'Leave game did not put the focus on Roll dice');
      assert.equal(browser.window.sessionStorage.getItem(PURSE), null, 'a match left unfinished paid into the purse');

      // And the lead who stood there all along heads out.
      const again = gameOf(browser)!;
      (buttonNamed(container, 'Head out') as HTMLElement).focus();
      await sleep(250);
      await headOut(browser, container, 0);
      assert.equal(again.lead(), lead, 'another lead headed out');
    } finally {
      await page.unmount();
    }
  });
}

test('a phone: the bar\'s button reads Pause where it read Menu, the pad and the buttons are the shell\'s, and Back closes the menu', async () => {
  const { browser, Root } = await ready();
  const { document } = browser.window;
  const page = await mountApp(browser, Root, '/play', PHONE);
  try {
    const { container } = page;
    const game = await standAt(browser, container);
    assert.equal(focused(document), 'Head out');
    assert.match(container.textContent ?? '', /Controls and options/);
    assert.match(container.textContent ?? '', /Nothing is saved past this tab/, 'an empty wallet is shown as a count');
    assert.ok(buttonNamed(container, 'Menu') !== null && buttonNamed(container, 'Pause') === null, 'the bar\'s button does not read Menu at ready');
    assert.deepEqual(auditLines(browser, '/play at ready on a phone'), []);

    // The menu at ready: the panel, behind the bar's button. Its close and the browser's Back both put the focus back on that button.
    for (const way of ['Close menu', 'Back'] as const) {
      click(buttonNamed(container, 'Menu'), 'the bar\'s Menu');
      await settle(browser, container, () => dialogNamed(document, 'Menu') !== null);
      const menu = dialogNamed(document, 'Menu');
      assert.ok(menu !== null, 'the bar\'s button did not open the menu');
      assert.deepEqual([...menu!.querySelectorAll('[role="tab"]')].map(trimmed), ['Controls', 'Options']);
      assert.equal(buttonNamed(menu!, 'Leave game'), null, 'the menu offers Leave game with no run to leave');
      if (way === 'Back') browser.window.history.back(); else click(buttonNamed(menu!, 'Close menu'), 'Close menu');
      await settle(browser, container, () => dialogNamed(document, 'Menu') === null);
      assert.equal(dialogNamed(document, 'Menu') === null, true, `${way} left the menu open`);
      assert.equal(browser.window.location.pathname, '/play');
      assert.equal(game.state(), 'ready', `${way} on the menu moved the game`);
      await waitFor(browser, () => focused(document) === 'Menu', 1000);
      assert.equal(focused(document), 'Menu', `${way} did not put the focus back on the bar's button`);
    }

    // The fight: the bar names the lead and its button pauses.
    (buttonNamed(container, 'Head out') as HTMLElement).focus();
    await headOut(browser, container);
    assert.ok(buttonNamed(container, 'Pause') !== null && buttonNamed(container, 'Menu') === null, 'the bar\'s button does not read Pause during a fight');
    assert.match(container.textContent ?? '', /Never Die Guy/, 'the bar does not name the lead');
    // The shell's pad and face buttons, each a control with a name.
    assert.ok(container.querySelector('[role="group"][aria-label="Move"]') !== null, 'the phone has no pad');
    for (const name of ['Hit', 'Jump', 'Special', 'Dash']) assert.ok(buttonNamed(container, name) !== null, `the phone has no ${name} button`);
    assert.deepEqual(auditLines(browser, '/play on the street on a phone'), []);

    // The bar's button pauses: the phone's menu, as Paused, with the panel and Resume.
    click(buttonNamed(container, 'Pause'), 'the bar\'s Pause');
    await settle(browser, container, () => dialogNamed(document, 'Paused') !== null);
    const paused = dialogNamed(document, 'Paused');
    assert.ok(paused !== null, 'the bar\'s button did not open the pause');
    assert.equal(game.state(), 'pause');
    assert.equal(focused(document), 'Resume');
    assert.match(trimmed(paused), /Leaving ends the current run\./);
    assert.deepEqual([...paused!.querySelectorAll('[role="tab"]')].map(trimmed), ['Controls', 'Options']);
    click([...paused!.querySelectorAll('button')].find((b) => trimmed(b) === 'Resume') ?? null, 'Resume');
    await settle(browser, container, () => dialogNamed(document, 'Paused') === null);
    assert.ok(await waitFor(browser, () => game.state() === 'street'), 'Resume did not return to the fight');
    // Back closes the pause too.
    click(buttonNamed(container, 'Pause'), 'the bar\'s Pause');
    await settle(browser, container, () => dialogNamed(document, 'Paused') !== null);
    browser.window.history.back();
    await settle(browser, container, () => dialogNamed(document, 'Paused') === null);
    assert.equal(browser.window.location.pathname, '/play');
    assert.ok(await waitFor(browser, () => game.state() === 'street'), 'Back from the pause did not return to the fight');
  } finally {
    await page.unmount();
  }
});

test('the panel: the controls of the layout chosen, the game\'s settings, and the site\'s sound and motion reaching the game', async () => {
  const { browser, Root } = await ready();
  const page = await mountApp(browser, Root, '/play', DESKTOP, (w) => w.localStorage.setItem('ndg-sound-enabled', 'true'));
  try {
    const { container } = page;
    const game = await standAt(browser, container);
    const tab = (name: string) => [...container.querySelectorAll('[role="tab"]')].find((t) => trimmed(t) === name) ?? null;
    const tablist = container.querySelector('[role="tablist"]');
    assert.equal(tablist?.getAttribute('aria-label'), 'Game panel');
    // Controls: the moves, the keys by their letters, the controller's buttons by where they sit.
    const rows = () => [...container.querySelectorAll('[role="tabpanel"] tbody tr')].map((row) => [...row.children].map(trimmed).join(' | '));
    assert.deepEqual(rows(), ['Move | Arrows or WASD | Pad or stick', 'Hit | Z | Left', 'Jump | X | Bottom', 'Special | C | Top or a shoulder', 'Dash | V | Right', 'Pause | Enter | Start']);
    // Health and the chambers stay on the game's own status bar.
    assert.doesNotMatch(trimmed(container.querySelector('[role="tabpanel"]')), /Health|Chambers|Lives/i);

    click(tab('Options'), 'the Options tab');
    await settle(browser, container, () => container.querySelector('input[aria-label="Gore"]') !== null);
    const input = (name: string) => container.querySelector<HTMLInputElement>(`input[aria-label="${name}"]`);
    for (const name of ['Sound effects', 'Animations', 'Gore']) assert.ok(input(name) !== null, `Options has no ${name} switch`);
    // The site's Sound effects switch answers for the game's sound.
    assert.ok(await waitFor(browser, () => game.settings().sound === true), 'the site\'s sound is on and the game\'s is not');
    click(input('Sound effects'), 'Sound effects');
    assert.ok(await waitFor(browser, () => game.settings().sound === false), 'Sound effects off did not reach the game');
    click(input('Sound effects'), 'Sound effects');
    assert.ok(await waitFor(browser, () => game.settings().sound === true), 'Sound effects on did not reach the game');
    // Animations off makes the game calm, as Reduced motion does.
    assert.ok(await waitFor(browser, () => game.calm() === false), 'the game is calm with the site\'s motion on');
    click(input('Animations'), 'Animations');
    assert.ok(await waitFor(browser, () => game.calm() === true), 'Animations off did not reach the game');
    click(input('Animations'), 'Animations');
    assert.ok(await waitFor(browser, () => game.calm() === false), 'Animations on did not reach the game');
    // The game's own three: the speed, the buttons, the gore.
    click(buttonNamed(container, 'Speed: Normal'), 'Speed');
    await settle(browser, container, () => buttonNamed(container, 'Speed: Turbo') !== null);
    assert.equal(game.settings().speed, 1);
    click(buttonNamed(container, 'Buttons: Type A'), 'Buttons');
    await settle(browser, container, () => buttonNamed(container, 'Buttons: Type A') === null);
    assert.equal(game.settings().buttons, 1);
    // The gore is on as the cabinet comes (the creator, December 6, 2026), and the switch shows it on under its own label.
    assert.equal(input('Gore')!.checked, true, 'the Gore switch does not show on');
    click(input('Gore'), 'Gore');
    assert.ok(await waitFor(browser, () => game.settings().gore === false), 'Gore off did not reach the game');
    await settle(browser, container, () => input('Gore')?.checked === false);
    assert.equal(input('Gore')!.checked, false, 'the Gore switch still shows on');
    // The Controls tab follows the layout chosen.
    click(tab('Controls'), 'the Controls tab');
    await settle(browser, container, () => rows().length === 6);
    assert.notDeepEqual(rows().slice(1, 5), ['Hit | Z | Left', 'Jump | X | Bottom', 'Special | C | Top or a shoulder', 'Dash | V | Right'], 'Controls still shows Type A');

    // Kept: the game's one record of its four settings, and nothing else new.
    const kept = JSON.parse(browser.window.localStorage.getItem(GAME_RECORD) ?? 'null') as Record<string, unknown> | null;
    assert.deepEqual(kept && Object.keys(kept).sort(), ['buttons', 'gore', 'sound', 'speed']);
    assert.deepEqual({ speed: kept!.speed, buttons: kept!.buttons, gore: kept!.gore }, { speed: 1, buttons: 1, gore: false });
    assert.deepEqual(strangers(browser), [], 'the cabinet keeps something new past the tab');
    assert.deepEqual(Object.keys(browser.window.sessionStorage).filter((key) => key !== PURSE && key !== BESTS), [], 'the cabinet keeps something new in the tab');
  } finally {
    gameOf(browser)?.set({ speed: 0, buttons: 0, gore: true });
    await page.unmount();
  }
});

test('the site\'s Reduced motion reaches the game through the seam', async () => {
  const { browser, Root } = await ready();
  const page = await mountApp(browser, Root, '/play', DESKTOP, (w) => w.localStorage.setItem('ndg_settings', JSON.stringify({ reducedMotion: true })));
  try {
    const game = await standAt(browser, page.container);
    assert.ok(await waitFor(browser, () => game.calm() === true), 'Reduced motion did not reach the game');
  } finally {
    await page.unmount();
  }
});

test('a controller: left and right choose the lead, A heads out, Start pauses, and A on Resume returns to the fight', async () => {
  const { browser, Root } = await ready();
  const { document } = browser.window;
  // A standard pad the test presses by hand.
  const buttons = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 }));
  const pad = { index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons };
  Object.defineProperty(browser.window.navigator, 'getGamepads', { configurable: true, value: () => [pad] });
  const PAD = { a: 0, b: 1, start: 9, left: 14, right: 15 };
  const hold = async (button: number, down: boolean, ms = 80) => { buttons[button].pressed = down; buttons[button].value = down ? 1 : 0; await sleep(ms); };
  const tap = async (button: number) => { await hold(button, true); await hold(button, false); };
  const page = await mountApp(browser, Root, '/play', DESKTOP);
  try {
    const { container } = page;
    const game = await standAt(browser, container);
    browser.window.dispatchEvent(new browser.window.Event('gamepadconnected'));
    await sleep(60);
    // At ready the controller is the shell's: left and right are the lead's.
    await tap(PAD.right);
    assert.ok(await waitFor(browser, () => game.lead() === 'sug'), 'right on the pad did not choose the next lead');
    await tap(PAD.left);
    assert.ok(await waitFor(browser, () => game.lead() === 'ndg'), 'left on the pad did not choose the lead before');
    // A presses the focused Head out.
    assert.equal(focused(document), 'Head out');
    await sleep(250);
    await hold(PAD.a, true);
    assert.ok(await waitFor(browser, () => game.state() === 'street'), 'A on the pad did not head out');
    await hold(PAD.a, false);
    await sleep(INTRO_MS);
    // On the street the controller is the game's: Start asks for the pause, and the cabinet's opens.
    await hold(PAD.start, true);
    await settle(browser, container, () => dialogNamed(document, 'Paused') !== null);
    assert.ok(dialogNamed(document, 'Paused') !== null, 'Start on the pad did not pause the fight');
    await hold(PAD.start, false);
    await sleep(120);
    assert.ok(dialogNamed(document, 'Paused') !== null, 'the Start that opened the pause closed it again');
    assert.equal(focused(document), 'Resume');
    // Under the pause the controller is the shell's again: A presses Resume, and held on it reaches nothing in the fight.
    await hold(PAD.a, true);
    await settle(browser, container, () => dialogNamed(document, 'Paused') === null);
    assert.equal(dialogNamed(document, 'Paused') === null, true, 'A on Resume left the pause open');
    await sleep(200);
    assert.equal(game.state(), 'street', 'the A that closed the pause did something to the fight\'s state');
    await hold(PAD.a, false);
    // Start again, and B closes it as Escape does.
    await hold(PAD.start, true);
    await settle(browser, container, () => dialogNamed(document, 'Paused') !== null);
    await hold(PAD.start, false);
    await tap(PAD.b);
    await settle(browser, container, () => dialogNamed(document, 'Paused') === null);
    assert.equal(dialogNamed(document, 'Paused') === null, true, 'B left the pause open');
    assert.ok(await waitFor(browser, () => game.state() === 'street'));
  } finally {
    await page.unmount();
    Object.defineProperty(browser.window.navigator, 'getGamepads', { configurable: true, value: () => [] });
  }
});

/** The frames as fast as the machine turns them, each one five of the game's steps on, for a run the game's own stand-in plays. The stand-in is taken off the buttons the moment a run ends, so the receipt stands. */
function fastFrames(browser: Browser) {
  const realFrame = browser.window.requestAnimationFrame;
  const realCancel = browser.window.cancelAnimationFrame;
  let clock = 0;
  let next = 0;
  const due = new Map<number, ReturnType<typeof setTimeout>>();
  return {
    install(w: Window & typeof globalThis) {
      w.requestAnimationFrame = ((fn: FrameRequestCallback) => {
        const id = ++next;
        due.set(id, setTimeout(() => {
          due.delete(id);
          clock += 80;
          fn(clock);
          const game = gameOf(browser);
          if (game?.state() === 'receipt') game.standIn(false);
        }, 0));
        return id;
      }) as typeof w.requestAnimationFrame;
      w.cancelAnimationFrame = ((id: number) => { clearTimeout(due.get(id)); due.delete(id); }) as typeof w.cancelAnimationFrame;
    },
    restore() {
      for (const timer of due.values()) clearTimeout(timer);
      browser.window.requestAnimationFrame = realFrame;
      browser.window.cancelAnimationFrame = realCancel;
    },
  };
}

/** The receipt card's figures, by their labels, and the lines under them. */
function receiptOf(container: HTMLElement) {
  const card = container.querySelector('[role="status"]');
  const lines = [...(card?.querySelectorAll('div') ?? [])].filter((d) => d.childElementCount === 0).map(trimmed);
  const settlement = (text: string) => text.startsWith('Session best') || text.startsWith('Wallet');
  // A figure is a box of two: its label over its value. The settlement's two lines are a box of two as well, and are read apart.
  const counters = Object.fromEntries([...(card?.querySelectorAll('div') ?? [])]
    .filter((d) => d.children.length === 2 && d.children[0].childElementCount === 0 && d.children[1].childElementCount === 0 && !settlement(trimmed(d.children[0])))
    .map((d) => [trimmed(d.children[0]), trimmed(d.children[1])]));
  return {
    head: trimmed(card?.querySelector('h2')),
    text: trimmed(card),
    counters,
    best: lines.find((line) => line.startsWith('Session best')) ?? null,
    wallet: lines.find((line) => line.startsWith('Wallet')) ?? null,
    settlement: lines.filter(settlement).length,
    buttons: [...(card?.querySelectorAll('button') ?? [])].map(trimmed),
  };
}

/** What is kept past the tab that is neither the site's own settings nor the game's one record of its four. */
const SITE = ['ndg-sound-enabled', 'ndg-animations-enabled', 'ndg_settings'];
const strangers = (browser: Browser) => Object.keys(browser.window.localStorage).filter((key) => key !== GAME_RECORD && !SITE.includes(key));

/** What the tab's storage holds of the purse, as bills. */
const pursed = (browser: Browser) => (JSON.parse(browser.window.sessionStorage.getItem(PURSE) ?? '{"bills":0}') as { bills: number }).bills;

/** What the run test leaves in the tab's storage, for the test after it to refresh the tab with. */
let leftInTab: { purse: string; bests: string; bills: number } | null = null;

test('a run to the Stairs door: the receipt shows the game\'s figures and pays the purse once, a second receipt carries the tab\'s best, and a run that is left pays nothing', async () => {
  const { browser, Root } = await ready();
  const { document } = browser.window;
  const frames = fastFrames(browser);
  const page = await mountApp(browser, Root, '/play', DESKTOP, frames.install);
  try {
    const { container } = page;
    const game = await standAt(browser, container, 'sug');
    assert.equal(browser.window.sessionStorage.getItem(PURSE), null, 'the tab has a purse before a run');
    const run = async () => {
      await headOut(browser, container);
      game.standIn(true);
      assert.ok(await waitFor(browser, () => game.state() === 'receipt', 120000), `the stand-in did not finish the skyway: the game is at ${game.state()}`);
      await settle(browser, container, () => buttonNamed(container, 'Play again') !== null);
      return game.receipt();
    };
    const bestOf = (line: { bills: number; continues: number; time: string }) => `Session best $${line.bills} · ${line.continues} ${line.continues === 1 ? 'continue' : 'continues'} · ${line.time}`;

    // The receipt, shown as the table's count is: a head, the figures, the settlement, the way on.
    const first = await run();
    assert.equal(first.cleared, true, 'the stand-in lost the skyway');
    assert.equal(first.stage, 0, 'the run went past the Stairs door');
    assert.equal(first.lead, 'sug');
    let card = receiptOf(container);
    assert.equal(card.head, 'Skyway clear');
    assert.match(card.text, /Stitch-Up Girl/);
    assert.deepEqual(card.counters, { Bills: `$${first.bills}`, Knockouts: String(first.knockouts), Time: first.time, Continues: String(first.continues) });
    assert.ok(first.knockouts > 0 && /^\d+:\d\d$/.test(first.time));
    assert.deepEqual(card.buttons, ['Play again']);
    assert.equal(focused(document), 'Play again', 'Play again does not have the focus');
    assert.equal(buttonNamed(container, 'Pause'), null, 'the receipt can be paused');
    assert.deepEqual(auditLines(browser, '/play at the receipt'), []);
    // The run's bills are in the tab's purse, and the first clear is the tab's best for the lead.
    assert.ok(first.bills > 0, 'the stand-in picked up nothing on the skyway, so this test proves no payment');
    assert.equal(pursed(browser), first.bills, 'the receipt did not pay the run\'s bills into the purse');
    assert.equal(card.wallet, `Wallet ${first.bills}, ${first.bills} from this run`);
    assert.equal(card.best, bestOf(first));

    // The game tells of the receipt again when a menu closes over it: nothing more is paid.
    game.pause();
    await sleep(60);
    game.resume();
    assert.ok(await waitFor(browser, () => game.state() === 'receipt'), 'the receipt did not come back from under a menu');
    await sleep(120);
    assert.equal(pursed(browser), first.bills, 'the receipt, told a second time, paid a second time');
    assert.equal(receiptOf(container).wallet, `Wallet ${first.bills}, ${first.bills} from this run`);

    // Play again: ready, the same lead, and nothing more paid.
    pressKey(browser, 'Enter');
    await settle(browser, container, () => buttonNamed(container, 'Head out') !== null);
    assert.equal(game.state(), 'ready');
    assert.equal(game.lead(), 'sug', 'Play again came back to another lead');
    assert.equal(focused(document), 'Head out');
    assert.equal(container.querySelector('[role="status"] h2'), null, 'the receipt still stands over ready');
    assert.equal(pursed(browser), first.bills, 'Play again paid into the purse');

    // A second run: paid beside the first, and its receipt carries the tab's best, by fewest continues, then most
    // bills, then the fastest. The stand-in's two runs differ by when it took the buttons, so the better is worked out here.
    await sleep(250);
    const second = await run();
    assert.equal(second.cleared, true, 'the stand-in lost its second run');
    const better = second.continues !== first.continues ? second.continues < first.continues
      : second.bills !== first.bills ? second.bills > first.bills
        : second.frames < first.frames;
    const best = better ? second : first;
    card = receiptOf(container);
    assert.deepEqual(card.counters, { Bills: `$${second.bills}`, Knockouts: String(second.knockouts), Time: second.time, Continues: String(second.continues) });
    assert.equal(pursed(browser), first.bills + second.bills, 'the second run was not paid beside the first');
    assert.equal(card.wallet, `Wallet ${first.bills + second.bills}, ${second.bills} from this run`);
    assert.equal(card.best, bestOf(best), 'the second receipt does not carry the tab\'s best');
    assert.deepEqual(JSON.parse(browser.window.sessionStorage.getItem(BESTS) ?? 'null'), { sug: { bills: best.bills, continues: best.continues, frames: best.frames, time: best.time } });
    assert.deepEqual(auditLines(browser, '/play at the second receipt'), []);

    // A run that is left pays nothing.
    pressKey(browser, 'Enter');
    await settle(browser, container, () => buttonNamed(container, 'Head out') !== null);
    await sleep(250);
    await headOut(browser, container);
    pressKey(browser, 'Escape');
    await settle(browser, container, () => dialogNamed(document, 'Paused') !== null);
    click(buttonNamed(document.body, 'Leave game'), 'Leave game');
    await settle(browser, container, () => buttonNamed(container, 'Head out') !== null && dialogNamed(document, 'Paused') === null);
    assert.equal(game.state(), 'ready');
    assert.equal(pursed(browser), first.bills + second.bills, 'a run that was left paid into the purse');

    // The shop counts the purse.
    click(buttonNamed(container, 'Shop'), 'Shop');
    await settle(browser, container, () => container.querySelector('[role="region"][aria-labelledby="play-shop-title"]') !== null);
    assert.match(trimmed(container.querySelector('[role="region"][aria-labelledby="play-shop-title"]')), new RegExp(`Wallet\\s*${first.bills + second.bills}(?!\\d)`), 'the shop does not count the runs\' bills');

    // Kept: the purse and the bests in the tab, and nothing past it.
    assert.deepEqual(Object.keys(browser.window.sessionStorage).sort(), [BESTS, PURSE].sort(), 'the cabinet keeps something else in the tab');
    assert.deepEqual(strangers(browser), [], 'a run kept something past the tab');
    leftInTab = { purse: browser.window.sessionStorage.getItem(PURSE)!, bests: browser.window.sessionStorage.getItem(BESTS)!, bills: first.bills + second.bills };
  } finally {
    gameOf(browser)?.standIn(false);
    await page.unmount();
    frames.restore();
  }
});

test('a refresh keeps the tab\'s purse and its bests, and a new tab starts at nothing', async () => {
  const { browser } = await ready();
  assert.ok(leftInTab !== null, 'the run before this test left nothing to refresh with');
  const left = leftInTab!;
  const walletInShop = async (container: HTMLElement) => {
    await standAt(browser, container);
    click(buttonNamed(container, 'Shop'), 'Shop');
    await settle(browser, container, () => container.querySelector('[role="region"][aria-labelledby="play-shop-title"]') !== null);
    return /Wallet\s*(\d+)/.exec(trimmed(container.querySelector('[role="region"][aria-labelledby="play-shop-title"]')))?.[1] ?? null;
  };

  // A refresh: the page's modules run again, and the tab's storage is as the tab left it.
  let page = await mountApp(browser, await freshPage('refresh'), '/play', DESKTOP, (w) => {
    w.sessionStorage.setItem(PURSE, left.purse);
    w.sessionStorage.setItem(BESTS, left.bests);
  });
  try {
    assert.equal(await walletInShop(page.container), String(left.bills), 'a refresh lost the purse');
    assert.equal(browser.window.sessionStorage.getItem(PURSE), left.purse);
    assert.equal(browser.window.sessionStorage.getItem(BESTS), left.bests, 'a refresh lost the tab\'s bests');
  } finally {
    await page.unmount();
  }

  // A new tab: the page's modules run again, and nothing is stored.
  page = await mountApp(browser, await freshPage('new-tab'), '/play', PHONE);
  try {
    assert.match(page.container.textContent ?? '', /Nothing is saved past this tab/, 'a new tab does not start with an empty purse');
    // The cabinet comes with the gore on, by the creator's word of December 6, 2026 (the game is better with it; until
    // then it came off, "a censored version on the app is okay"), and arriving writes nothing to the game's record: it
    // is written when a setting is first changed.
    assert.ok(await waitFor(browser, () => gameOf(browser)?.state() === 'ready'), 'the game is not at ready in a new tab');
    assert.deepEqual(gameOf(browser)!.settings(), { sound: false, speed: 0, buttons: 0, gore: true }, 'a new tab\'s game does not come as the page comes');
    assert.equal(browser.window.localStorage.getItem(GAME_RECORD), null, 'arriving at /play wrote the game\'s record');
    assert.equal(await walletInShop(page.container), '0', 'a new tab starts with bills');
    assert.equal(browser.window.sessionStorage.getItem(PURSE), null);
    assert.equal(browser.window.sessionStorage.getItem(BESTS), null, 'a new tab starts with a best');
    assert.deepEqual(strangers(browser), [], 'a new tab starts with something kept');
  } finally {
    await page.unmount();
  }
});
