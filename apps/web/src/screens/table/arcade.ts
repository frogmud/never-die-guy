/**
 * The arcade's addresses.
 *
 * Play opens the brawler in the cabinet, at /play, on every build
 * (screens/play/PlayScreen.tsx; cloud task 80, December 5, 2026). The dice
 * table is a detour from its ready screen, at /play/table, and a straight
 * visit there opens the table with its own way back. The battle was the game
 * at /play on previews until that day's task 76; the creator's Play route
 * requirements of December 4 retired it, and it and the floor of cabinets
 * its start screen stood on are out of the repository
 * (docs/handoff/2026-12-05-battle-retired.md).
 *
 * NEVER DIE GUY
 */

export const GAME_PATH = '/play';
export const TABLE_PATH = '/play/table';
