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
      only: ['calm', 'home', 'shop', 'edge'],
      still: null,
    });
    const expected = (): number => {
      return runsExpected(session);
    };
    expect([0, 1, 2, 3].map((index) => ((session.index = index), expected()))).toEqual([
      1, 1, 1, 2,
    ]);
    session.index = 1;
    perfRunSetup(CLASSIC_RUN);
    expect(session.runsStarted).toBe(0);
    session.index = 0;
    perfRunSetup(CLASSIC_RUN);
    expect(session.runsStarted).toBe(1);
  });

  it('shows the results of a benchmark run as saved, but not as a live run', () => {
    const data = {
      recorded: false,
      summary: { xpGained: 0, oven: null },
    } as unknown as ResultsData;
    const shown = perfResultsData(data);
    expect(shown.recorded).toBe(true);
    expect(shown.summary.xpGained).toBe(PERF.results.xpGained);
    expect(isLiveRun(shown)).toBe(false);
  });
});
