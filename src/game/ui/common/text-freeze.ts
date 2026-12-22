import * as Phaser from 'phaser';
import { TEXT_FREEZE } from '../../../data/common/text-freeze';
import { drawGraphicsToCanvas } from '../../common/graphics-to-canvas';
import { freezeSpecOf } from './graphics-freeze';
import { freezeStep, sameLook, textKey, type Look } from './text-look';
import { RectPacker } from '../../../util/rect-packer';
import { addCanvasPicture } from './cpu-canvas';

/** What the freezer takes over: a text, or a picture of a texture that is its own (not a cell of the shared atlas). */
type Frozen = Phaser.GameObjects.Text | Phaser.GameObjects.Image | Phaser.GameObjects.Graphics;

interface Entry {
  object: Frozen;
  look: Look;
  /** When the look last changed, ms. */
  since: number;
  image: Phaser.GameObjects.Image | null;
  /** What the copy was made from; the copy is placed by it. */
  picture: Picture | null;
  /** The object's own `cameraFilter` before it was frozen. */
  filter: number;
  /** A picture made ahead of the freeze (a Graphics drawn on a canvas) and the content it shows. */
  baked: { content: string; picture: Picture | null } | null;
}

function contentOf(t: Frozen): string {
  if (t instanceof Phaser.GameObjects.Text) {
    const { style } = t;
    const metrics = style.getTextMetrics();
    return textKey({
      text: t.text,
      fontFamily: style.fontFamily,
      fontSize: style.fontSize,
      color: String(style.color),
      stroke: String(style.stroke),
      strokeThickness: style.strokeThickness,
      shadow: `${style.shadowColor}|${style.shadowOffsetX}|${style.shadowOffsetY}|${style.shadowBlur}|${style.shadowStroke}|${style.shadowFill}`,
      layout: `${style.fontStyle}|${style.align}|${style.backgroundColor}|${t.padding.left},${t.padding.right},${t.padding.top},${t.padding.bottom}|${t.lineSpacing}`,
      canvasWidth: t.canvas.width,
      canvasHeight: t.canvas.height,
      ascent: metrics.ascent,
      descent: metrics.descent,
    });
  }
  if (t instanceof Phaser.GameObjects.Graphics) return `g${freezeSpecOf(t)?.rev ?? 0}`;
  return `${t.texture.key}|${t.frame.name}`;
}

function lookOf(t: Frozen): Look {
  const flat = t instanceof Phaser.GameObjects.Graphics;
  return {
    content: contentOf(t),
    x: t.x,
    y: t.y,
    scaleX: t.scaleX,
    scaleY: t.scaleY,
    rotation: t.rotation,
    alpha: t.alpha,
    visible: t.visible,
    flipX: flat ? false : t.flipX,
    flipY: flat ? false : t.flipY,
    originX: flat ? 0 : t.originX,
    originY: flat ? 0 : t.originY,
    scrollFactorX: t.scrollFactorX,
    scrollFactorY: t.scrollFactorY,
    depth: t.depth,
  };
}

/** A picture a sheet can copy: a cut of `image`, drawn `res` pixels to the unit the object is sized in. */
interface Picture {
  image: CanvasImageSource;
  x: number;
  y: number;
  w: number;
  h: number;
  res: number;
  /** Where the origin of the object is in the picture, in picture pixels. */
  originX: number;
  originY: number;
}

/** A Graphics drawn again on a canvas, `res` pixels to the unit. */
function graphicsPicture(scene: Phaser.Scene, g: Phaser.GameObjects.Graphics): Picture | null {
  const spec = freezeSpecOf(g);
  if (!spec) return null;
  const res = TEXT_FREEZE.graphicsScale;
  const w = Math.ceil(spec.width * res);
  const h = Math.ceil(spec.height * res);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const target = scene.add.graphics().setVisible(false);
  try {
    target.scaleCanvas(res, res);
    target.translateCanvas(-spec.left, -spec.top);
    spec.paint(target);
    drawGraphicsToCanvas(target, canvas, w, h);
  } finally {
    target.destroy();
  }
  return {
    image: canvas,
    x: 0,
    y: 0,
    w,
    h,
    res,
    originX: -spec.left * res,
    originY: -spec.top * res,
  };
}

/** Whether the picture of `t` costs a drawing of its own (a Graphics), so it is made a scan ahead of the sheet. */
function needsBake(t: Frozen): boolean {
  return t instanceof Phaser.GameObjects.Graphics;
}

/** The picture of `t` a sheet can copy; null when it cannot be copied. */
function pictureOf(scene: Phaser.Scene, t: Frozen): Picture | null {
  if (t instanceof Phaser.GameObjects.Graphics) return graphicsPicture(scene, t);
  if (t instanceof Phaser.GameObjects.Text) {
    const { canvas } = t;
    return {
      image: canvas,
      x: 0,
      y: 0,
      w: canvas.width,
      h: canvas.height,
      res: 1,
      originX: t.originX * canvas.width,
      originY: t.originY * canvas.height,
    };
  }
  const { frame } = t;
  const image = frame.source.image;
  // The atlas pages keep their pixels on the GPU only, and our own sheets are not copied again.
  if (t.texture.key.startsWith(SHEET_PREFIX) || frame.source.texture.key.startsWith(ATLAS_PREFIX)) {
    return null;
  }
  if (!(image instanceof HTMLCanvasElement || image instanceof HTMLImageElement)) return null;
  return {
    image,
    x: frame.cutX,
    y: frame.cutY,
    w: frame.cutWidth,
    h: frame.cutHeight,
    res: 1,
    originX: t.originX * frame.cutWidth,
    originY: t.originY * frame.cutHeight,
  };
}

/** Whether the freezer may take `t` over: plain, nothing hangs on its drawing. */
function freezable(t: Frozen): boolean {
  // A pooled (inactive) object would be frozen and given back again and again.
  if (!t.active) return false;
  if (t instanceof Phaser.GameObjects.Graphics) {
    return (
      freezeSpecOf(t) !== null && !t.input && !t.mask && t.blendMode === Phaser.BlendModes.NORMAL
    );
  }
  const plain =
    t.width > 0 &&
    t.height > 0 &&
    !t.input &&
    !t.mask &&
    t.blendMode === Phaser.BlendModes.NORMAL &&
    !t.isTinted;
  if (!plain) return false;
  if (t instanceof Phaser.GameObjects.Text) return t.text !== '';
  const { frame } = t;
  const image = frame.source.image;
  return (
    !t.isCropped &&
    !t.texture.key.startsWith('__') &&
    !t.texture.key.startsWith(SHEET_PREFIX) &&
    !frame.source.texture.key.startsWith(ATLAS_PREFIX) &&
    (image instanceof HTMLCanvasElement || image instanceof HTMLImageElement)
  );
}

const SHEET_PREFIX = 'text_freeze_';
/** Key prefix of the pages of the shared atlas (`ui/common/shared-atlas.ts`). */
const ATLAS_PREFIX = 'shared_atlas_';

let sheetSerial = 0;

/** What a freezer takes over: everything it can (the default), or only the drawings (`graphics`). */
export type FreezeKinds = 'all' | 'graphics';

/**
 * Draws the texts of a settled screen from one picture. Each Phaser `Text` is a texture of its own,
 * so on a phone every text is a draw call of its own. A while after the texts stop changing, the
 * freezer copies them onto one sheet and puts an image of each in the same place of the display list;
 * the text itself stays (it is only no longer drawn), so code that moves, fades or reads it keeps
 * working: the image follows it every frame, and a text whose words change is given back at once.
 * Call `update` every frame of the screen; the sheet goes when the scene shuts down. With `kinds` `graphics`
 * only the drawings with a freeze spec are taken over (each live `Graphics` is a draw of its own
 * program and its shapes are cut into triangles again every frame); texts and pictures stay live.
 */
export class TextFreezer {
  private readonly entries = new Map<Frozen, Entry>();
  private lastScanMs = -Infinity;
  /** When the texts now waiting to be frozen were first seen, ms; null while none wait. */
  private waitingSinceMs: number | null = null;
  private freezes = 0;
  private sheetKey: string | null = null;
  /** Texts whose words changed on the sheet (a countdown): they stay live, or every change would make a new sheet. */
  private readonly restless = new WeakSet<Frozen>();

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly kinds: FreezeKinds = 'all',
  ) {
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this);
  }

  /** Some text is drawn from the sheet now. */
  get frozen(): boolean {
    return this.sheetKey !== null;
  }

  update(nowMs: number): void {
    if (this.sheetKey) this.follow();
    if (nowMs - this.lastScanMs < TEXT_FREEZE.scanMs || this.freezes >= TEXT_FREEZE.maxFreezes)
      return;
    this.lastScanMs = nowMs;
    this.scan(nowMs);
    const waiting = [...this.entries.values()].filter((e) => !e.image);
    if (waiting.length === 0) {
      this.waitingSinceMs = null;
      return;
    }
    this.waitingSinceMs ??= nowMs;
    const settled = waiting.filter((e) => nowMs - e.since >= TEXT_FREEZE.settleMs);
    const sheet = [...this.entries.values()].filter((e) => e.image || settled.includes(e));
    const unbaked = sheet.filter((e) => !this.bakedNow(e));
    const step = freezeStep({
      waiting: waiting.length,
      settled: settled.length,
      waitedLong: nowMs - this.waitingSinceMs >= TEXT_FREEZE.maxWaitMs,
      unbaked: unbaked.length,
    });
    if (step === 'bake') {
      // The drawings go first, the sheet on a later look: the two do not share one frame.
      for (const entry of unbaked) this.bake(entry);
    } else if (step === 'freeze') {
      this.freeze(settled);
      this.waitingSinceMs = null;
    }
  }

  /** The object has no picture of its own to make, or its picture is made and shows what it shows now. */
  private bakedNow(entry: Entry): boolean {
    if (!needsBake(entry.object)) return true;
    return entry.baked?.content === contentOf(entry.object);
  }

  /** Makes the picture of `entry` now, for the freeze that follows. */
  private bake(entry: Entry): void {
    entry.baked = {
      content: contentOf(entry.object),
      picture: pictureOf(this.scene, entry.object),
    };
  }

  /** Gives every object back and frees the sheet. */
  private destroy(): void {
    for (const entry of this.entries.values()) this.thaw(entry);
    this.entries.clear();
    this.dropSheet();
  }

  private dropSheet(): void {
    if (this.sheetKey && this.scene.textures.exists(this.sheetKey)) {
      this.scene.textures.remove(this.sheetKey);
    }
    this.sheetKey = null;
  }

  /** Looks at every text and picture of the scene: new ones are noted, changed ones start their wait again. */
  private scan(nowMs: number): void {
    const seen = new Set<Frozen>();
    const visit = (list: readonly Phaser.GameObjects.GameObject[]): void => {
      for (const object of list) {
        if (object instanceof Phaser.GameObjects.Container) visit(object.list);
        else if (this.takes(object) && !this.restless.has(object) && freezable(object)) {
          seen.add(object);
          const entry = this.entries.get(object);
          if (!entry) {
            this.entries.set(object, {
              object,
              look: lookOf(object),
              since: nowMs,
              image: null,
              picture: null,
              filter: 0,
              baked: null,
            });
          } else if (!entry.image) {
            // Only new words or a new picture restart the wait: a copy follows every move of its object.
            const look = lookOf(object);
            if (look.content !== entry.look.content) entry.since = nowMs;
            entry.look = look;
          }
        }
      }
    };
    visit(this.scene.children.list);
    for (const [object, entry] of [...this.entries]) {
      if (seen.has(object)) continue;
      this.thaw(entry);
      this.entries.delete(object);
    }
  }

  /** Whether `object` is of a kind this freezer takes over. */
  private takes(object: Phaser.GameObjects.GameObject): object is Frozen {
    if (object instanceof Phaser.GameObjects.Graphics) return true;
    if (this.kinds === 'graphics') return false;
    return object instanceof Phaser.GameObjects.Text || object instanceof Phaser.GameObjects.Image;
  }

  /** Puts `chosen` and everything frozen before on a new sheet; the old sheet goes. */
  private freeze(chosen: readonly Entry[]): void {
    const all = [...this.entries.values()].filter((e) => e.image || chosen.includes(e));
    for (const entry of all) this.thaw(entry);
    this.dropSheet();
    this.freezes++;
    const { sheetWidth, sheetMaxHeight, gap } = TEXT_FREEZE;
    const packer = new RectPacker(sheetWidth, sheetMaxHeight);
    const placed: Array<{ entry: Entry; picture: Picture; x: number; y: number }> = [];
    for (const entry of all) {
      const { baked } = entry;
      const picture =
        baked && this.bakedNow(entry) ? baked.picture : pictureOf(this.scene, entry.object);
      if (!picture) continue;
      const box = packer.alloc(picture.w + gap * 2, picture.h + gap * 2);
      if (box) placed.push({ entry, picture, x: box.x + gap, y: box.y + gap });
    }
    if (placed.length === 0) return;
    const sheet = document.createElement('canvas');
    sheet.width = sheetWidth;
    sheet.height = Math.max(1, packer.usedHeight);
    const context = sheet.getContext('2d');
    if (!context) return;
    for (const { picture: p, x, y } of placed) {
      context.drawImage(p.image, p.x, p.y, p.w, p.h, x, y, p.w, p.h);
    }
    const key = `${SHEET_PREFIX}${sheetSerial++}`;
    const texture = addCanvasPicture(this.scene.textures, key, sheet);
    if (!texture) return;
    this.sheetKey = key;
    placed.forEach(({ entry, picture, x, y }, i) => {
      const frame = `t${i}`;
      texture.add(frame, 0, x, y, picture.w, picture.h);
      const object = entry.object;
      const image = new Phaser.GameObjects.Image(this.scene, 0, 0, key, frame);
      this.placeAfter(object, image);
      entry.image = image;
      entry.filter = object.cameraFilter;
      object.cameraFilter = ~0;
      entry.picture = picture;
      this.mirror(entry);
    });
  }

  /** Puts `image` right after `object` in the list the object is in. */
  private placeAfter(object: Frozen, image: Phaser.GameObjects.Image): void {
    const parent = object.parentContainer;
    if (parent) parent.addAt(image, parent.getIndex(object) + 1);
    else this.scene.children.addAt(image, this.scene.children.getIndex(object) + 1);
  }

  /** Every frame: a copy follows its object; an object that changed words or picture, or was destroyed, is let go. */
  private follow(): void {
    for (const [object, entry] of [...this.entries]) {
      if (!entry.image) continue;
      // Destroyed, pooled (inactive) or drawn anew: given back, so a pooled object shows again when reused.
      if (!object.scene || !object.active || !freezable(object)) {
        this.thaw(entry);
        this.entries.delete(object);
        continue;
      }
      // One look per frame: it carries the content key, which is not cheap for a text.
      const look = lookOf(object);
      if (look.content !== entry.look.content) {
        if (object instanceof Phaser.GameObjects.Text) this.restless.add(object);
        this.thaw(entry);
        this.entries.delete(object);
      } else if (!sameLook(entry.look, look)) this.mirror(entry, look);
    }
  }

  private mirror(entry: Entry, look: Look = lookOf(entry.object)): void {
    const { object, image, picture } = entry;
    if (!image || !picture) return;
    const flat = object instanceof Phaser.GameObjects.Graphics;
    image
      .setPosition(object.x, object.y)
      .setOrigin(picture.originX / picture.w, picture.originY / picture.h)
      .setScale(
        flat ? object.scaleX / picture.res : (object.scaleX * object.width) / picture.w,
        flat ? object.scaleY / picture.res : (object.scaleY * object.height) / picture.h,
      )
      .setRotation(object.rotation)
      .setScrollFactor(object.scrollFactorX, object.scrollFactorY)
      .setAlpha(object.alpha)
      .setVisible(object.visible)
      .setFlip(!flat && object.flipX, !flat && object.flipY);
    // Setting the depth always queues a sort of the whole display list: only when it changed.
    if (image.depth !== object.depth) image.setDepth(object.depth);
    entry.look = look;
  }

  private thaw(entry: Entry): void {
    if (!entry.image) return;
    entry.object.cameraFilter = entry.filter;
    entry.image.destroy();
    entry.image = null;
  }
}
