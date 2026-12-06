import workshop from 'virtual:ndg-workshop-art';
import { artFor, hostedArtFor, hostedSliverFor, sliverFor } from '../../../../../../content/wiki/hosted-art';

/**
 * The reader's workshop edition: newer pages for previews, staging and local
 * builds, never production. `virtual:ndg-workshop-art` is the slimmed
 * manifest when the build carries the edition and `null` when it does not
 * (scripts/wiki/workshop-art.mjs), and `__WORKSHOP_ART__` lets a production
 * build drop this module's branches with it.
 */
export const workshopArt = __WORKSHOP_ART__ ? workshop : null;

/** An edition with no pages is no edition: the book is the creator's own set, and the switch has nothing to show. */
export const hasWorkshopArt = !!workshopArt && Object.keys(workshopArt.slots).length > 0;

/** The reader's choice, remembered on this device. */
export const WORKSHOP_ART_KEY = 'ndg-reader-workshop-art-v1';

/** On wherever the edition exists; '0' is the one stored value that turns it off. */
export const readWorkshopChoice = (stored: string | null) => hasWorkshopArt && stored !== '0';

export const workshopArtFor = (slot: string, thumbnail = false) => workshopArt ? artFor(workshopArt, slot, thumbnail) : undefined;

export const workshopSliverFor = (slot: string) => workshopArt ? sliverFor(workshopArt, slot) : undefined;

/**
 * The filmstrip draws every page a few pixels wide, so it takes a hosted
 * set's 128px sliver, from whichever set the page's thumbnail came from, and
 * falls back to the thumbnail where a review library or a browser project has
 * replaced the hosted page.
 */
export function readerSliverFor(slot: string, thumbnail: string | undefined) {
  if (!thumbnail) return thumbnail;
  if (thumbnail === workshopArtFor(slot, true)) return workshopSliverFor(slot) ?? thumbnail;
  if (thumbnail === hostedArtFor(slot, true)) return hostedSliverFor(slot) ?? thumbnail;
  return thumbnail;
}
