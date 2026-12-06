/**
 * The settings page's ad preview holds its height (AdPreview.tsx, November
 * 19, 2026): the ads are printed pieces of different heights and the
 * preview is the last thing on the page, so swapping one for the next moved
 * the button under it and, at the page's end, the whole page (the creator:
 * keep the scroll in place). The real component in jsdom, which has no
 * layout, so this holds the shape the layout rests on: every ad is laid out
 * in the slot's one cell as a hidden sizer, so the slot is as tall as its
 * tallest piece at any width, and the piece showing is in that same cell;
 * the sizers are out of the accessibility tree and inert; More advertising
 * walks every ad and comes round; and through every swap the live region,
 * the button and the sizers are the same elements, so a pointer resting on
 * the button keeps its target and a screen reader keeps its region. What the
 * browser does with that shape was measured in headless Chromium
 * (docs/handoff/2026-11-19-settings-ad-slot.md).
 *
 * NEVER DIE GUY
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h, act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DESKTOP, installBrowser } from '../../test/dom.ts';
import { registerLoaders } from '../../test/components.ts';

registerLoaders();

const browser = installBrowser();
(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
const { AdPreview } = await import('./AdPreview.tsx');
const { HERO_CORP_ADS } = await import('../../data/hero-corp-ads.ts');

let root: Root | null = null;
after(async () => { await act(async () => { root?.unmount(); }); browser.close(); });

/** The CSS declarations that apply to `el`, from every rule in the page whose selector it matches (emotion writes one class per `sx`). */
function stylesOf(el: Element): string {
  const out: string[] = [];
  for (const sheet of [...document.styleSheets]) {
    for (const rule of [...sheet.cssRules]) {
      if (!(rule instanceof window.CSSStyleRule)) continue;
      // A selector jsdom cannot parse (a vendor pseudo-element in MUI's reset) matches nothing.
      try { if (el.matches(rule.selectorText)) out.push(rule.style.cssText); } catch { /* not this one */ }
    }
  }
  return out.join(' ');
}

const button = () => [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'More advertising')!;
const live = () => document.querySelector('[aria-live]')!;
const showing = () => live().querySelector('[data-ad-look]')?.getAttribute('data-ad-look');
/** The live region's words, with the poster's unbreakable space in HERO CORP read as a space. */
const headline = () => (live().textContent ?? '').replace(/\u00a0/g, ' ');

test('the ad preview mounts with the first ad showing and every ad laid out as a hidden sizer in the same cell', async () => {
  browser.reset('/settings', DESKTOP);
  root = createRoot(document.body.appendChild(document.createElement('div')));
  const r = root;
  await act(async () => { r.render(h(AdPreview)); });
  assert.equal(browser.failures.length, 0, browser.failures.join('\n'));

  const slot = document.querySelector('[data-ad-slot]');
  assert.ok(slot, 'the slot');
  assert.match(stylesOf(slot!), /display:\s*grid/);
  assert.match(stylesOf(slot!), /align-items:\s*center/);

  assert.ok(headline().includes(HERO_CORP_ADS[0].headline), 'the first ad shows');
  assert.equal(live().getAttribute('aria-atomic'), 'true');
  const cell = stylesOf(live()).match(/grid-area:\s*([^;]+)/)?.[1];
  assert.ok(cell, 'the live region names its cell');

  const sizers = document.querySelector('[data-ad-sizers]')!;
  assert.equal(sizers.getAttribute('aria-hidden'), 'true');
  assert.ok(sizers.hasAttribute('inert'), 'the sizers are inert');
  assert.match(stylesOf(sizers), /visibility:\s*hidden/);
  assert.equal(stylesOf(sizers).match(/grid-area:\s*([^;]+)/)?.[1], cell, 'the sizers share the live cell');
  const each = [...sizers.querySelectorAll('[data-ad-sizer]')];
  assert.deepEqual(each.map((s) => s.getAttribute('data-ad-sizer')), HERO_CORP_ADS.map((ad) => ad.id), 'one sizer per ad, in order');
  for (const s of each) {
    assert.equal(stylesOf(s).match(/grid-area:\s*([^;]+)/)?.[1], cell, `sizer ${s.getAttribute('data-ad-sizer')} shares the cell`);
    assert.equal(s.querySelectorAll('[data-ad-look]').length, 1, 'one piece per sizer');
  }
  // A whole piece in each: the one showing is in the sizers too, word for word.
  const twin = each.find((s) => s.getAttribute('data-ad-sizer') === HERO_CORP_ADS[0].id)!;
  assert.equal(twin.textContent, live().textContent);
  // Nothing hidden can be reached.
  assert.equal(sizers.querySelectorAll('button, a[href], [tabindex]').length, 0);
});

test('More advertising walks every ad and comes round, and nothing around the ad is a new element', async () => {
  const liveBefore = live();
  const buttonBefore = button();
  const sizersBefore = document.querySelector('[data-ad-sizers]')!;
  const sizerNodes = [...sizersBefore.querySelectorAll('[data-ad-sizer]')];
  const seen: string[] = [];
  for (let i = 0; i < HERO_CORP_ADS.length; i++) {
    const expected = HERO_CORP_ADS[(i + 1) % HERO_CORP_ADS.length];
    await act(async () => { buttonBefore.click(); });
    assert.ok(headline().includes(expected.headline), `press ${i + 1} shows ${expected.id}`);
    seen.push(showing() ?? '');
    assert.equal(live(), liveBefore, 'the live region is the same element');
    assert.equal(button(), buttonBefore, 'the button is the same element');
    assert.equal(document.querySelector('[data-ad-sizers]'), sizersBefore, 'the sizers are the same element');
    assert.deepEqual([...sizersBefore.querySelectorAll('[data-ad-sizer]')], sizerNodes, 'and so is every sizer');
    assert.equal(document.querySelectorAll('[aria-live]').length, 1, 'one live region');
  }
  assert.equal(browser.failures.length, 0, browser.failures.join('\n'));
  // Every look the data has was shown, so the slot's tallest piece is among them whatever the width.
  const looks = new Set(HERO_CORP_ADS.map((ad) => ad.look ?? 'notice'));
  assert.deepEqual(new Set(seen), looks);
  assert.ok(headline().includes(HERO_CORP_ADS[0].headline), 'round to the first');
});
