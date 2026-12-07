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
 * Since December 6, 2026 the book is read a chapter at a time, by the
 * creator's word: each chapter is a booklet that opens on its own cover and
 * property leaf and closes on two leaves of its own, and the volume read
 * straight through is the print edition's. So matter belongs to a chapter.
 * His final pages also carry chapter 8's two page breaks, which he put in that
 * order ("this is the correct order and format").
 */

export type MatterPlace = 'front' | 'back';

export interface MatterSpec {
  /** Reading id. Appears in shared links as `/read?spread=v1-bm00`. */
  id: string;
  /** Artwork destination in the review ledger and the CMS. */
  slot: string;
  /** What the contents list, the filmstrip, and the toolbar call this page. */
  label: string;
  /** Opens or closes its chapter (or, with no chapter, the book). */
  place: MatterPlace;
  /** The chapter the page opens or closes. Without one, front matter opens the first chapter and back matter closes the last. */
  chapter?: number;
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
 * In reading order within each chapter: the cover, the property leaf (and in
 * chapter 1 the contents), the chapter's spreads, then the two closing leaves.
 * Chapter 8 also carries the end of the volume and his two page breaks around
 * the epilogue: 106, End of Volume 1, a break, the lunch (v1-143), the silent
 * aftermath (v1-154), a break, as his drop of December 6, 2026 orders them.
 *
 * Every slot is written out, because prepare-workshop-art.mjs reads this file
 * for `slot: 'matter:…'` to know which matter pages may be hosted.
 * The volume's own front (v1-cover, v1-fm01, v1-fm02) and the back pages that
 * were never drawn (v1-bm02 to v1-bm05) are retired (RETIRED_PAGES).
 */
export const MATTER: MatterSpec[] = [
  { id: 'v1-c1-cover', slot: 'matter:v1-c1-cover', label: 'Cover', place: 'front', chapter: 1 },
  { id: 'v1-c1-leaf', slot: 'matter:v1-c1-leaf', label: 'Property of HERO CORP', place: 'front', chapter: 1 },
  { id: 'v1-contents', slot: 'matter:v1-contents', label: 'Contents', place: 'front', chapter: 1 },
  { id: 'v1-c1-back1', slot: 'matter:v1-c1-back1', label: 'Never Die Guy', place: 'back', chapter: 1 },
  { id: 'v1-c1-back2', slot: 'matter:v1-c1-back2', label: 'Credits', place: 'back', chapter: 1 },
  { id: 'v1-c2-cover', slot: 'matter:v1-c2-cover', label: 'Cover', place: 'front', chapter: 2 },
  { id: 'v1-c2-leaf', slot: 'matter:v1-c2-leaf', label: 'Property of HERO CORP', place: 'front', chapter: 2 },
  { id: 'v1-c2-back1', slot: 'matter:v1-c2-back1', label: 'Never Die Guy', place: 'back', chapter: 2 },
  { id: 'v1-c2-back2', slot: 'matter:v1-c2-back2', label: 'Credits', place: 'back', chapter: 2 },
  { id: 'v1-c3-cover', slot: 'matter:v1-c3-cover', label: 'Cover', place: 'front', chapter: 3 },
  { id: 'v1-c3-leaf', slot: 'matter:v1-c3-leaf', label: 'Property of HERO CORP', place: 'front', chapter: 3 },
  { id: 'v1-c3-back1', slot: 'matter:v1-c3-back1', label: 'Never Die Guy', place: 'back', chapter: 3 },
  { id: 'v1-c3-back2', slot: 'matter:v1-c3-back2', label: 'Credits', place: 'back', chapter: 3 },
  { id: 'v1-c4-cover', slot: 'matter:v1-c4-cover', label: 'Cover', place: 'front', chapter: 4 },
  { id: 'v1-c4-leaf', slot: 'matter:v1-c4-leaf', label: 'Property of HERO CORP', place: 'front', chapter: 4 },
  { id: 'v1-c4-back1', slot: 'matter:v1-c4-back1', label: 'Never Die Guy', place: 'back', chapter: 4 },
  { id: 'v1-c4-back2', slot: 'matter:v1-c4-back2', label: 'Credits', place: 'back', chapter: 4 },
  { id: 'v1-c5-cover', slot: 'matter:v1-c5-cover', label: 'Cover', place: 'front', chapter: 5 },
  { id: 'v1-c5-leaf', slot: 'matter:v1-c5-leaf', label: 'Property of HERO CORP', place: 'front', chapter: 5 },
  { id: 'v1-c5-back1', slot: 'matter:v1-c5-back1', label: 'Never Die Guy', place: 'back', chapter: 5 },
  { id: 'v1-c5-back2', slot: 'matter:v1-c5-back2', label: 'Credits', place: 'back', chapter: 5 },
  { id: 'v1-c6-cover', slot: 'matter:v1-c6-cover', label: 'Cover', place: 'front', chapter: 6 },
  { id: 'v1-c6-leaf', slot: 'matter:v1-c6-leaf', label: 'Property of HERO CORP', place: 'front', chapter: 6 },
  { id: 'v1-c6-back1', slot: 'matter:v1-c6-back1', label: 'Never Die Guy', place: 'back', chapter: 6 },
  { id: 'v1-c6-back2', slot: 'matter:v1-c6-back2', label: 'Credits', place: 'back', chapter: 6 },
  { id: 'v1-c7-cover', slot: 'matter:v1-c7-cover', label: 'Cover', place: 'front', chapter: 7 },
  { id: 'v1-c7-leaf', slot: 'matter:v1-c7-leaf', label: 'Property of HERO CORP', place: 'front', chapter: 7 },
  { id: 'v1-c7-back1', slot: 'matter:v1-c7-back1', label: 'Never Die Guy', place: 'back', chapter: 7 },
  { id: 'v1-c7-back2', slot: 'matter:v1-c7-back2', label: 'Credits', place: 'back', chapter: 7 },
  { id: 'v1-c8-cover', slot: 'matter:v1-c8-cover', label: 'Cover', place: 'front', chapter: 8 },
  { id: 'v1-c8-leaf', slot: 'matter:v1-c8-leaf', label: 'Property of HERO CORP', place: 'front', chapter: 8 },
  { id: 'v1-bm00', slot: 'matter:v1-bm00', label: 'End of Volume 1', place: 'back', chapter: 8, before: 'v1-143' },
  { id: 'v1-c8-break1', slot: 'matter:v1-c8-break1', label: 'Page break', place: 'back', chapter: 8, before: 'v1-143' },
  { id: 'v1-c8-break2', slot: 'matter:v1-c8-break2', label: 'Page break', place: 'back', chapter: 8, after: 'v1-154' },
  { id: 'v1-c8-back1', slot: 'matter:v1-c8-back1', label: 'Never Die Guy', place: 'back', chapter: 8 },
  { id: 'v1-c8-back2', slot: 'matter:v1-c8-back2', label: 'Credits', place: 'back', chapter: 8 },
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
  const chapters = [...new Set(spreads.map((spread) => spread.issue))];
  const built = MATTER.flatMap((spec): MatterPage[] => {
    const art: MatterArtSize | undefined = inAppAssetFor(library, spec.slot) ?? hosted[spec.slot];
    const anchor = spec.after ? spreads.find((spread) => spread.id === spec.after) : undefined;
    if (!art || (spec.after && !anchor)) return [];
    if (spec.chapter !== undefined && !chapters.includes(spec.chapter)) return [];
    const before = spec.before && spreads.some((spread) => spread.id === spec.before) ? spec.before : undefined;
    return [{
      ...spec,
      before,
      matter: true as const,
      order: 0,
      page: 0,
      pages: 1,
      issue: anchor ? anchor.issue : spec.chapter ?? (spec.place === 'front' ? first.issue : last.issue),
      width: art.width,
      height: art.height,
    }];
  });
  // Unanchored matter opens or closes its chapter.
  const loose = (place: MatterPlace, issue: number) =>
    built.filter((page) => page.place === place && !page.after && !page.before && page.issue === issue);
  return chapters.flatMap((issue) => [
    ...loose('front', issue),
    ...spreads.filter((spread) => spread.issue === issue).flatMap((spread) => [
      ...built.filter((page) => page.before === spread.id),
      spread,
      ...built.filter((page) => page.after === spread.id),
    ]),
    ...loose('back', issue),
  ]);
}

/**
 * One chapter's pages, in reading order: what the reader turns through. The
 * book is read a chapter at a time since December 6, 2026; the volume straight
 * through is the print edition's.
 */
export function chapterOf(pages: ReaderPage[], issue: number): ReaderPage[] {
  return pages.filter((page) => page.issue === issue);
}

/** The chapters in reading order, each with the page it opens on (its cover when it has one). */
export function chapterOpenings(pages: ReaderPage[]): { issue: number; opening: ReaderPage }[] {
  const seen = new Map<number, ReaderPage>();
  for (const page of pages) if (!seen.has(page.issue)) seen.set(page.issue, page);
  return [...seen].map(([issue, opening]) => ({ issue, opening }));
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
