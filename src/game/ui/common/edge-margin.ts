/** The part of a 2D context `repeatEdges` works with (a test passes a stand-in). */
export type PixelContext = Pick<CanvasRenderingContext2D, 'getImageData' | 'putImageData'>;

/**
 * Repeats the edge pixels of a `width` x `height` picture `margin` pixels outwards on every side.
 * The picture sits at (`margin`, `margin`) of a canvas that much bigger; whatever the drawing left in the
 * margin is overwritten. The context must keep its pixels in main memory (`willReadFrequently`):
 * only four thin strips are read, but from the video chip each read would wait for it.
 */
export function repeatEdges(
  context: PixelContext,
  width: number,
  height: number,
  margin: number,
): void {
  const fullWidth = width + margin * 2;
  const fullHeight = height + margin * 2;
  const top = context.getImageData(0, margin, fullWidth, 1);
  const bottom = context.getImageData(0, margin + height - 1, fullWidth, 1);
  for (let i = 0; i < margin; i++) {
    context.putImageData(top, 0, i);
    context.putImageData(bottom, 0, margin + height + i);
  }
  // The columns take the rows above and below with them, so the corners get the corner pixels.
  const left = context.getImageData(margin, 0, 1, fullHeight);
  const right = context.getImageData(margin + width - 1, 0, 1, fullHeight);
  for (let i = 0; i < margin; i++) {
    context.putImageData(left, i, 0);
    context.putImageData(right, margin + width + i, 0);
  }
}
