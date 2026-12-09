import { TOWER_WEATHER } from '../../../data/weather/tower-weather';
import { WEATHER_TEX } from '../../../data/weather/weather-look';
import type { WeatherId } from '../../../data/weather/weather';

const { stuck } = TOWER_WEATHER;

/**
 * Plan of the leaf or flake that sticks to the glaze of the top layer (docs/06, "Прилипший лист или
 * снежинка"). Pure rules, no Phaser: whether a landing layer gets one and what it looks like. A
 * `layerNumber` is the 1-based number of the layer that just landed.
 */

/** Whether the layer that just landed gets a leaf: late enough in the run, far enough from the last one, and the roll hits. */
export function stuckLeafAllowed(
  layerNumber: number,
  lastLayerNumber: number | null,
  roll: number,
  forced = false,
): boolean {
  if (forced) return true;
  if (layerNumber < stuck.firstLayer) return false;
  if (lastLayerNumber !== null && layerNumber - lastLayerNumber < stuck.minGapLayers) return false;
  return roll < stuck.chance;
}

/** The weather that drops something on the glaze: leaf-fall and snow. */
export function stuckWeather(weather: WeatherId): weather is 'leaves' | 'snow' {
  return weather === 'leaves' || weather === 'snow';
}

/** What lands: a texture of the shared atlas, its drawn size and rest angle (degrees). */
export interface StuckPicture {
  texture: string;
  width: number;
  height: number;
  angleDeg: number;
}

/** The picture for the weather from three rolls in [0, 1): which picture, and its angle. */
export function stuckPicture(
  weather: 'leaves' | 'snow',
  pick: number,
  angle: number,
): StuckPicture {
  if (weather === 'snow') {
    const frames = WEATHER_TEX.flake;
    return {
      texture: frames[Math.min(frames.length - 1, Math.floor(pick * frames.length))] ?? '',
      width: stuck.flakePx,
      height: stuck.flakePx,
      angleDeg: angle * 60,
    };
  }
  const frames = WEATHER_TEX.leaf;
  const [width, height] = stuck.leafPx;
  return {
    texture: frames[Math.min(frames.length - 1, Math.floor(pick * frames.length))] ?? '',
    width,
    height,
    angleDeg: (angle * 2 - 1) * stuck.angleDeg,
  };
}
