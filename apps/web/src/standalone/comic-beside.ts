/**
 * Whether the comic is here to open: this build has a book on its shelf, and
 * its pages are beside the game.
 *
 * The standalone game is one file, and the pages are a folder next to it
 * (`comic/`, the reader's own files as the website serves them; a zip of the
 * game alone has none, and an app carries them in its bundle). A page opened
 * from a disk cannot list a folder or fetch from one, but it can ask for a
 * picture: the first page's sliver, the smallest file of the set (128px). It
 * loads, and the comic is here; it fails, and the start screen keeps its way
 * into the comic to itself. Asked once for the life of the page.
 *
 * A build whose shelf is empty asks for nothing. The shelf lists an issue by
 * its guide, and until a channel releases the guides it says the book is on
 * its way, as the website's does; a start screen that led there would lead
 * nowhere. `NDG_WIKI_CHANNEL` picks the channel, as for the website's build.
 *
 * A browser reports the picture that is not there as a failed load, and
 * apps/game-computer/offline-launch-check.mjs allows that one address for it.
 *
 * NEVER DIE GUY
 */

import { useEffect, useState } from 'react';
import content from 'virtual:ndg-reader';
import { hostedSliverFor } from '../../../../content/wiki/hosted-art';

/** The shelf's own rule (ComicShelf.tsx): an issue is on it when its guide is released and it has a spread. */
const shelved = content.issues.some((issue) => content.spreads.some((spread) => spread.issue === issue.issue));

/** The picture asked for: the first hosted spread's sliver, or nothing when the build has no book to open. */
export const COMIC_PROBE = shelved
  ? content.spreads.map((spread) => hostedSliverFor(`reader:${spread.id}`)).find(Boolean)
  : undefined;

let asked: Promise<boolean> | undefined;

export function comicBeside(): Promise<boolean> {
  return (asked ??= new Promise((resolve) => {
    if (!COMIC_PROBE || typeof Image === 'undefined') { resolve(false); return; }
    const picture = new Image();
    picture.onload = () => resolve(true);
    picture.onerror = () => resolve(false);
    picture.src = COMIC_PROBE;
  }));
}

/** False until the folder has answered, so the way in never shows and then goes. */
export function useComicBeside(): boolean {
  const [beside, setBeside] = useState(false);
  useEffect(() => {
    let mounted = true;
    void comicBeside().then((found) => { if (mounted && found) setBeside(true); });
    return () => { mounted = false; };
  }, []);
  return beside;
}
