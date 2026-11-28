import { describe, expect, it } from 'vitest';
import { LOGICAL_SIZE } from '../../../data/app/screen';
import { CONTINUE_ANIM } from '../../../data/run/continue-anim';
import { GOAL_LINE } from '../../../data/run/goal-line';
import { HUD_LAYOUT } from '../../../data/run/hud-layout';
import { ANIM } from '../../../data/common/anim';
import { IDLE_MOTION } from '../../../data/common/idle-motion';
import en from '../../../i18n/en.json';
import ru from '../../../i18n/ru.json';
import { computeLogicalSize } from '../../../util/logical-size';
import { setSafeBand } from '../../app/safe-area';
import { surfaceScreenY } from '../../run/camera-layout';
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

describe.each([0, 148])('pennantOffset with the HUD moved down by %i', (hudTop) => {
  const h = GOAL_LINE.plate.height;
  const above = -(h / 2 + CONTINUE_ANIM.flag.lineHeight);
  const lowestTop = waitingTop(hudTop);

  it('stands above a line low on the screen', () => {
    expect(pennantOffset(lowestTop + h * 3, h, hudTop)).toBe(above);
  });

  it('waits under the HUD while the line is high or off the screen', () => {
    for (const lineY of [lowestTop, 0, -500]) {
      expect(lineY + pennantOffset(lineY, h, hudTop) - h / 2).toBe(lowestTop);
    }
  });

  it('moves without a jump where the two places meet', () => {
    const meet = lowestTop + h - above - h / 2;
    expect(pennantOffset(meet, h, hudTop)).toBeCloseTo(above);
    expect(pennantOffset(meet - 1, h, hudTop)).toBeCloseTo(above + 1);
  });

  it('is false while the pennant rides on its line and true while it waits under the HUD', () => {
    const { clearY } = GOAL_LINE.hud;
    expect(pennantWaits(1500, h, hudTop)).toBe(false);
    expect(pennantWaits(hudTop + clearY + h * 3, h, hudTop)).toBe(false);
    expect(pennantWaits(hudTop + clearY, h, hudTop)).toBe(true);
    expect(pennantWaits(-300, h, hudTop)).toBe(true);
  });

  it('hides the line in the HUD band and fades it in below', () => {
    const { clearY, lineFadeBand } = GOAL_LINE.hud;
    expect(lineHudAlpha(-100, hudTop)).toBe(0);
    expect(lineHudAlpha(hudTop + clearY, hudTop)).toBe(0);
    expect(lineHudAlpha(hudTop + clearY + lineFadeBand / 2, hudTop)).toBeCloseTo(0.5);
    expect(lineHudAlpha(hudTop + clearY + lineFadeBand * 2, hudTop)).toBe(1);
  });
});

describe('waiting pennant against the HUD', () => {
  const { badgeRowY, badgeSize, wobblePlate, nextPlate, badgeRowBottom } = HUD_LAYOUT;
  const tip = waitingTop(0) - GOAL_LINE.plate.tail.height;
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
    expect(waitingTop(0) - GOAL_LINE.plate.tail.height).toBeGreaterThan(HUD_LAYOUT.badgeRowBottom);
  });
});

describe('pennant on its line against the HUD, any height of the line', () => {
  const { plate } = GOAL_LINE;
  const { waveDeg, waveStretch, bobDistance } = CONTINUE_ANIM.flag;
  /** A bold rounded glyph of the label font is narrower than this share of the font size. */
  const glyphEm = 0.65;
  const labels = [...Object.values(en.run.goal), ...Object.values(ru.run.goal)].map((text) =>
    text.replace('{n}', '12 345'),
  );
  const widest = Math.max(...labels.map((text) => text.length * plate.font * glyphEm));
  const plateWidth = widest + plate.padX * 2;
  /** The biggest the pennant swells while it pops in (the spring overshoots 1). */
  const popPeak = Math.max(
    ...[...Array(200).keys()].map((i) => appearView(i * 5, 'full').plateScale),
  );
  /** How far above its centre the top of the pennant reaches at `scale`: its wave tilt and stretch included. */
  const reach = (scale: number, waits: boolean) =>
    (plate.height / 2) * scale * (1 + waveStretch) +
    (plateWidth / 2) * scale * Math.sin((waveDeg * Math.PI) / 180) +
    (waits ? plate.tail.height * scale : 0);
  const screens = [
    {
      css: [390, 844],
      insets: [
        { top: 0, bottom: 0 },
        { top: 47, bottom: 34 },
        { top: 59, bottom: 34 },
      ],
    },
    {
      css: [390, 693],
      insets: [
        { top: 0, bottom: 0 },
        { top: 20, bottom: 0 },
        { top: 47, bottom: 34 },
      ],
    },
  ] as const;
  const cases = screens.flatMap(({ css, insets }) =>
    insets.map((inset) => {
      const size = computeLogicalSize(css[0], css[1], LOGICAL_SIZE, inset);
      return { name: `${css[0]}x${css[1]} insets ${inset.top}/${inset.bottom}`, size };
    }),
  );
  /** The lowest edge of the HUD in canvas px: every plate, the badge counters, the next icon at its peak. */
  const hudBottom = (top: number) =>
    top +
    Math.max(
      GOAL_LINE.hud.clearY,
      ...HUD_LAYOUT.plates.map((p) => p.y + p.height),
      HUD_LAYOUT.wobblePlate.y + HUD_LAYOUT.wobblePlate.height,
      HUD_LAYOUT.nextPlate.y + HUD_LAYOUT.nextPlate.height,
    );

  it.each(cases)(
    'stays under the HUD on $name, the line anywhere from above the screen to its bottom',
    ({ size }) => {
      const top = size.safeTop;
      for (let lineY = -800; lineY <= size.height; lineY += 2) {
        const centre = lineY + pennantOffset(lineY, plate.height, top) - bobDistance;
        const waits = pennantWaits(lineY, plate.height, top);
        expect(centre - reach(popPeak, waits)).toBeGreaterThanOrEqual(hudBottom(top));
        // The dashes never cross the HUD: hidden at and above its lowest edge.
        if (lineY <= hudBottom(top)) expect(lineHudAlpha(lineY, top)).toBe(0);
      }
    },
  );

  it.each(cases)('keeps the hop of a pass under the HUD on $name', ({ size }) => {
    setSafeBand(size.safeTop, size.safeBottom);
    // A goal is passed when the top of the tower reaches it: the camera holds the top at the surface or lower.
    const lineY = surfaceScreenY(size.height);
    for (const kind of ['yesterday', 'record'] as const) {
      for (let age = 0; age < passDurationMs(kind, 'full'); age += 10) {
        const view = passView(age, kind, 'full');
        const centre =
          lineY + pennantOffset(lineY, plate.height, size.safeTop) - bobDistance + view.hopY;
        expect(centre - reach(view.scale, false)).toBeGreaterThanOrEqual(hudBottom(size.safeTop));
      }
    }
    setSafeBand(0, 0);
  });

  it('measures the widest label of both languages', () => {
    expect(labels).toHaveLength(8);
    expect(plateWidth).toBeGreaterThan(plate.sheetWidth);
  });
});
