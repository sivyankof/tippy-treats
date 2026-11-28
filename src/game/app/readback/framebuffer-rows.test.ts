import { describe, expect, it } from 'vitest';
import { framebufferToCanvasPixels } from './framebuffer-rows';

describe('framebufferToCanvasPixels', () => {
  it('turns the rows upside down', () => {
    // Two rows of one pixel: the bottom row (first) is red, the top row green.
    const source = new Uint8Array([255, 0, 0, 255, 0, 255, 0, 255]);
    expect(Array.from(framebufferToCanvasPixels(source, 1, 2))).toEqual([
      0, 255, 0, 255, 255, 0, 0, 255,
    ]);
  });

  it('divides the colours by their alpha', () => {
    const source = new Uint8Array([64, 32, 0, 128]);
    expect(Array.from(framebufferToCanvasPixels(source, 1, 1))).toEqual([128, 64, 0, 128]);
  });

  it('keeps a clear pixel clear and never overflows a rounded colour', () => {
    const source = new Uint8Array([0, 0, 0, 0, 200, 0, 0, 100]);
    const out = framebufferToCanvasPixels(source, 2, 1);
    expect(Array.from(out)).toEqual([0, 0, 0, 0, 255, 0, 0, 100]);
  });
});
