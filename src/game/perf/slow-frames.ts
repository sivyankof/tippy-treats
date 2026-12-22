/**
 * The kinds of work a slow frame is told apart by: `bake` (a drawing into a canvas), `upload` (a
 * picture sent to the video chip), `text` (a text drawn anew), `shader` (a program compiled),
 * `still` (a picture drawn on the video chip, such as the old zone of a cross-fade).
 */
export type WorkLabel = 'bake' | 'upload' | 'text' | 'shader' | 'still';

/** What the work of one frame was. */
export interface FrameWork {
  /** The render half of the frame, ms; the rest is the game step. */
  renderMs: number;
  /** Time of each labelled kind of work, ms. */
  labels: Partial<Record<WorkLabel, number>>;
}

/** One of the slowest frames of a window. */
export interface SlowFrame extends FrameWork {
  /** When it came, ms from the start of the window. */
  atMs: number;
  workMs: number;
}

/** Puts `frame` among the `keep` slowest ones; `slowest` is sorted, the slowest first. */
export function noteSlowFrame(slowest: SlowFrame[], frame: SlowFrame, keep: number): void {
  const at = slowest.findIndex((other) => frame.workMs > other.workMs);
  if (at < 0 && slowest.length >= keep) return;
  slowest.splice(at < 0 ? slowest.length : at, 0, frame);
  if (slowest.length > keep) slowest.length = keep;
}

/** `21.4 ms at 3.2 s: step 17.0, render 4.4 (bake 8.1, upload 2.0)`: labels under `minLabelMs` are left out. */
export function formatSlowFrame(frame: SlowFrame, minLabelMs: number): string {
  const labels = Object.entries(frame.labels)
    .filter(([, ms]) => ms >= minLabelMs)
    .sort(([, a], [, b]) => b - a)
    .map(([label, ms]) => `${label} ${ms.toFixed(1)}`);
  const step = frame.workMs - frame.renderMs;
  const parts = labels.length > 0 ? ` (${labels.join(', ')})` : '';
  return `${frame.workMs.toFixed(1)} ms at ${(frame.atMs / 1000).toFixed(1)} s: step ${step.toFixed(1)}, render ${frame.renderMs.toFixed(1)}${parts}`;
}

/** One line per segment: its slowest frames. Segments without any are left out. */
export function formatSlowFrames(
  rows: ReadonlyArray<{ id: string; slowest?: readonly SlowFrame[] }>,
  minLabelMs: number,
): string {
  return rows
    .filter((row) => (row.slowest?.length ?? 0) > 0)
    .map(
      (row) =>
        `${row.id}: ${(row.slowest ?? []).map((f) => formatSlowFrame(f, minLabelMs)).join(' | ')}`,
    )
    .join('\n');
}
