/**
 * The session purse: the bills a player has won this session. The table's
 * count pays the winner's stack into it, the skyway's receipt pays a run's
 * bills into it (screens/play/settle.ts), and nothing spends it yet.
 *
 * sessionStorage on purpose. It survives a reload and dies with the tab, so
 * the rule that nothing persists past the tab still holds. The engine carries
 * a copy in state (`wallet`, through the table's carry); the table's screen
 * hands it in at mount and mirrors it back here whenever it changes. Nothing
 * here is a rule: the table's deposit lives in the reducer, and when a run of
 * the brawler is paid is the cabinet's (`payPurse` only adds).
 *
 * Bills alone since December 5, 2026. Until then the purse also carried a
 * coupon for B's Hits, the battle's store, as `{ bills, coupon }`. A purse a
 * tab stored in that shape still reads: its bills are kept and the coupon is
 * ignored, by the creator's requirements for retiring the battle ("an old tab
 * purse retains its bills and ignores a retired coupon"). The next write
 * stores the bills alone.
 *
 * NEVER DIE GUY
 */

import { useSyncExternalStore } from 'react';

export interface Purse {
  bills: number;
}

const KEY = 'ndg_session_purse';
const EMPTY: Purse = { bills: 0 };
const listeners = new Set<() => void>();
let cached: Purse | null = null;

function store(): Storage | null {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage;
  } catch {
    return null;
  }
}

/** Whatever was stored, made safe: whole non-negative bills, and nothing else of it. */
function normalise(value: unknown): Purse {
  if (!value || typeof value !== 'object') return EMPTY;
  const bills = Number((value as { bills?: unknown }).bills);
  return { bills: Number.isFinite(bills) && bills > 0 ? Math.floor(bills) : 0 };
}

export function readPurse(): Purse {
  if (cached) return cached;
  try {
    const raw = store()?.getItem(KEY);
    cached = normalise(raw ? JSON.parse(raw) : null);
  } catch {
    cached = EMPTY;
  }
  return cached;
}

export function writePurse(purse: Purse): void {
  const next = normalise(purse);
  const current = readPurse();
  if (current.bills === next.bills) return;
  cached = next;
  try {
    store()?.setItem(KEY, JSON.stringify(next));
  } catch {
    // A blocked store keeps the in-memory copy for the tab; nothing else to do.
  }
  listeners.forEach((listener) => listener());
}

/** Pays bills in: the purse's count and these, in one write. Returns the purse as it then stands. */
export function payPurse(bills: number): Purse {
  const paid = Number.isFinite(bills) && bills > 0 ? Math.floor(bills) : 0;
  if (paid > 0) writePurse({ bills: readPurse().bills + paid });
  return readPurse();
}

export function subscribePurse(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePurse(): Purse {
  return useSyncExternalStore(subscribePurse, readPurse, readPurse);
}

/** Tests only: forget the cached read so the next one hits the store again. */
export function forgetPurse(): void {
  cached = null;
}
