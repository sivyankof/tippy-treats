import { afterEach, describe, expect, it } from 'vitest';
import { LOGICAL_SIZE } from '../../../data/app/screen';
import { CONTINUE_ANIM } from '../../../data/run/continue-anim';
import { GOAL_LINE } from '../../../data/run/goal-line';
import { HUD_LAYOUT } from '../../../data/run/hud-layout';
import { BALANCE } from '../../../data/tower/balance';
import en from '../../../i18n/en.json';
import ru from '../../../i18n/ru.json';
import { computeLogicalSize } from '../../../util/logical-size';
import { setSafeBand } from '../../app/safe-area';
import { flyingRow, surfaceScreenY, targetScrollY } from '../../run/camera-layout';
import {
  appearView,
  lineHudAlpha,
  pennantPlace,
  pennantPoints,
  pennantReach,
  pennantScale,
  passDurationMs,
  passView,
  pennantX,
  pennantY,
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

describe('lineHudAlpha', () => {
  it.each([0, 148])(
    'hides the line in the HUD band moved down by %i and fades it in below',
    (top) => {
      const { clearY, lineFadeBand } = GOAL_LINE.hud;
      expect(lineHudAlpha(-100, top)).toBe(0);
      expect(lineHudAlpha(top + clearY, top)).toBe(0);
      expect(lineHudAlpha(top + clearY + lineFadeBand / 2, top)).toBeCloseTo(0.5);
      expect(lineHudAlpha(top + clearY + lineFadeBand * 2, top)).toBe(1);
    },
  );
});

describe('the pennant over a whole run, on any screen', () => {
  const { plate, slot, hud } = GOAL_LINE;
  const layer = BALANCE.layer.height;
  const TRAY_Y = 0;
  /** A bold rounded glyph of the label font is narrower than this share of the font size. */
  const glyphEm = 0.65;
  const labels = [...Object.values(en.run.goal), ...Object.values(ru.run.goal)].map((text) =>
    text.replace('{n}', '12 345'),
  );
  const widths = labels.map((text) => text.length * plate.font * glyphEm + plate.padX * 2);
  const widest = Math.max(...widths);
  /** The biggest the pennant swells while it pops in (the spring overshoots 1). */
  const popPeak = Math.max(
    ...[...Array(200).keys()].map((i) => appearView(i * 5, 'full').plateScale),
  );
  const cases = (
    [
      [390, 844, 0, 0],
      [390, 844, 47, 34],
      [390, 844, 59, 34],
      [430, 932, 59, 34],
      [390, 693, 0, 0],
      [390, 693, 20, 0],
      [390, 693, 47, 34],
      [375, 667, 20, 0],
    ] as const
  ).map(([w, h, top, bottom]) => ({
    name: `${w}x${h} insets ${top}/${bottom}`,
    size: computeLogicalSize(w, h, LOGICAL_SIZE, { top, bottom }),
  }));

  afterEach(() => setSafeBand(0, 0));

  /** Every height of the tower on the way to goals near and far, with the pennant at rest and at the peak of its pop. */
  function* poses(size: (typeof cases)[number]['size']) {
    setSafeBand(size.safeTop, size.safeBottom);
    const hudTop = size.safeTop;
    for (const width of widths) {
      for (const goal of [3, 8, 14, 40, 97]) {
        for (let height = 0; height <= goal; height++) {
          const topY = TRAY_Y - height * layer;
          const scroll = targetScrollY(TRAY_Y, size.height, topY);
          const surface = topY - scroll;
          const line = TRAY_Y - goal * layer - scroll;
          const place = pennantPlace(line, surface, hudTop, width);
          const centre = pennantY(place, line, surface, hudTop, width);
          const points = pennantPoints(centre, line, hudTop);
          for (const pop of [1, popPeak]) {
            const scale = pennantScale(place, width, pop);
            const { up, down } = pennantReach(width);
            const top = centre - (up - (points ? 0 : plate.tail.height)) * scale;
            const bottom = centre + down * scale;
            const what = `goal ${goal}, height ${height}, width ${width}, ${place}`;
            yield { what, place, line, surface, hudTop, width, scale, top, bottom, centre, points };
          }
        }
      }
    }
  }

  it.each(cases)('never crosses the row of the flying layer on $name', ({ size }) => {
    for (const { what, surface, top, bottom } of poses(size)) {
      const row = flyingRow(surface);
      expect(bottom <= row.top || top >= row.bottom, what).toBe(true);
    }
  });

  it.each(cases)('touches no plate of the HUD on $name', ({ size }) => {
    for (const { what, place, hudTop, width, scale, top, bottom } of poses(size)) {
      // Off the slot the pennant may stand at either edge, so it stays under the whole HUD.
      if (place !== 'slot') {
        expect(top, what).toBeGreaterThanOrEqual(hudTop + hud.clearY);
        continue;
      }
      const left = CONTINUE_ANIM.flag.labelInset;
      const right = left + width * scale;
      for (const p of HUD_LAYOUT.plates) {
        const apart =
          right <= p.x ||
          left >= p.x + p.width ||
          bottom <= hudTop + p.y ||
          top >= hudTop + p.y + p.height;
        expect(apart, `${what} over the plate at ${p.x}, ${p.y}`).toBe(true);
      }
    }
  });

  it('waits in the slot for a far goal, comes down to the tower with the line and stays there', () => {
    for (const { size } of cases) {
      let last = '';
      const seen: string[] = [];
      for (const pose of poses(size)) {
        if (!pose.what.startsWith('goal 97') || pose.width !== widest) continue;
        if (pose.place !== last) seen.push((last = pose.place));
      }
      expect(seen[0]).toBe('slot');
      expect(seen.at(-1)).toBe('under');
      expect(new Set(seen).size).toBe(seen.length);
    }
  });

  it('points up at a line that is out of sight or above it, never at one it stands on', () => {
    expect(pennantPoints(300, -500, 0)).toBe(true);
    expect(pennantPoints(1000, 800, 0)).toBe(true);
    expect(pennantPoints(1000, 1055, 0)).toBe(false);
    expect(pennantPoints(300, 900, 0)).toBe(false);
  });

  it('shows a label too wide for the slot smaller, and full size anywhere else', () => {
    const room = slot.right - CONTINUE_ANIM.flag.labelInset;
    expect(pennantScale('slot', room - 1)).toBe(1);
    expect(pennantScale('slot', room * 2)).toBeCloseTo(0.5);
    expect(pennantScale('under', room * 2)).toBe(1);
  });

  it.each(cases)('keeps the hop of a pass under the HUD on $name', ({ size }) => {
    setSafeBand(size.safeTop, size.safeBottom);
    // A goal is passed when the top of the tower reaches it: the camera holds the top at the surface or lower.
    const surface = surfaceScreenY(size.height);
    for (const kind of ['yesterday', 'record'] as const) {
      for (let age = 0; age < passDurationMs(kind, 'full'); age += 10) {
        const view = passView(age, kind, 'full');
        const centre = pennantY('under', surface, surface, size.safeTop, widest) + view.hopY;
        expect(centre - pennantReach(widest).down * view.scale).toBeGreaterThanOrEqual(
          size.safeTop + hud.clearY,
        );
      }
    }
  });

  it('measures the widest label of both languages', () => {
    expect(labels).toHaveLength(8);
    expect(widest).toBeGreaterThan(plate.sheetWidth);
  });
});
