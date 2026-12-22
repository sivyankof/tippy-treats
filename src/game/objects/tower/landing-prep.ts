import type * as Phaser from 'phaser';
import type { CutSide } from '../../../core/tower/drop';
import { hasNewLook } from '../../../core/creatures/mastery';
import {
  newLandingPreview,
  type FlyingLayer,
  type LandingPreview,
} from '../../../core/tower/sim-types';
import { BACKDROP } from '../../../data/backdrop/backdrop';
import { frameElapsedMs } from '../../fx/app/frame-clock';
import { collectBakeSteps, type BakeStep } from '../../ui/common/bake-texture';
import { QuietFrames } from '../backdrop/zones/zone-prep';
import { dripTexturesFor } from '../glaze/glaze-drip-layer';
import {
  cakeColorsFor,
  creatureOfLayer,
  creatureStage,
  lookCodeFor,
  layerArtSteps,
} from './layer-art';

/** The bitten-off piece shows the sponge on the side that faced the tower: the opposite of the cut. */
const OPPOSITE: Readonly<Record<CutSide, CutSide>> = { left: 'right', right: 'left' };

/**
 * Makes the pictures a layer needs before it lands, half a texture per frame (the drawing, then the
 * upload), so the frame of the landing (and of the next take-off) finds them baked: the glaze drips
 * (known when the layer takes off) and the pictures of the placed layer, of the piece bitten off it and
 * of the layer that flies next (known when it is dropped). The fall is short (`BALANCE.layer.fallMs`,
 * about seven frames for at most six steps), so its steps run every frame; the drips have the whole
 * flight and wait for the quiet frames after the landing. Whatever is not ready in time is simply
 * baked by its first user.
 */
export class LandingPrep {
  /** Bakes for the layer in the fall, replaced when the drop it was made for changes. */
  private landing: BakeStep[] = [];
  /** Bakes for the layer in the air. */
  private flight: BakeStep[] = [];
  private flightIndex = -1;
  private readonly noted: LandingPreview = newLandingPreview();
  private hasNoted = false;
  /** Keeps the drips out of the busy frames (a landing with its effects). */
  private readonly quiet = new QuietFrames(BACKDROP.prep.quiet);

  constructor(private readonly scene: Phaser.Scene) {}

  /**
   * The layer in the air, which will be the layer number `number` (1-based) of the tower: its drip
   * pictures are baked in the next frames. Cheap for a layer already noted.
   */
  noteFlying(layer: Readonly<FlyingLayer> | null, number: number): void {
    if (!layer) {
      this.flightIndex = -1;
      return;
    }
    if (number === this.flightIndex) return;
    this.flightIndex = number;
    const creature = creatureOfLayer(layer);
    const glaze = cakeColorsFor(creature, number, layer.kind === 'golden').glaze;
    this.flight = collectBakeSteps(() => {
      dripTexturesFor(this.scene, creature, glaze);
    });
  }

  /** How the falling layer will land: its pictures are baked in the next frames. Cheap while the answer stays the same. */
  noteLanding(preview: Readonly<LandingPreview>): void {
    const n = this.noted;
    if (
      this.hasNoted &&
      n.index === preview.index &&
      n.kind === preview.kind &&
      n.creature === preview.creature &&
      n.level === preview.level &&
      n.width === preview.width &&
      n.cut === preview.cut &&
      n.pieceWidth === preview.pieceWidth &&
      n.next === preview.next &&
      n.nextWidth === preview.nextWidth
    ) {
      return;
    }
    Object.assign(n, preview);
    this.hasNoted = true;
    const { scene } = this;
    const look = lookCodeFor(preview.index, preview.kind === 'golden');
    const { creature, width, cut, pieceWidth } = preview;
    const stage = creatureStage(creature, hasNewLook(preview.level ?? 0), preview.index);
    this.landing = layerArtSteps(scene, look, width, cut, creature, false, stage);
    if (pieceWidth > 0 && cut) {
      this.landing.push(
        ...layerArtSteps(scene, look, pieceWidth, OPPOSITE[cut], creature, true, stage),
      );
    }
    const { next, nextWidth } = preview;
    const nextNumber = preview.index + 1;
    const nextCreature = creatureOfLayer(next);
    this.landing.push(
      ...layerArtSteps(
        scene,
        lookCodeFor(nextNumber, next.kind === 'golden'),
        nextWidth,
        null,
        nextCreature,
        false,
        creatureStage(nextCreature, hasNewLook(next.level ?? 0), nextNumber),
      ),
    );
  }

  /**
   * The drop is over (landed or missed): a new one is noted from scratch. What is still waiting
   * is baked in the next frames: the pictures of the next layer are needed just after.
   */
  endLanding(): void {
    this.hasNoted = false;
  }

  /** Does the next step, if any is waiting: one per frame. */
  tick(): void {
    // Asked every frame, so it knows the usual frame also while nothing waits.
    const quiet = this.quiet.allow(frameElapsedMs());
    const step = this.landing.shift() ?? (quiet ? this.flight.shift() : undefined);
    step?.();
  }
}
