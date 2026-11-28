import * as Phaser from 'phaser';
import { BACKDROP, BD_TEX } from '../../../../data/backdrop/backdrop';
import type { ZoneId } from '../../../../data/zones/zones';
import { addDynamicTexture } from '../../../app/dynamic-texture';
import { markPerfPart } from '../../../perf/perf-marks';
import { stillMotion, stillOffset, type StillMotion, type StillPart } from './fade-still-motion';
import type { ZoneScenery } from './zone-scenery';

/** Back above front in the one picture: the row of each half. */
const PARTS: readonly StillPart[] = ['back', 'front'];

interface Still {
  image: Phaser.GameObjects.Image;
  motion: StillMotion;
}

/**
 * The old zone of a cross-fade as two finished pictures (docs/06, "Смена зоны"): two frames of one
 * texture, so the two images, standing next to each other in depth, draw in one batch. `prepare`
 * makes them when the run is built (making a texture this large costs a long frame), `capture` draws
 * the old zone into them in the frame of a change, `update` moves them with the camera, `end` hides
 * them at the end of the fade; they serve every change of the run and go with the scene.
 */
export class FadeStills {
  private texture: Phaser.Textures.DynamicTexture | null = null;
  private stills: Record<StillPart, Still> | null = null;
  private shown = false;
  private scrollAt = 0;
  private timeAt = 0;
  private readonly margin: number = BACKDROP.fadeStill.marginPx;
  /** Logical size of the screen the pictures were made for. */
  private width = 0;
  private height = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    /** A lost WebGL context took the pictures: the fade must end now. */
    private readonly onLost: () => void,
  ) {}

  /** True while the stills stand in for the old zone. */
  get active(): boolean {
    return this.shown;
  }

  /** The pictures while they are shown (the results freeze draws them too). */
  images(): Phaser.GameObjects.Image[] {
    const stills = this.stills;
    return this.shown && stills ? PARTS.map((part) => stills[part].image) : [];
  }

  /** Makes the pictures for a screen of this logical size; nothing when they are made for it already. */
  prepare(width: number, height: number): void {
    this.makeTexture(width, height);
    this.makeImages();
  }

  /**
   * Draws `scenery` (the zone that is fading out) into the pictures and shows them in its place at
   * its depth; the front picture goes just above the back one, both below the next zone. False when
   * there are no pictures (they could not be made).
   */
  capture(scenery: ZoneScenery, zone: ZoneId, scrollY: number, timeMs: number): boolean {
    const { stills, texture } = this;
    if (!stills || !texture) return false;
    texture.clear();
    const depth = scenery.root.depth;
    PARTS.forEach((part, row) => {
      scenery.drawStill(texture, part, this.margin, row * (this.height + 2 * this.margin));
      const still = stills[part];
      still.motion = stillMotion(zone, part);
      still.image.setDepth(depth + (row * BACKDROP.depthStep) / 2).setVisible(true);
    });
    this.scrollAt = scrollY;
    this.timeAt = timeMs;
    if (!this.shown) {
      this.scene.sys.game.renderer.on(Phaser.Renderer.Events.RESTORE_WEBGL, this.lost, this);
    }
    this.shown = true;
    this.update(scrollY, timeMs);
    return true;
  }

  /** Moves the shown pictures with the camera and the drift of their layers. */
  update(scrollY: number, timeMs: number): void {
    const stills = this.stills;
    if (!this.shown || !stills) return;
    for (const part of PARTS) {
      const still = stills[part];
      const at = stillOffset(
        still.motion,
        this.margin,
        scrollY - this.scrollAt,
        timeMs - this.timeAt,
      );
      still.image.setPosition(at.x, at.y);
    }
  }

  /** The fade is over (or cannot go on): the pictures hide until the next change. */
  end(): void {
    if (this.shown) {
      this.scene.sys.game.renderer.off(Phaser.Renderer.Events.RESTORE_WEBGL, this.lost, this);
    }
    this.shown = false;
    if (this.stills) for (const part of PARTS) this.stills[part].image.setVisible(false);
  }

  /** The pictures and their texture go (the scene ends, or the screen size changed). */
  release(): void {
    this.end();
    this.scene.events.off(Phaser.Scenes.Events.SHUTDOWN, this.release, this);
    if (this.stills) for (const part of PARTS) this.stills[part].image.destroy();
    this.stills = null;
    if (this.texture && this.scene.textures.exists(this.texture.key)) {
      this.scene.textures.remove(this.texture.key);
    }
    this.texture = null;
    this.width = 0;
    this.height = 0;
  }

  private lost(): void {
    this.onLost();
    this.end();
  }

  /** One texture in canvas pixels (the canvas is smaller than the logical size), back half above front. */
  private makeTexture(width: number, height: number): void {
    if (this.texture && this.width === width && this.height === height) return;
    this.release();
    const density = Math.min(1, this.scene.game.canvas.width / Math.max(1, width));
    const frameWidth = Math.ceil((width + 2 * this.margin) * density);
    const frameHeight = Math.ceil((height + 2 * this.margin) * density);
    const texture = addDynamicTexture(
      this.scene.textures,
      BD_TEX.fadeStill,
      frameWidth,
      frameHeight * PARTS.length,
    );
    if (!texture) return;
    texture.camera.setOrigin(0, 0).setZoom(density);
    PARTS.forEach((part, row) =>
      texture.add(part, 0, 0, row * frameHeight, frameWidth, frameHeight),
    );
    this.texture = texture;
    this.width = width;
    this.height = height;
    this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.release, this);
  }

  private makeImages(): void {
    if (this.stills || !this.texture) return;
    const make = (part: StillPart): Still => {
      const image = this.scene.add
        .image(0, 0, BD_TEX.fadeStill, part)
        .setOrigin(0)
        .setScrollFactor(0)
        .setDisplaySize(this.width + 2 * this.margin, this.height + 2 * this.margin)
        .setVisible(false);
      markPerfPart(image, 'bg');
      return { image, motion: { parallax: 0, driftPxPerSec: 0 } };
    };
    this.stills = { back: make('back'), front: make('front') };
  }
}
