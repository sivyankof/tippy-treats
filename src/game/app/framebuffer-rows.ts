/**
 * Turns pixels read back from a framebuffer (rows from the bottom, colours multiplied by their
 * alpha) into the pixels of a canvas (rows from the top, straight colours). `width` x `height`
 * RGBA pixels in, a new array out.
 */
export function framebufferToCanvasPixels(
  source: Uint8Array,
  width: number,
  height: number,
): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(width * height * 4);
  const rowBytes = width * 4;
  for (let row = 0; row < height; row++) {
    const from = (height - 1 - row) * rowBytes;
    const to = row * rowBytes;
    for (let i = 0; i < rowBytes; i += 4) {
      const alpha = source[from + i + 3] ?? 0;
      if (alpha === 0) continue;
      const scale = 255 / alpha;
      out[to + i] = Math.min(255, Math.round((source[from + i] ?? 0) * scale));
      out[to + i + 1] = Math.min(255, Math.round((source[from + i + 1] ?? 0) * scale));
      out[to + i + 2] = Math.min(255, Math.round((source[from + i + 2] ?? 0) * scale));
      out[to + i + 3] = alpha;
    }
  }
  return out;
}
