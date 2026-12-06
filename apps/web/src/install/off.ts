/**
 * The service worker's off switch (November 22, 2026, before the release).
 *
 * Set `VITE_WORKER_OFF=1` on the Vercel project and redeploy, as
 * `VITE_VACATION` is set, and the worker comes off every browser that has it:
 *
 * - `plugin.ts` writes `OFF_WORKER` to `/sw.js` in place of `sw.ts`. A browser
 *   that checks its worker for an update gets this one: it takes over at once,
 *   empties the site's caches, unregisters itself and answers no request, so
 *   every request goes to the network as if there had never been a worker.
 * - `register.ts` registers nothing and calls `retire`, which does the same
 *   from the page: every registration goes and the site's caches are emptied.
 *
 * Deleting `/sw.js` instead would not work: the host answers a missing file
 * with the page, a browser refuses that as a worker, and the old one stays.
 * Remove the variable and redeploy to put the worker back. Neither path reloads
 * a page, so nothing can loop.
 *
 * The cache names are written out here and not imported: whatever `sw.ts`
 * imports must stay its own (`plugin.ts`). `install.test.ts` holds them to
 * `answers.ts`.
 *
 * NEVER DIE GUY
 */

/** Every cache the worker writes starts with this (`SHELL_PREFIX` and `CACHES` in `answers.ts`). */
export const CACHE_PREFIX = 'ndg-';

/** Whether a build ships the off switch: the variable on the Vercel project, or in the shell for a local build. */
export const workerOff = (env: Record<string, string | undefined>) => env.VITE_WORKER_OFF === '1';

/** The `/sw.js` an off build ships. A classic script with no imports. */
export const OFF_WORKER = `// NEVER DIE GUY: the service worker is off (apps/web/src/install/off.ts).
self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(${JSON.stringify(CACHE_PREFIX)})) await caches.delete(name);
    }
    await self.registration.unregister();
  })());
});
`;

/** What `retire` needs of the browser. */
export interface Retiring {
  container: { getRegistrations(): Promise<ReadonlyArray<{ unregister(): Promise<boolean> }>> };
  caches?: { keys(): Promise<string[]>; delete(name: string): Promise<boolean> };
}

/** Takes every worker off this site from the page and empties the site's caches. Resolves to how many registrations went. */
export async function retire({ container, caches }: Retiring): Promise<number> {
  const registrations = await container.getRegistrations();
  await Promise.all(registrations.map((registration) => registration.unregister()));
  if (caches) {
    for (const name of await caches.keys()) {
      if (name.startsWith(CACHE_PREFIX)) await caches.delete(name);
    }
  }
  return registrations.length;
}
