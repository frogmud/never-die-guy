/**
 * @ndg/ai-engine
 *
 * What is left after the September 19, 2026 prune: the cee-lo table the
 * website plays, the seeded RNG under it, and the NPC data the offline canon
 * pipeline (scripts/) reads. The website imports two subpaths, ./ceelo-table
 * and ./seeded-rng, never this root; the scripts import files directly. The
 * battle built on the table (./ceelo-battle, ./ceelo-cards) left the
 * repository on December 5, 2026.
 *
 * NEVER DIE GUY
 */

export * from './games/ceelo/table';
export * from './games/ceelo/dice';
export type * from './games/ceelo/types';
export * from './core/seeded-rng';
export type * from './core/types';
export * from './npcs/definitions';
export type * from './npcs/types';
export type * from './search/chatbase-types';
