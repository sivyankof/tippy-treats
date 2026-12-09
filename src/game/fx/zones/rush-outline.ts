import type * as Phaser from 'phaser';
import { RULE_ANIM } from '../../../data/zones/rule-anim';
import { oscillate01, smoothstep } from '../../../util/math';
import { FLYING_FX_DEPTH } from '../tower/flying-fx-depth';
import { createTreasureTextures, TREASURE_TEXTURES } from '../economy/treasure-textures';
import { LayerOutline } from '../tower/layer-outline';

const cfg = RULE_ANIM.outline;

/**
 * A pulsing red outline laid around the flying layer of a rush: it shows from the spawn on, so
 * the player knows a dash is coming. One stretchable picture, nothing is redrawn per frame.
 */
export class RushOutline {
  private readonly outline: LayerOutline;

  constructor(scene: Phaser.Scene) {
    createTreasureTextures(scene);
    this.outline = new LayerOutline(scene, TREASURE_TEXTURES.outline, FLYING_FX_DEPTH.outline);
    this.outline.image.setTint(RULE_ANIM.colors.rush);
  }

  /**
   * `x`, `y` is the centre of the layer body, `width` its width. `ageMs` is the time since the
   * layer spawned (the outline fades in over it), `flash` 0..1 the flare of the release, and
   * (`scaleX`, `scaleY`) the squash of the layer body, which the outline follows.
   */
  update(
    on: boolean,
    x: number,
    y: number,
    width: number,
    timeMs: number,
    ageMs: number,
    flash = 0,
    scaleX = 1,
    scaleY = 1,
  ): void {
    const image = this.outline.image;
    image.setVisible(on);
    if (!on) return;
    this.outline.fit(width);
    const pulse = oscillate01(timeMs, cfg.pulsePeriodMs);
    const [minAlpha, maxAlpha] = cfg.alpha;
    const alpha = minAlpha + (maxAlpha - minAlpha) * pulse;
    const grow = 1 + cfg.pulseGrow * pulse + cfg.flashGrow * flash;
    image
      .setPosition(x, y)
      .setAlpha((alpha + (1 - alpha) * flash) * smoothstep(ageMs / cfg.fadeInMs))
      .setScale(grow * scaleX, grow * scaleY);
  }
}
