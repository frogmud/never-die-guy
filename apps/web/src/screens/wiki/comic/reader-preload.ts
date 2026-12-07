type Progress = (done: number, total: number) => void;

// Route changes remount ReaderArtwork. Keep the browser's result outside React
// so a page that was loaded on the shelf paints as ready on its first reader
// frame instead of briefly showing the numbered loading card again.
const ready = new Set<string>();
const pending = new Map<string, Promise<boolean>>();

// A request that neither loads nor errors (a dev server restarted mid-response,
// a network where onerror never fires) must settle anyway: the preparing
// overlay awaits these promises, and an unsettled one would pin it forever.
const PRELOAD_TIMEOUT_MS = 20000;

/**
 * How long the page showing may stand in for one that has not decoded
 * (reader-hold.ts). Past it the page turned to shows as it is, with its
 * loading card, so a slow connection still says what it is doing.
 */
export const HOLD_LIMIT_MS = 1200;

export function isReaderImageReady(src: string | undefined): boolean {
  return !!src && ready.has(src);
}

export function markReaderImageReady(src: string): void {
  ready.add(src);
}

export function preloadReaderImage(src: string, priority: 'auto' | 'low' = 'auto'): Promise<boolean> {
  if (ready.has(src)) return Promise.resolve(true);
  const existing = pending.get(src);
  if (existing) return existing;

  const request = new Promise<boolean>((resolve) => {
    const image = new Image();
    if (priority === 'low') image.fetchPriority = 'low';
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const finish = (loaded: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (loaded) ready.add(src);
      resolve(loaded);
    };
    timer = setTimeout(() => finish(false), PRELOAD_TIMEOUT_MS);

    // Loaded, not decoded. A spread decodes to 2048 x 1536 x 4 bytes, 12.6 MB,
    // and this image is thrown away: measured on a phone-sized Chromium
    // (September 30, 2026), the reader's own <img> fetches the page again from
    // the HTTP cache and decodes its own copy, so a decode() here was never the
    // one painted, and warming issue 1 held about 350 MB of pixels nothing
    // showed. What keeps a page off the loading card is its bytes being cached;
    // the reader's <img> decodes the page it shows.
    image.onload = () => finish(image.naturalWidth > 0);
    image.onerror = () => finish(false);
    image.src = src;
  }).finally(() => pending.delete(src));

  pending.set(src, request);
  return request;
}

export async function preloadReaderImages(
  sources: (string | undefined)[],
  { concurrency = 4, onProgress }: { concurrency?: number; onProgress?: Progress } = {}
): Promise<void> {
  const unique = uniqueSources(sources);
  let next = 0;
  let done = 0;
  onProgress?.(0, unique.length);

  const worker = async () => {
    while (next < unique.length) {
      const src = unique[next++];
      await preloadReaderImage(src);
      done += 1;
      onProgress?.(done, unique.length);
    }
  };

  // Someone is waiting on these pages (the preparing overlay, or the reader's
  // turn window), so the background queue holds back until they are in.
  foreground += 1;
  try {
    await Promise.all(
      Array.from({ length: Math.min(Math.max(1, concurrency), unique.length) }, worker)
    );
  } finally {
    foreground -= 1;
    pump();
  }
}

function uniqueSources(sources: (string | undefined)[]): string[] {
  return [...new Set(sources.filter((src): src is string => !!src))];
}

/**
 * The rest of an issue, loading behind the reader.
 *
 * The preparing overlay waits only for where the reader starts; everything
 * else in the issue comes in here, loaded and not decoded like any warmed
 * page, two at a time at low priority so it never competes with the page on
 * screen, and not at all while a foreground batch (the overlay or the turn
 * window) is still loading. Each call puts its pages at the front in the order
 * given, so a turn or a jump moves the queue to what the reader needs next;
 * pages queued before and not yet requested keep their order behind them.
 */
const BACKGROUND_CONCURRENCY = 2;
const queue: string[] = [];
let foreground = 0;
let background = 0;

export function queueReaderImages(sources: (string | undefined)[], { replace = false }: { replace?: boolean } = {}): void {
  const first = uniqueSources(sources).filter((src) => !ready.has(src));
  const moved = new Set(first);
  // A capped queue (a phone, a slow connection) is replaced, not added to:
  // pages queued for a place the reader has left are not worth their bytes.
  queue.splice(0, queue.length, ...first, ...(replace ? [] : queue.filter((src) => !moved.has(src))));
  pump();
}

/**
 * Drop whatever the background queue has not asked for yet. The reader calls
 * it when it unmounts, so a walk to the wiki does not go on downloading the
 * issue. A request already in flight finishes; its bytes are cached.
 */
export function clearReaderQueue(): void {
  queue.length = 0;
}

/**
 * How many pages of the issue load behind the reader, counted from the page
 * it is on (the turn window's four included). A page of the November 11 book
 * averages 850 KB, so the whole issue is about 24 MB: fine on a desk, not on
 * a phone's connection. Nothing is re-encoded; this only decides how far
 * ahead the reader fetches.
 *
 * - Save-Data, or a connection the browser calls 2g: nothing past the turn window.
 * - A phone: the turn window and four pages past it, moved along on every turn.
 * - Otherwise: the whole issue, as before (`undefined`).
 */
export const HANDHELD_AHEAD = 8;
export function backgroundAhead(env: { saveData?: boolean; effectiveType?: string; handheld: boolean }): number | undefined {
  if (env.saveData || env.effectiveType === 'slow-2g' || env.effectiveType === '2g') return 0;
  return env.handheld ? HANDHELD_AHEAD : undefined;
}

function pump(): void {
  while (foreground === 0 && background < BACKGROUND_CONCURRENCY && queue.length) {
    const src = queue.shift()!;
    if (ready.has(src) || pending.has(src)) continue;
    background += 1;
    void preloadReaderImage(src, 'low').finally(() => {
      background -= 1;
      pump();
    });
  }
}

type ReadingPage = { id: string; issue: number };

/**
 * Where the reader starts: the page it lands on, the three after it and the
 * one before. These are the pages the reader keeps hot on every turn, and all
 * the preparing overlay counts and waits for.
 */
export function turnWindow<T>(pages: T[], index: number): T[] {
  if (index < 0 || index >= pages.length) return [];
  return [index, index + 1, index + 2, index + 3, index - 1]
    .filter((at) => at >= 0 && at < pages.length)
    .map((at) => pages[at]);
}

/**
 * The landing page's issue in reading order from there: on to the end of the
 * issue, then back round to its start. Matter carries the issue of the
 * artwork it sits against, so the cover and the contents belong to issue 1.
 */
export function issueFrom<T extends ReadingPage>(pages: T[], id: string): T[] {
  const at = pages.findIndex((page) => page.id === id);
  if (at < 0) return [];
  const issue = pages[at].issue;
  return [...pages.slice(at), ...pages.slice(0, at)].filter((page) => page.issue === issue);
}
