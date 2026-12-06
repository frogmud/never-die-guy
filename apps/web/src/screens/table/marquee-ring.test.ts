/**
 * The marquee's bulbs (MarqueeSign.tsx, November 20, 2026): one closed line
 * through the bulbs' centres, cut into a whole, even number of steps near
 * the pitch, so yellow and white alternate all the way round with no seam.
 * jsdom has no layout, so the route tests mount the sign without its ring;
 * this holds the arithmetic at every size a sign takes, and at the sizes
 * nobody expects (a sign with no size yet, a sliver).
 *
 * NEVER DIE GUY
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { installBrowser } from '../../test/dom.ts';
import { registerLoaders } from '../../test/components.ts';

registerLoaders();
const browser = installBrowser();
after(() => browser.close());
const { ringOf } = await import('./MarqueeSign.tsx');

const PITCH = 16;

test('every sign gets an even number of bulbs, so the two circuits alternate and the ring has no seam', () => {
  for (const width of [120, 200, 280, 343, 400, 520, 640]) {
    for (const height of [48, 64, 88, 112, 140]) {
      const { w, h, d, bulbs } = ringOf({ width, height });
      assert.equal(bulbs % 2, 0, `${width} by ${height}: ${bulbs} bulbs`);
      assert.ok(bulbs >= 2);
      assert.equal(w, width + 16, 'the line sits 8 px outside the sign');
      assert.equal(h, height + 16);
      assert.ok(d.startsWith('M') && d.endsWith('Z'), 'the line is closed');
      // The pitch: the line's length over the bulbs, within half a bulb of 16 px, so no bulb cuts into its neighbour.
      const r = Math.min(26, w / 2, h / 2);
      const length = 2 * (w - 2 * r) + 2 * (h - 2 * r) + 2 * Math.PI * r;
      const pitch = length / bulbs;
      assert.ok(Math.abs(pitch - PITCH) <= 4, `${width} by ${height}: a pitch of ${pitch.toFixed(1)}`);
      assert.ok(pitch >= 8, `${width} by ${height}: bulbs would overlap`);
    }
  }
});

test('a sign with no size yet, or a sliver, still gets a closed line with two bulbs at least', () => {
  for (const size of [{ width: 0, height: 0 }, { width: 1, height: 1 }, { width: 10, height: 0 }, { width: 0, height: 300 }]) {
    const { d, bulbs } = ringOf(size);
    assert.ok(bulbs >= 2 && bulbs % 2 === 0, `${size.width} by ${size.height}: ${bulbs}`);
    assert.ok(d.startsWith('M') && d.endsWith('Z'));
    assert.ok(!/NaN|Infinity/.test(d), `${size.width} by ${size.height}: ${d}`);
  }
});
