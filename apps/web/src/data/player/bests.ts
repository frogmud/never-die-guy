/**
 * The tab's bests: for each lead of the brawler, the best skyway clear this
 * session. The creator's Play route requirements (December 4, 2026): on the
 * site "skyway bests last for the tab", by the comparison his records use,
 * fewest continues, then most bills, then the fastest time.
 *
 * sessionStorage on purpose, as the purse is (wallet.ts): a best survives a
 * reload and dies with the tab, so nothing of the game persists past the tab.
 * Only a clear is a best. A run that is lost is never one, whatever it picked
 * up.
 *
 * NEVER DIE GUY
 */

/** A clear's figures, the game's own: the bills, the continues, the time in the game's steps and as the game writes it. */
export interface RunLine {
  bills: number;
  continues: number;
  frames: number;
  time: string;
}

export type Bests = Record<string, RunLine>;

const KEY = 'ndg_session_bests';
const EMPTY: Bests = {};
let cached: Bests | null = null;

function store(): Storage | null {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage;
  } catch {
    return null;
  }
}

const whole = (value: unknown) => typeof value === 'number' && Number.isInteger(value) && value >= 0;

/** A stored line made safe, or nothing: whole figures and a time that reads as one. */
function line(value: unknown): RunLine | null {
  if (!value || typeof value !== 'object') return null;
  const { bills, continues, frames, time } = value as Record<string, unknown>;
  if (!whole(bills) || !whole(continues) || !whole(frames) || typeof time !== 'string' || !/^\d+:\d\d$/.test(time)) return null;
  return { bills: bills as number, continues: continues as number, frames: frames as number, time };
}

function normalise(value: unknown): Bests {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return EMPTY;
  const bests: Bests = {};
  for (const [lead, stored] of Object.entries(value)) {
    const safe = line(stored);
    if (safe) bests[lead] = safe;
  }
  return bests;
}

/** Whether `run` beats `best`: fewer continues, then more bills, then a faster time. A tie on all three does not. */
export function beats(run: RunLine, best: RunLine): boolean {
  if (run.continues !== best.continues) return run.continues < best.continues;
  if (run.bills !== best.bills) return run.bills > best.bills;
  return run.frames < best.frames;
}

export function readBests(): Bests {
  if (cached) return cached;
  try {
    const raw = store()?.getItem(KEY);
    cached = normalise(raw ? JSON.parse(raw) : null);
  } catch {
    cached = EMPTY;
  }
  return cached;
}

/** The tab's best clear for a lead, or nothing yet. */
export function bestFor(lead: string): RunLine | null {
  const bests = readBests();
  return Object.prototype.hasOwnProperty.call(bests, lead) ? bests[lead] : null;
}

/** A clear, weighed against the tab's best for its lead and kept if it beats it. Returns the best as it then stands. */
export function recordClear(lead: string, run: RunLine): RunLine | null {
  const safe = line(run);
  const best = bestFor(lead);
  if (!safe || (best && !beats(safe, best))) return best;
  cached = { ...readBests(), [lead]: safe };
  try {
    store()?.setItem(KEY, JSON.stringify(cached));
  } catch {
    // A blocked store keeps the in-memory copy for the tab; nothing else to do.
  }
  return safe;
}

/** Tests only: forget the cached read so the next one hits the store again. */
export function forgetBests(): void {
  cached = null;
}
