import type * as Phaser from 'phaser';
import { HUD_LAYOUT } from '../../../data/run/hud-layout';
import { PALETTE } from '../../../data/common/palette';
import { getLang, setLang, t, type Lang } from '../../../i18n';
import { hudGlyphStyle, prepareGlyphs, type GlyphStyle } from '../common/glyph-text';
import { numberGlyphTexts } from '../common/number-glyphs';

const { labelFont, barDangerText, tempoChip } = HUD_LAYOUT;

/** The look of the «Wobble» label on the gauge plate: plain dark letters, no outline. */
export const WOBBLE_LABEL_STYLE: GlyphStyle = {
  fontSize: labelFont,
  strokeWidth: 0,
  color: PALETTE.textDark,
  strokeColor: PALETTE.textDark,
  weight: 'extraBold',
};

/** The same label while the tower wobbles dangerously. */
export const WOBBLE_LABEL_DANGER_STYLE: GlyphStyle = {
  ...WOBBLE_LABEL_STYLE,
  color: barDangerText,
};

/** The layers-left number on the tempo chip. */
export const TEMPO_COUNTER_STYLE = hudGlyphStyle(tempoChip.font, tempoChip.stroke);

/** The «Breather» caption above the tempo chip. */
export const TEMPO_CAPTION_STYLE = hudGlyphStyle(tempoChip.captionFont, tempoChip.captionStroke);

const BOTH_LANGS: readonly Lang[] = ['ru', 'en'];

/** Bakes the glyphs of the wobble label and the tempo chip in both languages (for the art sheet). */
export function bakeTowerHudGlyphs(scene: Phaser.Scene): void {
  const lang = getLang();
  for (const l of BOTH_LANGS) {
    setLang(l);
    prepareGlyphs(scene, WOBBLE_LABEL_STYLE, [t('run.wobble')]);
    prepareGlyphs(scene, WOBBLE_LABEL_DANGER_STYLE, [t('run.wobble')]);
    prepareGlyphs(scene, TEMPO_COUNTER_STYLE, numberGlyphTexts());
    prepareGlyphs(scene, TEMPO_CAPTION_STYLE, [t('run.breather')]);
  }
  setLang(lang);
}
