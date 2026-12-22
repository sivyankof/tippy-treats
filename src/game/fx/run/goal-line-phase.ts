import type { GoalKind } from '../../../core/run/result-goal';
import { LOGICAL_SIZE } from '../../../data/app/screen';
import type { EffectLevel } from '../../../data/app/effect-levels';
import { CONTINUE_ANIM } from '../../../data/run/continue-anim';
import { GOAL_LINE } from '../../../data/run/goal-line';
import { backOut, clamp01, DEG_TO_RAD, TWO_PI } from '../../../util/math';
import { flyingRow } from '../../run/camera-layout';

const flag = CONTINUE_ANIM.flag;
const { appear, pass, plate } = GOAL_LINE;

/** Opacity and size of the line and the pennant `ageMs` after a goal appeared. */
export interface AppearView {
  lineAlpha: number;
  plateAlpha: number;
  plateScale: number;
}

/** Full: the line fades in, the pennant pops with a spring; lite: both fade in; minimal: both stand at once. */
export function appearView(ageMs: number, level: EffectLevel): AppearView {
  if (level === 'minimal') return { lineAlpha: 1, plateAlpha: 1, plateScale: 1 };
  const fade = clamp01(ageMs / appear.fadeMs);
  if (level === 'lite') return { lineAlpha: fade, plateAlpha: fade, plateScale: 1 };
  const pop = backOut(ageMs / appear.popMs, appear.spring);
  return {
    lineAlpha: fade,
    plateAlpha: fade,
    plateScale: appear.popFrom + (1 - appear.popFrom) * pop,
  };
}

/** The pennant while the goal under it is being passed. */
export interface PassView {
  /** The goal is gone: the next one may appear. */
  done: boolean;
  /** Extra scale of the flash. */
  scale: number;
  /** 0..1 share of the flash tint over the colour of the kind. */
  tintMix: number;
  /** Vertical offset of the hop (negative: up). */
  hopY: number;
  /** Opacity of the line and the pennant. */
  alpha: number;
}

/** How long a passed goal stays, ms. */
export function passDurationMs(kind: GoalKind, level: EffectLevel): number {
  if (level === 'minimal') return 0;
  return kind === 'record' ? flag.fadeMs : pass.fadeStartMs + pass.fadeMs;
}

/**
 * `ageMs` after the height passed the goal. Full and lite: flash and hop, then the fade (the
 * record has neither: its celebration covers the joy, it only fades over `flag.fadeMs`);
 * minimal: gone at once.
 */
export function passView(ageMs: number, kind: GoalKind, level: EffectLevel): PassView {
  const duration = passDurationMs(kind, level);
  if (ageMs >= duration) return { done: true, scale: 1, tintMix: 0, hopY: 0, alpha: 0 };
  if (kind === 'record') {
    return { done: false, scale: 1, tintMix: 0, hopY: 0, alpha: 1 - ageMs / duration };
  }
  const flash = ageMs < pass.flashMs ? Math.sin((ageMs / pass.flashMs) * (TWO_PI / 2)) : 0;
  const hop = ageMs < pass.hopMs ? Math.sin((ageMs / pass.hopMs) * (TWO_PI / 2)) : 0;
  const fade = clamp01((ageMs - pass.fadeStartMs) / pass.fadeMs);
  return {
    done: false,
    scale: 1 + (pass.flashScale - 1) * flash,
    tintMix: flash,
    hopY: -pass.hopHeight * hop,
    alpha: 1 - fade,
  };
}

/** The waves of a standing goal: line pulse 0..1, pennant wave and bob -1..1. All zero on minimal (nothing moves). */
export function swayView(
  timeMs: number,
  level: EffectLevel,
): { pulse: number; wave: number; bob: number } {
  if (level === 'minimal') return { pulse: 1, wave: 0, bob: 0 };
  return {
    pulse: Math.sin((timeMs / flag.pulseMs) * TWO_PI) / 2 + 0.5,
    wave: Math.sin((timeMs / flag.wavePeriodMs) * TWO_PI),
    bob: Math.sin((timeMs / flag.bobPeriodMs) * TWO_PI),
  };
}

/** Centre x of a pennant `width` wide at the screen edge `side` (1 right, -1 left). */
export function pennantX(side: 1 | -1, width: number): number {
  return side === 1
    ? LOGICAL_SIZE.width - flag.labelInset - width / 2
    : flag.labelInset + width / 2;
}

/**
 * How far a pennant `width` wide reaches from its centre at its full size: the tilt and the stretch
 * of its wave and its bob included, the pointer on top of `up` too.
 */
export function pennantReach(width: number): { up: number; down: number } {
  const down =
    (plate.height / 2) * (1 + flag.waveStretch) +
    (width / 2) * Math.sin(flag.waveDeg * DEG_TO_RAD) +
    flag.bobDistance;
  return { up: down + plate.tail.height, down };
}

/**
 * Where the pennant stands. `line`: on its line, over the row of the flying layer. `under`: the line
 * has come down to that row, the pennant is below the row, next to the top of the tower. `slot`:
 * neither fits, it waits in the empty corner of the HUD (`GOAL_LINE.slot`).
 */
export type PennantPlace = 'slot' | 'line' | 'under';

/** Offset of the centre of a pennant that stands on its line. */
const ON_LINE = -(plate.height / 2 + flag.lineHeight);

/**
 * Centre y of a pennant on a line at screen y `lineY`, never so high that it touches the HUD. `hudTop`
 * is how far the HUD is moved down by the top inset of the screen (`hudTopShift`): the HUD numbers
 * are laid out from the safe top, the line and the pennant live in canvas coordinates.
 */
function onLineY(lineY: number, hudTop: number): number {
  const { clearY, tipGap } = GOAL_LINE.hud;
  return Math.max(lineY + ON_LINE, hudTop + clearY + tipGap + plate.tail.height + plate.height / 2);
}

/** The place of a pennant `width` wide for a line at screen y `lineY` over a tower whose top is at `surfaceY`. */
export function pennantPlace(
  lineY: number,
  surfaceY: number,
  hudTop: number,
  width: number,
): PennantPlace {
  const row = flyingRow(surfaceY);
  if (lineY >= row.top) return 'under';
  const y = lineY + ON_LINE;
  const fits = y >= onLineY(lineY, hudTop) && y + pennantReach(width).down <= row.top;
  return fits ? 'line' : 'slot';
}

/**
 * Size of a pennant `width` wide at `place`, `pop` being the size its animation asks for: only the
 * slot is narrow, there neither a wide label nor the overshoot of the pop leaves it.
 */
export function pennantScale(place: PennantPlace, width: number, pop = 1): number {
  return place === 'slot' ? Math.min(pop, (GOAL_LINE.slot.right - flag.labelInset) / width) : pop;
}

/** Screen y of the centre of a pennant `width` wide at `place`. */
export function pennantY(
  place: PennantPlace,
  lineY: number,
  surfaceY: number,
  hudTop: number,
  width: number,
): number {
  if (place === 'line') return onLineY(lineY, hudTop);
  const { up, down } = pennantReach(width);
  if (place === 'under') {
    return Math.max(lineY + ON_LINE, flyingRow(surfaceY).bottom + GOAL_LINE.underFlightGap + up);
  }
  // The same room above the pointer and below the body.
  const { top, bottom } = GOAL_LINE.slot;
  return hudTop + (top + bottom + (up - down) * pennantScale(place, width)) / 2;
}

/** The pennant stands clear below its line (or the line is off the screen or behind the HUD): it shows its pointer up. */
export function pennantPoints(centreY: number, lineY: number, hudTop: number): boolean {
  return (
    lineHudAlpha(lineY, hudTop) === 0 || lineY < centreY - plate.height / 2 - plate.tail.height
  );
}

/** Opacity factor of the dashed line at screen y `lineY`: hidden in the HUD band, fading in under it. */
export function lineHudAlpha(lineY: number, hudTop: number): number {
  const { clearY, lineFadeBand } = GOAL_LINE.hud;
  return clamp01((lineY - hudTop - clearY) / lineFadeBand);
}
