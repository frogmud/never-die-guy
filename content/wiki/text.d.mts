import type { Block, Inline } from './types';

/** Inline nodes as one line: footnote marks and reader citations dropped, trailing separators trimmed. */
export function plainText(nodes: readonly Inline[]): string;

/** The article's opening paragraph as one line, or an empty string. */
export function leadText(article: { blocks: readonly Block[] }): string;

/** The no-break space the glue writes. */
export const NO_BREAK: string;

/** Widow control: the two words before every mark, and the last two words of the run, tied with no-break spaces. Pure. */
export function glueMarks(nodes: readonly Inline[]): Inline[];

/** The last two words of a plain string tied together. */
export function glueTail(text: string): string;
