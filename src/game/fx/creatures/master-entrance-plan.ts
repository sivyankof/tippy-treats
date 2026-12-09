import type { CreatureId } from '../../../data/creatures/creatures';
import { MASTER_ENTRANCE } from '../../../data/creatures/master-entrance';
import type { EffectLevel } from '../../../data/app/effect-levels';
import { backOut, clamp01, easeOutQuad, smoothstep, sineWave } from '../../../util/math';

const { outline, crown } = MASTER_ENTRANCE;

/** Remembers which creatures have made their entrance in this run: each one does it once. */
export class MasterEntranceTracker {
  private readonly seen = new Set<CreatureId>();

  /** True the first time it is asked for `creature`, false afterwards. */
  claim(creature: CreatureId): boolean {
    if (this.seen.has(creature)) return false;
    this.seen.add(creature);
    return true;
  }
}

/** What the entrance shows at one moment; one object, refilled by `masterEntranceFrame`. */
export interface EntranceFrame {
  outlineAlpha: number;
  crownAlpha: number;
  crownScale: number;
  crownAngleDeg: number;
  /** How far the crown is lifted off its place on the layer, pixels (landing hop). */
  crownLift: number;
  /** The crown has reached the top of its hop and breaks into sparks (full level, once the hop is over). */
  broken: boolean;
  /** The ring of the appearance is due (the flight has just begun and the level shows it). */
  ring: boolean;
  /** Nothing is left to show. */
  done: boolean;
}

export function newEntranceFrame(): EntranceFrame {
  return {
    outlineAlpha: 0,
    crownAlpha: 0,
    crownScale: 0,
    crownAngleDeg: 0,
    crownLift: 0,
    broken: false,
    ring: false,
    done: false,
  };
}

/** How long the landing part lasts at `level`: the hop, or the fade of the crown, or the outline's fade. */
export function landingMs(level: EffectLevel): number {
  return Math.max(level === 'full' ? crown.hopMs : crownFadeMs(level), outline.fadeOutMs);
}

/** How long the crown fades after the landing where it does not hop (lite, minimal). */
function crownFadeMs(level: EffectLevel): number {
  return level === 'lite' ? crown.fadeMs : outline.fadeOutMs;
}

/** Whether the face of the flying layer is proud and the layers below look up at the master (not on the minimal level). */
export function showsFaces(level: EffectLevel): boolean {
  return level !== 'minimal';
}

/**
 * The entrance at `level`. In flight `landedMs` is `null` and `ageMs` is the time since the layer
 * appeared; after the landing `landedMs` is the time since then. `ringDone` tells the ring was
 * already asked for (it is due once).
 */
export function masterEntranceFrame(
  level: EffectLevel,
  ageMs: number,
  landedMs: number | null,
  ringDone: boolean,
  out: EntranceFrame,
): EntranceFrame {
  out.broken = false;
  out.crownLift = 0;
  out.crownAngleDeg = 0;
  out.done = false;
  out.ring = false;
  if (landedMs === null) {
    out.outlineAlpha = level === 'minimal' ? 1 : smoothstep(ageMs / outline.fadeInMs);
    out.crownAlpha = 1;
    out.crownScale = level === 'minimal' ? 1 : backOut(ageMs / crown.popMs);
    if (level === 'full') {
      out.crownAngleDeg = sineWave(ageMs, crown.swayPeriodMs) * crown.swayDeg;
    }
    out.ring = level !== 'minimal' && !ringDone;
    return out;
  }
  out.outlineAlpha = 1 - smoothstep(landedMs / outline.fadeOutMs);
  out.crownScale = 1;
  if (level === 'full') {
    const t = clamp01(landedMs / crown.hopMs);
    out.crownLift = crown.hopPx * easeOutQuad(t);
    out.crownScale = 1 + (crown.hopEndScale - 1) * t;
    out.broken = t >= 1;
    out.crownAlpha = out.broken ? 0 : 1;
  } else {
    out.crownAlpha = 1 - smoothstep(landedMs / crownFadeMs(level));
  }
  out.done = landedMs >= landingMs(level);
  return out;
}
