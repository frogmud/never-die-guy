/**
 * Pieces the first screen does not show, loaded after it.
 *
 * `late(importer)` wraps a dynamic import. The first component to read it
 * with `use()`, or a screen that calls `preload()` from an effect, schedules
 * the import for when the browser is next idle, which is after the first
 * paint, so the piece is in long before anyone can reach it; `load()` starts
 * it at once, for a press that arrives first. `use()` returns the module, or
 * null until it is in, and renders again when it lands. A failed import is
 * tried again on the next `load()`.
 *
 * NEVER DIE GUY
 */

import { useSyncExternalStore } from 'react';

/** Runs `task` when the browser is next idle; where there is no idle callback (Safari), shortly. */
export function whenIdle(task: () => void) {
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(() => task(), { timeout: 2000 });
  else window.setTimeout(task, 200);
}

export interface Late<T> {
  /** Starts the import if it has not started, and resolves with the module. */
  load: () => Promise<T>;
  /** Schedules the import for the next idle moment. For a screen whose first view does not read the piece. */
  preload: () => void;
  /** The module once it is in, else null. The first reader schedules the import for an idle moment. */
  use: () => T | null;
}

export function late<T>(importer: () => Promise<T>): Late<T> {
  let value: T | null = null;
  let loading: Promise<T> | null = null;
  const listeners = new Set<() => void>();
  const load = () =>
    (loading ??= importer().then(
      (module) => {
        value = module;
        for (const listener of listeners) listener();
        return module;
      },
      (error: unknown) => {
        loading = null;
        throw error;
      },
    ));
  // An idle import that fails waits for the next load(); it is not an error the page should see.
  const quietly = () => { load().catch(() => undefined); };
  const preload = () => { if (!value) whenIdle(quietly); };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    preload();
    return () => { listeners.delete(listener); };
  };
  const snapshot = () => value;
  return { load, preload, use: () => useSyncExternalStore(subscribe, snapshot, snapshot) };
}
