import type { BoardId } from './boards';

/**
 * Google Play Games ids of our leaderboards and achievements (docs/09-services-analytics.md,
 * section 13). Google gives its own ids in Play Console ("Get resources", Android XML); our ids
 * stay the game's own, the same as in Game Center. Not secrets. Without an id for every
 * achievement and `classic_height` the game would treat Play Games as absent on Android.
 *
 * The daily board is not on Android in 1.2 (docs/plan-1.2.md, section 5): it has no entry here.
 */
export const GOOGLE_BOARD_IDS: Readonly<Partial<Record<BoardId, string>>> = {
  classic_height: 'CgkIqYKxqpIbEAIQBA',
};

/** Our achievement id → the Google id. */
export const GOOGLE_ACHIEVEMENT_IDS: Readonly<Record<string, string>> = {
  flies_1: 'CgkIqYKxqpIbEAIQCw',
  flies_2: 'CgkIqYKxqpIbEAIQDA',
  flies_3: 'CgkIqYKxqpIbEAIQGQ',
  perfects_1: 'CgkIqYKxqpIbEAIQCA',
  perfects_2: 'CgkIqYKxqpIbEAIQEA',
  perfects_3: 'CgkIqYKxqpIbEAIQDg',
  runs_1: 'CgkIqYKxqpIbEAIQCQ',
  runs_2: 'CgkIqYKxqpIbEAIQFw',
  runs_3: 'CgkIqYKxqpIbEAIQGg',
  layers_1: 'CgkIqYKxqpIbEAIQHg',
  layers_2: 'CgkIqYKxqpIbEAIQBQ',
  layers_3: 'CgkIqYKxqpIbEAIQHA',
  combo_1: 'CgkIqYKxqpIbEAIQEg',
  combo_2: 'CgkIqYKxqpIbEAIQGw',
  combo_3: 'CgkIqYKxqpIbEAIQFg',
  streak_1: 'CgkIqYKxqpIbEAIQEw',
  streak_2: 'CgkIqYKxqpIbEAIQIQ',
  creatures_1: 'CgkIqYKxqpIbEAIQEQ',
  creatures_2: 'CgkIqYKxqpIbEAIQBg',
  masters_1: 'CgkIqYKxqpIbEAIQDQ',
  masters_2: 'CgkIqYKxqpIbEAIQHw',
  daily_1: 'CgkIqYKxqpIbEAIQIA',
  daily_2: 'CgkIqYKxqpIbEAIQCg',
  height_20: 'CgkIqYKxqpIbEAIQGA',
  height_40: 'CgkIqYKxqpIbEAIQFQ',
  height_60: 'CgkIqYKxqpIbEAIQHQ',
  height_80: 'CgkIqYKxqpIbEAIQFA',
  height_100: 'CgkIqYKxqpIbEAIQBw',
  lap_3: 'CgkIqYKxqpIbEAIQDw',
};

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
