import type * as Phaser from 'phaser';
import { framebufferToCanvasPixels } from '../../util/pixel-rows';
import { asWebGLRenderer } from './webgl-renderer';

/**
 * The pixels of a dynamic texture as a canvas of its own size, or null when they cannot be read (no
 * WebGL renderer, or a texture that is a canvas). Reads the GPU framebuffer at once, so call it after
 * the texture was rendered, while a scene loads: a read-back in a run would stall the frame.
 */
export function readDynamicTexture(
  renderer: Phaser.Game['renderer'],
  texture: Phaser.Textures.DynamicTexture,
): HTMLCanvasElement | null {
  const webgl = asWebGLRenderer(renderer);
  const framebuffer = texture.drawingContext?.framebuffer;
  if (!webgl || !framebuffer) return null;
  const { width, height } = texture;
  const pixels = new Uint8Array(width * height * 4);
  webgl.glWrapper.updateBindingsFramebuffer({ bindings: { framebuffer } });
  webgl.gl.readPixels(0, 0, width, height, webgl.gl.RGBA, webgl.gl.UNSIGNED_BYTE, pixels);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return null;
  const copy = framebufferToCanvasPixels(pixels, width, height);
  context.putImageData(new ImageData(copy, width, height), 0, 0);
  return canvas;
}
