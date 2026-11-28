import { describe, expect, it } from 'vitest';
import { LOGICAL_SIZE } from '../../../data/app/screen';
import { CONTINUE_ANIM } from '../../../data/run/continue-anim';
import { GOAL_LINE } from '../../../data/run/goal-line';
import { HUD_LAYOUT } from '../../../data/run/hud-layout';
import { ANIM } from '../../../data/common/anim';
import { IDLE_MOTION } from '../../../data/common/idle-motion';
import {
  appearView,
  lineHudAlpha,
  pennantOffset,
  pennantWaits,
  waitingTop,
  passDurationMs,
  passView,
  pennantX,
  swayView,
} from './goal-line-phase';

const { appear, pass } = GOAL_LINE;

describe('appearView', () => {
  it('full: fades in and the pennant overshoots, then settles', () => {
    expect(appearView(0, 'full')).toEqual({
      lineAlpha: 0,
      plateAlpha: 0,
      plateScale: appear.popFrom,
    });
    const peak = Math.max(
      ...[...Array(50).keys()].map((i) => appearView(i * 10, 'full').plateScale),
    );
    expect(peak).toBeGreaterThan(1);
    expect(appearView(appear.popMs + appear.fadeMs, 'full')).toEqual({
      lineAlpha: 1,
      plateAlpha: 1,
      plateScale: 1,
    });
  });

  it('lite: fade only, no spring', () => {
    const half = appearView(appear.fadeMs / 2, 'lite');
    expect(half.lineAlpha).toBeCloseTo(0.5);
    expect(half.plateAlpha).toBeCloseTo(0.5);
    expect(half.plateScale).toBe(1);
  });

  it('minimal: stands at once', () => {
    expect(appearView(0, 'minimal')).toEqual({ lineAlpha: 1, plateAlpha: 1, plateScale: 1 });
  });
});

describe('passView', () => {
  it('full: flash and hop at once, then the fade, then done', () => {
    const start = passView(0, 'yesterday', 'full');
    expect(start).toMatchObject({ done: false, scale: 1, hopY: -0, alpha: 1 });
    const mid = passView(pass.flashMs / 2, 'yesterday', 'full');
    expect(mid.scale).toBeCloseTo(pass.flashScale);
    expect(mid.tintMix).toBeCloseTo(1);
    expect(mid.hopY).toBeLessThan(0);
    const fading = passView(pass.fadeStartMs + pass.fadeMs / 2, 'yesterday', 'full');
    expect(fading.alpha).toBeCloseTo(0.5);
    expect(fading.scale).toBe(1);
    expect(passView(passDurationMs('yesterday', 'full'), 'yesterday', 'full').done).toBe(true);
  });

  it('keeps the hop after the flash is over', () => {
    const view = passView(pass.flashMs + 10, 'lastTime', 'lite');
    expect(view.tintMix).toBe(0);
    expect(view.hopY).toBeLessThan(0);
    expect(passView(pass.hopMs + 1, 'lastTime', 'lite').hopY).toBeCloseTo(0);
  });

  it('the record only fades over the flag time', () => {
    const view = passView(CONTINUE_ANIM.flag.fadeMs / 2, 'record', 'full');
    expect(view).toMatchObject({ scale: 1, tintMix: 0, hopY: 0 });
    expect(view.alpha).toBeCloseTo(0.5);
    expect(passDurationMs('record', 'lite')).toBe(CONTINUE_ANIM.flag.fadeMs);
  });

  it('minimal: gone at once', () => {
    expect(passDurationMs('dailyBest', 'minimal')).toBe(0);
    expect(passView(0, 'dailyBest', 'minimal').done).toBe(true);
  });
});

describe('swayView', () => {
  it('moves on full and lite, stands still on minimal', () => {
    expect(swayView(300, 'full').wave).not.toBe(0);
    expect(swayView(300, 'lite').bob).not.toBe(0);
    expect(swayView(300, 'minimal')).toEqual({ pulse: 1, wave: 0, bob: 0 });
  });
});

describe('pennantX', () => {
  it('keeps the inset from the edge on both sides', () => {
    const inset = CONTINUE_ANIM.flag.labelInset;
    expect(pennantX(1, 200)).toBe(LOGICAL_SIZE.width - inset - 100);
    expect(pennantX(-1, 200)).toBe(inset + 100);
  });
});

describe('pennantOffset', () => {
  const h = GOAL_LINE.plate.height;
  const above = -(h / 2 + CONTINUE_ANIM.flag.lineHeight);
  const lowestTop = waitingTop();

  it('stands above a line low on the screen', () => {
    expect(pennantOffset(lowestTop + h * 3, h)).toBe(above);
  });

  it('waits under the HUD while the line is high or off the screen', () => {
    for (const lineY of [lowestTop, 0, -500]) {
      expect(lineY + pennantOffset(lineY, h) - h / 2).toBe(lowestTop);
    }
  });

  it('moves without a jump where the two places meet', () => {
    const meet = lowestTop + h - above - h / 2;
    expect(pennantOffset(meet, h)).toBeCloseTo(above);
    expect(pennantOffset(meet - 1, h)).toBeCloseTo(above + 1);
  });
});

describe('pennantWaits', () => {
  const height = GOAL_LINE.plate.height;
  it('is false while the pennant rides on its line and true while it waits under the HUD', () => {
    expect(pennantWaits(1500, height)).toBe(false);
    expect(pennantWaits(GOAL_LINE.hud.clearY + height * 2, height)).toBe(false);
    expect(pennantWaits(GOAL_LINE.hud.clearY, height)).toBe(true);
    expect(pennantWaits(-300, height)).toBe(true);
  });
});

describe('lineHudAlpha', () => {
  it('hides the line in the HUD band and fades it in below', () => {
    const { clearY, lineFadeBand } = GOAL_LINE.hud;
    expect(lineHudAlpha(-100)).toBe(0);
    expect(lineHudAlpha(clearY)).toBe(0);
    expect(lineHudAlpha(clearY + lineFadeBand / 2)).toBeCloseTo(0.5);
    expect(lineHudAlpha(clearY + lineFadeBand * 2)).toBe(1);
  });
});

describe('waiting pennant against the HUD', () => {
  const { badgeRowY, badgeSize, wobblePlate, nextPlate, badgeRowBottom } = HUD_LAYOUT;
  const tip = waitingTop() - GOAL_LINE.plate.tail.height;
  const nextIconBottom =
    badgeRowY + (badgeSize / 2) * ANIM.badges.nextPopScale + IDLE_MOTION.nextIcon.bobPx;

  it('keeps the tip of the pointer clear of every plate of the HUD', () => {
    const lowest = [
      wobblePlate.y + wobblePlate.height,
      nextPlate.y + nextPlate.height,
      nextIconBottom,
      badgeRowBottom,
      ...HUD_LAYOUT.plates.map((plate) => plate.y + plate.height),
    ];
    for (const bottom of lowest) expect(tip).toBeGreaterThanOrEqual(bottom + GOAL_LINE.hud.tipGap);
  });

  it('puts the whole waiting body below the HUD, so it covers nothing and nothing covers it', () => {
    expect(waitingTop() - GOAL_LINE.plate.tail.height).toBeGreaterThan(HUD_LAYOUT.badgeRowBottom);
  });
});
