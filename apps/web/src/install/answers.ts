/**
 * Which request gets which answer from the service worker.
 *
 * The worker (`sw.ts`) only carries these out; the deciding is here, in a
 * module that loads under node, so `install.test.ts` can ask it about every
 * kind of address the site serves. There are four answers:
 *
 * - `shell`: a navigation. The network first, so a deploy is seen on the next
 *   open; with no connection, the kept `index.html`.
 * - `kept`: a file whose address never serves different bytes (the hashed
 *   bundles, `/fonts/` and `/comic/`, each immutable for a year in
 *   `vercel.json`). The cache first, the network once.
 * - `fresh`: a picture whose address can be redrawn under it (the wiki's, the
 *   logos, Help's). The network as before, with a copy kept for when there is
 *   no connection.
 * - `pass`: everything else. The worker does not touch it.
 *
 * NEVER DIE GUY
 */

export type Answer = 'shell' | 'kept' | 'fresh' | 'pass';

/** What the worker reads off a request before deciding. */
export interface Asked {
  method: string;
  url: string;
  /** `request.mode`; a navigation is `navigate`. */
  mode: string;
  /** Whether the request carries a Range header: a clip being scrubbed, never answered from a whole kept copy. */
  range: boolean;
}

/** A bundled file under its hashed name, as `vercel.json` caches it for a year. */
const HASHED = /^\/assets\/[^/]*-[A-Za-z0-9_-]{8}\.[a-z0-9]+$/;
/** A clip is streamed in ranges and is never kept whole. */
const CLIP = /\.(mp4|webm)$/;
/** An address that names a file, which a navigation to it should fetch as that file. */
const FILE = /\.[a-z0-9]{2,11}$/i;

const KEPT_UNDER = ['/fonts/', '/comic/'];
const FRESH_UNDER = ['/assets/wiki/', '/assets/help/', '/assets/before/', '/logos/', '/icons/'];

export function answerFor(asked: Asked, origin: string): Answer {
  if (asked.method !== 'GET' || asked.range) return 'pass';
  let url: URL;
  try { url = new URL(asked.url); } catch { return 'pass'; }
  if (url.origin !== origin) return 'pass';
  const path = url.pathname;
  if (asked.mode === 'navigate') return FILE.test(path) ? 'pass' : 'shell';
  if (CLIP.test(path)) return 'pass';
  if (HASHED.test(path)) return 'kept';
  if (KEPT_UNDER.some((under) => path.startsWith(under))) return 'kept';
  if (FRESH_UNDER.some((under) => path.startsWith(under))) return 'fresh';
  return 'pass';
}

/**
 * Whether a response may be kept. The host answers an address it has no file
 * for with `index.html` and a 200, so a bundle that has left the deploy comes
 * back as a page: keeping that would hand HTML to a script tag for good.
 */
export function keepable(answer: Answer, status: number, contentType: string | null): boolean {
  if (status !== 200) return false;
  if (answer === 'shell') return true;
  return !(contentType ?? '').toLowerCase().startsWith('text/html');
}

/** The caches. The shell's carries the build's id and goes with its deploy; the others outlive deploys. */
export const SHELL_PREFIX = 'ndg-shell-';
export const CACHES = { kept: 'ndg-kept', fresh: 'ndg-fresh' } as const;
export const shellCache = (id: string): string => `${SHELL_PREFIX}${id}`;

/** The cache an answer's copy lives in. */
export function cacheFor(answer: Answer, id: string): string | null {
  if (answer === 'shell') return shellCache(id);
  if (answer === 'kept') return CACHES.kept;
  if (answer === 'fresh') return CACHES.fresh;
  return null;
}
