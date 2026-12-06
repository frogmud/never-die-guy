/**
 * How the Diepedia index orders its articles. One choice, held across the
 * tabs (creator, September 26, 2026: the A to Z strip was twenty-seven
 * targets that only worked under All and forgot themselves on every tab, so
 * finding an article was slower than it looked). The table's column headers
 * and the Sort control write the same state.
 */

import type { Article } from '../../../../../content/wiki/types';
import type { SortConfig } from '../../components/ds';
import { groups } from './comic/groups';

/** A chosen order; the table's SortConfig allows null for no sort, this index always has one. */
export type Sort = NonNullable<SortConfig>;

export type SortKey = 'name-asc' | 'name-desc' | 'category' | 'first';

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'name-asc', label: 'Name, A to Z' },
  { value: 'name-desc', label: 'Name, Z to A' },
  { value: 'category', label: 'Category' },
  { value: 'first', label: 'First appears' },
];

export const sortKeyOf = (config: Sort): SortKey =>
  config.column === 'category' ? 'category' : config.column === 'first' ? 'first' : config.direction === 'desc' ? 'name-desc' : 'name-asc';

export const configOf = (key: SortKey): Sort =>
  key === 'category' ? { column: 'category', direction: 'asc' }
    : key === 'first' ? { column: 'first', direction: 'asc' }
    : { column: 'name', direction: key === 'name-desc' ? 'desc' : 'asc' };

/** The option's label for the sort chip. */
export const sortLabel = (config: Sort): string => SORT_OPTIONS.find((o) => o.value === sortKeyOf(config))?.label ?? '';

export const sameSort = (a: Sort, b: Sort): boolean => a.column === b.column && a.direction === b.direction;

const SORT_STORAGE_KEY = 'ndg-wiki-sort';

/** The sort chosen this session, if any. Session storage: it ends with the tab. */
export function readSort(): Sort | null {
  try {
    const key = sessionStorage.getItem(SORT_STORAGE_KEY);
    return key && SORT_OPTIONS.some((o) => o.value === key) ? configOf(key as SortKey) : null;
  } catch { return null; }
}

export function writeSort(sort: Sort | null): void {
  try {
    if (sort) sessionStorage.setItem(SORT_STORAGE_KEY, sortKeyOf(sort));
    else sessionStorage.removeItem(SORT_STORAGE_KEY);
  } catch { /* storage blocked: the choice lasts the page */ }
}

/** What a tab orders by until the reader chooses: issue guides by issue, the rest by name. */
export const defaultSort = (tab: string): Sort => (tab === 'issues' ? { column: 'first', direction: 'asc' } : { column: 'name', direction: 'asc' });

type Sortable = Pick<Article, 'name' | 'category' | 'firstAppearance'>;

export function compareArticles(config: Sort): (a: Sortable, b: Sortable) => number {
  const dir = config.direction === 'asc' ? 1 : -1;
  return (a, b) => {
    if (config.column === 'category') {
      const c = (groups[a.category] || a.category).localeCompare(groups[b.category] || b.category);
      return c !== 0 ? c * dir : a.name.localeCompare(b.name);
    }
    if (config.column === 'first') {
      const f = ((a.firstAppearance?.number ?? 99) - (b.firstAppearance?.number ?? 99)) * dir;
      return f !== 0 ? f : a.name.localeCompare(b.name);
    }
    return a.name.localeCompare(b.name) * dir;
  };
}
