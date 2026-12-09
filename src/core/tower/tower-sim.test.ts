import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../data/tower/balance';
import type { RunResult } from '../run/run-result';
import { speedCurve } from './speed-curve';
import {
  MAX_STEPS,
  STEP,
  config,
  dropAt,
  dropNow,
  mutable,
  only,
  pick,
  untilFlying,
  untilSettled,
} from './sim-test-utils';
import { TowerSim, type SimEvent } from './tower-sim';

const SPEED = BALANCE.speed;

/** Two instant drops: the first leaves a 320-wide layer on the left, the second misses it. */
function missOnSecondLayer(sim: TowerSim): SimEvent[] {
  dropNow(sim);
  return dropNow(sim);
}

describe('TowerSim: flight', () => {
  it('spawns the first layer on the first step', () => {
    const sim = new TowerSim(config());
    const spawn = only(sim.update(STEP), 'spawn');
    expect(spawn.layer).toMatchObject({
      index: 1,
      x: 140,
      width: 720,
      dir: 1,
      speed: SPEED.start,
      kind: 'plain',
    });
    expect(sim.state.phase).toBe('flying');
    expect(sim.topLayerX()).toBe(540);
  });

  it('moves at a constant speed and bounces between the bounds', () => {
    const sim = new TowerSim(config());
    untilFlying(sim);
    sim.update(1000);
    // maxFrameMs caps a long frame at 250 ms: 30 steps at the base speed.
    expect(sim.state.flying?.x).toBeCloseTo(140 + SPEED.start * 0.25, 5);

    const xs: number[] = [];
    let turns = 0;
    let dir = sim.state.flying?.dir;
    for (let i = 0; i < 120 * 8; i++) {
      sim.update(STEP);
      const flying = sim.state.flying;
      if (!flying) break;
      xs.push(flying.x);
      if (flying.dir !== dir) {
        turns++;
        dir = flying.dir;
      }
    }
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(140);
    expect(Math.max(...xs)).toBeLessThanOrEqual(940);
    expect(turns).toBeGreaterThanOrEqual(4);
  });

  it('alternates the spawn side and speeds up with height', () => {
    const sim = new TowerSim(config());
    dropAt(sim, 0);
    const second = only(untilFlying(sim), 'spawn').layer;
    expect(second).toMatchObject({ index: 2, x: 940, dir: -1, speed: speedCurve(1) });
    dropAt(sim, 0);
    const third = only(untilFlying(sim), 'spawn').layer;
    expect(third).toMatchObject({
      index: 3,
      x: 140,
      dir: 1,
      speed: speedCurve(2),
    });
  });

  it('ignores taps while the layer is falling or the next one is not out yet', () => {
    const sim = new TowerSim(config());
    expect(sim.drop()).toEqual([]);
    expect(sim.state.phase).toBe('pause');

    untilFlying(sim);
    sim.drop();
    expect(sim.state.phase).toBe('falling');
    sim.update(STEP);
    const fallMs = sim.state.phaseMs;
    sim.drop();
    expect(sim.state.phase).toBe('falling');
    expect(sim.state.phaseMs).toBe(fallMs);

    untilSettled(sim);
    expect(sim.state.phase).toBe('pause');
    sim.drop();
    expect(sim.state.phase).toBe('pause');
    expect(sim.state.height).toBe(1);
  });

  it('lands 110 ms after the tap and waits 220 ms before the next layer', () => {
    const sim = new TowerSim(config());
    untilFlying(sim);
    sim.drop();
    let fallSteps = 0;
    while (sim.state.phase === 'falling') {
      sim.update(STEP);
      fallSteps++;
    }
    expect(fallSteps).toBe(Math.ceil(BALANCE.layer.fallMs / STEP));
    let pauseSteps = 0;
    while (sim.state.phase === 'pause') {
      sim.update(STEP);
      pauseSteps++;
    }
    expect(pauseSteps).toBe(Math.ceil(BALANCE.layer.spawnPauseMs / STEP));
  });
});

describe('TowerSim: startHeight', () => {
  it('pre-places perfect full-width layers and spawns the next index', () => {
    const sim = new TowerSim(config({ startHeight: 5 }));
    expect(sim.state.height).toBe(5);
    expect(sim.state.layers).toHaveLength(5);
    for (const layer of sim.state.layers) {
      expect(layer).toEqual({
        x: BALANCE.tray.centerX,
        width: BALANCE.layer.firstWidth,
        kind: 'plain',
        quality: 'perfect',
      });
    }
    expect(sim.state.score).toBe(0);
    expect(sim.state.combo).toBe(0);

    untilFlying(sim);
    const flying = sim.state.flying;
    expect(flying?.index).toBe(6);
    expect(flying?.dir).toBe(-1);
    expect(flying?.x).toBe(BALANCE.layer.maxCenterX);
    expect(flying?.width).toBe(BALANCE.layer.firstWidth);
  });

  it('floors fractions and clamps negatives to zero', () => {
    expect(new TowerSim(config({ startHeight: 3.9 })).state.height).toBe(3);
    expect(new TowerSim(config({ startHeight: -4 })).state.height).toBe(0);
    expect(new TowerSim(config({ startHeight: 0 })).state.layers).toHaveLength(0);
  });
});

describe('TowerSim: landing', () => {
  it('snaps a perfect drop to the centre and keeps the width', () => {
    const sim = new TowerSim(config());
    const events = dropAt(sim, 0);
    const land = only(events, 'land');
    expect(land).toMatchObject({ quality: 'perfect', cutWidth: 0, cutSide: null, newWidth: 720 });
    expect(Math.abs(land.dx)).toBeLessThanOrEqual(BALANCE.drop.perfectTolerance);
    expect(only(events, 'combo')).toEqual({ type: 'combo', value: 1, widened: 0 });
    expect(sim.state).toMatchObject({ height: 1, score: 30, combo: 1, bestCombo: 1, wobble: 0 });
    expect(sim.state.layers).toEqual([{ x: 540, width: 720, kind: 'plain', quality: 'perfect' }]);
  });

  it('cuts the overhang on a normal drop and starts the wobble', () => {
    const sim = new TowerSim(config());
    const land = only(dropAt(sim, 100), 'land');
    expect(land.quality).toBe('normal');
    expect(land.cutSide).toBe('right');
    expect(land.dx).toBeGreaterThanOrEqual(100);
    expect(land.dx).toBeLessThan(106);
    expect(land.cutWidth).toBeCloseTo(land.dx);
    expect(land.newWidth).toBeCloseTo(720 - land.dx);

    const layer = sim.state.layers[0];
    expect(layer?.x).toBeCloseTo(540 + land.dx / 2);
    expect(layer?.width).toBeCloseTo(720 - land.dx);
    expect(sim.state).toMatchObject({ height: 1, score: 10, combo: 0 });
    expect(sim.state.wobble).toBeCloseTo((120 * land.dx) / 720, 5);

    const next = only(untilFlying(sim), 'spawn').layer;
    expect(next.width).toBeCloseTo(720 - land.dx);
  });

  it('aims at the swaying top layer, not at its resting place', () => {
    const sim = new TowerSim(config());
    dropAt(sim, 250);
    untilFlying(sim);
    const rest = sim.state.layers[0]?.x ?? 0;
    let maxSway = 0;
    for (let i = 0; i < 120 * 3 && sim.state.phase === 'flying'; i++) {
      sim.update(STEP);
      maxSway = Math.max(maxSway, Math.abs(sim.topLayerX() - rest));
    }
    expect(maxSway).toBeGreaterThan(1);

    const land = only(dropAt(sim, 0), 'land');
    expect(land.quality).toBe('perfect');
    expect(sim.state.layers[1]?.x).toBe(rest);
  });

  it('resets the combo on a normal drop and widens from the second perfect in a row', () => {
    const sim = new TowerSim(config());
    dropAt(sim, 200);
    const widthAfterCut = sim.state.layers[0]?.width ?? 0;
    const combos: number[] = [];
    const widened: number[] = [];
    for (let i = 0; i < 5; i++) {
      const combo = only(dropAt(sim, 0), 'combo');
      combos.push(combo.value);
      widened.push(combo.widened);
    }
    expect(combos).toEqual([1, 2, 3, 4, 5]);
    expect(widened).toEqual([0, 30, 30, 30, 30]);
    expect(sim.state.layers.at(-1)?.width).toBeCloseTo(widthAfterCut + 120);
    expect(sim.state.score).toBe(10 + 30 + 35 + 40 + 45 + 50);

    dropAt(sim, 60);
    expect(sim.state.combo).toBe(0);
    expect(sim.state.bestCombo).toBe(5);
  });

  it('calms the wobble with perfect drops and with time', () => {
    const sim = new TowerSim(config());
    dropAt(sim, 300);
    const start = sim.state.wobble;
    expect(start).toBeGreaterThan(40);
    untilFlying(sim);
    const beforeWait = sim.state.wobble;
    for (let i = 0; i < 120; i++) sim.update(STEP);
    expect(beforeWait - sim.state.wobble).toBeCloseTo(BALANCE.wobble.decayPerSec, 5);

    const beforePerfect = sim.state.wobble;
    dropAt(sim, 0);
    expect(sim.state.wobble).toBeLessThan(beforePerfect - 9);
  });
});

describe('TowerSim: sneeze', () => {
  it('shrinks the top layer by 15% and halves the wobble at 100', () => {
    const sim = new TowerSim(config());
    untilFlying(sim);
    mutable(sim).wobble = 99;
    const events = dropAt(sim, 100);
    const land = only(events, 'land');
    const sneeze = only(events, 'wobble_sneeze');
    expect(sneeze.newWidth).toBeCloseTo(land.newWidth * 0.85);
    expect(sim.state.layers[0]?.width).toBeCloseTo(land.newWidth * 0.85);
    expect(sim.state.wobble).toBe(50);
    expect(sim.state.phase).toBe('pause');
    expect(only(untilFlying(sim), 'spawn').layer.width).toBeCloseTo(land.newWidth * 0.85);
  });

  it('counts as a miss when the sneeze leaves less than the margin', () => {
    const sim = new TowerSim(config({ mode: 'daily' }));
    untilFlying(sim);
    const state = mutable(sim);
    state.wobble = 99;
    if (state.flying) {
      state.flying.width = 50;
      state.flying.speed = 120;
    }
    const events = dropAt(sim, 22);
    expect(only(events, 'land').quality).toBe('normal');
    expect(only(events, 'wobble_sneeze').newWidth).toBeLessThan(BALANCE.drop.missMargin);
    expect(only(events, 'miss')).toMatchObject({ type: 'miss', shielded: false });
    const result = only(events, 'run_over').result;
    expect(result).toMatchObject({ height: 1, endReason: 'sneeze' });
    // A sneeze falls dead centre: no offset, the width left after the sneeze.
    const miss = only(events, 'miss');
    expect(miss).toMatchObject({ dx: 0, width: only(events, 'wobble_sneeze').newWidth });
    expect(result).toMatchObject({ fallLayer: 1, fallDx: 0, fallWidth: miss.width });
    expect(events.map((e) => e.type)).toEqual(['land', 'wobble_sneeze', 'miss', 'run_over']);
  });
});

describe('TowerSim: miss and continue', () => {
  it('tells how far and how wide the missed layer was, wobble included', () => {
    const missWith = (wobble: number) => {
      const sim = new TowerSim(config());
      dropNow(sim);
      untilFlying(sim);
      const state = mutable(sim);
      state.wobble = wobble;
      const flying = state.flying;
      if (!flying) throw new Error('no flying layer');
      flying.x = sim.topLayerX() + 700;
      return { miss: only(dropNow(sim), 'miss'), width: flying.width };
    };
    const still = missWith(0);
    expect(still.miss.shielded).toBe(false);
    expect(still.miss.width).toBe(still.width);
    expect(still.miss.dx).toBeCloseTo(700, 5);
    // The swaying top moves the target, and dx follows it.
    expect(missWith(40).miss.dx).not.toBeCloseTo(700, 1);
  });

  it('keeps the fall of the last miss in the result, none for a quit', () => {
    const sim = new TowerSim(config());
    const miss = only(missOnSecondLayer(sim), 'miss');
    const over = only(sim.decline(), 'run_over').result;
    expect(over).toMatchObject({ fallLayer: 2, fallDx: miss.dx, fallWidth: miss.width });
    const quitting = new TowerSim(config());
    untilFlying(quitting);
    expect(quitting.quitResult()?.fallLayer).toBeUndefined();
  });

  it('offers to continue after a miss in classic mode', () => {
    const sim = new TowerSim(config());
    const events = missOnSecondLayer(sim);
    expect(only(events, 'miss')).toMatchObject({ type: 'miss', shielded: false });
    expect(pick(events, 'run_over')).toHaveLength(0);
    expect(sim.state).toMatchObject({ phase: 'await_continue', height: 1, flying: null });
  });

  it('stands still while waiting for the decision', () => {
    const sim = new TowerSim(config());
    missOnSecondLayer(sim);
    const wobble = sim.state.wobble;
    expect(sim.update(5000)).toEqual([]);
    expect(sim.drop()).toEqual([]);
    expect(sim.state.phase).toBe('await_continue');
    expect(sim.state.wobble).toBe(wobble);
  });

  it('brings the layer back at 360 wide with no wobble on continue', () => {
    const sim = new TowerSim(config());
    missOnSecondLayer(sim);
    expect(sim.state.wobble).toBeGreaterThan(0);

    const spawn = only(sim.continueRun(), 'spawn');
    expect(spawn.layer).toMatchObject({ index: 2, width: 360, x: 940, dir: -1 });
    expect(sim.state).toMatchObject({ phase: 'flying', wobble: 0, continuesUsed: 1, combo: 0 });

    only(dropAt(sim, 0), 'land');
    expect(sim.state.height).toBe(2);
    expect(sim.state.layers[1]?.width).toBe(360);
  });

  it('keeps a layer that is already wider than the restore width', () => {
    const sim = new TowerSim(config());
    untilFlying(sim);
    const flying = mutable(sim).flying;
    if (flying) flying.x = 2000;
    sim.drop();
    only(untilSettled(sim), 'miss');
    expect(only(sim.continueRun(), 'spawn').layer.width).toBe(720);
  });

  it('allows two continues, then the run ends on the next miss', () => {
    const sim = new TowerSim(config());
    missOnSecondLayer(sim);
    for (let used = 1; used <= BALANCE.continues.max; used++) {
      sim.continueRun();
      expect(sim.state.continuesUsed).toBe(used);
      only(dropNow(sim), 'miss');
    }
    expect(sim.state.phase).toBe('over');
    expect(sim.continueRun()).toEqual([]);
    expect(sim.decline()).toEqual([]);
    expect(sim.update(1000)).toEqual([]);
  });

  it('ends the run with a result when the player declines', () => {
    const sim = new TowerSim(config({ seed: 777 }));
    dropAt(sim, 0);
    dropAt(sim, 0);
    for (let i = 0; i < 2; i++) dropNow(sim);
    expect(sim.state.phase).toBe('await_continue');

    const result = only(sim.decline(), 'run_over').result;
    expect(result).toEqual<RunResult>({
      fallLayer: result.fallLayer,
      fallDx: result.fallDx,
      fallWidth: result.fallWidth,
      seed: 777,
      mode: 'classic',
      height: sim.state.height,
      score: sim.state.score,
      coins: 0,
      berries: 0,
      perfects: 2,
      bestCombo: 2,
      continuesUsed: 0,
      zoneIndex: 0,
      durationMs: result.durationMs,
      endReason: 'miss',
    });
    expect(result.height).toBeGreaterThanOrEqual(2);
    expect(result.durationMs).toBeGreaterThan(1000);
    expect(sim.state.phase).toBe('over');
    expect(sim.continueRun()).toEqual([]);
  });

  it('has no continues in the daily tower', () => {
    const sim = new TowerSim(config({ mode: 'daily' }));
    const events = missOnSecondLayer(sim);
    only(events, 'miss');
    expect(only(events, 'run_over').result).toMatchObject({
      mode: 'daily',
      height: 1,
      continuesUsed: 0,
      endReason: 'miss',
    });
    expect(sim.state.phase).toBe('over');
  });
});

describe('TowerSim: determinism', () => {
  /**
   * Plays a scripted run: taps happen after the given simulation steps,
   * continues are declined. `stepsPerFrame` imitates the display frame rate.
   */
  function play(seed: number, tapSteps: number[], stepsPerFrame: number): RunResult {
    const sim = new TowerSim(config({ seed }));
    const taps = new Set(tapSteps);
    for (let step = stepsPerFrame; step < MAX_STEPS * 4; step += stepsPerFrame) {
      const events = sim.update(STEP * stepsPerFrame);
      if (taps.has(step)) sim.drop();
      if (sim.state.phase === 'await_continue') events.push(...sim.decline());
      const over = pick(events, 'run_over')[0];
      if (over) return over.result;
    }
    throw new Error('run did not end');
  }

  // Multiples of six steps, so the same script can be replayed at 120, 60 and 40 fps.
  const taps = [16, 33, 53, 72, 87, 110, 124, 147, 166, 187, 233, 300].map((n) => n * 6);

  it('gives the same result for the same seed and tap times', () => {
    const first = play(2026, taps, 1);
    expect(first.height).toBeGreaterThan(2);
    expect(play(2026, taps, 1)).toEqual(first);
  });

  it('does not depend on the frame rate', () => {
    const at120 = play(2026, taps, 1);
    expect(play(2026, taps, 2)).toEqual(at120);
    expect(play(2026, taps, 3)).toEqual(at120);
  });

  it('changes when the taps change', () => {
    const shifted = taps.map((t) => t + 12);
    expect(play(2026, shifted, 1)).not.toEqual(play(2026, taps, 1));
  });

  it('records the seed of the run', () => {
    expect(play(1, taps, 1).seed).toBe(1);
    const first = play(1, taps, 1);
    // The floating coins follow the seed, everything else does not.
    expect(play(2, taps, 1)).toEqual({ ...first, seed: 2, coins: play(2, taps, 1).coins });
  });
});

describe('TowerSim: quitResult', () => {
  it('reports the state as it is with endReason quit, without changing it', () => {
    const sim = new TowerSim(config());
    untilFlying(sim);
    dropNow(sim);
    const before = JSON.stringify(sim.state);
    const result = sim.quitResult();
    expect(result).toMatchObject({
      endReason: 'quit',
      height: sim.state.height,
      score: sim.state.score,
      coins: sim.state.coins,
      berries: sim.state.berries,
      continuesUsed: 0,
      seed: config().seed,
      mode: 'classic',
    });
    expect(JSON.stringify(sim.state)).toBe(before);
    expect(sim.state.phase).not.toBe('over');
  });

  it('is null once the run is over', () => {
    const sim = new TowerSim(config());
    untilFlying(sim);
    missOnSecondLayer(sim);
    sim.decline();
    expect(sim.state.phase).toBe('over');
    expect(sim.quitResult()).toBeNull();
  });
});
