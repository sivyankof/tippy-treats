import type * as Phaser from 'phaser';
import { RULE_ANIM } from '../../../data/zones/rule-anim';
import { OUTLINE_HEIGHT, OUTLINE_MARGIN, OUTLINE_WIDTH } from '../economy/treasure-textures';

const cfg = RULE_ANIM.outline;
/** Room an outline takes beyond the layer body on each side: the gap and the glow around the stroke. */
export const OUTLINE_REACH = cfg.pad + OUTLINE_MARGIN;

/**
 * A stretchable outline around a layer body (the red one of a rush, the gold one of a master):
 * one nine-slice picture of the outline size, hidden until shown, resized only when the body
 * width changes.
 */
export class LayerOutline {
  readonly image: Phaser.GameObjects.NineSlice;
  private width = -1;

  constructor(scene: Phaser.Scene, texture: string, depth: number) {
    this.image = scene.add
      .nineslice(0, 0, texture, undefined, OUTLINE_WIDTH, OUTLINE_HEIGHT, cfg.slice, cfg.slice, 0, 0)
      .setDepth(depth)
      .setVisible(false);
  }

  /** Stretches the outline around a layer body `bodyWidth` wide. */
  fit(bodyWidth: number): this {
    const wide = Math.max(Math.round(bodyWidth + OUTLINE_REACH * 2), cfg.slice * 2);
    if (wide !== this.width) {
      this.width = wide;
      this.image.setSize(wide, OUTLINE_HEIGHT);
    }
    return this;
  }
}
