import * as Phaser from 'phaser';
import { LOGICAL_SIZE } from '../../data/app/screen';
import { computeLogicalSize, type LogicalSize } from '../../util/logical-size';
import { KITCHEN_COLORS } from '../../data/common/palette';
import { readDebugParams } from '../../util/debug-params';
import { readRenderSwitches, renderConfigOf } from '../../util/render/render-switches';
import { readSafeInsets, setSafeBand } from './safe-area';
import { BootScene } from '../scenes/boot-scene';
import { GameScene } from '../scenes/game-scene';
import { HudScene } from '../scenes/hud-scene';
import { ArtSheetScene } from '../debug/art-sheet-scene';
import { LineupScene } from '../debug/lineup-scene';
import { ResultsScene } from '../scenes/results-scene';
import { HomeScene } from '../scenes/home-scene';
import { TeamScene } from '../scenes/team-scene';
import { CollectionScene } from '../scenes/collection-scene';
import { CreatureDetailScene } from '../scenes/creature-detail-scene';
import { DailyScene } from '../scenes/daily-scene';
import { ShopScene } from '../scenes/shop-scene';
import { NewCreatureScene } from '../scenes/new-creature-scene';

/** The logical size of the game in `parent`, with the safe band of the screen insets; it also becomes the current safe band. */
export function logicalSizeFor(parent: HTMLElement): LogicalSize {
  const size = computeLogicalSize(
    parent.clientWidth,
    parent.clientHeight,
    LOGICAL_SIZE,
    readSafeInsets(),
  );
  setSafeBand(size.safeTop, size.safeBottom);
  return size;
}

export function createGameConfig(parent: HTMLElement): Phaser.Types.Core.GameConfig {
  const size = logicalSizeFor(parent);
  return {
    type: Phaser.AUTO,
    parent,
    backgroundColor: KITCHEN_COLORS.skyTop,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: size.width,
      height: size.height,
    },
    // Sound effects go through src/services/audio, which creates its only AudioContext
    // inside a user gesture; Phaser's own sound manager stays off.
    audio: { noAudio: true },
    // Empty in the store build: the defaults of Phaser. The debug switches (`&aa=`, `&stencil=`, `&power=`) fill it.
    render: renderConfigOf(readRenderSwitches()),
    // Order is draw order: the HUD sits above the run, results above both. Menu screens
    // replace the run, the new creature scene shows over everything.
    scene: [
      BootScene,
      HomeScene,
      TeamScene,
      CollectionScene,
      CreatureDetailScene,
      DailyScene,
      ShopScene,
      GameScene,
      HudScene,
      ResultsScene,
      NewCreatureScene,
      LineupScene,
      ArtSheetScene,
    ],
  };
}

/**
 * Keeps the logical height in sync with the parent proportions.
 * Scenes get the new size through the scale manager `resize` event.
 */
export function bindLogicalResize(game: Phaser.Game, parent: HTMLElement): void {
  // The art sheet sets its own tall logical size.
  if (readDebugParams().artsheet) return;
  const apply = (): void => {
    const size = logicalSizeFor(parent);
    game.scale.getParentBounds();
    // A new safe band with the same height lays the scenes out again too: `refresh` sends `resize`.
    if (size.height !== game.scale.gameSize.height) {
      game.scale.setGameSize(size.width, size.height);
    } else {
      game.scale.refresh();
    }
  };
  new ResizeObserver(apply).observe(parent);
  // The insets can change without the size (the system bars of an app settle after the start).
  window.addEventListener('resize', apply);
}
