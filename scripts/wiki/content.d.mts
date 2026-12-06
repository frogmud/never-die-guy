import type { ReaderContent, Spread, WikiContent } from '../../content/wiki/types';

export function wikiContentPlugin(): any;

/** A spread as a snapshot carries it: one cut before spreads carried page numbers lacks `page` and `pages`. */
export type SnapshotSpread = Omit<Spread, 'page' | 'pages'> & Partial<Pick<Spread, 'page' | 'pages'>>;

/** Fills in `page` and `pages` where a spread lacks them, by compileContent's rule; returns `spreads` itself when none does. */
export function numberPages(spreads: readonly SnapshotSpread[], hostedSlots: Record<string, { width: number; height: number }>): Spread[];

/** The shelf's and the reader's slice of the compiled wiki (`virtual:ndg-reader`): the spreads and the issue guides' lead lines. */
export function readerContent(content: WikiContent): ReaderContent;
/** Throws when the compiled content carries an unresolved wiki link; `prepare-release.mjs` runs it before writing a snapshot. */
export function refuseUnresolved(content: { unresolved?: string[] }): void;
