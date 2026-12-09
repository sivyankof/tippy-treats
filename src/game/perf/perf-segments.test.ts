import { describe, expect, it } from 'vitest';
import { zoneIndexOf } from '../../core/zones/zones';
import { checkpointStartWidth, isCheckpointHeight } from '../../core/zones/checkpoints';
import { BALANCE } from '../../data/tower/balance';
import { config, MAX_STEPS, STEP } from '../../core/tower/sim-test-utils';
import { TowerSim } from '../../core/tower/tower-sim';
import { MissDriver } from './perf-drivers';
import {
  PERF,
  PERF_BUDGET,
  PERF_MENU,
  PERF_SEGMENTS,
  PERF_TRANSITION,
  type PerfSegmentDef,
} from '../../data/debug/perf';

describe('transition segments', () => {
  const transitions: PerfSegmentDef[] = PERF_SEGMENTS.filter((segment) =>
    segment.id.startsWith('transition-'),
  );

  it('cross every zone boundary of the tower once', () => {
    const boundaries = transitions.map((segment) => Number(segment.id.split('-')[1]));
    expect(boundaries).toEqual([20, 40, 60, 80, 100]);
    for (const boundary of boundaries) {
      expect(zoneIndexOf(boundary + 1)).toBe(zoneIndexOf(boundary) + 1);
    }
  });

  it('start in the zone below the boundary, far enough down for what the change prepares', () => {
    for (const segment of transitions) {
      const boundary = Number(segment.id.split('-')[1]);
      expect(segment.start).toBe(boundary - PERF_TRANSITION.layersBefore);
      expect(zoneIndexOf(segment.start + 1)).toBe(zoneIndexOf(boundary));
      expect(segment.endAfterFade).toBe(true);
    }
  });
});

describe('menu segments', () => {
  const all: readonly PerfSegmentDef[] = PERF_SEGMENTS;
  const menus = all.filter((segment) => segment.menu);

  it('come last, one per screen state, in the menu class', () => {
    expect(menus.map((segment) => segment.id)).toEqual([
      'home',
      'home-settings',
      'home-journal',
      'shop',
      'collection',
    ]);
    expect(PERF_SEGMENTS.slice(-menus.length)).toEqual(menus);
    for (const segment of menus) expect(segment.drawClass).toBe('menu');
  });

  it('give a window time to settle after the screen, and hold every screen to a draw limit', () => {
    for (const segment of menus) {
      const settle =
        PERF_MENU.screenSettleMs + (segment.menu?.window ? PERF_MENU.windowSettleMs : 0);
      expect(segment.warmupMs).toBe(settle);
      expect(segment.drawsMax).toBeGreaterThan(0);
      expect(segment.drawsMax).toBeLessThanOrEqual(PERF_BUDGET.drawCalls.menu);
    }
  });
});

describe('segments that wait for a miss', () => {
  it('start where the miss driver gets to a miss, at once or after one cut-down', () => {
    const misses = PERF_SEGMENTS.filter((segment) => segment.driver.kind === 'miss');
    expect(misses.map((segment) => segment.id)).toEqual(['collapse', 'results']);
    for (const segment of misses) {
      const startWidth = isCheckpointHeight(segment.start)
        ? checkpointStartWidth(segment.start)
        : BALANCE.layer.firstWidth;
      const sim = new TowerSim(config({ seed: PERF.seed, startHeight: segment.start, startWidth }));
      const driver = new MissDriver();
      driver.arm();
      for (let step = 0; step < MAX_STEPS && !driver.fired; step++) {
        driver.observe(sim.update(STEP));
        if (driver.shouldDrop(sim)) sim.drop();
      }
      expect(driver.fired, segment.id).toBe(true);
    }
  });
});
