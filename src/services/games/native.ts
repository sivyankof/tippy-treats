import { ACHIEVEMENTS } from '../../data/games/achievements';
import { GAME_CENTER_IDS } from './ids';
import { StatusHub } from './status-hub';
import type { AchievementReport, BoardId, GamesIds, GamesService, GamesStatus } from './types';

/** An achievement as the plugin gets it: the platform's id; `tiered` is incremental on Android. */
export interface PluginAchievement extends AchievementReport {
  tiered: boolean;
}

/**
 * What the game needs of the app's own plugin `TippyGames` (`ios/App/App/TippyGamesPlugin.swift`,
 * `android/app/src/main/java/app/tippytreats/game/TippyGamesPlugin.java`). Ids are the platform's.
 */
export interface GamesPlugin {
  start(): Promise<{ status: string }>;
  signIn(): Promise<{ signedIn: boolean; status: string }>;
  submitScore(options: { board: string; value: number }): Promise<{ ok: boolean }>;
  showBoard(options: { board: string }): Promise<void>;
  reportAchievements(options: { items: PluginAchievement[] }): Promise<{ ok: boolean }>;
  showAchievements(): Promise<void>;
  addListener(
    event: 'status',
    listener: (data: { status: string }) => void,
  ): Promise<{ remove: () => Promise<void> }>;
}

function asStatus(value: unknown): GamesStatus {
  return value === 'signed_in' || value === 'signed_out' ? value : 'unavailable';
}

const TIERED = new Map(ACHIEVEMENTS.map((a) => [a.id, a.tiered]));

/**
 * Game Center or Google Play Games through `TippyGames`; `ids` turn our ids into the platform's
 * (an id the platform lacks is never sent). Every call is wrapped: a missing plugin, a rejected promise
 * or a throw makes the status `unavailable` (calls that fail while signed in leave it as it is:
 * a lost score is not worth hiding the buttons).
 */
export class NativeGames implements GamesService {
  private readonly hub = new StatusHub('unavailable');
  private starting: Promise<void> | null = null;

  constructor(
    private readonly plugin: GamesPlugin,
    private readonly ids: GamesIds = GAME_CENTER_IDS,
  ) {}

  status(): GamesStatus {
    return this.hub.status;
  }

  onStatus(listener: (status: GamesStatus) => void): () => void {
    return this.hub.on(listener);
  }

  start(): Promise<void> {
    this.starting ??= this.begin();
    return this.starting;
  }

  async signIn(): Promise<boolean> {
    await this.start();
    if (this.hub.status === 'unavailable') return false;
    if (this.hub.status === 'signed_in') return true;
    try {
      const result = await this.plugin.signIn();
      const next = asStatus(result.status);
      this.hub.set(next);
      return result.signedIn === true && next === 'signed_in';
    } catch {
      return false;
    }
  }

  hasBoard(board: BoardId): boolean {
    return this.ids.board(board) !== null;
  }

  submitScore(board: BoardId, value: number): Promise<boolean> {
    const id = this.ids.board(board);
    if (id === null) return Promise.resolve(false);
    return this.delivered(() => this.plugin.submitScore({ board: id, value }));
  }

  showBoard(board: BoardId): Promise<void> {
    const id = this.ids.board(board);
    if (id === null) return Promise.resolve();
    return this.whenSignedIn(() => this.plugin.showBoard({ board: id }));
  }

  reportAchievements(items: readonly AchievementReport[]): Promise<boolean> {
    const known: PluginAchievement[] = [];
    for (const item of items) {
      const id = this.ids.achievement(item.id);
      if (id !== null) known.push({ id, percent: item.percent, tiered: TIERED.get(item.id) ?? false });
    }
    if (known.length === 0) return Promise.resolve(true);
    return this.delivered(() => this.plugin.reportAchievements({ items: known }));
  }

  showAchievements(): Promise<void> {
    return this.whenSignedIn(() => this.plugin.showAchievements());
  }

  private async begin(): Promise<void> {
    try {
      // The listener first, so a status the plugin sends while starting is not lost.
      await this.plugin.addListener('status', (data) => this.hub.set(asStatus(data.status)));
      const result = await this.plugin.start();
      this.hub.set(asStatus(result.status));
    } catch {
      this.hub.set('unavailable');
    }
  }

  private async whenSignedIn(call: () => Promise<void>): Promise<void> {
    if (this.hub.status !== 'signed_in') return;
    try {
      await call();
    } catch {
      // A system window that fails to open is not the game's problem.
    }
  }

  /** A send that says whether the platform took it; any failure is `false`, never a throw. */
  private async delivered(call: () => Promise<{ ok: boolean }>): Promise<boolean> {
    if (this.hub.status !== 'signed_in') return false;
    try {
      return (await call()).ok === true;
    } catch {
      return false;
    }
  }
}
