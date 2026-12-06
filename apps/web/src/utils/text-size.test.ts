import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { TEXT_SCALE, TEXT_SIZES, TEXT_SIZE_CLASS, applyTextSize, storedTextSize, syncedTextSize, textSizeFields, type TextSize } from './text-size';

test('three presets: Default is the root as the roles are written, and there is no Compact', () => {
  assert.deepEqual([...TEXT_SIZES], ['default', 'large', 'extra-large']);
  assert.equal(TEXT_SCALE.default, 100);
  assert.equal(TEXT_SCALE.large, 120);
  assert.equal(TEXT_SCALE['extra-large'], 140);
  const ramp = TEXT_SIZES.map((size) => TEXT_SCALE[size]);
  assert.deepEqual(ramp, [...ramp].sort((a, b) => a - b), 'the presets are in order of size');
  assert.equal(new Set(ramp).size, ramp.length, 'no two presets are one size');
  assert.equal(TEXT_SIZE_CLASS.default, null, 'Default is the root\'s own rule and puts no class');
});

test('a save writes the percentage, and what is saved reads back', () => {
  assert.deepEqual(textSizeFields('default'), { textScale: 100 });
  for (const size of TEXT_SIZES) assert.equal(storedTextSize(textSizeFields(size)), size);
});

test('nothing stored, or nothing that names a size, is Default', () => {
  for (const stored of [null, undefined, 'x', {}, { textSize: 'huge' }, { textSize: 3 }, { largeText: false }, { largeText: 'yes' }, { textScale: 'big' }, { textScale: 0 }, { textScale: -20 }, { textSize: 'toString' }]) {
    assert.equal(storedTextSize(stored), 'default');
  }
});

test('a stored percentage reads as the nearest preset, so a ramp that moves again strands nobody', () => {
  assert.equal(storedTextSize({ textScale: 200 }), 'extra-large', 'past the top is the top');
  assert.equal(storedTextSize({ textScale: 60 }), 'default', 'under the bottom is the bottom');
  // The sizes the November 21 preview stored while the ramp was a notch down: 85, 90, 100 and 120.
  assert.equal(storedTextSize({ textScale: 85 }), 'default');
  assert.equal(storedTextSize({ textScale: 90 }), 'default');
  assert.equal(storedTextSize({ textScale: 104 }), 'default');
  assert.equal(storedTextSize({ textScale: 110 }), 'large', 'of two as near, the larger');
  assert.equal(storedTextSize({ textScale: 130 }), 'extra-large');
  assert.equal(storedTextSize({ textScale: 100, textSize: 'large', largeText: true }), 'default', "today's field wins over an earlier build's");
});

test("an earlier build's record reads as the size it drew", () => {
  // The names an earlier build kept: compact 90, default 100, large 120, extra-large 140.
  assert.equal(storedTextSize({ textSize: 'compact', largeText: false }), 'default', 'Compact is gone, and Default is the nearest there is');
  assert.equal(TEXT_SCALE[storedTextSize({ textSize: 'large', largeText: true })], 120);
  assert.equal(TEXT_SCALE[storedTextSize({ textSize: 'extra-large', largeText: true })], 140);
  assert.equal(storedTextSize({ textSize: 'default', largeText: false }), 'default');
  // The first Large text switch drew 120, and a named size won over it.
  assert.equal(TEXT_SCALE[storedTextSize({ analyticsEnabled: true, largeText: true })], 120);
  assert.equal(storedTextSize({ largeText: true, textSize: 'compact' }), 'default');
  assert.equal(storedTextSize({ largeText: true, textSize: 'default' }), 'default');
});

test('one size class is on the root at a time, and Default leaves none', () => {
  const on = new Set<string>(['text-large', 'reduced-motion']);
  const classList = { toggle: (name: string, force?: boolean) => { if (force) on.add(name); else on.delete(name); return !!force; } };
  applyTextSize(classList, 'extra-large');
  assert.deepEqual([...on].sort(), ['reduced-motion', 'text-extra-large']);
  applyTextSize(classList, 'default');
  assert.deepEqual([...on], ['reduced-motion']);
});

test('another tab on an older build writes the settings back without the percentage: this tab keeps its own unless a size was picked over there', () => {
  assert.equal(syncedTextSize({ textSize: 'default', largeText: false }, 'extra-large'), 'extra-large', 'it saved something else');
  assert.equal(syncedTextSize({ largeText: false }, 'large'), 'large');
  assert.equal(syncedTextSize({ analyticsEnabled: false }, 'large'), 'large');
  assert.equal(TEXT_SCALE[syncedTextSize({ textSize: 'large', largeText: true }, 'default')], 120, 'picked over there');
  assert.equal(TEXT_SCALE[syncedTextSize({ largeText: true }, 'default')], 120, 'the first switch, switched on over there');
  assert.equal(syncedTextSize({ textSize: 'compact', largeText: false }, 'extra-large'), 'default', 'its Compact, picked over there');
  assert.equal(syncedTextSize({ textScale: 120 }, 'extra-large'), 'large', 'a tab on this build names its size');
  assert.equal(syncedTextSize(null, 'large'), 'default');
});

/**
 * The pages' own pre-paint scripts, run. Each is the inline script that reads
 * `ndg_settings`; it is given a storage holding one record and a root to put
 * classes on, and must leave the class the module would. The download's page
 * (offline.html) carries the same script: it read only the first switch until
 * November 18, 2026 (N5 of the November 17 recheck).
 */
function prePaint(html: string, stored: unknown): string[] {
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((body) => body.includes('ndg_settings'));
  assert.ok(script, 'the page has no pre-paint script');
  const classes: string[] = [];
  const document = { documentElement: { classList: { add: (name: string) => { classes.push(name); } } } };
  const localStorage = { getItem: () => (stored === undefined ? null : JSON.stringify(stored)) };
  const window = { matchMedia: () => ({ matches: false }) };
  new Function('document', 'localStorage', 'window', script)(document, localStorage, window);
  return classes;
}

const RECORDS: unknown[] = [
  undefined, null, {}, 'x',
  ...TEXT_SIZES.map((size) => textSizeFields(size)),
  { textScale: 200 }, { textScale: 60 }, { textScale: 85 }, { textScale: 90 }, { textScale: 104 }, { textScale: 110 }, { textScale: 130 }, { textScale: 0 }, { textScale: -20 }, { textScale: 'big' },
  { textScale: 100, textSize: 'compact', largeText: true },
  { textSize: 'compact', largeText: false }, { textSize: 'default', largeText: false }, { textSize: 'large', largeText: true }, { textSize: 'extra-large', largeText: true },
  { largeText: true }, { largeText: false }, { largeText: 'yes' }, { largeText: true, textSize: 'compact' }, { largeText: true, textSize: 'default' },
  { textSize: 'huge' }, { textSize: 3 }, { textSize: 'toString' }, { textSize: 'constructor', largeText: true },
];

for (const page of ['index.html', 'offline.html']) {
  test(`the pre-paint script in ${page} puts the class the module would, for every kind of record`, () => {
    const html = readFileSync(new URL(`../../${page}`, import.meta.url), 'utf8');
    for (const stored of RECORDS) {
      const size: TextSize = storedTextSize(stored);
      const expected = TEXT_SIZE_CLASS[size] ? [TEXT_SIZE_CLASS[size]] : [];
      assert.deepEqual(prePaint(html, stored), expected, `${page} for ${JSON.stringify(stored)} (the module reads ${size})`);
    }
  });
}
