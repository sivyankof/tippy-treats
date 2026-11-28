import type * as Phaser from 'phaser';

/**
 * What a settled screen needs to draw a `Graphics` from a picture (`text-freeze.ts`): the box the
 * drawing covers, relative to the origin of the Graphics, and a call that paints it again on a
 * Graphics of its own. `rev` counts the drawings, so the freezer sees a change.
 */
export interface FreezeSpec {
  rev: number;
  left: number;
  top: number;
  width: number;
  height: number;
  paint: (g: Phaser.GameObjects.Graphics) => void;
}

const SPEC_KEY = 'freezeSpec';

/** Notes that `graphics` now shows what `paint` draws inside the box; call it after every drawing. */
export function setFreezeSpec(
  graphics: Phaser.GameObjects.Graphics,
  box: Pick<FreezeSpec, 'left' | 'top' | 'width' | 'height'>,
  paint: FreezeSpec['paint'],
): void {
  const before = freezeSpecOf(graphics);
  graphics.setData(SPEC_KEY, { ...box, paint, rev: (before?.rev ?? 0) + 1 });
}

export function freezeSpecOf(graphics: Phaser.GameObjects.Graphics): FreezeSpec | null {
  const spec: unknown = graphics.getData(SPEC_KEY);
  return spec ? (spec as FreezeSpec) : null;
}
