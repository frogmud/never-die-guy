/**
 * The brawler's screen in its stage (fit.ts): whole pixels, its shape kept,
 * centred in the room it is given, and the thumbs' deck clear of it.
 *
 * The five stages named here are the ones the cabinet gives at the creator's
 * five sizes (a small phone, a phone, a phone on its side, a laptop, a
 * desktop), measured in Chromium on December 5, 2026 with the site's own
 * chrome around them. The walk after them is every stage a window could give.
 *
 * NEVER DIE GUY
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DECK, SCREEN, deckScaleFor, fitScreen, wholeScale, type ScreenFit } from './fit.ts';

const whole = (value: number, dpr: number) => Math.abs(value * dpr - Math.round(value * dpr)) < 1e-6;

/** Everything the fit promises, for one stage. Returns the fit. */
function holds(stage: { width: number; height: number }, dpr: number, thumbs: boolean, where: string): ScreenFit {
  const fit = fitScreen(stage, dpr, thumbs);
  // Whole pixels: one of the game's is a whole number of the display's, and so is the corner.
  assert.ok(whole(fit.scale, dpr) && fit.scale * dpr >= 1, `${where}: a pixel of the game is ${fit.scale * dpr} of the display's`);
  assert.ok(whole(fit.left, dpr) && whole(fit.top, dpr), `${where}: the corner is at ${fit.left}, ${fit.top}`);
  // Its shape.
  assert.equal(fit.width, SCREEN.width * fit.scale, `${where}: width`);
  assert.equal(fit.height, SCREEN.height * fit.scale, `${where}: height`);
  // The deck's own room, and the room left to the screen.
  const side = DECK.keys.width + DECK.edge * 2;
  const foot = fit.deck === 'under' ? Math.ceil(DECK.keys.height * fit.deckScale) + DECK.edge * 2 : 0;
  const room = fit.deck === 'sides' ? { left: side, right: stage.width - side, top: 0, bottom: stage.height } : { left: 0, right: stage.width, top: 0, bottom: stage.height - foot };
  assert.equal(fit.deck !== 'none', thumbs, `${where}: the deck is ${fit.deck} with thumbs ${thumbs}`);
  // Inside its room wherever the room holds a screen at all, and centred there to the pixel.
  if (room.right - room.left >= fit.width && room.bottom - room.top >= fit.height) {
    assert.ok(fit.left >= room.left && fit.left + fit.width <= room.right + 1e-6, `${where}: the screen runs past its room across`);
    assert.ok(fit.top >= room.top && fit.top + fit.height <= room.bottom + 1e-6, `${where}: the screen runs past its room down`);
    const centre = room.left + (room.right - room.left - fit.width) / 2;
    assert.ok(Math.abs(fit.left - centre) <= 1 / dpr, `${where}: the screen stands ${fit.left - centre}px off the centre`);
    const middle = room.top + (room.bottom - room.top - fit.height) / 2;
    assert.ok(Math.abs(fit.top - middle) <= 1 / dpr, `${where}: the screen stands ${fit.top - middle}px off the middle`);
    // The largest that fits: one more display pixel to the game's would not.
    const next = fit.scale + 1 / dpr;
    assert.ok(SCREEN.width * next > room.right - room.left + 1e-6 || SCREEN.height * next > room.bottom - room.top + 1e-6, `${where}: a larger whole scale fits`);
  }
  return fit;
}

test('the scale is the largest whole number of the display\'s pixels, and never under one', () => {
  assert.equal(wholeScale(3.35, 1), 3);
  assert.equal(wholeScale(1.57, 3), 4 / 3);
  assert.equal(wholeScale(1.25, 3), 1);
  assert.equal(wholeScale(2.99, 2), 2.5);
  assert.equal(wholeScale(0.2, 1), 1, 'a stage smaller than the screen still gets the screen');
  assert.equal(wholeScale(0.2, 3), 1 / 3);
  assert.equal(wholeScale(2, 0), 2, 'a display that reports no ratio is read as one');
});

test('the creator\'s five sizes: the screen each stage gets', () => {
  const sizes = [
    { name: 'a small phone (320 by 568)', stage: { width: 320, height: 454 }, dpr: 3, thumbs: true, scale: 1, deck: 'under' },
    { name: 'a phone (402 by 874)', stage: { width: 402, height: 760 }, dpr: 3, thumbs: true, scale: 4 / 3, deck: 'under' },
    { name: 'a phone on its side (874 by 402)', stage: { width: 816, height: 345 }, dpr: 3, thumbs: true, scale: 4 / 3, deck: 'sides' },
    { name: 'a laptop (1366 by 640)', stage: { width: 858, height: 592 }, dpr: 1, thumbs: false, scale: 2, deck: 'none' },
    { name: 'a desktop (1920 by 1080)', stage: { width: 1412, height: 1032 }, dpr: 1, thumbs: false, scale: 4, deck: 'none' },
  ] as const;
  for (const size of sizes) {
    const fit = holds(size.stage, size.dpr, size.thumbs, size.name);
    assert.equal(fit.scale, size.scale, `${size.name}: the scale`);
    assert.equal(fit.deck, size.deck, `${size.name}: the deck`);
  }
  // The deck is the shell's and follows the stage's width, never the picture's scale: the same deck on a phone at any density.
  assert.equal(fitScreen({ width: 402, height: 760 }, 2, true).deckScale, fitScreen({ width: 402, height: 760 }, 3, true).deckScale);
  assert.equal(fitScreen({ width: 402, height: 760 }, 3, true).deckScale, 1);
  assert.ok(fitScreen({ width: 320, height: 454 }, 3, true).deckScale < 1, 'the deck is not narrowed to fit a small phone');
});

test('every stage a window could give: whole pixels, the shape kept, centred, the deck clear of the screen', () => {
  let walked = 0;
  for (const dpr of [1, 1.5, 2, 3]) {
    for (let width = 280; width <= 2000; width += 43) {
      for (let height = 200; height <= 1400; height += 37) {
        for (const thumbs of [false, true]) {
          holds({ width, height }, dpr, thumbs, `${width} by ${height} at ${dpr}${thumbs ? ' with thumbs' : ''}`);
          walked += 1;
        }
      }
    }
  }
  assert.ok(walked > 5000);
});

test('the deck: full size where both halves fit across, never under a thumb\'s width, and at the sides only when that shows more', () => {
  assert.equal(deckScaleFor(402), 1);
  assert.equal(deckScaleFor(2000), 1);
  assert.ok(deckScaleFor(320) < 1 && deckScaleFor(320) >= 0.78);
  assert.equal(deckScaleFor(100), 0.78);
  // The smallest button at the floor is still 48px or more.
  assert.ok(DECK.small * 0.78 >= 48, `the smallest button is ${DECK.small * 0.78}px at the floor`);
  // An upright stage keeps the deck under the screen; a stage on its side moves it to the margins for a larger picture.
  assert.equal(fitScreen({ width: 402, height: 760 }, 3, true).deck, 'under');
  assert.equal(fitScreen({ width: 816, height: 345 }, 3, true).deck, 'sides');
  const under = 345 - (Math.ceil(DECK.keys.height) + DECK.edge * 2);
  assert.ok(fitScreen({ width: 816, height: 345 }, 3, true).height > under, 'the sides were chosen for a picture no larger than the one above the deck');
});

test('a stage not measured yet gets the screen at its own size, with the deck under it where thumbs play', () => {
  assert.deepEqual(fitScreen({ width: 0, height: 0 }, 1, false), { scale: 1, left: 0, top: 0, width: 256, height: 224, deck: 'none', deckScale: 1 });
  assert.equal(fitScreen({ width: 0, height: 0 }, 3, true).deck, 'under');
});
