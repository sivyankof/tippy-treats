import { describe, expect, it } from 'vitest';
import { addMissing, arrayAt, hasOwn, roundRectPath } from './old-webview';

describe('roundRectPath', () => {
  /** The path as text, one entry per call. */
  function path(x: number, y: number, w: number, h: number, r: number): string[] {
    const calls: string[] = [];
    const ctx = {
      moveTo: (...a: number[]) => calls.push(`M ${a.join(' ')}`),
      arcTo: (...a: number[]) => calls.push(`A ${a.join(' ')}`),
      closePath: () => calls.push('Z'),
    };
    roundRectPath.call(ctx, x, y, w, h, r);
    return calls;
  }

  it('goes round the four corners and closes', () => {
    expect(path(10, 20, 100, 50, 8)).toEqual([
      'M 18 20',
      'A 110 20 110 70 8',
      'A 110 70 10 70 8',
      'A 10 70 10 20 8',
      'A 10 20 110 20 8',
      'Z',
    ]);
  });

  it('cuts a radius bigger than half of the short side, as browsers do', () => {
    expect(path(0, 0, 100, 10, 40)[1]).toBe('A 100 0 100 10 5');
  });
});

describe('arrayAt', () => {
  it('answers like Array.prototype.at', () => {
    const list = ['a', 'b', 'c'];
    for (const index of [0, 2, 3, -1, -3, -4, 1.7, -1.2, Number.NaN]) {
      expect(arrayAt.call(list, index)).toBe(list.at(index));
    }
    expect(arrayAt.call([], -1)).toBeUndefined();
  });
});

describe('hasOwn', () => {
  it('sees own keys only', () => {
    expect(hasOwn({ a: 1 }, 'a')).toBe(true);
    expect(hasOwn({ a: 1 }, 'toString')).toBe(false);
  });
});

describe('addMissing', () => {
  it('adds a function that is not there, hidden from for...in', () => {
    const target: Record<string, unknown> = {};
    addMissing(target, 'at', arrayAt);
    expect(target.at).toBe(arrayAt);
    expect(Object.keys(target)).toEqual([]);
  });

  it('keeps the browser’s own function', () => {
    const own = (): void => undefined;
    const target = { at: own };
    addMissing(target, 'at', arrayAt);
    expect(target.at).toBe(own);
  });
});
