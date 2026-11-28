import { describe, expect, it } from 'vitest';
import { ANIM } from '../../../../data/common/anim';
import { BACKDROP } from '../../../../data/backdrop/backdrop';
import { stillMotion, stillOffset } from './fade-still-motion';

describe('stillMotion', () => {
  it('takes the mean parallax of the layers each still holds', () => {
    const { frontFrom } = BACKDROP.fadeStill;
    const mean = (values: readonly number[]): number =>
      values.reduce((sum, value) => sum + value, 0) / values.length;
    expect(stillMotion('clouds', 'back').parallax).toBeCloseTo(
      mean(ANIM.parallax.slice(0, frontFrom)),
      10,
    );
    expect(stillMotion('clouds', 'front').parallax).toBeCloseTo(
      mean(ANIM.parallax.slice(frontFrom)),
      10,
    );
  });

  it('drifts with the mean drift of its layers, a swaying layer counting as still', () => {
    // Clouds: every layer drifts.
    expect(stillMotion('clouds', 'front').driftPxPerSec).toBe(
      (BACKDROP.drift.clouds[2] + BACKDROP.drift.clouds[3]) / 2,
    );
    // Kitchen: both front layers sway, so the front still does not drift.
    expect(stillMotion('kitchen', 'front').driftPxPerSec).toBe(0);
    // Showcase: layer 2 sways, layer 3 drifts.
    expect(stillMotion('showcase', 'front').driftPxPerSec).toBe(BACKDROP.drift.showcase[3] / 2);
  });
});

describe('stillOffset', () => {
  const motion = { parallax: 0.5, driftPxPerSec: 20 };

  it('stands one margin out at the moment it is drawn', () => {
    expect(stillOffset(motion, 96, 0, 0)).toEqual({ x: -96, y: -96 });
  });

  it('follows the layers: a rising camera moves it down, the drift moves it left', () => {
    // The camera rises 40 px (the scroll falls): the layers move down by 40 * 0.5.
    expect(stillOffset(motion, 96, -40, 1000)).toEqual({ x: -116, y: -76 });
  });

  it('never moves further than the margin, so no edge shows', () => {
    expect(stillOffset(motion, 96, -1000, 0).y).toBe(0);
    expect(stillOffset(motion, 96, 1000, 0).y).toBe(-192);
    expect(stillOffset(motion, 96, 0, 60000).x).toBe(-192);
  });
});
