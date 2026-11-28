import type * as Phaser from 'phaser';
import { createDefaultSave } from '../../core/save/defaults';
import { HINT_IDS, type Save } from '../../core/save/schema';
import { PERF_MENU, type PerfMenuSpec } from '../../data/debug/perf';
import { SCENES, type SceneKey } from '../app/scene-keys';
import { openJournalWindow } from '../ui/menu/journal/journal-window';
import { openSettingsWindow } from '../ui/menu/settings/settings-window';

/** The scene of each menu screen of the benchmark. */
const SCREEN_SCENES: Record<PerfMenuSpec['screen'], SceneKey> = {
  home: SCENES.home,
  shop: SCENES.shop,
  collection: SCENES.collection,
};

export function menuSceneKey(menu: PerfMenuSpec): SceneKey {
  return SCREEN_SCENES[menu.screen];
}

/**
 * The save the menu segments show: a new save of a player a few levels in, with the settings of the real one (language,
 * sound), so every machine draws the same screens. Pure; the game lends it in place of the real save.
 */
export function perfFixtureSave(real: Readonly<Save>): Save {
  const fixture = PERF_MENU.fixture;
  const base = createDefaultSave(real.createdAt, real.installId);
  const creatures: Save['creatures'] = {};
  for (const id of fixture.team) creatures[id] = { level: fixture.creatureLevel };
  return {
    ...base,
    lastSeenAt: real.lastSeenAt,
    coins: fixture.coins,
    berries: fixture.berries,
    bakerLevel: fixture.bakerLevel,
    creatures,
    team: [fixture.team[0] ?? null, fixture.team[1] ?? null, fixture.team[2] ?? null],
    stats: { ...base.stats, runs: fixture.runs },
    tutorial: { firstRunDone: true, hintsShown: [...HINT_IDS] },
    settings: real.settings,
  };
}

/** Opens the window of a menu segment over its screen; nothing when the segment has none. The window does nothing when it is closed or used. */
export function openMenuWindow(scene: Phaser.Scene, menu: PerfMenuSpec): void {
  const noop = (): void => undefined;
  if (menu.window === 'settings') openSettingsWindow(scene, { onLanguage: noop, onReset: noop });
  else if (menu.window === 'journal') openJournalWindow(scene, noop);
}
