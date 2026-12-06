import test from 'node:test';
import assert from 'node:assert/strict';

import { FIT_ZOOM_FLOOR, nextFitZoom } from './useFitZoom';

test('a shrink is taken however small, so the cabinet never stays taller than the stage', () => {
  // 1280x600 in the sweep: 0.6711 was in use, the cabinet measured 820 against 549.
  const z = nextFitZoom(0.671149, 549, 820);
  assert.equal(z, 549 / 820);
  assert.ok(820 * z <= 549);
  // A window dragged 2px shorter.
  assert.equal(nextFitZoom(0.8, 638, 800), 638 / 800);
});

test('a small rise is skipped and a large one taken', () => {
  assert.equal(nextFitZoom(0.8, 642, 800), 0.8);
  assert.equal(nextFitZoom(0.8, 680, 800), 680 / 800);
  assert.equal(nextFitZoom(0.8, 640, 800), 0.8);
});

test('the zoom stays between the floor and 1', () => {
  assert.equal(nextFitZoom(1, 1200, 800), 1);
  assert.equal(nextFitZoom(0.9, 1200, 800), 1);
  assert.equal(nextFitZoom(0.7, 300, 800), FIT_ZOOM_FLOOR);
  assert.equal(nextFitZoom(FIT_ZOOM_FLOOR, 300, 800), FIT_ZOOM_FLOOR);
});

test('a felt sized by the stage settles to a fit from above', () => {
  // The felt's height comes from the stage's width, so its own height grows
  // as the zoom falls: 460 px scaled with the zoom plus 250 px that are not.
  const needAt = (z: number) => Math.round(460 + 250 / z);
  const have = 589;
  let z = 1;
  for (let i = 0; i < 40; i++) {
    const next = nextFitZoom(z, have, needAt(z));
    if (next === z) break;
    z = next;
  }
  assert.equal(nextFitZoom(z, have, needAt(z)), z, 'settled');
  assert.ok(needAt(z) * z <= have + 0.5, `drawn ${needAt(z) * z} in ${have}`);
});
