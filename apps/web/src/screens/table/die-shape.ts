/**
 * Shape is the number: a dot, a bar, a triangle, a square, a pentagon, a
 * hexagon. The battle's reticle drew its dice this way first (creator,
 * September 26, 2026) and the dice table took the same shapes on September
 * 30, so a player learns them once. `DieShape` draws them; this is the
 * geometry, pure, so it is tested alone.
 *
 * NEVER DIE GUY
 */

export type ValueShape = 'dot' | 'bar' | { sides: number };

export function shapeFor(value: number): ValueShape {
  if (value <= 1) return 'dot';
  if (value === 2) return 'bar';
  return { sides: Math.min(6, value) };
}

/** The one and the two in the 100 by 100 box, as `DieShape` draws them: a disc and a round-ended bar. */
export const DOT = { cx: 50, cy: 50, r: 24 } as const;
export const BAR = { x: 4, y: 31, width: 92, height: 38, rx: 19 } as const;
/** Where a die will land before the first roll: a dashed ring. */
export const EMPTY_RING = { cx: 50, cy: 50, r: 40, strokeWidth: 4, strokeDasharray: '10 9' } as const;

/** The outline's width in the 100 by 100 box: heavier on a small die, so it still reads. */
export function dieStroke(size: number): number {
  return size >= 48 ? 6 : 10;
}

/**
 * The dice on the table's mat: the box's side in px, and the width of a
 * sprite's square cell. `gridFor` is how many cells that makes a side, an
 * odd number so the shape has a middle.
 */
export const TABLE_DIE = { size: 76, pixel: 5 } as const;

export function gridFor(size: number, pixel: number): number {
  return Math.max(7, Math.round(size / pixel) | 1);
}

/** Polygon points in a 100 by 100 box, the first point at the top. */
export function polygonPoints(sides: number, radius = 46): string {
  const pts: string[] = [];
  for (let i = 0; i < sides; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / sides;
    pts.push(`${(50 + radius * Math.cos(a)).toFixed(1)},${(50 + radius * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

/**
 * Whether a point of the 100 by 100 box is inside the number's shape; the bar
 * is square-ended here. `turn` rotates the shape about the middle by that
 * many sixths of a circle, clockwise.
 */
function inside(shape: ValueShape, px: number, py: number, turn = 0): boolean {
  // The point is turned back, so the shape is tested where it was drawn.
  const t = (-turn * Math.PI) / 3;
  const x = 50 + (px - 50) * Math.cos(t) - (py - 50) * Math.sin(t);
  const y = 50 + (px - 50) * Math.sin(t) + (py - 50) * Math.cos(t);
  if (shape === 'dot') return (x - 50) ** 2 + (y - 50) ** 2 <= 26 ** 2;
  if (shape === 'bar') return x >= 4 && x <= 96 && y >= 31 && y <= 69;
  // A regular polygon, the first point at the top: inside every edge.
  const n = shape.sides;
  let sign = 0;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const b = -Math.PI / 2 + ((i + 1) * 2 * Math.PI) / n;
    const ax = 50 + 46 * Math.cos(a), ay = 50 + 46 * Math.sin(a);
    const cross = (50 + 46 * Math.cos(b) - ax) * (y - ay) - (50 + 46 * Math.sin(b) - ay) * (x - ax);
    if (Math.abs(cross) < 1e-9) continue;
    if (sign === 0) sign = Math.sign(cross);
    else if (Math.sign(cross) !== sign) return false;
  }
  return true;
}

/**
 * The shape as a sprite (creator, November 19, 2026: more sprite art for the
 * battle's dice): a grid of square cells, `edge` the outline and `body` the
 * cells inside it. A cell is the shape's where its centre is, and the
 * outline's where a neighbour of its four is not. `turn` is the notch the
 * shape rests in, in sixths of a circle: the geometry is turned and then cut
 * into cells, so a turned sprite still has square, upright cells.
 */
export interface PixelCells { edge: [number, number][]; body: [number, number][] }

/**
 * Cut once and kept: a sprite is the same for a number, a grid and a notch,
 * and cutting one is a few thousand point tests (every cell and its four
 * neighbours against every edge of the shape). A mat asks for three on every
 * redraw, and the battle's redrew on its clock's tick each second, while it was here. Six
 * numbers, six notches and the mat's few sizes: the store cannot grow past
 * `PIXEL_CACHE_LIMIT`, and is dropped whole if anything ever fills it.
 */
const cut = new Map<string, PixelCells>();
export const PIXEL_CACHE_LIMIT = 512;
/** How many sprites have been cut, for the test that holds the store to its bound. */
export const pixelCacheSize = () => cut.size;

export function pixelCells(value: number, grid: number, turn = 0): PixelCells {
  const key = `${value}:${grid}:${turn}`;
  const kept = cut.get(key);
  if (kept) return kept;
  const cells = cutCells(value, grid, turn);
  if (cut.size >= PIXEL_CACHE_LIMIT) cut.clear();
  cut.set(key, cells);
  return cells;
}

function cutCells(value: number, grid: number, turn: number): PixelCells {
  const shape = shapeFor(value);
  const cell = 100 / grid;
  const on = (cx: number, cy: number) => cx >= 0 && cy >= 0 && cx < grid && cy < grid && inside(shape, (cx + 0.5) * cell, (cy + 0.5) * cell, turn);
  const edge: [number, number][] = [];
  const body: [number, number][] = [];
  for (let cy = 0; cy < grid; cy++) {
    for (let cx = 0; cx < grid; cx++) {
      if (!on(cx, cy)) continue;
      (on(cx - 1, cy) && on(cx + 1, cy) && on(cx, cy - 1) && on(cx, cy + 1) ? body : edge).push([cx, cy]);
    }
  }
  return { edge, body };
}
