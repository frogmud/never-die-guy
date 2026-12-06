/**
 * The iPhone app's taps, against a bridge the test holds: nothing without a
 * bridge (a browser, the downloaded file), the plugin's own method and
 * options with one, and a bridge that fails never reaching the game.
 *
 * NEVER DIE GUY
 */
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { haptic } from './haptics.ts';

const host = globalThis as { Capacitor?: unknown };
afterEach(() => { delete host.Capacitor; });

test('with no bridge on the window a tap does nothing', () => {
  assert.equal(host.Capacitor, undefined);
  haptic('throw');
  haptic('bust');
  // A bridge of another shape (an older shell, a page script of the same name) is no bridge.
  host.Capacitor = { nativePromise: 'yes' };
  haptic('throw');
});

test('a throw is a medium impact and a bust the error notification, by the Haptics plugin\'s own names', () => {
  const calls: unknown[][] = [];
  host.Capacitor = { nativePromise: (...call: unknown[]) => { calls.push(call); return Promise.resolve(); } };
  haptic('throw');
  haptic('bust');
  assert.deepEqual(calls, [
    ['Haptics', 'impact', { style: 'MEDIUM' }],
    ['Haptics', 'notification', { type: 'ERROR' }],
  ]);
});

test('a bridge that rejects, throws or answers with no promise never reaches the caller', async () => {
  const unhandled: unknown[] = [];
  const note = (reason: unknown) => unhandled.push(reason);
  process.on('unhandledRejection', note);
  try {
    host.Capacitor = { nativePromise: () => Promise.reject(new Error('no Taptic Engine')) };
    haptic('throw');
    host.Capacitor = { nativePromise: () => { throw new Error('the bridge is gone'); } };
    haptic('bust');
    host.Capacitor = { nativePromise: () => undefined };
    haptic('throw');
    // A rejection nobody handles is reported a turn of the loop later.
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.deepEqual(unhandled, []);
  } finally {
    process.off('unhandledRejection', note);
  }
});
