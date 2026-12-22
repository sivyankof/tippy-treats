import type * as Phaser from 'phaser';
import { ANIM } from '../../../data/common/anim';
import { PALETTE } from '../../../data/common/palette';
import { t } from '../../../i18n';
import { cssColor } from '../../../util/color';
import { DEPTH } from '../../common/depth';
import { createOutlinedText } from '../../ui/common/outlined-text';
import { comboTextScale } from './anim-curves';
import { easeFn } from './ease';
import { hideItem, TimedPool, type PoolEntry } from './timed-pool';

const text = ANIM.perfect.text;
const appearEase = easeFn(text.appearEase);
const riseEase = easeFn(text.riseEase);
const appearShare = text.appearMs / text.lifeMs;
const fadeStart = 1 - text.fadeMs / text.lifeMs;

interface FloatingText extends PoolEntry<Phaser.GameObjects.Text> {
  startY: number;
  /** Final scale of the line (grows with the combo). */
  scale: number;
}

/** Pooled "Perfect!" / "x3" texts that pop in at a world point, rise and fade. */
export class FloatText {
  private readonly pool: TimedPool<Phaser.GameObjects.Text, FloatingText>;
  /** The combo line the next perfect landing would show, not drawn yet (`null`: it is), and the wait before it is. */
  private nextCombo: string | null = null;
  private nextComboWaitMs = 0;

  constructor(scene: Phaser.Scene) {
    this.pool = new TimedPool(
      () => createOutlinedText(scene, 0, 0, '', text.fontSize).setDepth(DEPTH.floatText),
      hideItem,
      text.maxLive,
    );
    // Drawing words is slow, so the first lines are ready before the run starts.
    // Both are taken before either is free, or the second would be made out of the first.
    const perfect = this.take(t('run.perfect'), text.fontSize, PALETTE.textLight);
    const combo = this.take(t('run.combo', { n: 2 }), text.comboFontSize, PALETTE.gold);
    this.pool.stock(perfect);
    this.pool.stock(combo);
  }

  /** Shows "Perfect!" above (x, y) and, from combo 2, a "x{combo}" line under it. */
  showPerfect(x: number, y: number, combo: number): void {
    const scale = comboTextScale(combo);
    this.spawn(x, y, t('run.perfect'), text.fontSize, scale, PALETTE.textLight);
    if (combo >= 2) {
      const gap = text.fontSize * text.lineGapRatio * scale;
      this.spawn(x, y + gap, t('run.combo', { n: combo }), text.comboFontSize, scale, PALETTE.gold);
    }
    // Drawn once the frames of this landing are over, long before the next one.
    this.nextCombo = t('run.combo', { n: combo + 1 });
    this.nextComboWaitMs = text.appearMs;
  }

  /** Shows a short label of the given colour above (x, y); `depth` defaults to the text depth. */
  showLabel(
    x: number,
    y: number,
    content: string,
    color: number,
    depth: number = DEPTH.floatText,
  ): void {
    this.spawn(x, y, content, text.fontSize, 1, color, depth);
  }

  update(dtMs: number): void {
    this.pool.update(dtMs, (entry, progress) => {
      const appear = Math.min(1, progress / appearShare);
      const scale = text.fromScale + (1 - text.fromScale) * appearEase(appear);
      const fade = progress > fadeStart ? (progress - fadeStart) / (1 - fadeStart) : 0;
      entry.item
        .setScale(entry.scale * scale)
        .setY(entry.startY - text.rise * riseEase(progress))
        .setAlpha(1 - fade);
    });
    if (this.nextCombo === null) return;
    this.nextComboWaitMs -= dtMs;
    if (this.nextComboWaitMs > 0 || this.pool.liveCount >= text.maxLive) return;
    this.pool.stock(this.take(this.nextCombo, text.comboFontSize, PALETTE.gold));
    this.nextCombo = null;
  }

  /** A text with this content and look, the free one that needs the least redrawing. */
  private take(content: string, fontSize: number, color: number): Phaser.GameObjects.Text {
    const css = cssColor(color);
    const size = `${fontSize}px`;
    // Every restyle measures the font and every new word uploads the canvas again.
    const styled = (free: Phaser.GameObjects.Text): boolean =>
      free.style.fontSize === size && free.style.color === css;
    const item = this.pool.take((free) => free.text === content && styled(free), styled);
    if (item.style.fontSize !== size) item.setFontSize(fontSize);
    if (item.style.color !== css) item.setColor(css);
    return item.setText(content);
  }

  private spawn(
    x: number,
    y: number,
    content: string,
    fontSize: number,
    scale: number,
    color: number,
    depth: number = DEPTH.floatText,
  ): void {
    const item = this.take(content, fontSize, color);
    item
      .setDepth(depth)
      .setPosition(x, y)
      .setScale(scale * text.fromScale)
      .setAlpha(1)
      .setVisible(true);
    this.pool.add({ item, startY: y, scale, ageMs: 0, lifeMs: text.lifeMs });
  }
}
