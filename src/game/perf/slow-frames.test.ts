import { describe, expect, it } from 'vitest';
import { formatSlowFrame, formatSlowFrames, noteSlowFrame, type SlowFrame } from './slow-frames';

const frame = (workMs: number, labels: SlowFrame['labels'] = {}): SlowFrame => ({
  atMs: 1500,
  workMs,
  renderMs: 2,
  labels,
});

describe('slow frames', () => {
  it('keeps the slowest frames, the slowest first', () => {
    const slowest: SlowFrame[] = [];
    for (const ms of [4, 9, 2, 7, 12]) noteSlowFrame(slowest, frame(ms), 3);
    expect(slowest.map((f) => f.workMs)).toEqual([12, 9, 7]);
  });

  it('prints the halves of the frame and its labels, the biggest first, without the tiny ones', () => {
    expect(formatSlowFrame(frame(12, { text: 1, bake: 6.04, shader: 0.1 }), 0.5)).toBe(
      '12.0 ms at 1.5 s: step 10.0, render 2.0 (bake 6.0, text 1.0)',
    );
    expect(formatSlowFrame(frame(3), 0.5)).toBe('3.0 ms at 1.5 s: step 1.0, render 2.0');
  });

  it('leaves out a segment with no frames', () => {
    expect(formatSlowFrames([{ id: 'calm', slowest: [frame(3)] }, { id: 'edge' }], 0.5)).toBe(
      'calm: 3.0 ms at 1.5 s: step 1.0, render 2.0',
    );
  });
});
