import type * as Phaser from 'phaser';
import { ANIM } from '../../../data/common/anim';
import { MASTERY_FRAME } from '../../../data/creatures/mastery-look';
import { MASTER_ENTRANCE } from '../../../data/creatures/master-entrance';
import { RULE_ANIM } from '../../../data/zones/rule-anim';
import { parseHex } from '../../../util/color';
import { bakeTexture } from '../../ui/common/bake-texture';
import { drawCrownStar } from '../../ui/creatures/mastery-frame';
import { OUTLINE_HEIGHT, OUTLINE_MARGIN, OUTLINE_WIDTH } from '../economy/treasure-textures';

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

/** The gold outline has the size and the stretchable middle of the red outline of a rush layer. */
function bakeOutline(scene: Phaser.Scene): void {
  const o = look.outline;
  const radius = ANIM.layer.cornerRadius + RULE_ANIM.outline.pad;
  bakeTexture(scene, look.textures.outline, OUTLINE_WIDTH, OUTLINE_HEIGHT, (g) => {
    const stroke = (inset: number, width: number, color: string, alpha = 1): void => {
      g.lineStyle(width, parseHex(color), alpha).strokeRoundedRect(
        OUTLINE_MARGIN + inset,
        OUTLINE_MARGIN + inset,
        OUTLINE_WIDTH - (OUTLINE_MARGIN + inset) * 2,
        OUTLINE_HEIGHT - (OUTLINE_MARGIN + inset) * 2,
        Math.max(0, radius - inset),
      );
    };
    stroke(0, o.darkWidth, MASTERY_FRAME.goldDark);
    stroke(0, o.goldWidth, MASTERY_FRAME.gold);
    stroke(o.lightShift, o.lightWidth, MASTERY_FRAME.goldLight, o.lightAlpha);
  });
}
