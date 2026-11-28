import { afterEach, describe, expect, it, vi } from 'vitest';
import { frameElapsedMs, frameStartMs, markFrameStart } from './frame-clock';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('frame clock', () => {
  it('measures the work of the frame from its start', () => {
    markFrameStart(100);
    vi.spyOn(performance, 'now').mockReturnValue(107.5);
    expect(frameStartMs()).toBe(100);
    expect(frameElapsedMs()).toBe(7.5);
  });
});
