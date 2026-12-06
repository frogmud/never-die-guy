/**
 * One die, drawn as its number's shape (./die-shape.ts) in a square box: the
 * outline in the colour, the inside a wash of it. The dice table draws its
 * dice with this, in the colour of what each die is doing in the roll
 * (DiceRow). The battle's reticle drew its dice with it first, in the lanes'
 * colours, until the battle was retired.
 *
 * NEVER DIE GUY
 */

import { memo } from 'react';
import { BAR, DOT, gridFor, pixelCells, polygonPoints, shapeFor } from './die-shape';

interface DieShapeProps {
  value: number;
  color: string;
  /** The box's side, in px. */
  size: number;
  /** The outline's width in the shape's 100 by 100 box. */
  stroke: number;
  /** How much of the colour fills the shape, 0 to 1; a light wash by default. */
  fill?: number;
  /** Draw it as a sprite, in square cells about this many px wide; the table's mat does. */
  pixel?: number;
  /** The notch a sprite rests in, in sixths of a circle. */
  turn?: number;
}

const cellsPath = (cells: [number, number][]) => cells.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join('');

/** Memoised: its props are a number, a colour and sizes, and both machines redraw around it far more often than a die changes. */
export const DieShape = memo(function DieShape({ value, color, size, stroke, fill = 0x22 / 0xff, pixel, turn = 0 }: DieShapeProps) {
  if (pixel) {
    const grid = gridFor(size, pixel);
    const { edge, body } = pixelCells(value, grid, turn);
    return (
      <svg width={size} height={size} viewBox={`0 0 ${grid} ${grid}`} aria-hidden shapeRendering="crispEdges" style={{ display: 'block' }}>
        <path d={cellsPath(body)} fill={color} fillOpacity={fill} />
        <path d={cellsPath(edge)} fill={color} />
      </svg>
    );
  }
  const shape = shapeFor(value);
  const paint = { fill: color, fillOpacity: fill, stroke: color, strokeWidth: stroke };
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden style={{ display: 'block', overflow: 'visible' }}>
      {shape === 'dot' && <circle {...DOT} {...paint} />}
      {shape === 'bar' && <rect {...BAR} {...paint} />}
      {typeof shape === 'object' && <polygon points={polygonPoints(shape.sides)} strokeLinejoin="round" {...paint} />}
    </svg>
  );
});
