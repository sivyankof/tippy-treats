/** A place handed out by the packer: the top-left corner of a `width` x `height` box. */
export interface PackedBox {
  x: number;
  y: number;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function contains(a: Rect, b: Rect): boolean {
  return a.x <= b.x && a.y <= b.y && a.x + a.w >= b.x + b.w && a.y + a.h >= b.y + b.h;
}

function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/**
 * Packs boxes into a fixed area and takes them back again ("maximal rectangles"). The free area is
 * a list of rectangles that may overlap. A box goes to the topmost, then leftmost free rectangle
 * it fits, so a gap left by a freed box is filled before the used height grows, and boxes of any
 * height stack in the room beside taller ones. A freed box joins a free neighbour of the same
 * height or width. The free list is made maximal again from the boxes in place, which costs a pass
 * over every box: a few boxes at a time in `tidy` (the caller runs it in quiet frames), and at once
 * only when a box would otherwise raise the used height (or not fit at all) before the tidying is done.
 */
export class RectPacker {
  private readonly used: Rect[] = [];
  private gaps: Rect[];
  /** Whether a free rectangle may be smaller than the room it lies in (after a `free`). */
  private fragmented = false;
  /** A maximal free list being made a few boxes at a time (`tidy`); `null` when none is. */
  private stage: { gaps: Rect[]; boxes: Rect[]; next: number } | null = null;

  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.gaps = [{ x: 0, y: 0, w: width, h: height }];
  }

  /** Bottom of the lowest box: the space used so far, top down. */
  get usedHeight(): number {
    let bottom = 0;
    for (const r of this.used) bottom = Math.max(bottom, r.y + r.h);
    return bottom;
  }

  /** A place for a box this big, or `null` when it does not fit any more. */
  alloc(width: number, height: number): PackedBox | null {
    if (width <= 0 || height <= 0 || width > this.width || height > this.height) return null;
    let spot = this.topmost(width, height);
    if (this.fragmented && (!spot || spot.y + height > this.usedHeight)) {
      this.rebuild();
      spot = this.topmost(width, height);
    }
    if (!spot) return null;
    const placed: Rect = { x: spot.x, y: spot.y, w: width, h: height };
    this.used.push(placed);
    this.gaps = carve(this.gaps, placed);
    this.stage?.boxes.push(placed);
    return { x: placed.x, y: placed.y };
  }

  /** Gives back a box handed out by `alloc`. */
  free(box: PackedBox): void {
    const at = this.used.findIndex((r) => r.x === box.x && r.y === box.y);
    const freed = this.used[at];
    if (!freed) return;
    this.used.splice(at, 1);
    this.gaps.push(this.joinedWithNeighbours(freed));
    this.fragmented = true;
    // A list being made that has not carved the box yet goes on without it; one that has starts again.
    const stage = this.stage;
    if (stage) {
      const at = stage.boxes.indexOf(freed);
      if (at >= stage.next) stage.boxes.splice(at, 1);
      else this.stage = null;
    }
  }

  /**
   * Goes on making the free list maximal again after a `free`, carving at most `maxBoxes` boxes;
   * true once nothing is left to do. A box handed out in between is carved in too.
   */
  tidy(maxBoxes: number): boolean {
    if (!this.fragmented) return true;
    const stage = (this.stage ??= {
      gaps: [{ x: 0, y: 0, w: this.width, h: this.height }],
      boxes: [...this.used],
      next: 0,
    });
    const end = Math.min(stage.boxes.length, stage.next + Math.max(1, maxBoxes));
    for (; stage.next < end; stage.next++) {
      const box = stage.boxes[stage.next];
      if (box) stage.gaps = carve(stage.gaps, box);
    }
    if (stage.next < stage.boxes.length) return false;
    this.gaps = stage.gaps;
    this.fragmented = false;
    this.stage = null;
    return true;
  }

  /** `rect` grown by the free rectangles that share a whole side with it (they leave the list). */
  private joinedWithNeighbours(rect: Rect): Rect {
    let joined = rect;
    for (let again = true; again;) {
      again = false;
      for (let i = 0; i < this.gaps.length; i++) {
        const g = this.gaps[i];
        if (!g) continue;
        const beside =
          g.y === joined.y &&
          g.h === joined.h &&
          (g.x + g.w === joined.x || joined.x + joined.w === g.x);
        const above =
          g.x === joined.x &&
          g.w === joined.w &&
          (g.y + g.h === joined.y || joined.y + joined.h === g.y);
        if (!beside && !above) continue;
        joined = beside
          ? { x: Math.min(g.x, joined.x), y: joined.y, w: g.w + joined.w, h: joined.h }
          : { x: joined.x, y: Math.min(g.y, joined.y), w: joined.w, h: g.h + joined.h };
        this.gaps.splice(i, 1);
        again = true;
        break;
      }
    }
    return joined;
  }

  private topmost(width: number, height: number): Rect | null {
    let best: Rect | null = null;
    for (const g of this.gaps) {
      if (g.w < width || g.h < height) continue;
      if (!best || g.y < best.y || (g.y === best.y && g.x < best.x)) best = g;
    }
    return best;
  }

  /** Makes the free list maximal again: every gap one rectangle, from the boxes in place. */
  private rebuild(): void {
    let gaps: Rect[] = [{ x: 0, y: 0, w: this.width, h: this.height }];
    for (const r of this.used) gaps = carve(gaps, r);
    this.gaps = gaps;
    this.fragmented = false;
    this.stage = null;
  }
}

/** `gaps` with `placed` taken out of every free rectangle it touches. */
function carve(gaps: readonly Rect[], placed: Rect): Rect[] {
  let left: Rect[] = [];
  const rest: Rect[] = [];
  for (const g of gaps) {
    if (!overlaps(g, placed)) {
      left.push(g);
      continue;
    }
    if (placed.x > g.x) rest.push({ x: g.x, y: g.y, w: placed.x - g.x, h: g.h });
    const right = placed.x + placed.w;
    if (right < g.x + g.w) rest.push({ x: right, y: g.y, w: g.x + g.w - right, h: g.h });
    if (placed.y > g.y) rest.push({ x: g.x, y: g.y, w: g.w, h: placed.y - g.y });
    const bottom = placed.y + placed.h;
    if (bottom < g.y + g.h) rest.push({ x: g.x, y: bottom, w: g.w, h: g.y + g.h - bottom });
  }
  for (const piece of rest) left = addMaximal(left, piece);
  return left;
}

/** `gaps` with `piece` added unless a free rectangle holds it, and without the ones it holds. */
function addMaximal(gaps: Rect[], piece: Rect): Rect[] {
  if (gaps.some((g) => contains(g, piece))) return gaps;
  const kept = gaps.filter((g) => !contains(piece, g));
  kept.push(piece);
  return kept;
}

/**
 * The items in the order to pack them when they arrive together: tallest first (a stable sort), so
 * each opens new height only when no taller one already left room beside it.
 */
export function tallestFirst<T extends { height: number }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => b.height - a.height);
}
