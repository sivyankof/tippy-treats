import * as Phaser from 'phaser';
import type { CutSide } from '../../../core/tower/drop';
import type { PlacedLayer } from '../../../core/tower/tower-sim';
import { ANIM } from '../../../data/common/anim';
import { dripTexturesFor } from '../glaze/glaze-drip-layer';
import {
  acquireLayerArt,
  cakeColorsFor,
  layerArtBaked,
  layerSpec,
  releaseLayerArt,
} from './layer-art';

/**
 * Bakes the pictures of the layers the collapse will wake, ahead of it. A tall tower only keeps
 * the pictures of its top layers, so when it falls apart (and the camera runs down it) each layer
 * below the live ones would be baked in the frame that wakes it, and a slow frame wakes many at
 * once. While the run is ending (the "Continue?" window, the wait before the collapse) and during
 * the collapse this holds the pictures of the `ANIM.pool.collapsePrepTextures` layers under the live
 * ones (one user of the texture each, until the layer goes live), so nothing takes them back; one
 * that is missing is baked per frame, nearest layer first.
 */
export class CollapsePrep {
  /** The held picture of each layer under the live ones. */
  private readonly ahead = new Map<number, string>();
  private armed = false;

  constructor(private readonly scene: Phaser.Scene) {
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.stop());
  }

  /**
   * One frame of the run's end: the layers from `live` (0-based) up have views. `cuts` holds the bitten
   * edge of each layer.
   */
  tick(layers: readonly PlacedLayer[], cuts: ReadonlyArray<CutSide | null>, live: number): void {
    this.armed = true;
    for (const [index, key] of this.ahead) {
      if (index < live) continue;
      releaseLayerArt(this.scene, key);
      this.ahead.delete(index);
    }
    let bakedNow = false;
    const lowest = Math.max(0, live - ANIM.pool.collapsePrepTextures);
    for (let i = live - 1; i >= lowest; i--) {
      const layer = layers[i];
      if (!layer || this.ahead.has(i)) continue;
      const { look, creature, stage, golden } = layerSpec(layer, i + 1);
      const cut = cuts[i] ?? null;
      if (!layerArtBaked(this.scene, look, layer.width, cut, creature, stage)) {
        if (bakedNow) continue;
        bakedNow = true;
        dripTexturesFor(this.scene, creature, cakeColorsFor(creature, i + 1, golden).glaze);
      }
      const { width } = layer;
      this.ahead.set(i, acquireLayerArt(this.scene, look, width, cut, creature, false, stage));
    }
  }

  /** The run goes on (or is over for good): nothing is held or baked ahead any more. */
  stop(): void {
    if (!this.armed) return;
    this.armed = false;
    for (const key of this.ahead.values()) releaseLayerArt(this.scene, key);
    this.ahead.clear();
  }
}
