/**
 * The layers right below a landed master look up at it, then look pleased (docs/06, "Выход
 * мастера"). Counts the time and says which layers look and when the pleased face is due; the
 * tower view turns it into pupils and faces.
 */
export class Admiration {
  private index = -1;
  private count = 0;
  private elapsedMs = 0;
  private lookMs = 0;
  private joyDue = false;

  /** Starts for the `count` layers below layer `index` (0-based): they look for `lookMs`, then the pleased face is due. */
  start(index: number, count: number, lookMs: number): void {
    this.index = index;
    this.count = count;
    this.elapsedMs = 0;
    this.lookMs = lookMs;
    this.joyDue = false;
  }

  stop(): void {
    this.index = -1;
  }

  /** The 0-based index of the layer that is looked at, -1 when nobody looks. */
  get target(): number {
    return this.index;
  }

  advance(dtMs: number): void {
    if (this.index < 0) return;
    this.elapsedMs += dtMs;
  }

  /** True while layer `i` looks up at the master. */
  looks(i: number): boolean {
    return (
      this.index >= 0 &&
      this.elapsedMs < this.lookMs &&
      i < this.index &&
      i >= this.index - this.count
    );
  }

  /** Once, when the looking is over and the pleased face begins: the layers that look pleased are `[from, to]`. */
  takeJoy(): { from: number; to: number } | null {
    if (this.index < 0 || this.joyDue || this.elapsedMs < this.lookMs) return null;
    this.joyDue = true;
    const range = { from: this.index - this.count, to: this.index - 1 };
    this.index = -1;
    return range;
  }
}
