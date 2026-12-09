import type * as Phaser from 'phaser';
import type { SimEvent, TowerState } from '../../../core/tower/tower-sim';
import { MASTERY } from '../../../data/creatures/mastery';
import { MASTERY_FRAME } from '../../../data/creatures/mastery-look';
import { MASTER_ENTRANCE } from '../../../data/creatures/master-entrance';
import { BALANCE } from '../../../data/tower/balance';
import { RULE_ANIM } from '../../../data/zones/rule-anim';
import { parseHex } from '../../../util/color';
import { effectsMode } from '../../app/effects-mode';
import { playFx } from '../../audio/fx-sound';
import type { FlyingLayerView } from '../../objects/tower/flying-layer-view';
import type { LayerPose, TowerView } from '../../objects/tower/tower-view';
import { OUTLINE_HEIGHT, OUTLINE_WIDTH } from '../economy/treasure-textures';
import { starBurst } from '../common/sparkle-fx';
import type { Particles } from '../common/particles';
import type { PerfectRing } from '../tower/perfect-ring';
import { FLYING_FX_DEPTH } from '../tower/flying-fx-depth';
import { OUTLINE_REACH } from '../zones/rush-outline';
import {
  masterEntranceFrame,
  MasterEntranceTracker,
  newEntranceFrame,
  showsFaces,
} from './master-entrance-plan';
import { bakeMasterEntranceTextures } from './master-entrance-textures';

const look = MASTER_ENTRANCE;
const HALF_LAYER = BALANCE.layer.height / 2;
const GOLD = parseHex(MASTERY_FRAME.gold);
const SPARK_TINTS = [GOLD, parseHex(MASTERY_FRAME.goldLight)] as const;

type Phase = 'idle' | 'flight' | 'landed';

/**
 * The special entrance of a level-5 creature layer (docs/06, "Выход мастера"), once per creature
 * per run: a gold outline and the crown-star ride on the layer, one gold ring spreads when it
 * appears and the face is proud; on landing the crown hops and breaks into sparks, the outline
 * fades and the layers below look up. Pictures are baked once; two pooled objects, nothing is
 * made in the run. Presentation only.
 */
export class MasterEntrance {
  private readonly outline: Phaser.GameObjects.NineSlice;
  private readonly crown: Phaser.GameObjects.Image;
  private readonly tracker = new MasterEntranceTracker();
  private readonly frame = newEntranceFrame();
  private readonly pose: LayerPose = {
    x: 0,
    y: 0,
    width: 0,
    angle: 0,
    cut: null,
    look: { kind: 'plain' },
  };
  private phase: Phase = 'idle';
  /** The flying number of the layer while it flies, its 0-based place in the tower once it landed. */
  private index = -1;
  private ageMs = 0;
  private landedMs = 0;
  private ringDone = false;
  private proudDone = false;
  private sparked = false;
  private outlineWidth = -1;

  constructor(
    scene: Phaser.Scene,
    private readonly tower: TowerView,
    private readonly flying: FlyingLayerView,
    private readonly particles: Particles,
    private readonly ring: PerfectRing,
  ) {
    bakeMasterEntranceTextures(scene);
    this.outline = scene.add
      .nineslice(
        0,
        0,
        look.textures.outline,
        undefined,
        OUTLINE_WIDTH,
        OUTLINE_HEIGHT,
        RULE_ANIM.outline.slice,
        RULE_ANIM.outline.slice,
        0,
        0,
      )
      .setDepth(FLYING_FX_DEPTH.masterOutline)
      .setVisible(false);
    this.crown = scene.add
      .image(0, 0, look.textures.crown)
      .setDepth(FLYING_FX_DEPTH.masterCrown)
      .setVisible(false);
  }

  /** A master layer appears: the entrance starts; a landing: the landing part starts. */
  handleEvents(events: readonly SimEvent[], state: Readonly<TowerState>): void {
    for (const event of events) {
      if (event.type === 'spawn') this.onSpawn(event.layer);
      else if (event.type === 'land') this.onLand(state);
    }
  }

  private onSpawn(layer: Extract<SimEvent, { type: 'spawn' }>['layer']): void {
    if (layer.kind !== 'creature' || !layer.creature) return;
    if ((layer.level ?? 1) < MASTERY.masterLevel) return;
    if (!this.tracker.claim(layer.creature)) return;
    this.hide();
    this.phase = 'flight';
    this.index = layer.index;
    this.ageMs = 0;
    this.ringDone = false;
    this.proudDone = false;
    this.sparked = false;
    playFx('masterEntrance');
  }

  private onLand(state: Readonly<TowerState>): void {
    if (this.phase !== 'flight') return;
    this.phase = 'landed';
    this.landedMs = 0;
    this.index = state.layers.length - 1;
    if (showsFaces(effectsMode.level)) {
      const { layers, lookMs, joyMs } = look.admire;
      this.tower.admire(this.index, layers, lookMs, joyMs);
    }
  }

  /** Call after the flying view was synced. `hidden`: a cloud covers the layer. */
  update(dtMs: number, state: Readonly<TowerState>, hidden: boolean): void {
    if (this.phase === 'idle') return;
    const level = effectsMode.level;
    if (this.phase === 'flight') {
      const body = this.flying.body();
      // The layer is gone without landing (a miss): the entrance ends.
      if (!body || state.flying?.index !== this.index) {
        this.hide();
        return;
      }
      this.ageMs += dtMs;
      const f = masterEntranceFrame(level, this.ageMs, null, this.ringDone, this.frame);
      if (f.ring) {
        this.ringDone = true;
        this.ring.play(body.x, body.y, body.width, { tint: GOLD, scale: look.ring.scale });
      }
      if (!this.proudDone && showsFaces(level)) {
        this.proudDone = true;
        this.flying.react('joy', look.proudMs);
      }
      this.place(f, hidden, body.x, body.y, body.width, body.tall);
      return;
    }
    this.landedMs += dtMs;
    const pose = this.tower.layerPoseInto(this.pose, this.index);
    const f = masterEntranceFrame(level, this.ageMs, this.landedMs, true, this.frame);
    if (!pose || f.done) {
      this.finish(f.broken, pose);
      return;
    }
    this.place(f, hidden, pose.x, pose.y, pose.width, 1);
    if (f.broken) this.breakCrown(pose.x, pose.y - HALF_LAYER - look.crown.rise - f.crownLift);
  }

  /** The crown breaks into sparks once (full level). */
  private breakCrown(x: number, y: number): void {
    if (this.sparked) return;
    this.sparked = true;
    const { count, directionDeg, style } = look.sparks;
    starBurst(this.particles, x, y, count, directionDeg, style, SPARK_TINTS);
  }

  private finish(broken: boolean, pose: LayerPose | null): void {
    if (broken && pose && !this.sparked) {
      this.breakCrown(pose.x, pose.y - HALF_LAYER - look.crown.rise - look.crown.hopPx);
    }
    this.hide();
  }

  /** Puts the outline around the body and the crown over its middle. */
  private place(
    f: Readonly<ReturnType<typeof newEntranceFrame>>,
    hidden: boolean,
    x: number,
    y: number,
    width: number,
    tall: number,
  ): void {
    const outlineOn = !hidden && f.outlineAlpha > 0;
    this.outline.setVisible(outlineOn);
    if (outlineOn) {
      const wide = Math.max(Math.round(width + OUTLINE_REACH * 2), RULE_ANIM.outline.slice * 2);
      if (wide !== this.outlineWidth) {
        this.outlineWidth = wide;
        this.outline.setSize(wide, OUTLINE_HEIGHT);
      }
      this.outline.setPosition(x, y).setScale(1, tall).setAlpha(f.outlineAlpha);
    }
    const crownOn = !hidden && f.crownAlpha > 0;
    this.crown.setVisible(crownOn);
    if (crownOn) {
      this.crown
        .setPosition(x, y - HALF_LAYER * tall - look.crown.rise - f.crownLift)
        .setScale(f.crownScale)
        .setAngle(f.crownAngleDeg)
        .setAlpha(f.crownAlpha);
    }
  }

  private hide(): void {
    this.phase = 'idle';
    this.outline.setVisible(false);
    this.crown.setVisible(false);
  }
}
