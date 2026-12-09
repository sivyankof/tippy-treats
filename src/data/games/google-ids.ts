import type { BoardId } from './boards';

/**
 * Google Play Games ids of our leaderboards and achievements (docs/09-services-analytics.md,
 * section 13). Google gives its own ids in Play Console ("Get resources", Android XML); our ids
 * stay the game's own, the same as in Game Center. Not secrets. Until every achievement and
 * `classic_height` have an id, the game treats Play Games as absent on Android.
 *
 * The daily board is not on Android in 1.2 (docs/plan-1.2.md, section 5): it has no entry here.
 */
export const GOOGLE_BOARD_IDS: Readonly<Partial<Record<BoardId, string>>> = {};

/** Our achievement id → the Google id. */
export const GOOGLE_ACHIEVEMENT_IDS: Readonly<Record<string, string>> = {};

/** Steps of an incremental (tiered) achievement in Google Play Games: one step per percent. */
export const GOOGLE_ACHIEVEMENT_STEPS = 100;

/** Limits of Google Play Games for one game (developer.android.com/games/pgs/achievements, checked 2026-12-09). */
export const GOOGLE_GAMES_LIMITS = {
  achievementsMin: 10,
  pointsMax: 2000,
  pointMin: 5,
  pointCap: 200,
  pointStep: 5,
  stepsMax: 10000,
} as const;

/** Boards that must have a Google id for Play Games to be on. */
export const GOOGLE_BOARDS_REQUIRED: readonly BoardId[] = ['classic_height'];
