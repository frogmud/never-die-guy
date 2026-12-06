/**
 * Registers the service worker (`sw.ts`, served as `/sw.js`).
 *
 * `main.tsx` imports this when the browser is idle, in a built site only: the
 * dev server has no worker, and the download and the iPhone app
 * (`src/standalone/`) open from a disk or a bundle and register nothing.
 *
 * With `VITE_WORKER_OFF=1` it registers nothing and takes any worker off
 * instead (`off.ts`).
 *
 * NEVER DIE GUY
 */
import { retire, workerOff } from './off';

export const WORKER_PATH = '/sw.js';

export async function registerWorker(): Promise<void> {
  if (!('serviceWorker' in navigator)) return;
  if (workerOff(import.meta.env)) {
    try { await retire({ container: navigator.serviceWorker, caches: 'caches' in window ? window.caches : undefined }); } catch { /* the site works without it */ }
    return;
  }
  const first = !navigator.serviceWorker.controller;
  try {
    // The browser asks the network for the worker itself every time, whatever a cache says.
    await navigator.serviceWorker.register(WORKER_PATH, { scope: '/', updateViaCache: 'none' });
    if (!first) return;
    // The first worker: tell it what this page had fetched before it was there to keep it.
    const { active } = await navigator.serviceWorker.ready;
    active?.postMessage({ seen: performance.getEntriesByType('resource').map((entry) => entry.name) });
  } catch {
    // A browser that refuses the worker (private windows, some in-app browsers) still has the site.
  }
}
