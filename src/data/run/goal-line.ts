import { HUD_LAYOUT } from './hud-layout';
import { PALETTE } from '../common/palette';
import { ANIM } from '../common/anim';
import { IDLE_MOTION } from '../common/idle-motion';
import { TREASURE } from '../economy/treasure-anim';

/**
 * The line of the player's own result inside a run (docs/04, section 6; docs/06, sections 4 and 9).
 * Durations in milliseconds, distances in logical pixels. The dashes, the sway and the fade of the
 * record line are in `CONTINUE_ANIM.flag`.
 */
export const GOAL_LINE = {
  /** The line stays away from the first runs: fewer finished runs than this and there is none. */
  minRunsBefore: 2,
  /** Free field around the dashed line in its picture, px (the clip guard asks for 3). */
  linePad: 4,
  /**
   * The dash is a small volumetric body: a dark rim, a light face (grey, so the tint of the kind
   * colours it and the gloss stripe stays lighter), a gloss stripe on top and a soft dark shadow
   * under it, all baked into the one line picture. Sizes in px.
   */
  lineLook: {
    rim: { width: 3, color: 0x4a4a4a },
    face: 0xe4e4e4,
    gloss: { inset: 7, height: 3, color: 0xffffff },
    shadow: { offset: 5, spread: 3, steps: 3, alpha: 0.4 },
  },
  /**
   * The line hides in the HUD band (above `clearY`), and a pennant on its line stays out from under the
   * HUD: a goal too high for that is labelled from `slot`.
   */
  hud: {
    /**
     * Screen y of the lowest thing the HUD reaches at the sides of the pennant: the counters hanging
     * under the effect badges, or the next-creature icon at the peak of its pop and bob.
     */
    clearY: Math.max(
      HUD_LAYOUT.badgeRowBottom,
      HUD_LAYOUT.badgeRowY +
        (HUD_LAYOUT.badgeSize / 2) * ANIM.badges.nextPopScale +
        IDLE_MOTION.nextIcon.bobPx,
    ),
    /**
     * Clear space between that line and the tip of the pointer of a pennant on its line: room for its
     * bob, the tilt of its wave on a wide label and the overshoot of its pop.
     */
    tipGap: 40,
    /** The dashes fade in over this many px under `clearY`; above it they are hidden, so they never cross the HUD digits. */
    lineFadeBand: 60,
  },
  /**
   * Where the pennant waits while its goal is far: the empty corner of the HUD under the pause button,
   * left of the height digits and above the wobble plate (screen px below the safe top). A label too
   * wide for it is shown smaller.
   */
  slot: {
    top: HUD_LAYOUT.pauseMargin + HUD_LAYOUT.pauseSize,
    bottom: HUD_LAYOUT.wobblePlate.y,
    right: HUD_LAYOUT.heightPlate.x - 16,
  },
  /** Clear space between the flying layer at the lowest of its bob and a pennant under it. */
  underFlightGap: 10,
  /** Colour of the dashes and of the pennant by kind of goal. */
  colors: {
    record: { line: PALETTE.gold, plate: PALETTE.accent },
    yesterday: { line: PALETTE.panel, plate: PALETTE.accentSecondary },
    lastTime: { line: PALETTE.panel, plate: PALETTE.accentSecondary },
    dailyBest: { line: PALETTE.panel, plate: PALETTE.accentSecondary },
  },
  /**
   * The pennant of each goal is baked in the colour of its kind with the label on it (one picture);
   * the dark outline and the pale gloss come from the volume style.
   */
  plate: {
    height: 78,
    radius: 26,
    /** Room left and right of the widest label inside the plate. */
    padX: 30,
    font: 44,
    /** Width the art sheet bakes the pennant at (a run bakes it as wide as its widest label). */
    sheetWidth: 330,
    /** The pointer on the top edge of the pennant while it stands under its line. */
    tail: { width: 46, height: 24 },
    /** The flash adds this grey (per channel, 0-255) to the pennant at its peak. */
    flashAdd: 112,
  },
  appear: {
    /** The line and the pennant fade in over this time. */
    fadeMs: 320,
    /** Full: the pennant grows from `popFrom` over `popMs` and overshoots by the spring (the "back" easing). */
    popMs: 480,
    popFrom: 0.2,
    spring: 1.9,
  },
  /** A goal is passed (the line and the pennant at the old height). */
  pass: {
    /** Flash: the pennant swells to this scale and turns light, then settles. */
    flashMs: 300,
    flashScale: 1.4,
    /** The pennant hops this high over `hopMs` (full and lite). */
    hopMs: 600,
    hopHeight: 170,
    /** After this time the line and the pennant fade out over `fadeMs`; then the next goal appears. */
    fadeStartMs: 460,
    fadeMs: 380,
  },
  /** The short joy of a pass on the full level: golden sparkles above the pennant. */
  joy: {
    sparkles: 14,
    /** Lift of the sparkle origin above the pennant centre. */
    lift: 64,
    tints: [0xffffff, TREASURE.colors.goldLight, PALETTE.gold],
    style: {
      ...ANIM.perfect.sparkStyle,
      speed: [420, 760],
      scale: [1.6, 2.6],
      scaleTo: 0.5,
      holdShare: 0.5,
      lifeMs: [550, 800],
      spreadDeg: 150,
    },
  },
} as const;
