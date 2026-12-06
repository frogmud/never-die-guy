/**
 * The faces a die shows while it tumbles: three, never the one it lands on,
 * no two alike, the same every time for the same roll so a re-render cannot
 * change them mid-animation.
 *
 * This used to walk a small congruential sequence until three faces passed,
 * and the sequence has a fixed point (35 under the map s -> 31s + 17 mod 97,
 * which is always face 6): one die in 97 landed on it and the loop never
 * ended, so about one roll in thirty froze the page on both machines. Now it
 * is a rotation over the five other faces with no loop at all.
 *
 * NEVER DIE GUY
 */

const FACES = [1, 2, 3, 4, 5, 6] as const;

export function ghosts(value: number, index: number, rollKey: number): number[] {
  const others = FACES.filter((face) => face !== value);
  const start = Math.abs((rollKey * 7 + index * 13 + value * 3) | 0) % others.length;
  // A stride of 2 over five faces visits three distinct ones.
  return [0, 1, 2].map((k) => others[(start + k * 2) % others.length]);
}
