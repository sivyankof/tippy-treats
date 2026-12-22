/**
 * Browser functions the game calls that an old WebView lacks. The game runs from iOS 15 and Android 7
 * on, and an Android phone keeps the WebView it left the factory with until Google Play updates it.
 * Imported first in `main.ts`; a browser that has a function keeps its own.
 */

/** `CanvasRenderingContext2D.roundRect` (Chrome 99, Safari 16) for one radius, the only form the game uses. */
export function roundRectPath(
  this: Pick<CanvasRenderingContext2D, 'moveTo' | 'arcTo' | 'closePath'>,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
): void {
  const r = Math.min(radius, w / 2, h / 2);
  this.moveTo(x + r, y);
  this.arcTo(x + w, y, x + w, y + h, r);
  this.arcTo(x + w, y + h, x, y + h, r);
  this.arcTo(x, y + h, x, y, r);
  this.arcTo(x, y, x + w, y, r);
  this.closePath();
}

/** `Array.prototype.at` (Chrome 92, Safari 15.4). */
export function arrayAt<T>(this: ArrayLike<T>, index: number): T | undefined {
  const i = Math.trunc(index) || 0;
  return this[i < 0 ? this.length + i : i];
}

/** `Object.hasOwn` (Chrome 93, Safari 15.4). */
export function hasOwn(target: object, key: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(target, key);
}

/** Gives `target` the function under `name` unless it has one; hidden from `for...in`, like the real one. */
export function addMissing(target: object, name: string, value: unknown): void {
  if (name in target) return;
  Object.defineProperty(target, name, { value, writable: true, configurable: true });
}

addMissing(Array.prototype, 'at', arrayAt);
addMissing(Object, 'hasOwn', hasOwn);
if (typeof CanvasRenderingContext2D !== 'undefined') {
  addMissing(CanvasRenderingContext2D.prototype, 'roundRect', roundRectPath);
}
