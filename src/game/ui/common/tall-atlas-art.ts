import type * as Phaser from 'phaser';
import { TOPPER_KINDS, topperBakedSize } from '../../../data/toppers/plain-toppers';
import { SPACE_VISITOR } from '../../../data/guests/space-visitor';
import { paddedSize } from '../../../util/field-pad';
import { tallestFirst } from '../../../util/rect-packer';
import { ensureTopperTexture } from '../../fx/toppers/topper-texture';
import { bakeSpaceVisitor } from '../../objects/backdrop/space/space-visitor-art';

/**
 * The tall pictures that stay on the shared atlas for good once baked: the toppers of the plain layers and the
 * guests of Space. Baked together while the game loads, tallest first, they sit side by side at the top of the page
 * (the shorter pictures of the run then stack in the room beside them) instead of being scattered between the
 * layers baked one by one as the run goes on (docs/08-architecture.md, section 12).
 */
export function bakeTallAtlasArt(scene: Phaser.Scene): void {
  const guests = Object.keys(SPACE_VISITOR.guests) as (keyof typeof SPACE_VISITOR.guests)[];
  const items = [
    ...TOPPER_KINDS.map((kind) => ({
      height: topperBakedSize(kind).height,
      bake: () => ensureTopperTexture(scene, kind),
    })),
    ...guests.map((id) => {
      const spec = SPACE_VISITOR.guests[id];
      return {
        height: paddedSize(spec.width, spec.height, spec.fieldPad)[1],
        bake: () => bakeSpaceVisitor(scene, id),
      };
    }),
  ];
  for (const item of tallestFirst(items)) item.bake();
}
