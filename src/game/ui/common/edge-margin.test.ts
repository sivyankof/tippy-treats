import { describe, expect, it } from 'vitest';
import { repeatEdges, type PixelContext } from './edge-margin';

/** A canvas of one-letter pixels. */
function letters(rows: string[]): { context: PixelContext; show: () => string[] } {
  const grid = rows.map((row) => [...row]);
  const context = {
    getImageData: (x: number, y: number, w: number, h: number) => ({
      cells: grid.slice(y, y + h).map((row) => row.slice(x, x + w)),
    }),
    putImageData: (data: { cells: string[][] }, x: number, y: number) =>
      data.cells.forEach((row, dy) => row.forEach((cell, dx) => (grid[y + dy]![x + dx] = cell))),
  } as unknown as PixelContext;
  return { context, show: () => grid.map((row) => row.join('')) };
}

describe('repeatEdges', () => {
  it('fills the margin with the edge pixels and the corners with the corner ones', () => {
    const { context, show } = letters([
      'x......',
      '.......',
      '..abc..',
      '..def.y',
      '.......',
      '.......',
    ]);
    repeatEdges(context, 3, 2, 2);
    expect(show()).toEqual(['aaabccc', 'aaabccc', 'aaabccc', 'dddefff', 'dddefff', 'dddefff']);
  });
});
