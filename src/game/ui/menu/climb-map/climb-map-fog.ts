import * as Phaser from 'phaser';
import { CLIMB_LANDSCAPE } from '../../../../data/progression/climb-landscape';
import type { EffectLevel } from '../../../../data/app/effect-levels';
import {
  FOG_BACK_KEY,
  FOG_BACK_RISING_KEY,
  FOG_FRONT_KEY,
  FOG_FRONT_RISING_KEY,
} from '../../../fx/climb-map/landscape-chunks';
import { climbStripWidth } from '../../../fx/climb-map/landscape-math';
import { visibleSlice, type Span } from './climb-map-layout';

const fog = CLIMB_LANDSCAPE.fog;

/** One row of puffs: a baked picture standing on the strip at `top`, cropped to the view. */
interface Row {
  image: Phaser.GameObjects.Image;
  top: number;
  height: number;
}

/**
 * An edge of the fog (docs/07, section 2.3): two baked pictures of puffs, the back row lighter and
 * further into the fog. The edge above the band of the record hangs down; the edge under the window
 * to Space is the same banks baked upside down, rising into the window. On the full level they
 * slowly breathe (a tween of the ready pictures: height and a little stretch, no redraw); on lite
 * and minimal they stand still.
 */
export class ClimbFogEdge {
  private readonly rows: Row[] = [];
  private tweens: Phaser.Tweens.Tween[] = [];
  /** Which way the back row stands off and the rows breathe: into the fog (−1 up, +1 down). */
  private readonly dir: number;

  /**
   * `boundary` is the strip y where the fog ends: the puffs reach `overlap` past it, down into the
   * band of the record, or up into the window to Space when `rising`.
   */
  constructor(
    private readonly scene: Phaser.Scene,
    private readonly strip: Phaser.GameObjects.Container,
    boundary: number,
    private readonly level: EffectLevel,
    rising = false,
  ) {
    this.dir = rising ? 1 : -1;
    for (const [key, rise] of [
      [rising ? FOG_BACK_RISING_KEY : FOG_BACK_KEY, fog.backRise],
      [rising ? FOG_FRONT_RISING_KEY : FOG_FRONT_KEY, 0],
    ] as const) {
      const height = rising ? fog.risingHeight : fog.edgeHeight;
      const top =
        (rising ? boundary - fog.overlap - fog.risingPad : boundary + fog.overlap - height) +
        this.dir * rise;
      const image = scene.add.image(0, top, key).setOrigin(0.5, 0);
      image.setDisplaySize(climbStripWidth(), height);
      strip.add(image);
      this.rows.push({ image, top, height });
    }
  }

  /** Puts the rows at the back of the strip, back row behind the front one (the caller then puts the pictures of the bands behind them). */
  sendToBack(): void {
    for (const { image } of [...this.rows].reverse()) this.strip.sendToBack(image);
  }

  /** Shows the part of each row inside the view. */
  refresh(view: Span): void {
    for (const { image, top, height } of this.rows) {
      const slice = visibleSlice({ top, bottom: top + height }, view);
      image.setVisible(slice !== null);
      if (slice) image.setCrop(0, slice.top - top, image.width, slice.bottom - slice.top);
    }
  }

  /** Starts the breathing (full level only): the rows move against each other. */
  start(): void {
    if (this.level !== 'full' || this.tweens.length > 0) return;
    const b = fog.breath;
    this.rows.forEach(({ image, top }, i) => {
      this.tweens.push(
        this.scene.tweens.add({
          targets: image,
          y: top + this.dir * b.rise,
          scaleY: (image.displayHeight / image.height) * (1 + b.scale),
          duration: b.ms,
          ease: b.ease,
          yoyo: true,
          repeat: -1,
          delay: i === 0 ? 0 : b.ms * b.backPhase,
        }),
      );
    });
  }

  stop(): void {
    for (const tween of this.tweens) tween.remove();
    this.tweens = [];
  }
}
