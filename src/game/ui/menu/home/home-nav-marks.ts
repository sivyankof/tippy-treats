import * as Phaser from 'phaser';
import { isComplete } from '../../../../core/progression/missions';
import { MENU } from '../../../../data/common/menu-layout';
import { PALETTE } from '../../../../data/common/palette';
import { gameState } from '../../../../state';
import { FREEZE_MARGIN, setFreezeSpec } from '../../common/graphics-freeze';

const { navDots: dots, navAlert: alert } = MENU.home;

/** The marks on a nav button: progress dots above it and a red dot in its corner. */
export class NavMarks {
  private readonly dotsLayer: Phaser.GameObjects.Graphics;
  private readonly alertLayer: Phaser.GameObjects.Graphics;

  constructor(
    scene: Phaser.Scene,
    parent: Phaser.GameObjects.Container,
    private readonly size: number,
  ) {
    // Hidden until something is drawn on them: an empty layer costs no draw.
    this.dotsLayer = scene.add.graphics().setVisible(false);
    this.alertLayer = scene.add.graphics().setVisible(false);
    parent.add([this.dotsLayer, this.alertLayer]);
  }

  /**
   * One dot per entry, filled for `true`. An empty layer is hidden, so it costs no draw; a drawn one
   * notes its freeze spec, so a settled screen can draw it from a picture (`text-freeze.ts`).
   */
  setDots(done: readonly boolean[]): void {
    const step = dots.size + dots.gap;
    const y = -this.size / 2 - dots.offsetY;
    const r = dots.size / 2 + dots.outline;
    const paint = (g: Phaser.GameObjects.Graphics): void => {
      done.forEach((filled, i) => {
        const x = (i - (done.length - 1) / 2) * step;
        g.fillStyle(PALETTE.textDark, 1).fillCircle(x, y, r);
        g.fillStyle(filled ? dots.on : dots.off, 1).fillCircle(x, y, dots.size / 2);
      });
    };
    const reach = ((done.length - 1) / 2) * step + r;
    this.draw(this.dotsLayer, done.length > 0, paint, {
      left: -reach - FREEZE_MARGIN,
      top: y - r - FREEZE_MARGIN,
      width: (reach + FREEZE_MARGIN) * 2,
      height: (r + FREEZE_MARGIN) * 2,
    });
  }

  setAlert(on: boolean): void {
    const x = this.size / 2 - alert.offsetX;
    const y = -this.size / 2 + alert.offsetY;
    const r = alert.size / 2 + alert.outline;
    const paint = (g: Phaser.GameObjects.Graphics): void => {
      g.fillStyle(PALETTE.textLight, 1).fillCircle(x, y, r);
      g.fillStyle(alert.fill, 1).fillCircle(x, y, alert.size / 2);
    };
    this.draw(this.alertLayer, on, paint, {
      left: x - r - FREEZE_MARGIN,
      top: y - r - FREEZE_MARGIN,
      width: (r + FREEZE_MARGIN) * 2,
      height: (r + FREEZE_MARGIN) * 2,
    });
  }

  private draw(
    g: Phaser.GameObjects.Graphics,
    shown: boolean,
    paint: (g: Phaser.GameObjects.Graphics) => void,
    box: { left: number; top: number; width: number; height: number },
  ): void {
    g.clear().setVisible(shown);
    if (!shown) return;
    paint(g);
    setFreezeSpec(g, box, paint);
  }
}

/** True while something of the missions waits for the player: a reward or the chest. */
export function missionsWaiting(): boolean {
  const { items, chestClaimed } = gameState.missions;
  const allClaimed = items.length > 0 && items.every((item) => item.claimed);
  return gameState.claimableMissions > 0 || (allClaimed && !chestClaimed);
}

/** Done flags of the missions of the day, for the dots. */
export function missionDots(): boolean[] {
  return gameState.missions.items.map((item) => isComplete(item));
}

/** A creature of the shop can be bought for coins right now. */
export function shopWaiting(): boolean {
  return gameState.coinCreatureAffordable;
}

/** The daily tower is open and today's attempt is still unused. */
export function dailyWaiting(): boolean {
  const info = gameState.dailyInfo();
  return info.unlocked && info.attemptsLeft > 0;
}
