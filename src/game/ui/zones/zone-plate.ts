import * as Phaser from 'phaser';
import { PALETTE } from '../../../data/common/palette';
import { ZONE_BANNER, type PlateSpec } from '../../../data/zones/zone-plate';
import { ZONES, type ZoneId } from '../../../data/zones/zones';
import { t } from '../../../i18n';
import { playFx } from '../../audio/fx-sound';
import { DEG_TO_RAD, sineWave } from '../../../util/math';
import { fitText, onFontRefresh } from '../menu/widgets/fit-text';
import { createOutlinedText } from '../common/outlined-text';
import { addSharedPicture } from '../common/shared-atlas';
import { createVolumeImage, faceOffsetY, lookOf } from '../style/volume';

const zoneName = (id: ZoneId): string => t(`zone.${id}.name`);

/**
 * A plate with a short text over the HUD scene: a card plate of the kit with an accent rim. It does
 * not take taps, and drops in from above, hangs, then leaves upwards. The zone plate shows the name
 * of a new zone; the lap plate ("Lap N") is the same class with a smaller spec.
 */
export class ZoneBanner {
  private readonly width: number;
  private readonly height: number;
  private readonly root: Phaser.GameObjects.Container;
  /** The label written when the plate is about to show a text it has no label of its own for. */
  private readonly label: Phaser.GameObjects.Text;
  /** Labels written when the plate is made, one per text known ahead (the zone names): pictures on the shared atlas, like the plate. */
  private readonly written = new Map<string, Phaser.GameObjects.Image>();
  /** The label on the plate now. */
  private shown: Phaser.GameObjects.Text | Phaser.GameObjects.Image;
  private hangTimer: Phaser.Time.TimerEvent | null = null;

  /**
   * `texts`: what the plate will show, written now, while the run is built, so showing one later
   * neither draws a text nor sends it to the video chip.
   */
  constructor(
    private readonly scene: Phaser.Scene,
    private readonly spec: PlateSpec = ZONE_BANNER,
    textureKey = 'ui_zone_banner',
    texts: readonly string[] = [],
  ) {
    const { width, height } = spec;
    this.width = width;
    this.height = height;
    // One baked image, not a nine-slice: the plate is tilted, and a tilted nine-slice breaks up.
    const plate = createVolumeImage(scene, textureKey, width, height, lookOf('card'), {
      rim: PALETTE.accent,
    });
    this.label = createOutlinedText(scene, 0, faceOffsetY('card'), '', spec.fontSize);
    this.shown = this.label;
    for (const text of texts) {
      if (this.written.has(text)) continue;
      this.written.set(text, this.writeAhead(text));
    }
    this.root = scene.add
      .container(0, -height, [plate, this.label, ...this.written.values()])
      .setVisible(false)
      .setRotation(spec.tiltDeg * DEG_TO_RAD);
  }

  /** Centres the plate on a screen `screenWidth` wide (or hangs it from the left edge when its spec says so). */
  layout(screenWidth: number): void {
    const left = this.spec.leftMargin;
    this.root.setX(left === undefined ? screenWidth / 2 : left + this.width / 2);
  }

  /** Announces the zone with this index. */
  show(zoneIndex: number): void {
    const zone = ZONES[zoneIndex];
    if (!zone) return;
    playFx('zoneChange');
    this.showText(zoneName(zone.id));
  }

  /** Announces lap `lap` of Space. */
  showLap(lap: number): void {
    playFx('lapChange');
    this.showText(t('zone.lap', { n: lap }));
  }

  /**
   * Writes the name of a zone that is coming soon while the plate is hidden, so the frame of the
   * change does not draw the text (a new text is drawn and sent to the video chip at once).
   */
  prepare(zoneIndex: number): void {
    const zone = ZONES[zoneIndex];
    if (zone) this.prepareText(zoneName(zone.id));
  }

  /** The same for lap `lap` of Space. */
  prepareLap(lap: number): void {
    this.prepareText(t('zone.lap', { n: lap }));
  }

  private prepareText(text: string): void {
    if (this.root.visible || this.written.has(text)) return;
    if (this.label.text !== text) this.setLabel(text);
  }

  private setLabel(text: string): void {
    this.fit(this.label.setText(text));
  }

  /** The label of `text` as a picture on the shared atlas; it goes with the scene. */
  private writeAhead(text: string): Phaser.GameObjects.Image {
    const { scene } = this;
    const key = `ui_zone_name_${text}`;
    const image = new Phaser.GameObjects.Image(scene, 0, faceOffsetY('card'), '__DEFAULT');
    const write = (): void => {
      if (scene.textures.exists(key)) scene.textures.remove(key);
      const label = this.fit(createOutlinedText(scene, 0, 0, text, this.spec.fontSize));
      addSharedPicture(scene, key, label.canvas, label.canvas.width, label.canvas.height);
      image.setTexture(key).setScale(label.scaleX);
      label.destroy();
    };
    write();
    // A picture does not follow a font that arrives late, so it is written again.
    onFontRefresh(image, write);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.textures.remove(key));
    return image.setVisible(false);
  }

  private fit(label: Phaser.GameObjects.Text): Phaser.GameObjects.Text {
    return fitText(label, this.width - this.spec.labelPad * 2);
  }

  /** Puts the label of `text` on the plate: its own when it was written ahead. */
  private useLabel(text: string): void {
    const label = this.written.get(text) ?? this.label;
    if (label === this.label && label.text !== text) this.setLabel(text);
    if (label === this.shown) return;
    this.shown.setVisible(false);
    this.shown = label.setVisible(true);
  }

  private showText(text: string): void {
    const { height } = this;
    const spec = this.spec;
    this.useLabel(text);
    this.hangTimer?.remove();
    this.scene.tweens.killTweensOf(this.root);
    this.root.setVisible(true).setY(-height);
    this.scene.tweens.add({
      targets: this.root,
      y: spec.restY,
      duration: spec.inMs,
      ease: spec.inEase,
      onComplete: () => {
        this.hangTimer = this.scene.time.delayedCall(spec.holdMs, () => this.leave());
      },
    });
  }

  /** Sways a little while the plate hangs. */
  update(timeMs: number): void {
    if (!this.root.visible) return;
    const sway = this.spec.swayDeg * sineWave(timeMs, this.spec.swayMs);
    this.root.setRotation((this.spec.tiltDeg + sway) * DEG_TO_RAD);
  }

  private leave(): void {
    this.scene.tweens.add({
      targets: this.root,
      y: -this.height,
      duration: this.spec.outMs,
      ease: this.spec.outEase,
      onComplete: () => this.root.setVisible(false),
    });
  }
}

/** The zone plate of a run: zone 1 is never announced, the names of the others are written as it is made. */
export function createZoneBanner(scene: Phaser.Scene): ZoneBanner {
  const names = ZONES.slice(1).map((zone) => zoneName(zone.id));
  return new ZoneBanner(scene, ZONE_BANNER, 'ui_zone_banner', names);
}
