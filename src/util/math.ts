/** One full turn in radians. */
export const TWO_PI = Math.PI * 2;

/** Number of distinct uint32 values: the domain of run seeds. */
export const UINT32_RANGE = 0x1_0000_0000;

/** Random run seed in the uint32 domain. Not for use inside src/core. */
export function randomSeed(source: () => number = Math.random): number {
  return Math.floor(source() * UINT32_RANGE);
}

/** Golden ratio conjugate: stepping by it spreads values evenly over 0..1. */
export const GOLDEN = 0.618034;

/** Multiply degrees by this to get radians. */
export const DEG_TO_RAD = Math.PI / 180;

/** Hundred: converts percent values to shares and back. */
export const PERCENT = 100;

/** Milliseconds in one second. */
export const MS_PER_SECOND = 1000;

/** Length of a 60 Hz frame: smoothing factors and spring constants are given per such frame. */
export const REFERENCE_FRAME_MS = MS_PER_SECOND / 60;

/** Sine wave in -1..1 with the given period; `phase` shifts it in radians. */
export function sineWave(timeMs: number, periodMs: number, phase = 0): number {
  return Math.sin((TWO_PI * timeMs) / periodMs + phase);
}

/** Sine wave in 0..1 (starts at 0.5 and rises); `phase` shifts it in radians. */
export function oscillate01(timeMs: number, periodMs: number, phase = 0): number {
  return 0.5 + 0.5 * sineWave(timeMs, periodMs, phase);
}

/**
 * Frame-rate independent smoothing: the share of the remaining distance to cover
 * in `deltaMs` when `lerp` is the share per 60 Hz frame.
 */
export function frameLerp(lerp: number, deltaMs: number): number {
  return 1 - Math.pow(1 - lerp, deltaMs / REFERENCE_FRAME_MS);
}

/** A value from the inclusive range `[min, max]`. */
export function pickRange(
  range: readonly [number, number],
  random: () => number = Math.random,
): number {
  return range[0] + (range[1] - range[0]) * random();
}

/** A whole number from the inclusive range `[min, max]`. */
export function pickInt(
  range: readonly [number, number],
  random: () => number = Math.random,
): number {
  return Math.min(range[1], range[0] + Math.floor((range[1] - range[0] + 1) * random()));
}

/** `value` held within `lo..hi`. */
export function clamp(value: number, lo: number, hi: number): number {
  return Math.min(Math.max(value, lo), hi);
}

/** `t` limited to 0..1. */
export function clamp01(t: number): number {
  return Math.min(1, Math.max(0, t));
}

/** Moves `value` towards `target` by at most `maxStep`, never past it. */
export function stepToward(value: number, target: number, maxStep: number): number {
  const delta = target - value;
  return Math.abs(delta) <= maxStep ? target : value + Math.sign(delta) * maxStep;
}

/** Standard overshoot of the "back" easing curves. */
export const BACK_OVERSHOOT = 1.70158;

/**
 * "Back out" easing for `t` in 0..1: it rises past 1 by a little and settles back on 1 (the
 * springy motion of the game's animations); `overshoot` sets how far.
 */
export function backOut(t: number, overshoot: number = BACK_OVERSHOOT): number {
  const u = clamp01(t) - 1;
  return 1 + u * u * ((overshoot + 1) * u + overshoot);
}

/** Smooth start and end: 0 to 1 over `t` in 0..1, flat at both ends. */
export function smoothstep(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

/** Smooth 0..1 as `value` goes from `from` to `full` (either way round); a step at `from` when they meet. */
export function rampBetween(value: number, from: number, full: number): number {
  if (full === from) return value >= from ? 1 : 0;
  return smoothstep((value - from) / (full - from));
}

/** The value `t` of the way from `a` to `b` (`t` is not limited to 0..1). */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Slow start, fast finish: `t` in 0..1 squared. */
export function easeInQuad(t: number): number {
  return t * t;
}

/** Fast start, slow finish: the mirror of `easeInQuad`. */
export function easeOutQuad(t: number): number {
  return 1 - (1 - t) * (1 - t);
}

/**
 * Height factor of a wing beat: `min` to 1 and back every `ms` (a flatten of the picture);
 * `phase` shifts the beat in radians.
 */
export function flapScale(timeMs: number, flap: { ms: number; min: number }, phase = 0): number {
  return lerp(flap.min, 1, oscillate01(timeMs, flap.ms, phase));
}
