import { ACHIEVEMENTS } from '../../data/games/achievements';
import { BOARD_IDS } from '../../data/games/boards';
import {
  GOOGLE_ACHIEVEMENT_IDS,
  GOOGLE_BOARD_IDS,
  GOOGLE_BOARDS_REQUIRED,
} from '../../data/games/google-ids';
import type { BoardId, GamesIds } from './types';

/** Game Center: our ids are the ids set up in App Store Connect. */
export const GAME_CENTER_IDS: GamesIds = {
  board: (board) => (BOARD_IDS.includes(board) ? board : null),
  achievement: (id) => (ACHIEVEMENTS.some((a) => a.id === id) ? id : null),
};

/**
 * Google Play Games ids from `src/data/games/google-ids.ts`; null until every achievement and
 * the required boards have one (then Play Games stays off).
 */
export function googleGamesIds(
  boards: Readonly<Partial<Record<BoardId, string>>> = GOOGLE_BOARD_IDS,
  achievements: Readonly<Record<string, string>> = GOOGLE_ACHIEVEMENT_IDS,
): GamesIds | null {
  const complete =
    GOOGLE_BOARDS_REQUIRED.every((board) => Boolean(boards[board])) &&
    ACHIEVEMENTS.every((a) => Boolean(achievements[a.id]));
  if (!complete) return null;
  return {
    board: (board) => boards[board] || null,
    achievement: (id) => achievements[id] || null,
  };
}
