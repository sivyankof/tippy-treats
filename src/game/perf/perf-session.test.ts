import { afterEach, describe, expect, it } from 'vitest';
import { PERF } from '../../data/debug/perf';
import { CLASSIC_RUN } from '../run/run-request';
import type { ResultsData } from '../app/scene-keys';
import { isLiveRun } from '../run/results-data';
import {
  beginPerfSession,
  endPerfSession,
  perfResultsData,
  perfRunSetup,
  runsExpected,
  perfSession,
} from './perf-session';

describe('perf session', () => {
  afterEach(() => endPerfSession());

  it('replaces the runs while it is on and lets later runs be normal once it ends', () => {
    beginPerfSession({ fx: 'full', only: null, still: null });
    expect(perfSession()).not.toBeNull();
    expect(perfRunSetup(CLASSIC_RUN)).not.toBeNull();
    endPerfSession();
    expect(perfSession()).toBeNull();
    expect(perfRunSetup(CLASSIC_RUN)).toBeNull();
  });

  it('counts the runs of the segments played so far, not the menu screens', () => {
    const session = beginPerfSession({
      fx: 'full',
      only: ['calm', 'edge', 'home', 'shop'],
      still: null,
    });
    const expected = [0, 1, 2, 3].map((index) => {
      session.index = index;
      return runsExpected(session);
    });
    expect(expected).toEqual([1, 2, 2, 2]);
    session.index = 2;
    perfRunSetup(CLASSIC_RUN);
    expect(session.runsStarted).toBe(0);
    session.index = 0;
    perfRunSetup(CLASSIC_RUN);
    expect(session.runsStarted).toBe(1);
  });

  it('shows the results of a benchmark run as saved, but not as a live run', () => {
    const data = {
      recorded: false,
      result: { height: 100, score: 0, coins: 0, perfects: 0, bestCombo: 0 },
      summary: { xpGained: 0, oven: null, isRecord: true, previousRecord: 0 },
    } as unknown as ResultsData;
    const shown = perfResultsData(data);
    expect(shown.recorded).toBe(true);
    expect(shown.result.coins).toBeGreaterThan(0);
    expect(shown.summary.xpGained).toBeGreaterThan(0);
    expect(shown.summary.isRecord).toBe(false);
    expect(shown.summary.previousRecord).toBe(100 + PERF.results.recordGap);
    expect(isLiveRun(shown)).toBe(false);
  });
});
