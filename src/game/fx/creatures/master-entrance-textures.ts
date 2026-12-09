import type * as Phaser from 'phaser';
import { MASTERY_FRAME } from '../../../data/creatures/mastery-look';
import { MASTER_ENTRANCE } from '../../../data/creatures/master-entrance';
import { parseHex } from '../../../util/color';
import { bakeTexture } from '../../ui/common/bake-texture';
import { drawCrownStar } from '../../ui/creatures/mastery-frame';
import { bakeOutlineStrokes } from '../economy/treasure-textures';

const look = MASTER_ENTRANCE;
/** Room the crown keeps around its star on every side: the dark outline and a little over. */
const CROWN_PAD = MASTERY_FRAME.crown.outline + 2;
/** Side of the crown picture. */
export const CROWN_SIZE = 2 * (look.crown.radius + CROWN_PAD);

/** Bakes the pictures of the master entrance, once, on the shared sheet. Safe to call again. */
export function bakeMasterEntranceTextures(scene: Phaser.Scene): void {
  bakeOutline(scene);
  bakeTexture(scene, look.textures.crown, CROWN_SIZE, CROWN_SIZE, (g) => {
    drawCrownStar(g, CROWN_SIZE / 2, CROWN_SIZE / 2, look.crown.radius);
  });
}

/** The gold outline: the size and stretchable middle of the red outline of a rush layer, in the gold of the mastery frame. */
function bakeOutline(scene: Phaser.Scene): void {
  const o = look.outline;
  bakeOutlineStrokes(scene, look.textures.outline, [
    { inset: 0, width: o.darkWidth, color: parseHex(MASTERY_FRAME.goldDark), alpha: 1 },
    { inset: 0, width: o.goldWidth, color: parseHex(MASTERY_FRAME.gold), alpha: 1 },
    {
      inset: o.lightShift,
      width: o.lightWidth,
      color: parseHex(MASTERY_FRAME.goldLight),
      alpha: o.lightAlpha,
    },
  ]);
}
