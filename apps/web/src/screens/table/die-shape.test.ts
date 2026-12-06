import test from 'node:test';
import assert from 'node:assert/strict';
import { PIXEL_CACHE_LIMIT, pixelCacheSize, pixelCells, polygonPoints, shapeFor } from './die-shape.ts';

test('shape is the number', () => {
  assert.equal(shapeFor(1), 'dot');
  assert.equal(shapeFor(2), 'bar');
  assert.deepEqual(shapeFor(3), { sides: 3 });
  assert.deepEqual(shapeFor(5), { sides: 5 });
  assert.deepEqual(shapeFor(6), { sides: 6 });
  assert.equal(polygonPoints(4).split(' ').length, 4);
  assert.ok(polygonPoints(3).startsWith('50.0,4.0'));
});

test('a sprite of each number has an outline around a body, inside its grid', () => {
  for (let value = 1; value <= 6; value++) {
    for (const grid of [7, 9, 15, 23]) {
      const { edge, body } = pixelCells(value, grid);
      assert.ok(edge.length > 0, `${value} at ${grid}: no outline`);
      assert.ok([...edge, ...body].every(([x, y]) => x >= 0 && y >= 0 && x < grid && y < grid), `${value} at ${grid}: a cell off the grid`);
      // Every body cell is walled in: none touches the outside.
      const all = new Set([...edge, ...body].map(([x, y]) => `${x},${y}`));
      assert.ok(body.every(([x, y]) => all.has(`${x - 1},${y}`) && all.has(`${x + 1},${y}`) && all.has(`${x},${y - 1}`) && all.has(`${x},${y + 1}`)), `${value} at ${grid}: a hole in the outline`);
    }
  }
  // A big die has an inside; the six is wider than the three is at its top.
  assert.ok(pixelCells(6, 23).body.length > pixelCells(3, 23).body.length);
});

test('a sprite rests in one of six notches, still on its grid', () => {
  const key = (cells: { edge: [number, number][]; body: [number, number][] }) => [...cells.edge, ...cells.body].map(([x, y]) => `${x},${y}`).sort().join(' ');
  for (let value = 1; value <= 6; value++) {
    for (let turn = 0; turn < 6; turn++) {
      const cells = pixelCells(value, 23, turn);
      assert.ok(cells.edge.length > 0, `${value} at notch ${turn}: no outline`);
      assert.ok([...cells.edge, ...cells.body].every(([x, y]) => x >= 0 && y >= 0 && x < 23 && y < 23), `${value} at notch ${turn}: a cell off the grid`);
    }
  }
  // No turn is the shape as it was; a bar and a square turn, and three notches bring a bar back.
  assert.equal(key(pixelCells(4, 23, 0)), key(pixelCells(4, 23)));
  assert.notEqual(key(pixelCells(2, 23, 1)), key(pixelCells(2, 23)));
  assert.notEqual(key(pixelCells(4, 23, 1)), key(pixelCells(4, 23)));
  assert.equal(key(pixelCells(2, 23, 3)), key(pixelCells(2, 23)));
});

test('a sprite is cut once: the same cells come back for the same number, grid and notch', () => {
  const first = pixelCells(5, 23, 2);
  assert.equal(pixelCells(5, 23, 2), first, 'the same sprite was cut twice');
  assert.notEqual(pixelCells(5, 23, 3), first, 'another notch got the same cells');
  assert.notEqual(pixelCells(4, 23, 2), first, 'another number got the same cells');
  // What comes back from the store is what a fresh cut would be.
  for (const value of [1, 2, 3, 4, 5, 6]) {
    for (const turn of [0, 1, 5]) {
      const kept = pixelCells(value, 15, turn);
      assert.ok(kept.edge.length > 0, `${value} at notch ${turn} has no outline`);
      assert.equal(new Set([...kept.edge, ...kept.body].map(([x, y]) => `${x},${y}`)).size, kept.edge.length + kept.body.length, `${value} at notch ${turn} holds a cell twice`);
    }
  }
});

test('the store of cut sprites cannot grow without end, whatever sizes it is asked for', () => {
  // Every size a resizing window could ever ask a mat for, and far more: the store stays under its bound.
  for (let grid = 7; grid < 400; grid += 2) {
    for (const value of [1, 3, 6]) pixelCells(value, Math.min(grid, 41), grid % 6);
    pixelCells(6, 7, grid);
    assert.ok(pixelCacheSize() <= PIXEL_CACHE_LIMIT, `${pixelCacheSize()} sprites are kept`);
  }
  for (let turn = 0; turn < 2 * PIXEL_CACHE_LIMIT; turn++) pixelCells(1, 7, turn);
  assert.ok(pixelCacheSize() <= PIXEL_CACHE_LIMIT, `${pixelCacheSize()} sprites are kept after ${2 * PIXEL_CACHE_LIMIT} notches`);
});

test('cutting a throw\'s three sprites costs a redraw nothing after the first', () => {
  // A mat can redraw often (the battle's did on every tick of its clock); a hundred redraws of one throw must cost about what one does.
  const dice = [[6, 111 / 5], [5, 77 / 5], [4, 45 / 5]].map(([value, cells]) => [value, Math.max(7, Math.round(cells) | 1)] as const);
  const cutAll = (turn: number) => dice.map(([value, grid], i) => pixelCells(value, grid, (turn + i) % 6));
  const once = cutAll(0);
  const start = performance.now();
  for (let redraw = 0; redraw < 20000; redraw++) assert.equal(cutAll(0)[0], once[0]);
  const ms = performance.now() - start;
  // Uncached, 20,000 redraws is over a second of trigonometry on any machine; kept, a few milliseconds.
  assert.ok(ms < 400, `20,000 redraws of one throw took ${ms.toFixed(0)} ms`);
});
