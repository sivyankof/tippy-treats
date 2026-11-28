import type * as Phaser from 'phaser';
import { ANIM } from '../../../data/common/anim';
import { HUD_LAYOUT } from '../../../data/run/hud-layout';
import { IDLE_MOTION, IDLE_PHASE } from '../../../data/common/idle-motion';
import { formatNumber, t } from '../../../i18n';
import { lerp, stepToward } from '../../../util/math';
import { flightClearBand, hudTopShift } from '../../run/camera-layout';
import { effectsMode } from '../../app/effects-mode';
import { TEMPO_ICON_KEY } from '../creatures/creature-icons';
import { idlePose, REST_POSE, type IdlePose } from '../common/idle-motion';
import { GlyphText, prepareGlyphs } from '../common/glyph-text';
import { numberGlyphTexts } from '../common/number-glyphs';
import { HudPlate } from '../style/hud-plate';
import { hudPlateRects, tempoCaptionLook, tempoCaptionSpot } from './tempo-caption';
import { tempoChipX } from './tempo-chip-layout';
import { TEMPO_CAPTION_STYLE, TEMPO_COUNTER_STYLE } from './tower-hud-glyphs';
import type { PlateEdge } from './wobble-bar';

const { tempoChip: cfg } = HUD_LAYOUT;
const { fadeMs, minScale } = ANIM.tempoChip;

/**
 * The tempo ease sign: a small see-through plate docked to the right end of the wobble plate, with
 * the snail and the layers left. It fades and grows in while the ease lasts and out after it,
 * and sways with the wobble plate; with reduced effects it appears at once and stands still. When it
 * appears a short «Breather» caption shows above it (`tempo-caption.ts`); it is built with the scene.
 */
export class TempoChip {
  private readonly plate: HudPlate;
  private readonly root: Phaser.GameObjects.Container;
  private readonly counter: GlyphText;
  private readonly pose: IdlePose = { scaleX: 1, scaleY: 1, angle: 0, bob: 0 };
  /** 0 hidden, 1 fully shown. */
  private shown = 0;
  private count = -1;
  private readonly caption: GlyphText;
  /** Where the caption stands (screen px); `null` when there is no room for it. */
  private captionSpot: { x: number; y: number } | null = null;
  /** Age of the caption in ms; -1 while it is not showing. */
  private captionAge = -1;
  private wasOn = false;

  constructor(scene: Phaser.Scene) {
    this.plate = new HudPlate(scene);
    const icon = scene.add
      .image(-cfg.width / 2 + cfg.iconInset + cfg.iconSize / 2, 0, TEMPO_ICON_KEY)
      .setDisplaySize(cfg.iconSize, cfg.iconSize);
    prepareGlyphs(scene, TEMPO_COUNTER_STYLE, numberGlyphTexts());
    this.counter = new GlyphText(
      scene,
      cfg.width / 2 - cfg.iconInset - cfg.font / 4,
      0,
      TEMPO_COUNTER_STYLE,
      0.5,
      0.5,
      cfg.counterGlyphCapacity,
    );
    this.caption = new GlyphText(scene, 0, 0, TEMPO_CAPTION_STYLE, 0.5, 0.5)
      .setText(t('run.breather'))
      .setVisible(false);
    this.root = scene.add.container(0, 0, [this.plate, icon, this.counter]).setVisible(false);
  }

  /**
   * Docks the chip to the wobble plate; call after the plate is laid out. `screenHeight` is the canvas
   * height; the HUD itself is laid out in band coordinates (below the top inset).
   */
  layout(edge: Readonly<PlateEdge>, screenWidth: number, screenHeight: number): void {
    this.plate.place(0, 0, cfg.width, edge.height);
    const x = tempoChipX(edge.right, cfg.width, cfg.gap);
    this.root.setPosition(x, edge.y);
    const shift = hudTopShift();
    const clear = flightClearBand(screenHeight);
    const band = { top: clear.top - shift, bottom: clear.bottom - shift };
    const spot = tempoCaptionSpot({
      textWidth: this.caption.width,
      textHeight: this.caption.height,
      screenWidth,
      chipRight: x + cfg.width / 2,
      chipTop: edge.y - edge.height / 2,
      obstacles: [
        ...hudPlateRects(),
        { left: 0, top: band.top, right: screenWidth, bottom: band.bottom },
      ],
    });
    this.captionSpot = spot && { x: (spot.left + spot.right) / 2, y: (spot.top + spot.bottom) / 2 };
  }

  update(layersLeft: number, timeMs: number, deltaMs: number): void {
    const target = layersLeft > 0 ? 1 : 0;
    if (target === 1 && !this.wasOn && this.captionSpot) this.captionAge = 0;
    this.wasOn = target === 1;
    this.updateCaption(deltaMs);
    this.shown = effectsMode.reduced ? target : stepToward(this.shown, target, deltaMs / fadeMs);
    this.root.setVisible(this.shown > 0);
    if (this.shown <= 0) return;
    if (layersLeft > 0 && layersLeft !== this.count) {
      this.count = layersLeft;
      this.counter.setText(formatNumber(layersLeft));
    }
    const grow = lerp(minScale, 1, this.shown);
    const pose = effectsMode.reduced
      ? REST_POSE
      : idlePose(IDLE_MOTION.wobblePlate, timeMs, IDLE_PHASE.tempoChip, this.pose);
    this.root.setAlpha(this.shown).setScale(grow * pose.scaleX, grow * pose.scaleY);
    this.root.setAngle(pose.angle);
  }

  private updateCaption(deltaMs: number): void {
    const spot = this.captionSpot;
    const look =
      spot && this.captionAge >= 0 ? tempoCaptionLook(this.captionAge, effectsMode.level) : null;
    this.caption.setVisible(look !== null);
    if (!spot || !look) {
      this.captionAge = -1;
      return;
    }
    this.caption.setPosition(spot.x, spot.y - look.lift).setAlpha(look.alpha);
    this.captionAge += deltaMs;
  }
}
