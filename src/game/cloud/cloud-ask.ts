import type * as Phaser from 'phaser';
import type { CloudCopy } from '../../core/save/cloud-merge';
import { gameState } from '../../state';
import type { HomeAsk } from '../ui/menu/home/home-asks';
import { openChoiceWindow, openFoundWindow } from '../ui/menu/cloud/cloud-windows';
import { applySavedSettings, notificationsAnyOn } from '../app/apply-settings';
import { askNotifPermission } from '../app/ask-notif-permission';
import { cloudSync } from './cloud-actions';
import type { TakeHow } from './cloud-sync';
import { summarize } from './cloud-summary';

/** Home is built again on the taken save; no taps in between. */
function takeAndRebuild(scene: Phaser.Scene, copy: CloudCopy, how: TakeHow): void {
  scene.input.enabled = false;
  void cloudSync()
    .takeCloud(copy, how)
    .then(() => {
      // The settings of the copy are in the save now: the language and the switches follow at once.
      if (how === 'found') {
        applySavedSettings();
        // The copy's player already answered the game's own question: this device asks the system now.
        // Otherwise the question on Home comes first, as on any device (docs/04, section 7).
        if (gameState.data.consent.notifAsked && notificationsAnyOn()) void askNotifPermission();
      }
      scene.input.enabled = true;
      if (scene.sys.isActive()) scene.scene.restart();
    });
}

/**
 * The cloud decision that needs Home (docs/07-ui-screens.md, section 2.4), asked first on entry:
 * a copy grown from ours (or far ahead of ours, with nothing changed here) is taken silently and Home is built again; "Progress found" and "Two
 * saves" wait for the player's answer, and nothing is written to the cloud before it.
 */
export const cloudAsk: HomeAsk = {
  name: 'cloud',
  due: () => cloudSync().homeDecision() !== null,
  run(scene, done) {
    const sync = cloudSync();
    const decision = sync.homeDecision();
    if (decision === null) {
      done(false);
      return;
    }
    const { copy } = decision;
    if (decision.kind === 'adopt') {
      takeAndRebuild(scene, copy, 'silent');
      return;
    }
    const keepHere = (): void => {
      void sync.keepLocal(copy);
      done(true);
    };
    const cloud = summarize(copy.save, copy.savedAt);
    if (decision.kind === 'found') {
      openFoundWindow(scene, cloud, {
        restore: () => takeAndRebuild(scene, copy, 'found'),
        startOver: keepHere,
      });
      return;
    }
    const local = summarize(gameState.data, gameState.data.lastSeenAt);
    openChoiceWindow(scene, local, cloud, {
      keepLocal: keepHere,
      keepCloud: () => takeAndRebuild(scene, copy, 'chosen'),
    });
  },
};
