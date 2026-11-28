import { describe, expect, it } from 'vitest';
import { RectPacker, tallestFirst, type PackedBox } from './rect-packer';

function overlapping(boxes: Array<PackedBox & { w: number; h: number }>): boolean {
  return boxes.some((a, i) =>
    boxes.some(
      (b, j) => i < j && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h,
    ),
  );
}

describe('RectPacker', () => {
  it('fills a row left to right, then stacks under the shortest box', () => {
    const p = new RectPacker(100, 100);
    expect(p.alloc(40, 15)).toEqual({ x: 0, y: 0 });
    expect(p.alloc(40, 12)).toEqual({ x: 40, y: 0 });
    expect(p.alloc(40, 12)).toEqual({ x: 40, y: 12 });
    expect(p.usedHeight).toBe(24);
  });

  it('stacks short boxes in the room beside a tall one', () => {
    const p = new RectPacker(100, 100);
    p.alloc(50, 60);
    expect(p.alloc(50, 20)).toEqual({ x: 50, y: 0 });
    expect(p.alloc(50, 20)).toEqual({ x: 50, y: 20 });
    expect(p.alloc(50, 20)).toEqual({ x: 50, y: 40 });
    expect(p.usedHeight).toBe(60);
  });

  it('returns null when nothing fits', () => {
    const p = new RectPacker(100, 30);
    expect(p.alloc(101, 5)).toBeNull();
    expect(p.alloc(50, 31)).toBeNull();
    expect(p.alloc(0, 5)).toBeNull();
    p.alloc(100, 30);
    expect(p.alloc(1, 1)).toBeNull();
  });

  it('reports a full page, then serves a freed box again', () => {
    const p = new RectPacker(4096, 2048);
    const boxes: PackedBox[] = [];
    for (let box = p.alloc(1024, 1024); box; box = p.alloc(1024, 1024)) boxes.push(box);
    expect(boxes).toHaveLength(8);
    const freed = boxes[3] as PackedBox;
    p.free(freed);
    expect(p.alloc(1024, 1024)).toEqual(freed);
    expect(p.alloc(1, 1)).toBeNull();
  });

  it('merges neighbours of the same height into one gap', () => {
    const p = new RectPacker(100, 100);
    const a = p.alloc(30, 10) as PackedBox;
    const b = p.alloc(30, 10) as PackedBox;
    p.alloc(30, 10);
    p.free(a);
    p.free(b);
    expect(p.alloc(60, 10)).toEqual({ x: 0, y: 0 });
  });

  it('fills a gap before it raises the used height', () => {
    const p = new RectPacker(100, 100);
    p.alloc(100, 20);
    const gap = p.alloc(100, 20) as PackedBox;
    p.alloc(100, 20);
    p.free(gap);
    expect(p.alloc(100, 20)).toEqual(gap);
    expect(p.usedHeight).toBe(60);
  });

  it('joins freed boxes that stack into one gap', () => {
    const p = new RectPacker(100, 100);
    const a = p.alloc(50, 20) as PackedBox;
    p.alloc(50, 20);
    const c = p.alloc(50, 20) as PackedBox;
    p.alloc(50, 20);
    p.free(a);
    p.free(c);
    expect(p.alloc(50, 40)).toEqual({ x: 0, y: 0 });
    expect(p.usedHeight).toBe(40);
  });

  it('closes the used height again when the lowest box goes', () => {
    const p = new RectPacker(100, 40);
    p.alloc(100, 20);
    const low = p.alloc(50, 10) as PackedBox;
    expect(p.usedHeight).toBe(30);
    p.free(low);
    expect(p.usedHeight).toBe(20);
    expect(p.alloc(100, 20)).toEqual({ x: 0, y: 20 });
  });

  it('ignores a box that is not in place', () => {
    const p = new RectPacker(100, 100);
    p.alloc(10, 10);
    p.free({ x: 50, y: 50 });
    expect(p.alloc(10, 10)).toEqual({ x: 10, y: 0 });
  });

  it('never overlaps boxes through many allocs and frees', () => {
    const p = new RectPacker(400, 400);
    let seed = 7;
    const next = (n: number): number => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed % n;
    };
    const live: Array<PackedBox & { w: number; h: number }> = [];
    for (let i = 0; i < 400; i++) {
      if (live.length > 0 && next(3) === 0) {
        const [gone] = live.splice(next(live.length), 1);
        if (gone) p.free(gone);
        continue;
      }
      const w = 10 + next(120);
      const h = 10 + next(80);
      const box = p.alloc(w, h);
      if (box) live.push({ ...box, w, h });
      expect(live.every((b) => b.x + b.w <= 400 && b.y + b.h <= 400)).toBe(true);
    }
    expect(overlapping(live)).toBe(false);
  });
});

describe('RectPacker tidy', () => {
  /** The same random run on two packers: one tidies a few boxes at a time between the steps. */
  function run(tidyEach: number | null): { x: number; y: number }[] {
    const p = new RectPacker(512, 512);
    let seed = 11;
    const next = (n: number): number => (seed = (seed * 48271) % 2147483647) % n;
    const live: { x: number; y: number }[] = [];
    const spots: { x: number; y: number }[] = [];
    for (let step = 0; step < 300; step++) {
      if (live.length > 0 && next(3) === 0) p.free(live.splice(next(live.length), 1)[0]!);
      if (tidyEach !== null) while (!p.tidy(tidyEach));
      const box = p.alloc(10 + next(120), 10 + next(60));
      if (box) {
        live.push(box);
        spots.push(box);
      }
    }
    return spots;
  }

  it('hands out the same places whether it tidies in small steps or at once', () => {
    expect(run(3)).toEqual(run(100000));
  });

  it('carves in a box handed out while it is halfway, and starts again after a free', () => {
    const p = new RectPacker(90, 90);
    const a = p.alloc(30, 30)!;
    p.alloc(30, 30);
    p.alloc(30, 30);
    p.free(a);
    expect(p.tidy(1)).toBe(false);
    const d = p.alloc(20, 20)!;
    expect(d).toEqual({ x: 0, y: 0 });
    while (!p.tidy(1));
    // The tidied list knows the box handed out halfway: a full-width box goes below the first row.
    expect(p.alloc(90, 30)).toEqual({ x: 0, y: 30 });
    p.free(d);
    expect(p.tidy(1)).toBe(false);
    expect(p.tidy(100)).toBe(true);
  });

  it('goes on after a free of a box it has not carved yet', () => {
    const p = new RectPacker(90, 90);
    const a = p.alloc(30, 30)!;
    p.alloc(30, 30);
    const c = p.alloc(30, 30)!;
    p.free(a);
    expect(p.tidy(1)).toBe(false);
    // `c` is not carved yet: it leaves the list being made, which finishes in one more step.
    p.free(c);
    expect(p.tidy(1)).toBe(true);
    // Both freed places are free again in the finished list.
    expect(p.alloc(30, 30)).toEqual({ x: 0, y: 0 });
    expect(p.alloc(30, 30)).toEqual({ x: 60, y: 0 });
  });
});

describe('tallestFirst', () => {
  it('puts the tallest first and keeps the order of equals', () => {
    const items = [
      { id: 'a', height: 10 },
      { id: 'b', height: 30 },
      { id: 'c', height: 10 },
      { id: 'd', height: 20 },
    ];
    expect(tallestFirst(items).map((i) => i.id)).toEqual(['b', 'd', 'a', 'c']);
  });
});
