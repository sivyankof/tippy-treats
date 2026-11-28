import { ANIM } from '../../../../data/common/anim';
import { BACKDROP } from '../../../../data/backdrop/backdrop';
import type { ZoneId } from '../../../../data/zones/zones';
import { clamp, MS_PER_SECOND } from '../../../../util/math';

/** The half of a zone the old zone's cross-fade still holds: back (sky, far plane, slow layers) or front. */
export type StillPart = 'back' | 'front';

/** How one still follows the run: the parallax share of the camera scroll and the sideways drift, px/s. */
export interface StillMotion {
  parallax: number;
  driftPxPerSec: number;
}

function meanOf(values: readonly number[]): number {
  return values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length;
}

/**
 * The mean parallax and drift of the layers a still of `zone` holds: back are the layers below
 * `BACKDROP.fadeStill.frontFrom`, front the rest. A swaying layer counts as standing still sideways.
 */
export function stillMotion(zone: ZoneId, part: StillPart): StillMotion {
  const { frontFrom } = BACKDROP.fadeStill;
  const indices = ANIM.parallax
    .map((_, i) => i)
    .filter((i) => (part === 'back' ? i < frontFrom : i >= frontFrom));
  return {
    parallax: meanOf(indices.map((i) => ANIM.parallax[i] ?? 0)),
    driftPxPerSec: meanOf(
      indices.map((i) => (BACKDROP.sway[zone][i] ? 0 : (BACKDROP.drift[zone][i] ?? 0))),
    ),
  };
}

/**
 * Where a still stands: its top-left corner (logical px) after the camera scrolled `scrolled` px and
 * `elapsedMs` passed since it was drawn. The picture holds `margin` px beyond every edge; it follows
 * the layers (a growing scroll moves the picture up, the drift moves it left) and stops at the margin.
 */
export function stillOffset(
  motion: StillMotion,
  margin: number,
  scrolled: number,
  elapsedMs: number,
): { x: number; y: number } {
  return {
    x: clamp(-margin - (motion.driftPxPerSec * elapsedMs) / MS_PER_SECOND, -2 * margin, 0),
    y: clamp(-margin - scrolled * motion.parallax, -2 * margin, 0),
  };
}
