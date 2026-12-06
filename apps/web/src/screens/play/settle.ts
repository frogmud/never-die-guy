/**
 * The settlement of a run at its receipt (cloud task 86, the creator's Play
 * route requirements of December 4, 2026): the run's bills go into the tab's
 * purse, on a clear or a fall, and a clear is weighed against the tab's best
 * for its lead. Both last for the tab and no longer (data/player/wallet.ts,
 * data/player/bests.ts).
 *
 * A run is settled once. The game tells its host of a receipt each time it
 * arrives at one, and it arrives again when a menu closes over it, so the
 * cabinet keeps a till: ready opens it for the run to come, and the first
 * receipt after that closes it. A run that is left, or lost to a refresh,
 * never reaches a receipt and pays nothing.
 *
 * The bills are the game's own figure, what the lead holds as the run ends.
 * On the site's skyway nothing is sold, so it is all the run picked up.
 *
 * NEVER DIE GUY
 */

import type { BrawlerReceipt } from 'virtual:ndg-brawler';
import { bestFor, recordClear, type RunLine } from '../../data/player/bests';
import { payPurse } from '../../data/player/wallet';

/** What a receipt shows of its settlement: what the run paid in, and the tab's best for its lead once the run is counted. */
export interface Settled {
  paid: number;
  best: RunLine | null;
}

type Figures = Pick<BrawlerReceipt, 'lead' | 'cleared' | 'bills' | 'continues' | 'frames' | 'time'>;

function settle(receipt: Figures): Settled {
  payPurse(receipt.bills);
  const best = receipt.cleared
    ? recordClear(receipt.lead, { bills: receipt.bills, continues: receipt.continues, frames: receipt.frames, time: receipt.time })
    : bestFor(receipt.lead);
  return { paid: receipt.bills, best };
}

/** The cabinet's till, one for each time the cabinet runs the game. */
export function openTill() {
  let owed = false;
  return {
    /** The game stands at ready: the next receipt is a new run's. */
    ready() { owed = true; },
    /** The game is at a receipt. The settlement, the first time for this run, and nothing after that. */
    receipt(receipt: Figures): Settled | null {
      if (!owed) return null;
      owed = false;
      return settle(receipt);
    },
  };
}

/** A best's line on the receipt: the bills, the continues, the time. */
export const bestLine = (best: RunLine) => `Session best $${best.bills} · ${best.continues} ${best.continues === 1 ? 'continue' : 'continues'} · ${best.time}`;
/** The purse's line on the receipt, as the table's count words it. */
export const walletLine = (wallet: number, paid: number) => `Wallet ${wallet}${paid > 0 ? `, ${paid} from this run` : ''}`;
