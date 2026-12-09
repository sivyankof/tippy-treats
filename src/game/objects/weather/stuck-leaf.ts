import type * as Phaser from 'phaser';
import { Rng } from '../../../core/common/rng';
import type { EffectLevel } from '../../../data/app/effect-levels';
import { TOWER_WEATHER } from '../../../data/weather/tower-weather';
import { TOPPER_SQUASH } from '../../../data/toppers/topper-squash';
import type { WeatherId } from '../../../data/weather/weather';
import { layerStainSpot } from '../../fx/toppers/topper-squash-fx';
import { layerMarks } from '../tower/layer-mark-store';
import { plainLooks } from '../tower/plain-look';
import type { TowerView } from '../tower/tower-view';
import { stuckLeafAllowed, stuckPicture, stuckWeather } from './stuck-leaf-plan';

const { stuck } = TOWER_WEATHER;

/**
 * A leaf or a snowflake that lands on the glaze of the top layer in leaf-fall and snow (docs/06,
 * "Прилипший лист или снежинка"). It is a press mark of the layer, the same kind as a juice stain: the
 * layer glances at it and takes it off with the short lick, the picture is a weather picture of the
 * shared atlas, so nothing is baked or made in the run. Looks only (the full effects level); it never
 * reaches the sim, the score or the daily tower, and its dice come from a cosmetic stream of their own.
 */
export class StuckLeaf {
  private lastCount = -1;
  private lastLeaf: number | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly weather: WeatherId,
    private readonly tower: TowerView,
    /** The dev switch `?stuckLeaf=1`: every landing layer gets one. */
    private readonly forced = false,
  ) {}

  /** Call every frame with the number of layers, how much of the weather shows on the tower, the effects level and whether the run is over. */
  update(count: number, share: number, level: EffectLevel, over: boolean): void {
    const landed = this.lastCount >= 0 && count === this.lastCount + 1;
    this.lastCount = count;
    const weather = this.weather;
    if (!landed || over || level !== 'full' || share < stuck.minShare || !stuckWeather(weather)) {
      return;
    }
    const rng = new Rng(plainLooks.cosmeticSeed).fork(`${stuck.stream}:${count}`);
    if (!stuckLeafAllowed(count, this.lastLeaf, rng.next(), this.forced)) return;
    if (this.land(count, weather, rng)) this.lastLeaf = count;
  }

  /** Puts the picture on the glaze of layer `count` (1-based, the one that just landed); false when it has no room or already carries a mark. */
  private land(count: number, weather: 'leaves' | 'snow', rng: Rng): boolean {
    const index = count - 1;
    const pose = this.tower.layerPose(index);
    if (!pose || pose.look.kind !== 'plain') return false;
    const { stain } = TOPPER_SQUASH;
    const spot = layerStainSpot(pose.width, pose.cut, index, rng.next() < 0.5 ? -1 : 1);
    if (!spot) return false;
    const picture = stuckPicture(weather, rng.next(), rng.next());
    // The spot is made for the juice stain; the picture sits on the lowest point of the glaze edge over it.
    const edge = spot.dy - stain.belowGlazePx - stain.originY * stain.height;
    const born = this.scene.time.now + stuck.landDelayMs;
    const made = layerMarks.addPress(count, [
      {
        texture: picture.texture,
        dx: spot.dx,
        dy: edge + stuck.glazeOffsetPx,
        originX: 0.5,
        originY: 0.5,
        width: picture.width,
        height: picture.height,
        angleDeg: picture.angleDeg,
        bornMs: born,
        growMs: stuck.growMs,
        swing: stuck.swing,
      },
    ]);
    if (made)
      this.tower.licks.queueJuice(index, stuck.landDelayMs + stuck.lickDelayMs, stuck.timeoutMs);
    return made;
  }
}
