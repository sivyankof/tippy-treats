import { describe, expect, it } from 'vitest';
import { STORE_DEVICES, STORE_SETS, findStoreShot } from '../../src/data/debug/store-shots';

/** The sets of `npm run store:shots`: the director finds a shot by id, the files land by name. */
describe('store shot sets', () => {
  const all = Object.values(STORE_SETS).flatMap((set) => set.shots);

  it('every id is unique across the sets and finds its own shot', () => {
    expect(new Set(all.map((s) => s.id)).size).toBe(all.length);
    for (const shot of all) expect(findStoreShot(shot.id)).toBe(shot);
  });

  it('no two platforms share a folder: a run of one set never mixes its files into another', () => {
    const folders = Object.values(STORE_DEVICES).map((d) => d.folder);
    expect(new Set(folders).size).toBe(folders.length);
  });

  it.each(Object.entries(STORE_SETS))('set %s: unique non-empty files and captions', (_id, set) => {
    const files = set.shots.map((s) => s.file);
    expect(new Set(files).size).toBe(files.length);
    for (const shot of set.shots) {
      expect(shot.file).not.toBe('');
      expect(shot.caption.en).not.toBe('');
      expect(shot.caption.ru).not.toBe('');
    }
  });
});
