/**
 * Cee-lo Dice Game Types
 *
 * The dice and outcome types the table plays on. The match,
 * betting, chat and simulation types of the old match layer had no user and
 * went on September 30, 2026.
 */

// ============================================
// Dice Types
// ============================================

export type DieValue = 1 | 2 | 3 | 4 | 5 | 6;

export interface DiceRoll {
  dice: [DieValue, DieValue, DieValue];
  timestamp: number;
  rollNumber: number;
}

// ============================================
// Outcome Types
// ============================================

/**
 * Cee-lo outcomes ranked from best to worst:
 * 1. instant_win (4-5-6)
 * 2. trips (higher is better, 6-6-6 > 1-1-1)
 * 3. point (1-6, higher is better)
 * 4. instant_loss (1-2-3)
 * 5. no_point (must reroll)
 */
export type CeeloOutcome =
  | { type: 'instant_win'; roll: DiceRoll }
  | { type: 'instant_loss'; roll: DiceRoll }
  | { type: 'trips'; value: DieValue; roll: DiceRoll }
  | { type: 'point'; value: DieValue; roll: DiceRoll }
  | { type: 'no_point'; roll: DiceRoll };
