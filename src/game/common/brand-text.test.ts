import { describe, expect, it, vi } from 'vitest';
import { DICTIONARIES, LANGS, forBothLangs, keysOf, t } from '../../i18n';

vi.mock('../../services', () => ({ gamesBrand: 'play_games' }));

const { brandText, playKey } = await import('./brand-text');

/** The Play Games variants of the dictionary and the keys they stand for. */
const VARIANTS = keysOf(DICTIONARIES.en)
  .filter((key) => key.split('.')[1] === 'play')
  .map((play) => ({ play, base: play.replace('.play.', '.') }));

describe('brandText', () => {
  it('puts play after the first part of the key', () => {
    expect(playKey('cloud.found.text')).toBe('cloud.play.found.text');
    expect(playKey('games.signIn')).toBe('games.play.signIn');
  });

  it('has the cloud, reset and sign-in texts as Play Games variants', () => {
    expect(VARIANTS.map((v) => v.base)).toEqual(
      expect.arrayContaining([
        'games.signIn',
        'cloud.found.text',
        'cloud.startOverSure.text',
        'cloud.choice.text',
        'cloud.choice.cloud',
        'cloud.status.saved',
        'cloud.status.waiting',
        'cloud.status.off',
        'cloud.status.error',
        'settings.resetAsk.text',
        'settings.resetAsk.textCloud',
      ]),
    );
  });

  it('has every variant and the key it stands for in every language', () => {
    for (const lang of LANGS) {
      const keys = new Set(keysOf(DICTIONARIES[lang]));
      for (const { play, base } of VARIANTS) {
        expect(keys.has(play), `${lang} ${play}`).toBe(true);
        expect(keys.has(base), `${lang} ${base}`).toBe(true);
      }
    }
  });

  it('names Play Games where they run, and leaves other keys alone', () => {
    expect(brandText('cloud.choice.cloud')).toBe('Play Games');
    expect(brandText('cloud.status.saved', { ago: 'now' })).toBe('Play Games: saved now');
    expect(brandText('cloud.found.title')).toBe('Progress found');
  });

  it('says iCloud nowhere in the Play Games texts', () => {
    forBothLangs(() => {
      for (const { play } of VARIANTS) expect(t(play)).not.toMatch(/iCloud|Apple|Game Center/);
    });
  });
});
