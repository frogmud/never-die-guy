/**
 * The start screen's Settings opens a dialog over the screen (SettingsDialog.tsx).
 *
 * Until October 10, 2026 the button switched the sidebar's tab beside the
 * stage on a desktop and opened the phone's whole menu. This mounts the
 * staging build the way routes-render.test.ts does (test/build-app.ts,
 * test/dom.ts), under its own cache name so the files can build side by
 * side, and presses Settings on the table's start screen (the battle's went
 * with its route on December 5, 2026): a dialog
 * named Settings carries the two quick switches, the sidebar stays on its
 * Game tab, the phone's menu stays closed, Escape closes the dialog and the
 * focus comes back to the button. Never hand a DOM node to an assertion: a
 * failure inspects the whole jsdom graph and runs the memory out.
 *
 * Since November 19, 2026 the file also presses How to play, which does
 * open the panel's Rules tab (the second set of tests, at the foot).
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
const LIMIT_MS = 5000;

let browser: Browser | null = null;
let built: Promise<ComponentType> | null = null;
const consoleError = console.error;

/** The staging build, then the browser, then the import: the order the route test keeps. */
async function ready() {
  if (!built) {
    built = (async () => {
      process.env.VITE_VACATION = '0';
      process.env.NDG_WIKI_CHANNEL = 'staging';
      const url = await buildApp('start-settings');
      process.env.NODE_ENV = 'production';
      browser = installBrowser();
      console.error = () => {};
      return ((await import(url)) as { Root: ComponentType }).Root;
    })();
  }
  const Root = await built;
  return { browser: browser!, Root };
}

after(() => {
  console.error = consoleError;
  browser?.close();
});

/** Waits until the page has not changed for a moment, or `until` holds. */
async function settle(browser: Browser, container: HTMLElement, until: () => boolean = () => false) {
  const { window, failures } = browser;
  const loaderShowing = () => [...container.querySelectorAll('*')].some((el) => el.childElementCount === 0 && ROUTE_LOADERS.includes(el.textContent?.trim() ?? ''));
  const deadline = performance.now() + LIMIT_MS;
  let seen = '';
  let quietSince = performance.now();
  while (performance.now() < deadline && failures.length === 0) {
    await sleep(20);
    if (until()) break;
    const now = window.location.href + container.innerHTML;
    if (now !== seen || loaderShowing()) { seen = now; quietSince = performance.now(); }
    else if (performance.now() - quietSince >= QUIET_MS) break;
  }
  assert.equal(failures.length, 0, `threw:\n\n${failures.join('\n\n')}`);
}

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
  await settle(browser, container);
  return {
    container,
    async unmount() { root.unmount(); container.remove(); await sleep(0); },
  };
}

const buttonNamed = (container: HTMLElement, name: string) =>
  [...container.querySelectorAll('button')].find((b) => b.textContent?.trim() === name) ?? null;
const dialogNamed = (document: Document, name: string) =>
  [...document.querySelectorAll('[role="dialog"]')].find((d) => {
    const id = d.getAttribute('aria-labelledby');
    return id !== null && document.getElementById(id)?.textContent?.trim() === name;
  }) ?? null;

/** The one machine with a start screen and a Settings dialog: the table, at /play/table. */
const MACHINES = [
  { name: 'the table', address: '/play/table' },
];

for (const machine of MACHINES) {
  for (const viewport of [DESKTOP, PHONE]) {
    test(`Settings on ${machine.name}'s start screen opens a dialog at ${viewport.name}`, async () => {
      const { browser, Root } = await ready();
      const { document } = browser.window;
      const page = await mountApp(browser, Root, machine.address, viewport);
      try {
        const settings = buttonNamed(page.container, 'Settings');
        assert.ok(settings !== null, 'the start screen has a Settings button');
        assert.equal(dialogNamed(document, 'Settings') !== null, false, 'no settings dialog before the press');

        // A mouse press focuses the button before the click; a programmatic click does not.
        settings!.focus();
        settings!.click();
        await settle(browser, page.container, () => dialogNamed(document, 'Settings') !== null);
        const dialog = dialogNamed(document, 'Settings');
        assert.ok(dialog !== null, 'a dialog named Settings opened');
        for (const label of ['Sound effects', 'Animations']) {
          assert.ok(dialog!.textContent?.includes(label), `the dialog carries ${label}`);
        }
        assert.ok(dialog!.querySelector('a[href="/settings"]') !== null, 'the dialog links to the site settings');
        // The press changed nothing else on the page: the sidebar's tab and the phone's menu.
        const selected = [...document.querySelectorAll('[role="tab"][aria-selected="true"]')].map((t) => t.textContent?.trim());
        if (viewport.phone) assert.equal(dialogNamed(document, 'Menu') !== null, false, 'the phone menu stayed closed');
        else assert.deepEqual(selected, ['Game'], 'the sidebar stayed on its Game tab');

        // Escape closes it and the focus comes back to the button.
        const active = document.activeElement as HTMLElement;
        active.dispatchEvent(new browser.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
        await settle(browser, page.container, () => dialogNamed(document, 'Settings') === null);
        assert.equal(dialogNamed(document, 'Settings'), null, 'Escape closed the dialog');
        assert.equal(document.activeElement === settings, true, 'the focus is back on Settings');
        assert.ok(buttonNamed(page.container, 'New game') !== null, 'the start screen is still there');
      } finally {
        await page.unmount();
      }
    });
  }
}

/**
 * How to play opens the Rules tab (the creator, November 19, 2026): beside
 * the stage on a desktop, where the focus lands on the tab, and in the menu
 * on a phone. The rules are the card with its rows closed; a row opens on a
 * press and closes on the next. The screen's two notes are helper text by
 * the thing each is about, and the box that carried them is gone.
 */
const ROWS: Record<string, string[]> = {
  'the table': ['Rolls & ties', 'Rounds'],
};

for (const machine of MACHINES) {
  for (const viewport of [DESKTOP, PHONE]) {
    test(`How to play on ${machine.name}'s start screen opens Rules at ${viewport.name}`, async () => {
      const { browser, Root } = await ready();
      const { document } = browser.window;
      const page = await mountApp(browser, Root, machine.address, viewport);
      const selectedTab = () => [...document.querySelectorAll('[role="tab"][aria-selected="true"]')].map((t) => t.textContent?.trim());
      const rows = () => [...document.querySelectorAll<HTMLButtonElement>('[data-rule-row]')];
      try {
        // The notes: the table says nothing under New game, shows no purse while it is empty, and has no status box.
        assert.equal(page.container.querySelector('[data-start-helper]'), null, 'nothing is said under New game on the table');
        assert.equal(page.container.querySelector('[data-start-purse]'), null, 'an empty purse is not shown');
        assert.equal(page.container.querySelector('[role="status"]:not([aria-live])')?.textContent?.includes('Reloading') ?? false, false, 'no note in a box of its own');

        const link = buttonNamed(page.container, 'How to play');
        assert.ok(link !== null, 'the start screen has How to play');
        assert.equal(rows().length, 0, 'the rules are not showing before the press');
        link!.focus();
        link!.click();
        await settle(browser, page.container, () => rows().length > 0);
        assert.deepEqual(selectedTab(), ['Rules'], 'the panel is on its Rules tab');
        if (viewport.phone) assert.ok(dialogNamed(document, 'Menu') !== null, 'the phone menu opened for it');
        else assert.equal(document.activeElement?.textContent?.trim(), 'Rules', 'the focus is on the Rules tab');

        // The card: the heading, an action under each button's label, and the rows, all closed.
        const card = document.querySelector('[data-rules]');
        assert.ok(card !== null, 'the rules card is on the page');
        assert.equal(card!.querySelector('h2')?.textContent, 'How to play');
        assert.deepEqual([...card!.querySelectorAll('strong')].map((s) => s.textContent), ['Bank', 'Press'], 'each action opens with its button label');
        assert.deepEqual(rows().map((r) => r.textContent?.trim()), ROWS[machine.name]);
        assert.deepEqual(rows().map((r) => r.getAttribute('aria-expanded')), ROWS[machine.name].map(() => 'false'), 'every row starts closed');

        // A press opens the row it is on, and only that one; the next press closes it.
        const first = rows()[0];
        first.click();
        await settle(browser, page.container, () => first.getAttribute('aria-expanded') === 'true');
        assert.deepEqual(rows().map((r) => r.getAttribute('aria-expanded')), ROWS[machine.name].map((_, i) => String(i === 0)));
        const panel = document.getElementById(first.getAttribute('aria-controls') ?? '');
        assert.ok(panel !== null && panel.querySelectorAll('dt').length > 0, 'the open row shows its entries');
        rows()[0].click();
        await settle(browser, page.container, () => rows()[0].getAttribute('aria-expanded') === 'false');
        assert.equal(document.getElementById(first.getAttribute('aria-controls') ?? ''), null, 'a closed row shows nothing');

        // The phone's menu, opened by its own button afterwards, is on Game again.
        if (viewport.phone) {
          const close = [...document.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === 'Close menu');
          close!.click();
          await settle(browser, page.container, () => dialogNamed(document, 'Menu') === null);
          const bar = [...page.container.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === 'Menu');
          bar!.click();
          await settle(browser, page.container, () => dialogNamed(document, 'Menu') !== null);
          assert.deepEqual(selectedTab(), ['Game'], 'the menu opens on Game when its own button opens it');
        }
        assert.ok(buttonNamed(page.container, 'New game') !== null, 'the start screen is still there');
      } finally {
        await page.unmount();
      }
    });
  }
}
