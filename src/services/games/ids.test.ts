import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS } from '../../data/games/achievements';
import {
  GOOGLE_ACHIEVEMENT_IDS,
  GOOGLE_ACHIEVEMENT_STEPS,
  GOOGLE_BOARD_IDS,
  GOOGLE_GAMES_LIMITS as LIMITS,
} from '../../data/games/google-ids';
import { GAME_CENTER_IDS, googleGamesIds } from './ids';

const allGoogle = Object.fromEntries(ACHIEVEMENTS.map((a, i) => [a.id, `G${i}`]));

describe('game services ids', () => {
  it('Game Center takes our ids as they are and knows no others', () => {
    expect(GAME_CENTER_IDS.board('daily_height')).toBe('daily_height');
    expect(GAME_CENTER_IDS.achievement('lap_3')).toBe('lap_3');
    expect(GAME_CENTER_IDS.achievement('nope')).toBeNull();
  });

  it('Play Games stays off until every achievement and the height board have an id', () => {
    expect(googleGamesIds({}, allGoogle)).toBeNull();
    const missing = { ...allGoogle };
    delete missing['lap_3'];
    expect(googleGamesIds({ classic_height: 'B' }, missing)).toBeNull();
    const ids = googleGamesIds({ classic_height: 'B' }, allGoogle);
    expect(ids?.board('classic_height')).toBe('B');
    expect(ids?.board('daily_height')).toBeNull();
    expect(ids?.achievement('lap_3')).toBe(allGoogle['lap_3']);
  });

  it('the Google table is empty or gives each of our ids exactly one Google id', () => {
    const ours = Object.keys(GOOGLE_ACHIEVEMENT_IDS);
    if (ours.length === 0 && Object.keys(GOOGLE_BOARD_IDS).length === 0) return;
    expect(ours.sort()).toEqual(ACHIEVEMENTS.map((a) => a.id).sort());
    const theirs = [...Object.values(GOOGLE_ACHIEVEMENT_IDS), ...Object.values(GOOGLE_BOARD_IDS)];
    expect(new Set(theirs).size).toBe(theirs.length);
    expect(GOOGLE_BOARD_IDS.daily_height).toBeUndefined();
    expect(googleGamesIds()).not.toBeNull();
  });

  it('the achievements fit the limits of Google Play Games', () => {
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(LIMITS.achievementsMin);
    const total = ACHIEVEMENTS.reduce((sum, a) => sum + a.points, 0);
    expect(total).toBeLessThanOrEqual(LIMITS.pointsMax);
    for (const a of ACHIEVEMENTS) {
      expect(a.points % LIMITS.pointStep, a.id).toBe(0);
      expect(a.points).toBeGreaterThanOrEqual(LIMITS.pointMin);
      expect(a.points).toBeLessThanOrEqual(LIMITS.pointCap);
      expect(a.tiered, a.id).toBe(!/^(height|lap)_/.test(a.id));
    }
    expect(GOOGLE_ACHIEVEMENT_STEPS).toBeLessThanOrEqual(LIMITS.stepsMax);
  });
});
