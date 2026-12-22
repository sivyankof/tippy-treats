import * as Phaser from 'phaser';
import { ANIM } from '../../../../data/common/anim';
import { BACKDROP, BD_TEX } from '../../../../data/backdrop/backdrop';
import type { StartPlaceId } from '../../../../data/zones/start-places';
import { WEATHER } from '../../../../data/weather/weather';
import { SPACE_ZONE_INDEX, ZONES, type ZoneId } from '../../../../data/zones/zones';
import type { RunLook } from '../../../../core/weather/run-look';
import { flyingLap } from '../../../../core/zones/space-laps';
import { addDynamicTexture } from '../../../app/dynamic-texture';
import { frameElapsedMs } from '../../../fx/app/frame-clock';
import { DEPTH } from '../../../common/depth';
import { markPerfPart } from '../../../perf/perf-marks';
import { collectBakeSteps } from '../../../ui/common/bake-texture';
import { surfaceScreenY, travellerClearBand } from '../../../run/camera-layout';
import { bakeSharedArt } from './art-kit';
import { towerLayersAt } from '../zones/mountain-placement';
import { flightRowAt } from '../panorama/panorama-fit';
import { bakeFarArt } from '../zones/far-plane';
import { cloudsArt } from '../zones/clouds-zone';
import { Counter } from '../zones/worktop';
import { kitchenArt } from '../zones/kitchen-zone';
import type { GuestSource } from '../life/guest-source';
import { newFrameCtx, type FrameCtx } from '../life/life';
import { roofArt } from '../zones/roof-zone';
import { shopArt } from '../zones/shop-zone';
import { showcaseArt } from '../zones/showcase-zone';
import { spaceArt } from '../space/space-zone';
import { starsArt } from '../zones/stars-zone';
import { FadeStills } from '../zones/fade-stills';
import { ZoneFade } from '../zones/zone-fade';
import { haloZoneMult, zoneMixOf } from '../zones/zone-mix';
import { weatherShareOf } from '../weather/weather-share';
import { skyStops } from '../weather/weather-palette';
import { gradientColorAt } from './sky-gradient';
import {
  PrepQueue,
  prepTarget,
  QuietFrames,
  sameTarget,
  type PrepTarget,
} from '../zones/zone-prep';
import {
  bakeSky,
  ZoneScenery,
  type SceneryDef,
  type SceneryLook,
  type ZoneArt,
} from '../zones/zone-scenery';

/** What the backdrop needs of the run state: the zone and the placed height (the lap follows from it). */
export interface RunBackdropState {
  zoneIndex: number;
  height: number;
}

const ZONE_ART: Record<ZoneId, ZoneArt> = {
  kitchen: kitchenArt,
  showcase: showcaseArt,
  roof: roofArt,
  clouds: cloudsArt,
  stars: starsArt,
  space: spaceArt,
};

/** The art of zone 1 for each start place; a new place is one entry here plus its art file. */
const PLACE_ART: Record<StartPlaceId, ZoneArt> = {
  kitchen: kitchenArt,
  shop: shopArt,
};

function zoneIdOf(index: number): ZoneId {
  const zone = ZONES[Math.min(Math.max(index, 0), ZONES.length - 1)];
  return zone ? zone.id : 'kitchen';
}

/** What is being got ready for the coming change, and the zone built for it (hidden, not updated) once it is. */
interface Prep {
  target: PrepTarget;
  scenery: ZoneScenery | null;
}

/**
 * The scenery of a run: the backdrop of the current zone (sky, four parallax layers and
 * background life) and the counter under the tray. When the zone changes, the new
 * backdrop fades in over the old one; the run does not wait for it. The next zone is baked and
 * built ahead, in small steps, from `BACKDROP.prep.leadLayers` layers before the change, so the
 * change itself only shows it (docs/06, "Смена зоны").
 */
export class Backdrop {
  private readonly fade: ZoneFade;
  /** The old zone of a running cross-fade, as two finished pictures. */
  private readonly stills: FadeStills;
  /** The frame of a change draws the old zone into the stills; the new zone starts to show in the next one. */
  private fadeHeld = false;
  private readonly sceneries = new Map<number, ZoneScenery>();
  /** The keys of `sceneries`, kept as an array so the per-frame zone sums do not make an iterator each time. */
  private readonly liveIndices: number[] = [];
  private readonly counter: Counter;
  private readonly ctx: FrameCtx;
  /** The steps that bake and build what the coming change shows, a few per frame. */
  private readonly prepQueue = new PrepQueue();
  /** Only the frames that are no busier than usual work the queue off. */
  private readonly quiet = new QuietFrames(BACKDROP.prep.quiet);
  private prep: Prep | null = null;
  private lastNowMs: number;
  private scrollY = 0;
  /** True once the first frame has set the start view of the zones built with the backdrop. */
  private started = false;
  /** Lap of Space of the layer in flight; 0 before Space. */
  private placedLayers = 0;
  private lap: number;
  /** The picture that stands in for the zones once they are frozen (the results screen). */
  private still: Phaser.GameObjects.Image | null = null;
  /** The zones the still replaced, shown again when it goes. */
  private frozen: ZoneScenery[] = [];

  private readonly alphaOf = (index: number): number => this.fade.alphaOf(index);

  /** `zoneIndex` and `lap` are what is shown at once (a debug start can begin deep in the tower). */
  constructor(
    private readonly scene: Phaser.Scene,
    private readonly trayTopY: number,
    width: number,
    height: number,
    state: RunBackdropState,
    readonly look: RunLook,
  ) {
    this.lap = flyingLap(state.height);
    this.placedLayers = state.height;
    this.fade = new ZoneFade(state.zoneIndex, BACKDROP.fadeMs);
    this.stills = new FadeStills(scene, () => this.endFade());
    this.stills.prepare(width, height);
    this.lastNowMs = scene.time.now;
    this.ctx = newFrameCtx(width, height, travellerClearBand(height), scene.time.now);
    this.counter = new Counter(scene, trayTopY, width);
    this.ensure(state.zoneIndex);
  }

  /**
   * Follows the run: the zone it is in (a change starts the cross-fade into it) and, in Space, the
   * lap (the planet changes). One Space scenery serves every lap.
   */
  follow(state: RunBackdropState): void {
    this.placedLayers = state.height;
    this.setLap(flyingLap(state.height));
    this.setZone(state.zoneIndex);
    this.planAhead(state.height, state.zoneIndex);
  }

  private setZone(zoneIndex: number): void {
    if (zoneIndex === this.fade.current) return;
    this.ensure(zoneIndex);
    this.stillOldZone(this.fade.current);
    this.fade.goTo(zoneIndex);
    this.fadeHeld = true;
  }

  /**
   * The zone that starts to fade out is drawn into the stills and its objects go: until the fade
   * ends the stills stand in for it (it keeps its share of the weather through `liveIndices`).
   */
  private stillOldZone(index: number): void {
    const scenery = this.sceneries.get(index);
    if (!scenery) return;
    this.stills.prepare(this.ctx.width, this.ctx.height);
    if (!this.stills.capture(scenery, zoneIdOf(index), this.scrollY, this.scene.time.now)) return;
    scenery.destroy();
    this.sceneries.delete(index);
  }

  /** Ends a running cross-fade at once: the new zone stands whole, the stills go. */
  private endFade(): void {
    if (!this.stills.active) return;
    this.fade.finish();
    this.fadeHeld = false;
    this.stills.end();
  }

  private setLap(lap: number): void {
    if (lap === this.lap) return;
    this.lap = lap;
    if (!this.sceneries.has(SPACE_ZONE_INDEX) || lap === 0) return;
    // Normally baked ahead (`planAhead`); a jump (a debug start) bakes here. The planet follows the lap by itself.
    ZONE_ART.space.bakeLap?.(this.scene, lap, this.look.planetSeed);
  }

  /**
   * Starts getting the coming change ready once the tower is `BACKDROP.prep.leadLayers` layers
   * below it: the next zone's pictures are baked and the zone is built, hidden; in Space the next
   * lap's planet is baked. What was got ready for another change is dropped.
   */
  private planAhead(height: number, zoneIndex: number): void {
    const target = prepTarget(height, zoneIndex, BACKDROP.prep.leadLayers);
    if (sameTarget(target, this.prep?.target ?? null)) return;
    this.dropPrep();
    if (!target) return;
    const prep: Prep = { target, scenery: null };
    this.prep = prep;
    if (target.kind === 'lap') {
      this.prepQueue.add(
        collectBakeSteps(() =>
          ZONE_ART.space.bakeLap?.(this.scene, target.lap, this.look.planetSeed),
        ),
      );
      return;
    }
    this.prepQueue.add(collectBakeSteps(() => this.bake(zoneIdOf(target.index), this.lap)));
    // Two steps: the zone's lives and pictures, then the container that holds them.
    let def: SceneryDef | null = null;
    this.prepQueue.add([
      () => (def = this.buildDef(target.index)),
      () => {
        if (def) prep.scenery = this.assemble(target.index, def);
      },
    ]);
  }

  /** The zone built ahead for this change, with the work still left done now; `null` when none was. */
  private takePrepared(index: number): ZoneScenery | null {
    const prep = this.prep;
    if (prep?.target.kind !== 'zone' || prep.target.index !== index) return null;
    this.prepQueue.flush();
    this.prep = null;
    return prep.scenery;
  }

  private dropPrep(): void {
    this.prepQueue.clear();
    this.prep?.scenery?.destroy();
    this.prep = null;
  }

  /**
   * How much of the weather of the given kind is visible right now: the summed visible part of the
   * live zones that show weather that way (`WEATHER.zoneView`; an old zone is covered by the one fading in), 0..1; 0 while the results still stands. Weather particles scale their
   * alpha by it, so they fade smoothly across a zone change.
   */
  weatherShare(view: 'full' | 'window'): number {
    // The results screen shows a still picture: nothing falls or moves on it any more.
    if (this.still) return 0;
    return weatherShareOf(
      view,
      this.liveIndices,
      this.fade.current,
      zoneIdOf,
      this.alphaOf,
      WEATHER.zoneView,
    );
  }

  /** A per-zone number blended with the zone cross-fade (see `zoneMixOf`). */
  zoneMix(valueOf: (zone: ZoneId) => number): number {
    return zoneMixOf(this.liveIndices, this.fade.current, zoneIdOf, this.alphaOf, valueOf);
  }

  /** The halo of a long combo is fainter in the dark sky zones, following the cross-fade. */
  haloMult(): number {
    return this.zoneMix(haloZoneMult);
  }

  /** The colour of the sky of the zone the run is in, `at` from 0 (its top) to 1 (its bottom); the system bars stand over it. */
  skyColor(at: number): number {
    return gradientColorAt(skyStops(zoneIdOf(this.fade.current), this.look.weather), at);
  }

  /** True while the backdrop cross-fades from one zone into the next. */
  get fading(): boolean {
    return this.fade.previous !== null;
  }

  /** The creature of the current zone that may leave for the tower; `null` when it has none. */
  guestSource(): GuestSource | null {
    return this.sceneries.get(this.fade.current)?.guest ?? null;
  }

  /** Call when the logical screen size changes. */
  resize(width: number, height: number): void {
    this.ctx.width = width;
    this.ctx.height = height;
    this.ctx.clearBand = travellerClearBand(height);
    for (const scenery of this.sceneries.values()) scenery.resize(width, height);
    this.prep?.scenery?.resize(width, height);
    // The stills have the old size: a running fade ends, the pictures are made anew for the new one.
    this.endFade();
    this.stills.prepare(width, height);
    // The still has the old size; the zones draw again and lay out for the new one.
    this.unfreeze();
  }

  /** Call every frame with the camera scroll. */
  update(scrollY: number): void {
    if (!this.started) {
      // The first frame is the start view: the zones built by now stand on their spots here.
      this.started = true;
      for (const scenery of this.sceneries.values()) scenery.startAt(scrollY);
    }
    this.scrollY = scrollY;
    this.ctx.towerLayers = towerLayersAt(scrollY, this.trayTopY, surfaceScreenY(this.ctx.height));
    flightRowAt(this.ctx.flightRow, this.trayTopY - scrollY, this.placedLayers);
    if (this.still) return;
    const now = this.scene.time.now;
    const ctx = this.ctx;
    ctx.deltaMs = Math.min(Math.max(now - this.lastNowMs, 0), ANIM.fx.maxSimMs);
    ctx.timeMs = now;
    this.lastNowMs = now;
    if (this.fadeHeld) this.fadeHeld = false;
    else this.fade.update(ctx.deltaMs);
    for (let i = this.liveIndices.length - 1; i >= 0; i--) {
      const index = this.liveIndices[i] ?? -1;
      const scenery = this.sceneries.get(index);
      const alpha = this.fade.alphaOf(index);
      if (alpha === 0 && index !== this.fade.current) {
        scenery?.destroy();
        this.sceneries.delete(index);
        this.liveIndices.splice(i, 1);
        continue;
      }
      scenery?.setAlpha(alpha);
      scenery?.update(ctx, scrollY);
    }
    if (this.stills.active) {
      if (this.fade.previous === null) this.stills.end();
      else this.stills.update(scrollY, now);
    }
    // Asked every frame, so it knows the usual frame also while nothing waits.
    if (this.quiet.allow(frameElapsedMs()) && this.prepQueue.pending > 0) {
      this.prepQueue.work(BACKDROP.prep.budgetMs, () => performance.now());
    }
    this.counter.update(ctx.timeMs);
  }

  /**
   * Replaces the zones by one still picture of what they show now. The results screen darkens the
   * backdrop, so it pays no more for the layers that nobody can see move. Stays until the scene ends
   * or the screen is resized.
   */
  freeze(): void {
    if (this.still) return;
    const { width, height } = this.ctx;
    const zones = [...this.sceneries.values()]
      .filter((scenery) => scenery.root.visible)
      .sort((a, b) => a.root.depth - b.root.depth);
    // A cross-fade that still runs is drawn as it shows: the stills of the old zone under the new one.
    const parts = [...this.stills.images(), ...zones.map((scenery) => scenery.root)].sort(
      (a, b) => a.depth - b.depth,
    );
    const first = parts[0];
    if (!first) return;
    const textures = this.scene.textures;
    if (textures.exists(BD_TEX.still)) textures.remove(BD_TEX.still);
    const picture = addDynamicTexture(textures, BD_TEX.still, width, height);
    if (!picture) return;
    picture.draw(parts, 0, 0);
    picture.render();
    this.still = this.scene.add
      .image(0, 0, BD_TEX.still)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(first.depth)
      .setDisplaySize(width, height);
    markPerfPart(this.still, 'bg');
    for (const scenery of zones) scenery.root.setVisible(false);
    // No zone changes after the run is over: the stills' texture goes, the results screen keeps its memory.
    if (this.stills.active) this.endFade();
    this.stills.release();
    this.frozen = zones;
    this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.release, this);
    this.scene.sys.game.renderer.on(Phaser.Renderer.Events.RESTORE_WEBGL, this.refreeze, this);
  }

  /** A restored WebGL context gives the still back blank: the zones show again and it is made anew. */
  private refreeze(): void {
    if (!this.still) return;
    this.unfreeze();
    this.freeze();
  }

  /** The still goes (the screen size changed, or the scene ends); the zones it replaced show again. */
  private unfreeze(): void {
    if (!this.still) return;
    this.still.destroy();
    this.still = null;
    this.scene.sys.game.renderer.off(Phaser.Renderer.Events.RESTORE_WEBGL, this.refreeze, this);
    // The next freeze listens again: a freeze per resize or lost context must not stack them.
    this.scene.events.off(Phaser.Scenes.Events.SHUTDOWN, this.release, this);
    this.scene.textures.remove(BD_TEX.still);
    for (const scenery of this.frozen) scenery.root.setVisible(true);
    this.frozen = [];
  }

  /** The scene ends: its still picture is not kept. */
  private release(): void {
    this.scene.sys.game.renderer.off(Phaser.Renderer.Events.RESTORE_WEBGL, this.refreeze, this);
    this.still = null;
    this.frozen = [];
    if (this.scene.textures.exists(BD_TEX.still)) this.scene.textures.remove(BD_TEX.still);
  }

  /** Shows zone `index`: the one built ahead for it, or one built now (a debug start, a jump). */
  private ensure(index: number): void {
    if (this.sceneries.has(index)) return;
    const prepared = this.takePrepared(index);
    const scenery = prepared ?? this.buildScenery(index);
    // A zone shown later starts where the camera is now; those of the first frame are set by `update`.
    scenery.startAt(this.scrollY);
    scenery.setAlpha(this.fade.alphaOf(index));
    // No update here: `update` of this very frame comes after (`follow` runs before it) and updates every live zone.
    this.sceneries.set(index, scenery);
    this.liveIndices.push(index);
  }

  /** Bakes what zone `index` still needs and builds it, hidden and not yet updated. */
  private buildScenery(index: number): ZoneScenery {
    return this.assemble(index, this.buildDef(index));
  }

  /** Bakes what zone `index` still needs and makes its lives, the first half of building it. */
  private buildDef(index: number): SceneryDef {
    const id = zoneIdOf(index);
    this.bake(id, this.lap);
    return this.artOf(id).build(this.scene, this.sceneryLook(Math.max(this.lap, 1)));
  }

  /** The second half: the hidden scenery of zone `index` from its made lives. */
  private assemble(index: number, def: SceneryDef): ZoneScenery {
    const id = zoneIdOf(index);
    const depth = DEPTH.background + BACKDROP.depthBase + index * BACKDROP.depthStep;
    const scenery = new ZoneScenery(
      this.scene,
      id,
      depth,
      def,
      this.ctx.width,
      this.ctx.height,
      this.look.weather,
    );
    scenery.setAlpha(0);
    return scenery;
  }

  private bake(id: ZoneId, lap: number): void {
    bakeSharedArt(this.scene);
    bakeFarArt(this.scene, id, this.look.weather);
    const art = this.artOf(id);
    if (!art.ownSky?.(this.look.weather)) bakeSky(this.scene, id, this.look.weather);
    const look = this.sceneryLook(Math.max(lap, 1));
    art.bake(this.scene, look);
    art.bakeLap?.(this.scene, look.lap, look.planetSeed);
  }

  private sceneryLook(lap: number): SceneryLook {
    return {
      lap,
      weather: this.look.weather,
      place: this.look.place,
      planetSeed: this.look.planetSeed,
    };
  }

  /** Zone 1 is the art of the start place of the run; the others are fixed. */
  private artOf(id: ZoneId): ZoneArt {
    return id === 'kitchen' ? PLACE_ART[this.look.place] : ZONE_ART[id];
  }
}
