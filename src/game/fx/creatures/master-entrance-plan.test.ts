import { describe, expect, it } from 'vitest';
import { MASTER_ENTRANCE } from '../../../data/creatures/master-entrance';
import {
  landingMs,
  masterEntranceFrame,
  MasterEntranceTracker,
  newEntranceFrame,
  showsFaces,
} from './master-entrance-plan';

const { crown, outline } = MASTER_ENTRANCE;

describe('MasterEntranceTracker', () => {
  it('lets each creature make its entrance once', () => {
    const tracker = new MasterEntranceTracker();
    expect(tracker.claim('jelly')).toBe(true);
    expect(tracker.claim('jelly')).toBe(false);
    expect(tracker.claim('puff')).toBe(true);
    expect(tracker.claim('puff')).toBe(false);
  });

  it('starts fresh with a new run', () => {
    expect(new MasterEntranceTracker().claim('jelly')).toBe(true);
  });
});

describe('masterEntranceFrame, in flight', () => {
  it('pops the crown with a spring and fades the outline in at full level', () => {
    const f = newEntranceFrame();
    masterEntranceFrame('full', 0, null, false, f);
    expect(f.crownScale).toBeCloseTo(0);
    expect(f.outlineAlpha).toBeCloseTo(0);
    expect(f.ring).toBe(true);
    let peak = 0;
    for (let t = 0; t <= crown.popMs; t += 4) {
      masterEntranceFrame('full', t, null, true, f);
      peak = Math.max(peak, f.crownScale);
    }
    expect(peak).toBeGreaterThan(1);
    masterEntranceFrame('full', crown.popMs + 1, null, true, f);
    expect(f.crownScale).toBe(1);
    expect(f.outlineAlpha).toBe(1);
  });

  it('sways the crown only at full level', () => {
    const f = newEntranceFrame();
    const quarter = crown.swayPeriodMs / 4;
    masterEntranceFrame('full', 1000 + quarter, null, true, f);
    expect(Math.abs(f.crownAngleDeg)).toBeLessThanOrEqual(crown.swayDeg);
    expect(Math.abs(f.crownAngleDeg)).toBeGreaterThan(0);
    masterEntranceFrame('lite', 1000 + quarter, null, true, f);
    expect(f.crownAngleDeg).toBe(0);
  });

  it('shows the ring once, and not at minimal level', () => {
    const f = newEntranceFrame();
    expect(masterEntranceFrame('lite', 0, null, false, f).ring).toBe(true);
    expect(masterEntranceFrame('lite', 10, null, true, f).ring).toBe(false);
    expect(masterEntranceFrame('minimal', 0, null, false, f).ring).toBe(false);
  });

  it('puts the outline and crown in at once, without the spring, at minimal level', () => {
    const f = newEntranceFrame();
    masterEntranceFrame('minimal', 0, null, false, f);
    expect(f.outlineAlpha).toBe(1);
    expect(f.crownScale).toBe(1);
    expect(f.crownAlpha).toBe(1);
  });
});

describe('masterEntranceFrame, after the landing', () => {
  it('hops the crown and breaks it into sparks at full level', () => {
    const f = newEntranceFrame();
    masterEntranceFrame('full', 0, 0, true, f);
    expect(f.crownLift).toBe(0);
    expect(f.broken).toBe(false);
    masterEntranceFrame('full', 0, crown.hopMs / 2, true, f);
    expect(f.crownLift).toBeGreaterThan(0);
    expect(f.broken).toBe(false);
    masterEntranceFrame('full', 0, crown.hopMs, true, f);
    expect(f.broken).toBe(true);
    expect(f.crownAlpha).toBe(0);
  });

  it('fades the crown in place, with no sparks, at lite level', () => {
    const f = newEntranceFrame();
    masterEntranceFrame('lite', 0, crown.fadeMs / 2, true, f);
    expect(f.crownLift).toBe(0);
    expect(f.crownAlpha).toBeGreaterThan(0);
    expect(f.crownAlpha).toBeLessThan(1);
    masterEntranceFrame('lite', 0, crown.fadeMs, true, f);
    expect(f.crownAlpha).toBe(0);
    expect(f.broken).toBe(false);
  });

  it('fades the crown with the outline at minimal level', () => {
    const f = newEntranceFrame();
    masterEntranceFrame('minimal', 0, outline.fadeOutMs / 2, true, f);
    expect(f.crownAlpha).toBeCloseTo(f.outlineAlpha);
  });

  it('is done when the landing part is over, at every level', () => {
    const f = newEntranceFrame();
    for (const level of ['full', 'lite', 'minimal'] as const) {
      expect(masterEntranceFrame(level, 0, landingMs(level) - 1, true, f).done).toBe(false);
      expect(masterEntranceFrame(level, 0, landingMs(level), true, f).done).toBe(true);
      expect(f.outlineAlpha).toBe(0);
    }
  });
});

describe('showsFaces', () => {
  it('keeps the gazes and the proud face above minimal', () => {
    expect(showsFaces('full')).toBe(true);
    expect(showsFaces('lite')).toBe(true);
    expect(showsFaces('minimal')).toBe(false);
  });
});
