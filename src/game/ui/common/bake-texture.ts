import type * as Phaser from 'phaser';
import { paddedSize } from '../../../util/field-pad';
import { clipGuardActive, drawProbed } from '../../common/clip-guard';
import { drawGraphicsToCanvas } from '../../common/graphics-to-canvas';
import { createCpuCanvas } from './cpu-canvas';
import { repeatEdges } from './edge-margin';

/** One deferred bake: draws and uploads a single texture. */
export type BakeStep = () => void;

let sink: BakeStep[] | null = null;

/** The shared atlas as the bakes see it. */
export interface SharedPictureStore {
  /** The margin a picture of this key and size is drawn with, px; 0 when it keeps a texture of its own. */
  marginOf(key: string, width: number, height: number): number;
  /** Stores a finished picture with its margin; false when there is no room for it. */
  add(scene: Phaser.Scene, key: string, picture: DrawnPicture): boolean;
}

/** A finished picture: `width` x `height` pixels at (`margin`, `margin`) of the canvas, its edges repeated in the margin. */
export interface DrawnPicture {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  margin: number;
}

// Set by shared-atlas.ts when it loads; kept apart so this module does not load Phaser itself.
let sharedStore: SharedPictureStore | null = null;

export function setSharedPictureStore(store: SharedPictureStore): void {
  sharedStore = store;
}

/** The colour (0xRRGGBB) of a pixel of a picture on the shared atlas; null when `key` is not there. */
export type SharedPicturePixels = (
  textures: Phaser.Textures.TextureManager,
  x: number,
  y: number,
  key: string,
) => number | null;

let sharedPixels: SharedPicturePixels | null = null;

export function setSharedPicturePixels(read: SharedPicturePixels): void {
  sharedPixels = read;
}

/**
 * The colour (0xRRGGBB, 0 outside the picture) of a pixel of the texture `key`. Reads the
 * picture an atlas cell keeps, since an atlas page holds its pixels only on the GPU.
 */
export function picturePixel(
  textures: Phaser.Textures.TextureManager,
  x: number,
  y: number,
  key: string,
): number {
  return sharedPixels?.(textures, x, y, key) ?? textures.getPixel(x, y, key)?.color ?? 0;
}

/**
 * Runs `record` and returns the bakes it asked for instead of doing them, two steps per
 * texture (`bakeTexture`), so a caller can spread a big set of textures over several frames.
 */
export function collectBakeSteps(record: () => void): BakeStep[] {
  const steps: BakeStep[] = [];
  const outer = sink;
  sink = steps;
  try {
    record();
  } finally {
    sink = outer;
  }
  return steps;
}

/**
 * Runs one piece of a bake that is not a texture itself (a slice of pixel work) now, or, inside
 * `collectBakeSteps`, as one of the recorded steps, so a big job can be spread over frames.
 */
export function deferStep(step: BakeStep): void {
  if (sink) sink.push(step);
  else step();
}

/**
 * Draws with a hidden Graphics once and stores the result as a texture.
 * Does nothing when the key already exists. Inside `collectBakeSteps` it is only recorded, as two
 * steps: the drawing into a canvas, then the texture made from it (the upload to the video chip),
 * so a frame that runs one of them pays about half. Sizes are rounded up to whole pixels.
 * (0, 0) of the texture is its top-left corner; use translateCanvas to move the origin.
 * `finish` may then edit the pixels of the canvas (erase a piece) before the texture is made.
 */
export function bakeTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (g: Phaser.GameObjects.Graphics) => void,
  finish?: (context: CanvasRenderingContext2D) => void,
): void {
  if (scene.textures.exists(key)) return;
  if (sink) {
    let picture: DrawnPicture | null = null;
    sink.push(
      () => {
        if (scene.textures.exists(key)) return;
        // A bake the drawing asks for runs at once, not into the steps.
        const previous = sink;
        sink = null;
        try {
          picture = drawPicture(scene, key, width, height, draw, finish);
        } finally {
          sink = previous;
        }
      },
      () => {
        if (picture) storePicture(scene, key, picture);
        picture = null;
      },
    );
    return;
  }
  storePicture(scene, key, drawPicture(scene, key, width, height, draw, finish));
}

/**
 * The picture of a bake in a canvas of its own. One that goes to the shared atlas is drawn with the
 * margin of its cell at once, so it is sent to the video chip as it is, without a copy.
 */
function drawPicture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (g: Phaser.GameObjects.Graphics) => void,
  finish?: (context: CanvasRenderingContext2D) => void,
): DrawnPicture {
  const g = scene.add.graphics().setVisible(false);
  try {
    // The picture goes into a canvas first and the texture is made from the finished canvas,
    // so the GPU gets one upload instead of an empty one and a second after the drawing.
    const w = Math.ceil(width);
    const h = Math.ceil(height);
    const margin = sharedStore?.marginOf(key, w, h) ?? 0;
    // The probe runs `finish` itself, so the measured picture is the kept one.
    if (clipGuardActive()) {
      return withMargin(drawProbed(g, key, w, h, draw, finish), w, h, margin);
    }
    if (margin > 0) g.translateCanvas(margin, margin);
    draw(g);
    const canvas = document.createElement('canvas');
    canvas.width = w + margin * 2;
    canvas.height = h + margin * 2;
    drawGraphicsToCanvas(g, canvas, canvas.width, canvas.height);
    if (finish || margin > 0) {
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (finish && context) {
        // `finish` edits the finished pixels (cuts a piece out of the picture) from its own corner.
        context.save();
        context.translate(margin, margin);
        finish(context);
        context.restore();
      }
      if (margin > 0 && context) repeatEdges(context, w, h, margin);
    }
    return { canvas, width: w, height: h, margin };
  } finally {
    g.destroy();
  }
}

/** A copy of a finished `width` x `height` picture with its edges repeated `margin` pixels outwards. */
export function withMargin(
  source: CanvasImageSource,
  width: number,
  height: number,
  margin: number,
): DrawnPicture {
  const { canvas, context } = createCpuCanvas(width + margin * 2, height + margin * 2);
  context?.drawImage(source, 0, 0, width, height, margin, margin, width, height);
  if (context && margin > 0) repeatEdges(context, width, height, margin);
  return { canvas, width, height, margin };
}

/** Makes the texture `key` of a drawn picture, unless another bake has made it meanwhile. */
export function storePicture(scene: Phaser.Scene, key: string, picture: DrawnPicture): void {
  if (scene.textures.exists(key)) return;
  // Small pictures drawn many times per frame share an atlas page (see shared-atlas.ts).
  if (picture.margin > 0 && sharedStore?.add(scene, key, picture)) return;
  scene.textures.addCanvas(key, withoutMargin(picture));
}

/** The picture alone, for a texture of its own. */
function withoutMargin(picture: DrawnPicture): HTMLCanvasElement {
  const { canvas, width, height, margin } = picture;
  if (margin === 0) return canvas;
  const { canvas: copy, context } = createCpuCanvas(width, height);
  context?.drawImage(canvas, -margin, -margin);
  return copy;
}

/**
 * Bakes a picture whose drawing sits in the middle of a field `pad` px bigger on every side than
 * `width` x `height`: the drawing keeps its coordinates, the room around it holds the outline and
 * tips that would be cut off. Place the picture by `paddedOrigin` to keep it where it was.
 */
export function bakePadded(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  pad: number,
  draw: (g: Phaser.GameObjects.Graphics) => void,
): void {
  const [w, h] = paddedSize(width, height, pad);
  bakeTexture(scene, key, w, h, (g) => {
    g.translateCanvas(pad, pad);
    draw(g);
  });
}

/** A game object that only exists to be drawn into a texture: it leaves the scene's display list. */
export function offList<T extends Phaser.GameObjects.GameObject>(object: T): T {
  object.removeFromDisplayList();
  return object;
}
