import type { Spread } from '../../../../../../content/wiki/types';

/** What the shelf needs of a spread to place an issue against the saved reading position. */
export type ShelfSpread = Pick<Spread, 'order' | 'page' | 'pages'>;

export type ShelfStatus =
  | { kind: 'new'; label: 'New' }
  | { kind: 'done'; label: 'Finished' }
  | { kind: 'reading'; label: string };

/**
 * Where an issue stands, derived from the one saved reading position.
 *
 * The reader records a single spread, not a history, so this reads the book as
 * it is meant to be read: in order. Spreads are numbered across the whole
 * volume, so an issue that ends before your position has been passed, and one
 * that begins after it has not been reached. Nothing is stored per issue.
 */
export function statusFor(spreads: ShelfSpread[], resume?: ShelfSpread): ShelfStatus {
  const first = spreads[0];
  const last = spreads[spreads.length - 1];
  if (!resume || !first || !last) return { kind: 'new', label: 'New' };
  if (last.order < resume.order) return { kind: 'done', label: 'Finished' };
  if (first.order > resume.order) return { kind: 'new', label: 'New' };
  // Pages read within the issue, counted the way the reader and the wiki count.
  const at = resume.page - first.page + 1;
  return { kind: 'reading', label: `${at} of ${last.page + last.pages - first.page}` };
}
