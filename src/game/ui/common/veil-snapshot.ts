import * as Phaser from 'phaser';
import { addDynamicTexture } from '../../app/dynamic-texture';
import { devWarn } from '../../common/dev-warn';

/** The objects of a screen that stay live above the snapshot (what must keep changing under the veil). */
export type SnapshotKeep = () => readonly Phaser.GameObjects.GameObject[];

type Drawable = Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Visible;

const KEY_PREFIX = 'veil_snapshot_';

/** The snapshot sits just below the lowest thing it replaces or leaves live. */
const BELOW = 1;

/**
 * The id bit of the snapshot's camera. A dynamic texture's own camera has id 0, which no
 * `cameraFilter` can exclude, so a text or drawing inside a container that the freezer stands in for
 * (`text-freeze.ts`, its `cameraFilter` set to all cameras) would be drawn into the picture together
 * with its copy.
 */
const SNAPSHOT_CAMERA_ID = 1 << 30;

/** The `cameraFilter` of an object hidden from every camera (what the freezer gives its originals). */
const ALL_CAMERAS = ~0;

/** Whether a game object draws something (zones and other invisible helpers are left as they are). */
function isDrawable(object: Phaser.GameObjects.GameObject): object is Drawable {
  const candidate = object as Partial<Drawable> & { renderWebGL?: unknown };
  return typeof candidate.renderWebGL === 'function' && 'visible' in candidate;
}

/**
 * The picture a screen shows while a window with a dark veil stands over it: the screen is
 * drawn once into a texture, its objects are hidden and the picture stands in their place, so the
 * screen under the veil costs one draw call, not a hundred. The things under the veil stop moving
 * (it dims them), except the ones `keep` names. Windows count: the picture is made for the first
 * and goes with the last. A resized canvas or a restored WebGL context gives the screen back to
 * its live objects until the windows are gone.
 */
class VeilSnapshot {
  private holds = 0;
  private image: Phaser.GameObjects.Image | null = null;
  private hidden: Drawable[] = [];
  private texture: Phaser.Textures.DynamicTexture | null = null;
  /** The picture is no good until the next first window (a resize or a lost context); the screen is live. */
  private spoiled = false;
  private gone = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly keep: SnapshotKeep,
  ) {
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.dispose, this);
  }

  private get key(): string {
    return `${KEY_PREFIX}${this.scene.scene.key}`;
  }

  hold(): () => void {
    let released = false;
    if (this.gone) return () => undefined;
    if (this.holds++ === 0) this.freeze();
    return () => {
      if (released || this.gone) return;
      released = true;
      if (--this.holds === 0) this.thaw();
    };
  }

  /** Whether the picture stands in for this object right now. */
  hides(object: unknown): boolean {
    return (this.hidden as unknown[]).includes(object);
  }

  private freeze(): void {
    this.spoiled = false;
    try {
      this.paint();
    } catch (error) {
      devWarn('veil snapshot skipped', error);
      this.thaw();
      return;
    }
    this.scene.scale.on(Phaser.Scale.Events.RESIZE, this.spoil, this);
    this.scene.sys.game.renderer.on(Phaser.Renderer.Events.RESTORE_WEBGL, this.spoil, this);
  }

  /** Draws what the screen shows now into the texture and puts the picture in its place. */
  private paint(): void {
    const { width, height } = this.scene.scale.gameSize;
    const kept = new Set<Phaser.GameObjects.GameObject>(this.keep());
    const shown: Drawable[] = this.scene.children.list
      .filter((object): object is Drawable => isDrawable(object) && object.visible)
      .sort((a, b) => depthOf(a) - depthOf(b));
    const replaced = shown.filter((object) => !kept.has(object));
    const first = shown[0];
    if (!first) return;
    const textures = this.scene.textures;
    if (this.texture && (this.texture.width !== width || this.texture.height !== height)) {
      this.dropTexture();
    }
    this.texture ??= addDynamicTexture(textures, this.key, width, height);
    const picture = this.texture;
    if (!picture) return;
    // Read-only in the typings only: Phaser itself writes the id of every camera.
    (picture.camera as { id: number }).id = SNAPSHOT_CAMERA_ID;
    picture.clear();
    // A top-level object is drawn without the camera test: one the freezer stands in for (hidden from
    // every camera) stays out.
    picture.draw(replaced.filter((object) => object.cameraFilter !== ALL_CAMERAS));
    picture.render();
    this.image = this.scene.add
      .image(0, 0, this.key)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(depthOf(first) - BELOW)
      .setDisplaySize(width, height);
    for (const object of replaced) object.setVisible(false);
    this.hidden = replaced;
  }

  /** The screen is live again; the texture stays for the next window. */
  private thaw(): void {
    this.scene.scale.off(Phaser.Scale.Events.RESIZE, this.spoil, this);
    this.scene.sys.game.renderer.off(Phaser.Renderer.Events.RESTORE_WEBGL, this.spoil, this);
    for (const object of this.hidden) object.setVisible(true);
    this.hidden = [];
    this.image?.destroy();
    this.image = null;
  }

  /** The picture does not fit the screen any more: it gives way to the live objects. */
  private spoil(): void {
    if (this.spoiled || this.holds === 0) return;
    this.spoiled = true;
    this.thaw();
    this.dropTexture();
  }

  private dropTexture(): void {
    this.texture = null;
    if (this.scene.textures.exists(this.key)) this.scene.textures.remove(this.key);
  }

  /** The scene ends: its objects go with it, so nothing is put back. */
  private dispose(): void {
    this.gone = true;
    this.hidden = [];
    this.image = null;
    this.scene.scale.off(Phaser.Scale.Events.RESIZE, this.spoil, this);
    this.scene.sys.game.renderer.off(Phaser.Renderer.Events.RESTORE_WEBGL, this.spoil, this);
    if (this.texture) this.dropTexture();
  }
}

function depthOf(object: Phaser.GameObjects.GameObject): number {
  return (object as Partial<Phaser.GameObjects.Components.Depth>).depth ?? 0;
}

const snapshots = new WeakMap<Phaser.Scene, VeilSnapshot>();

/**
 * A screen tells that it can stand as a picture under a window's veil (until it shuts down);
 * `keep` names the objects that must stay live above it. Call after the screen is built.
 */
export function allowVeilSnapshot(scene: Phaser.Scene, keep: SnapshotKeep): void {
  snapshots.set(scene, new VeilSnapshot(scene, keep));
}

/**
 * A window with a veil opens over `scene`: the screen becomes a picture until the returned
 * function is called (a screen that did not call `allowVeilSnapshot` stays as it is).
 */
export function holdVeilSnapshot(scene: Phaser.Scene): () => void {
  return snapshots.get(scene)?.hold() ?? (() => undefined);
}

/**
 * Whether `object` is visible on the screen itself: an object the snapshot hid counts as visible
 * (the picture stands in for it), so a screen that notes visibility under a window records the truth.
 */
export function visibleUnderVeil(scene: Phaser.Scene, object: { visible: boolean }): boolean {
  return object.visible || (snapshots.get(scene)?.hides(object) ?? false);
}
