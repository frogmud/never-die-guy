/**
 * The iPhone app's taps. The app (apps/game-ios, a Capacitor shell over this
 * source) puts a bridge on the window, and a tap is one call across it to the
 * phone's Taptic Engine. Anywhere else, in a browser or the downloaded file,
 * there is no bridge and this does nothing, so the callers need not ask where
 * they are running.
 *
 * The call goes to the bridge itself (`nativePromise`, the function the
 * shell's own runtime sends every plugin call through) so none of Capacitor's
 * JavaScript enters this bundle: the site and the download stay as they are,
 * and only the app carries the plugin, natively.
 *
 * Callers put a tap behind the Animations switch: a tap is motion.
 *
 * NEVER DIE GUY
 */

/** What the table taps for: a throw the player makes, and a bust of theirs. */
export type Haptic = 'throw' | 'bust';

/**
 * The Haptics plugin's method and options for each. The strings are the plugin's own, read by its Swift, and
 * apps/game-ios/test/shell.test.ts holds them to the installed plugin's source.
 */
export const HAPTIC_CALLS: Record<Haptic, readonly [method: string, options: Record<string, string>]> = {
  // Dice on the felt: one knock.
  throw: ['impact', { style: 'MEDIUM' }],
  // The system's own pattern for something gone wrong.
  bust: ['notification', { type: 'ERROR' }],
};

interface Bridge {
  nativePromise?: (plugin: string, method: string, options?: unknown) => Promise<unknown>;
}

export function haptic(kind: Haptic): void {
  const bridge = (globalThis as { Capacitor?: Bridge }).Capacitor;
  if (typeof bridge?.nativePromise !== 'function') return;
  const [method, options] = HAPTIC_CALLS[kind];
  try {
    // A phone with no Taptic Engine, or a plugin that is not in the build, rejects; the game goes on.
    void Promise.resolve(bridge.nativePromise('Haptics', method, options)).catch(() => undefined);
  } catch {
    // A bridge that throws is no reason to stop a throw.
  }
}
