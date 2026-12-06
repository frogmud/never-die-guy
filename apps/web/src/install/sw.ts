/**
 * The service worker: the site opens with no connection, on what was seen.
 *
 * Written by hand, with no dependency. `plugin.ts` builds this file to
 * `/sw.js` and writes the build's own file list where `BUILD_LIST` stands.
 * Which request gets which answer is `answers.ts`, and what is kept, carried
 * over and dropped at a deploy is `build-list.ts`; both load under node and
 * are tested there. This file is the part only a browser can run.
 *
 * A new deploy's worker installs beside the old one and waits: it takes over
 * on the next open, when no window of the last deploy is left, and only then
 * drops that deploy's bundles. It never skips the wait, so a page is never
 * handed another build's chunks under it.
 *
 * Registered by `register.ts`, on the website only. Nothing of the game is
 * kept beyond the files that draw it: no state passes through here.
 *
 * NEVER DIE GUY
 */
import { answerFor, cacheFor, CACHES, keepable, SHELL_PREFIX, shellCache, type Answer } from './answers.ts';
import { carriedOver, leftBehind, type BuildList } from './build-list.ts';

/** The parts of the worker's scope this file uses; the app's TypeScript reads the DOM's types, not a worker's. */
interface Waiting extends Event { waitUntil(work: Promise<unknown>): void }
interface Fetching extends Waiting { request: Request; respondWith(answer: Promise<Response>): void }
interface Told extends Waiting { data: unknown }
interface Scope {
  location: Location;
  clients: { claim(): Promise<void> };
  addEventListener(type: 'install' | 'activate', listener: (event: Waiting) => void): void;
  addEventListener(type: 'fetch', listener: (event: Fetching) => void): void;
  addEventListener(type: 'message', listener: (event: Told) => void): void;
}
const scope = self as unknown as Scope;

/** The plugin replaces this string with the list, as JSON. */
const BUILD: BuildList = JSON.parse('__NDG_BUILD_LIST__');
const ORIGIN = scope.location.origin;

const pathOf = (url: string): string => { const u = new URL(url); return u.pathname + u.search; };
const answerTo = (url: string): Answer => answerFor({ method: 'GET', url, mode: 'cors', range: false }, ORIGIN);

/** The addresses in the kept cache, as paths. */
async function keptPaths(): Promise<string[]> {
  const cache = await caches.open(CACHES.kept);
  return (await cache.keys()).map((request) => pathOf(request.url));
}

/** Fetches an address and keeps it under its answer's cache, unless a copy is there. Resolves false when it could not. */
async function keep(path: string, answer: Answer, { again = false } = {}): Promise<boolean> {
  const name = cacheFor(answer, BUILD.id);
  if (!name) return false;
  const cache = await caches.open(name);
  if (!again && await cache.match(path)) return true;
  const response = await fetch(path, again ? { cache: 'reload' } : undefined);
  if (!keepable(answer, response.status, response.headers.get('content-type'))) return false;
  await cache.put(path, response);
  return true;
}

scope.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    // The shell, whole or not at all: a worker that could not keep it does not install.
    const kept = await Promise.all(BUILD.shell.map((path) => path === '/' ? keep(path, 'shell', { again: true }) : keep(path, answerTo(ORIGIN + path))));
    if (kept.includes(false)) throw new Error('the shell could not be kept');
    // What the last deploy had kept, under this deploy's names. A miss here costs one route with no connection, not the install.
    await Promise.all(carriedOver(await keptPaths(), BUILD).map((path) => keep(path, 'kept').catch(() => false)));
  })());
});

scope.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(SHELL_PREFIX) && name !== shellCache(BUILD.id)) await caches.delete(name);
    }
    const cache = await caches.open(CACHES.kept);
    for (const path of leftBehind(await keptPaths(), BUILD)) await cache.delete(path);
    // The first worker takes the page that registered it, so what that page shows next is kept.
    await scope.clients.claim();
  })());
});

async function shell(request: Request): Promise<Response> {
  try {
    return await fetch(request);
  } catch (error) {
    const kept = await (await caches.open(shellCache(BUILD.id))).match('/');
    if (kept) return kept;
    throw error;
  }
}

async function kept(request: Request): Promise<Response> {
  const cache = await caches.open(CACHES.kept);
  const held = await cache.match(request);
  if (held) return held;
  const response = await fetch(request);
  if (keepable('kept', response.status, response.headers.get('content-type'))) await cache.put(request, response.clone());
  return response;
}

async function fresh(request: Request): Promise<Response> {
  const cache = await caches.open(CACHES.fresh);
  try {
    const response = await fetch(request);
    if (keepable('fresh', response.status, response.headers.get('content-type'))) await cache.put(request, response.clone());
    return response;
  } catch (error) {
    const held = await cache.match(request);
    if (held) return held;
    throw error;
  }
}

scope.addEventListener('fetch', (event) => {
  const { request } = event;
  const answer = answerFor({ method: request.method, url: request.url, mode: request.mode, range: request.headers.has('range') }, ORIGIN);
  if (answer === 'shell') event.respondWith(shell(request));
  else if (answer === 'kept') event.respondWith(kept(request));
  else if (answer === 'fresh') event.respondWith(fresh(request));
});

/**
 * The page that registered the first worker had already fetched what it
 * shows, before any worker could keep it. It sends those addresses here
 * (`register.ts`) and they are kept from the browser's own cache.
 */
scope.addEventListener('message', (event) => {
  const seen = (event.data as { seen?: unknown } | null)?.seen;
  if (!Array.isArray(seen)) return;
  event.waitUntil(Promise.all(seen.filter((url): url is string => typeof url === 'string').map(async (url) => {
    const answer = answerTo(url);
    if (answer === 'kept' || answer === 'fresh') await keep(pathOf(url), answer).catch(() => false);
  })));
});
