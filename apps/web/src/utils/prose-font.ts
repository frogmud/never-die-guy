/**
 * The article face, in before the article.
 *
 * Wiki prose is set in a cut the shell never draws (Book until November 21,
 * 2026; NDG Sans Light since, `--type-prose` in styles/type-tokens.css), so
 * the browser used to fetch it only once an article's text was on the page: the
 * article painted in the fallback face and every paragraph wrapped again a
 * moment later, moving the pictures and everything under them (measured
 * November 18, 2026: a layout shift of 0.09 to 0.22 on a desk).
 *
 * `proseFont()` starts that fetch, once. The wiki's routes call it beside
 * their own import: the index so the file is in the cache before an article
 * is opened, the article so its first paint is in its own face. The article
 * waits for it, but never past `PROSE_FONT_WAIT_MS`; on a slow line the text
 * shows in the fallback as before. Not a preload in index.html: that would
 * add the file to every first screen, the game's included.
 *
 * NEVER DIE GUY
 */

/** The longest an article is held for its face. */
export const PROSE_FONT_WAIT_MS = 400;

/** The reading cut as its sheet declares it (styles/ndg-faces.css). */
const PROSE_FACE = '300 1em "NDG Sans"';

let started: Promise<unknown> | null = null;

/** Starts the article face's fetch (once) and resolves when it is in, or after the wait. */
export function proseFont(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts?.load) return Promise.resolve();
  started ??= document.fonts.load(PROSE_FACE).catch(() => undefined);
  return Promise.race([
    started.then(() => undefined),
    new Promise<void>((resolve) => setTimeout(resolve, PROSE_FONT_WAIT_MS)),
  ]);
}
