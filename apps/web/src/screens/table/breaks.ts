/**
 * The pieces between the beats of play, in a chunk of their own: the ad
 * after a match or a phase, the ads it picks from, and the company's offer.
 * Neither machine's first screen shows them, so both load them after it
 * (`late-pieces.ts`); a match or a phase takes far longer than the import.
 *
 * NEVER DIE GUY
 */

export { AdBreak } from './AdBreak';
export { SoulOfferDialog } from './SoulOfferDialog';
export { pickAdFor } from '../../data/hero-corp-ads';
