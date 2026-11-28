import type * as Phaser from 'phaser';
import { ANIM } from '../../../data/common/anim';
import { PALETTE } from '../../../data/common/palette';
import { TREASURE } from '../../../data/economy/treasure-anim';
import { getLang, setLang, type Lang } from '../../../i18n';
import { prepareGlyphs, type GlyphStyle } from '../common/glyph-text';
import { numberGlyphTexts } from '../common/number-glyphs';

/** The number of a coin or berry counter: light digits with the dark outline and hard shadow of `createOutlinedText`. */
export const TALLY_GLYPH_STYLE: GlyphStyle = {
  fontSize: TREASURE.counter.font,
  strokeWidth: ANIM.hud.numberStroke,
  color: PALETTE.textLight,
  strokeColor: PALETTE.textDark,
  shadowY: ANIM.hud.shadowOffset,
};

const BOTH_LANGS: readonly Lang[] = ['ru', 'en'];

/** Bakes the digits of the counters in both languages (for the art sheet). */
export function bakeTallyGlyphs(scene: Phaser.Scene): void {
  const lang = getLang();
  for (const l of BOTH_LANGS) {
    setLang(l);
    prepareGlyphs(scene, TALLY_GLYPH_STYLE, numberGlyphTexts());
  }
  setLang(lang);
}
