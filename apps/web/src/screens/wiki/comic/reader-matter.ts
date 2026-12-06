import type { Spread } from '../../../../../../content/wiki/types';
import { inAppAssetFor, type InAppLibrary } from '../../../../../../content/wiki/in-app.ts';
import { currentPageId } from './reader-state';

/**
 * The pages of the book that are not numbered spreads.
 *
 * These are drawn pages, not typeset ones: the cover, the property and title
 * leaves, the contents spread, the end of the volume, the author page, the
 * in-world ad pages, the copyright page. Each is routed like any other page,
 * through an artwork slot, and since November 11, 2026 the hosted set holds
 * only the ones the creator has drawn and checked.
 *
 * Matter is not part of `content.spreads`. The count of drawn spreads stays
 * what it is whatever is added here, which is what the shelf reports and what
 * the wiki cites. A matter page exists only when artwork is assigned to its
 * slot, so an unfilled slot is an absent page rather than an empty one. On a
 * hosted origin the private library is empty and the committed hosted
 * manifest (`content/wiki/hosted-art.json`) is what fills the slots.
 *
 * The two blank pages in the handover, BM01 page break and BM06 blank back
 * cover, are deliberately not here. They are trim in a printed book and dead
 * turns in a reader.
 */

export type MatterPlace = 'front' | 'back';

export interface MatterSpec {
  /** Reading id. Appears in shared links as `/read?spread=v1-bm00`. */
  id: string;
  /** Artwork destination in the review ledger and the CMS. */
  slot: string;
  /** What the contents list, the filmstrip, and the toolbar call this page. */
  label: string;
  place: MatterPlace;
  /**
   * Sits directly after this drawn spread instead of before or after the whole
   * book. Front matter is not one block: the title and copyright spread is
   * itself the first drawn spread, and the contents belongs behind it. A page
   * whose anchor is not in this build is dropped rather than floated to the
   * edge of the book.
   */
  after?: string;
  /**
   * Sits directly before this drawn spread when the build has it, and in its
   * own place otherwise. The end of the volume is back matter, and the
   * epilogue is a drawn spread that follows it.
   */
  before?: string;
  /** The drawing itself carries bracketed placeholder copy. */
  draft?: boolean;
}

/** Matter sits outside the page count: `page` is 0 and it names itself by label. */
export interface MatterPage extends Spread, MatterSpec {
  matter: true;
}

export type ReaderPage = Spread | MatterPage;

export function isMatter(page: ReaderPage): page is MatterPage {
  return 'matter' in page;
}

/**
 * In book order. The back matter follows the handover's own BM numbering,
 * which is the order the creator bound them in.
 */
export const MATTER: MatterSpec[] = [
  { id: 'v1-cover', slot: 'matter:v1-cover', label: 'Cover', place: 'front' },
  { id: 'v1-fm01', slot: 'matter:v1-fm01', label: 'Property of HERO CORP', place: 'front' },
  { id: 'v1-fm02', slot: 'matter:v1-fm02', label: 'Title page', place: 'front' },
  // v1-001 is the title and copyright spread, so the contents follows it the
  // way it does in the book rather than opening the reader.
  { id: 'v1-contents', slot: 'matter:v1-contents', label: 'Contents', place: 'front', after: 'v1-001' },
  // The epilogue (v1-143, his page 138) follows the end of the volume, as he
  // numbered them on November 14, 2026.
  { id: 'v1-bm00', slot: 'matter:v1-bm00', label: 'End of Volume 1', place: 'back', before: 'v1-143' },
  { id: 'v1-bm02', slot: 'matter:v1-bm02', label: 'About the author', place: 'back', draft: true },
  { id: 'v1-bm03', slot: 'matter:v1-bm03', label: 'Advertisements', place: 'back' },
  { id: 'v1-bm04', slot: 'matter:v1-bm04', label: 'Advertisements', place: 'back' },
  { id: 'v1-bm05', slot: 'matter:v1-bm05', label: 'Copyright', place: 'back', draft: true },
];

/**
 * The reading sequence: front matter, the drawn book, back matter.
 *
 * A matter page takes its page shape from the assigned artwork rather than
 * from the spread manifest, which only describes the drawn spreads. It inherits the
 * issue number of the artwork it sits against so the reader's per-issue
 * preloading still has a real issue to warm when a shared link lands on the
 * cover or on an ad page.
 */
export interface MatterArtSize {
  width: number;
  height: number;
}

export function buildReaderPages(
  spreads: Spread[],
  library: InAppLibrary,
  hosted: Record<string, MatterArtSize> = {},
): ReaderPage[] {
  if (!spreads.length) return [];
  const first = spreads[0];
  const last = spreads[spreads.length - 1];
  const built = MATTER.flatMap((spec): MatterPage[] => {
    const art: MatterArtSize | undefined = inAppAssetFor(library, spec.slot) ?? hosted[spec.slot];
    const anchor = spec.after ? spreads.find((spread) => spread.id === spec.after) : undefined;
    if (!art || (spec.after && !anchor)) return [];
    const before = spec.before && spreads.some((spread) => spread.id === spec.before) ? spec.before : undefined;
    return [{
      ...spec,
      before,
      matter: true as const,
      order: 0,
      page: 0,
      pages: 1,
      issue: anchor ? anchor.issue : spec.place === 'front' ? first.issue : last.issue,
      width: art.width,
      height: art.height,
    }];
  });
  const loose = (place: MatterPlace) => built.filter((page) => page.place === place && !page.after && !page.before);
  return [
    ...loose('front'),
    ...spreads.flatMap((spread) => [
      ...built.filter((page) => page.before === spread.id),
      spread,
      ...built.filter((page) => page.after === spread.id),
    ]),
    ...loose('back'),
  ];
}

export function matterPages(pages: ReaderPage[]): MatterPage[] {
  return pages.filter(isMatter);
}

/**
 * The drawn spread a page belongs to: itself for a spread, the spread the
 * matter leads into or out of otherwise.
 *
 * Anything that counts or warms the book proper asks this rather than treating
 * a matter id as a missing spread. It is also how a reader who stopped on an
 * ad page still gets Continue on the shelf.
 */
export function nearestSpread(pages: ReaderPage[], id: string | null | undefined): Spread | undefined {
  // A retired page answers for the page that took its place (RETIRED_PAGES).
  const current = currentPageId(pages, id);
  const index = pages.findIndex((page) => page.id === current);
  if (index === -1) return undefined;
  const page = pages[index];
  if (!isMatter(page)) return page;
  const after = pages.slice(index + 1).find((candidate) => !isMatter(candidate));
  // An anchored page belongs to the spread it follows, so it reads backwards
  // even though it is front matter.
  if (page.place === 'front' && !page.after && after) return after;
  const before = [...pages.slice(0, index)].reverse().find((candidate) => !isMatter(candidate));
  return before || after;
}
