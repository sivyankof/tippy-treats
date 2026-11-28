import type * as Phaser from 'phaser';
import { PALETTE } from '../../../data/common/palette';
import { TREASURE } from '../../../data/economy/treasure-anim';
import { forBothLangs } from '../../../i18n';
import { outlinedGlyphStyle, prepareGlyphs, type GlyphStyle } from '../common/glyph-text';
import { numberGlyphTexts } from '../common/number-glyphs';

/** The number of a coin or berry counter: light digits with the dark outline and hard shadow of `createOutlinedText`. */
export const TALLY_GLYPH_STYLE: GlyphStyle = outlinedGlyphStyle(
  TREASURE.counter.font,
  PALETTE.textLight,
);

/** Bakes the digits of the counters in both languages (for the art sheet). */
export function bakeTallyGlyphs(scene: Phaser.Scene): void {
  forBothLangs(() => {
    prepareGlyphs(scene, TALLY_GLYPH_STYLE, numberGlyphTexts());
  });
}
