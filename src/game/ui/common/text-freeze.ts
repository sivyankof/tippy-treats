import * as Phaser from 'phaser';
import { TEXT_FREEZE } from '../../../data/common/text-freeze';
import { sameLook, type Look } from './text-look';
import { ShelfPacker } from '../../../util/shelf-packer';

interface Entry {
  text: Phaser.GameObjects.Text;
  look: Look;
  /** When the look last changed, ms. */
  since: number;
  image: Phaser.GameObjects.Image | null;
  /** The text's own `cameraFilter` before it was frozen. */
  filter: number;
}

function lookOf(t: Phaser.GameObjects.Text): Look {
  return {
    text: t.text,
    x: t.x,
    y: t.y,
    scaleX: t.scaleX,
    scaleY: t.scaleY,
    rotation: t.rotation,
    alpha: t.alpha,
    visible: t.visible,
    flipX: t.flipX,
    flipY: t.flipY,
    originX: t.originX,
    originY: t.originY,
  };
}

/** A text the freezer may take over: plain, on screen as it is, nothing hangs on its drawing. */
function freezable(t: Phaser.GameObjects.Text): boolean {
  return (
    t.text !== '' &&
    t.width > 0 &&
    t.height > 0 &&
    !t.input &&
    !t.mask &&
    t.blendMode === Phaser.BlendModes.NORMAL &&
    !t.isTinted
  );
}

let sheetSerial = 0;

/**
 * Draws the texts of a settled screen from one picture. Each Phaser `Text` is a texture of its own,
 * so on a phone every text is a draw call of its own. A while after the texts stop changing, the
 * freezer copies them onto one sheet and puts an image of each in the same place of the display list;
 * the text itself stays (it is only no longer drawn), so code that moves, fades or reads it keeps
 * working: the image follows it every frame, and a text whose words change is given back at once.
 * Call `update` every frame of the screen and `destroy` when it shuts down.
 */
export class TextFreezer {
  private readonly entries = new Map<Phaser.GameObjects.Text, Entry>();
  private lastScanMs = -Infinity;
  /** When the texts now waiting to be frozen were first seen, ms; null while none wait. */
  private waitingSinceMs: number | null = null;
  private freezes = 0;
  private sheetKey: string | null = null;

  constructor(private readonly scene: Phaser.Scene) {}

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
    const waitedLong = nowMs - this.waitingSinceMs >= TEXT_FREEZE.maxWaitMs;
    if (settled.length > 0 && (settled.length === waiting.length || waitedLong)) {
      this.freeze(settled);
      this.waitingSinceMs = null;
    }
  }

  /** Gives every text back and frees the sheet. */
  destroy(): void {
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

  /** Looks at every text of the scene: new ones are noted, changed ones start their wait again. */
  private scan(nowMs: number): void {
    const seen = new Set<Phaser.GameObjects.Text>();
    const visit = (list: readonly Phaser.GameObjects.GameObject[]): void => {
      for (const object of list) {
        if (object instanceof Phaser.GameObjects.Container) visit(object.list);
        else if (object instanceof Phaser.GameObjects.Text && freezable(object)) {
          seen.add(object);
          const entry = this.entries.get(object);
          if (!entry) {
            this.entries.set(object, {
              text: object,
              look: lookOf(object),
              since: nowMs,
              image: null,
              filter: 0,
            });
          } else if (!entry.image) {
            const look = lookOf(object);
            if (!sameLook(entry.look, look)) {
              entry.look = look;
              entry.since = nowMs;
            }
          }
        }
      }
    };
    visit(this.scene.children.list);
    for (const [text, entry] of [...this.entries]) {
      if (seen.has(text)) continue;
      entry.image?.destroy();
      this.entries.delete(text);
    }
  }

  /** Puts `chosen` and every text frozen before on a new sheet; the old sheet goes. */
  private freeze(chosen: readonly Entry[]): void {
    const all = [...this.entries.values()].filter((e) => e.image || chosen.includes(e));
    for (const entry of all) this.thaw(entry);
    this.dropSheet();
    this.freezes++;
    const { sheetWidth, sheetMaxHeight, gap, shelfStep } = TEXT_FREEZE;
    const packer = new ShelfPacker(sheetWidth, sheetMaxHeight, shelfStep);
    const placed: Array<{ entry: Entry; x: number; y: number; w: number; h: number }> = [];
    for (const entry of all) {
      const canvas = entry.text.canvas;
      const box = packer.alloc(canvas.width + gap * 2, canvas.height + gap * 2);
      if (box) {
        placed.push({ entry, x: box.x + gap, y: box.y + gap, w: canvas.width, h: canvas.height });
      }
    }
    if (placed.length === 0) return;
    const sheet = document.createElement('canvas');
    sheet.width = sheetWidth;
    sheet.height = Math.max(1, packer.usedHeight);
    const context = sheet.getContext('2d');
    if (!context) return;
    for (const { entry, x, y } of placed) context.drawImage(entry.text.canvas, x, y);
    const key = `text_freeze_${sheetSerial++}`;
    const texture = this.scene.textures.addCanvas(key, sheet);
    if (!texture) return;
    this.sheetKey = key;
    placed.forEach(({ entry, x, y, w, h }, i) => {
      const frame = `t${i}`;
      texture.add(frame, 0, x, y, w, h);
      const text = entry.text;
      const image = new Phaser.GameObjects.Image(this.scene, 0, 0, key, frame);
      this.placeBefore(text, image);
      entry.image = image;
      entry.filter = text.cameraFilter;
      text.cameraFilter = ~0;
      this.mirror(entry);
    });
  }

  /** Puts `image` right after `text` in the list the text is in. */
  private placeBefore(text: Phaser.GameObjects.Text, image: Phaser.GameObjects.Image): void {
    const parent = text.parentContainer;
    if (parent) parent.addAt(image, parent.getIndex(text) + 1);
    else this.scene.children.addAt(image, this.scene.children.getIndex(text) + 1);
  }

  /** Every frame: an image follows its text; a text that changed words, or was destroyed, is let go. */
  private follow(): void {
    for (const [text, entry] of [...this.entries]) {
      if (!entry.image) continue;
      if (!text.active || !text.scene) {
        entry.image.destroy();
        this.entries.delete(text);
      } else if (text.text !== entry.look.text) {
        this.thaw(entry);
        this.entries.delete(text);
      } else if (!sameLook(entry.look, lookOf(text))) this.mirror(entry);
    }
  }

  private mirror(entry: Entry): void {
    const { text, image } = entry;
    if (!image) return;
    const frame = image.frame;
    image
      .setPosition(text.x, text.y)
      .setOrigin(text.originX, text.originY)
      .setScale(
        (text.scaleX * text.width) / frame.width,
        (text.scaleY * text.height) / frame.height,
      )
      .setRotation(text.rotation)
      .setAlpha(text.alpha)
      .setVisible(text.visible)
      .setFlip(text.flipX, text.flipY);
    entry.look = lookOf(text);
  }

  private thaw(entry: Entry): void {
    if (!entry.image) return;
    entry.text.cameraFilter = entry.filter;
    entry.image.destroy();
    entry.image = null;
  }
}
