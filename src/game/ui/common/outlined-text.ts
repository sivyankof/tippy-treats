import * as Phaser from 'phaser';
import { ANIM } from '../../../data/common/anim';
import { PALETTE } from '../../../data/common/palette';
import { cssColor } from '../../../util/color';
import { textPadding, type TextPadding } from '../../../util/text-padding';
import { FONT_FAMILY, FONT_WEIGHT } from './fonts';

/**
 * A text with room around the glyphs. Phaser draws a text (and sends it to the video chip) when its
 * words are set and once more when its padding is, a padding given in the style included. Here the
 * padding is laid on before the words come, so every text is drawn once.
 */
function paddedText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  style: Phaser.Types.GameObjects.Text.TextStyle,
  { x: padX, y: padY }: TextPadding,
): Phaser.GameObjects.Text {
  const item = scene.add.text(x, y, '', style);
  if (text === '') return item.setPadding(padX, padY);
  Object.assign(item.padding, { left: padX, right: padX, top: padY, bottom: padY });
  return item.setText(text);
}

/** Chunky cartoon text: heavy font, dark outline and a hard drop shadow. */
export function createOutlinedText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  fontSize: number,
  color: number = PALETTE.textLight,
): Phaser.GameObjects.Text {
  const padding = textPadding(ANIM.hud.numberStroke, 0, ANIM.hud.shadowOffset);
  // Everything goes into the style: each setter afterwards would measure the font and re-upload the canvas.
  const style = {
    fontFamily: FONT_FAMILY,
    fontStyle: FONT_WEIGHT.black,
    fontSize,
    color: cssColor(color),
    stroke: cssColor(PALETTE.textDark),
    strokeThickness: ANIM.hud.numberStroke,
    shadow: {
      offsetX: 0,
      offsetY: ANIM.hud.shadowOffset,
      color: cssColor(PALETTE.textDark),
      blur: 0,
      stroke: true,
      fill: true,
    },
  };
  return paddedText(scene, x, y, text, style, padding).setOrigin(0.5);
}

/** Small label with a light or dark outline for readability over the scene; origin is the centre. */
export function createStrokedText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  fontSize: number,
  color: number,
  strokeColor: number,
  strokeWidth: number,
): Phaser.GameObjects.Text {
  const style = {
    fontFamily: FONT_FAMILY,
    fontStyle: FONT_WEIGHT.black,
    fontSize,
    color: cssColor(color),
    stroke: cssColor(strokeColor),
    strokeThickness: strokeWidth,
  };
  return paddedText(scene, x, y, text, style, textPadding(strokeWidth, 0, 0)).setOrigin(0.5);
}
