import type * as Phaser from 'phaser';
import type { Button } from '../ui/common/button';
import type { BoardId } from '../../data/games/boards';
import { t } from '../../i18n';
import { gamesBrand, services } from '../../services';
import { gameState } from '../../state';
import { utcDay } from '../../util/calendar';
import { now } from '../../util/clock';
import { overridesSave, readDebugParams } from '../../util/debug-params';
import { showToast } from '../ui/style/toast';
import { GamesSync } from './games-sync';
import {
  logAchievementsOpen,
  logBoardOpen,
  logGamesSignIn,
  type SignInSource,
} from './games-telemetry';

let sync: GamesSync | null = null;

/** Texts that name the platform's game services. */
const BRAND_TEXT = {
  game_center: {
    signIn: 'games.signIn',
    signedIn: 'games.signedIn',
    signInHint: 'games.signInHint',
  },
  play_games: {
    signIn: 'games.play.signIn',
    signedIn: 'games.play.signedIn',
    signInHint: 'games.play.signInHint',
  },
} as const;

/** A text that names the game services of this platform: "Sign in to Game Center" / "… Play Games". */
export function gamesText(name: keyof (typeof BRAND_TEXT)['game_center']): string {
  return t(BRAND_TEXT[gamesBrand][name]);
}

/**
 * Ties the game services to the save once per launch (docs/04-meta-retention.md, section 13).
 * Nothing is sent while a debug override writes into the save.
 */
export function bindGames(): void {
  if (sync || overridesSave(readDebugParams())) return;
  sync = new GamesSync({
    games: services.games,
    save: () => gameState.data,
    onRun: (listener) => gameState.onRunRecorded(listener),
    utcToday: () => utcDay(now()),
    blocked: () => gameState.debugTouched,
  });
  sync.bind();
}

/**
 * The quiet sign-in, on Home once the first run is over: nothing covers the first launch and the
 * tutorial. Every visit of Home also sends what grew outside a run (a creature bought or raised).
 */
export function startGamesOnHome(): void {
  if (!gameState.data.tutorial.firstRunDone) return;
  void services.games.start();
  sync?.push();
}

/**
 * The buttons of the game services are there unless the services are unavailable; a board's
 * button also needs the platform to have that board (Android has no daily board).
 */
export function gamesShown(board?: BoardId): boolean {
  const games = services.games;
  return games.status() !== 'unavailable' && (board === undefined || games.hasBoard(board));
}

/**
 * Signs in on the player's tap if needed. When the system offers no window any more (the
 * player once declined), a notice tells where to sign in; it stands on the tapped `button`, so
 * it never covers the rest of the window.
 */
export async function ensureSignedIn(
  scene: Phaser.Scene,
  source: SignInSource,
  button?: Button,
): Promise<boolean> {
  const games = services.games;
  if (games.status() === 'signed_in') return true;
  if (games.status() === 'unavailable') return false;
  const ok = await games.signIn();
  logGamesSignIn(source, ok);
  if (!ok && scene.sys.isActive()) showToast(scene, gamesText('signInHint'), button);
  return ok;
}

/** The system window of a leaderboard, after a sign-in when needed. */
export async function openBoard(
  scene: Phaser.Scene,
  board: BoardId,
  button?: Button,
): Promise<void> {
  if (!(await ensureSignedIn(scene, 'board', button))) return;
  logBoardOpen(board);
  await services.games.showBoard(board);
}

/** The system window of the achievements, after a sign-in when needed. */
export async function openAchievements(scene: Phaser.Scene, button?: Button): Promise<void> {
  if (!(await ensureSignedIn(scene, 'achievements', button))) return;
  logAchievementsOpen();
  await services.games.showAchievements();
}
