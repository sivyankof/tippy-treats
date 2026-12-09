import { describe, expect, it } from 'vitest';
import { TOWER_WEATHER } from '../../../data/weather/tower-weather';
import { WEATHER_TEX } from '../../../data/weather/weather-look';
import { stuckLeafAllowed, stuckPicture, stuckWeather } from './stuck-leaf-plan';

const { stuck } = TOWER_WEATHER;

describe('stuckLeafAllowed', () => {
  it('waits for the first layer that may get one', () => {
    expect(stuckLeafAllowed(stuck.firstLayer - 1, null, 0)).toBe(false);
    expect(stuckLeafAllowed(stuck.firstLayer, null, 0)).toBe(true);
  });

  it('keeps the gap of layers after the last leaf', () => {
    expect(stuckLeafAllowed(10 + stuck.minGapLayers - 1, 10, 0)).toBe(false);
    expect(stuckLeafAllowed(10 + stuck.minGapLayers, 10, 0)).toBe(true);
  });

  it('follows the chance', () => {
    expect(stuckLeafAllowed(40, null, stuck.chance - 0.001)).toBe(true);
    expect(stuckLeafAllowed(40, null, stuck.chance)).toBe(false);
  });

  it('the dev switch skips the gate', () => {
    expect(stuckLeafAllowed(1, 1, 0.99, true)).toBe(true);
  });

  it('never gives two leaves closer than the gap, whatever the rolls', () => {
    let last: number | null = null;
    const hits: number[] = [];
    for (let n = 1; n <= 400; n++) {
      if (stuckLeafAllowed(n, last, 0)) {
        hits.push(n);
        last = n;
      }
    }
    for (let i = 1; i < hits.length; i++) {
      expect(hits[i]! - hits[i - 1]!).toBeGreaterThanOrEqual(stuck.minGapLayers);
    }
    expect(hits.length).toBeGreaterThan(5);
  });
});

describe('stuckWeather', () => {
  it('is leaf-fall and snow only', () => {
    expect(stuckWeather('leaves')).toBe(true);
    expect(stuckWeather('snow')).toBe(true);
    for (const id of ['clear', 'sunset', 'night', 'rain', 'storm'] as const) {
      expect(stuckWeather(id)).toBe(false);
    }
  });
});

describe('stuckPicture', () => {
  it('uses the weather leaves for leaf-fall, tilted within the limit', () => {
    for (const pick of [0, 0.5, 0.999]) {
      for (const angle of [0, 0.5, 1]) {
        const p = stuckPicture('leaves', pick, angle);
        expect(WEATHER_TEX.leaf).toContain(p.texture);
        expect(Math.abs(p.angleDeg)).toBeLessThanOrEqual(stuck.angleDeg);
      }
    }
  });

  it('uses the weather flakes for snow', () => {
    for (const pick of [0, 0.3, 0.6, 0.999]) {
      expect(WEATHER_TEX.flake).toContain(stuckPicture('snow', pick, 0.5).texture);
    }
  });
});
