import { describe, expect, it } from 'vitest';
import { createDefaultSave } from '../core/save/defaults';
import type { Save } from '../core/save/schema';
import { MemoryStorage } from '../services/storage/memory';
import { SaveStore } from './save-store';

function build(heard: Save[]): SaveStore {
  return new SaveStore(
    {
      storage: new MemoryStorage(),
      realNow: () => 1,
      now: () => 1,
      makeInstallId: () => 'store-test',
      scheduler: { set: () => 0, clear: () => undefined },
    },
    (save) => heard.push(save),
  );
}

describe('SaveStore lend', () => {
  it('tells the listener nothing of a lent save and the real save when it is given back', () => {
    const heard: Save[] = [];
    const store = build(heard);
    const real = store.save;
    const fixture = createDefaultSave(2, 'fixture');
    store.lend(fixture);
    store.replace({ ...fixture, lastSeenAt: 5 });
    expect(heard).toEqual([]);
    store.giveBack();
    expect(heard).toEqual([real]);
  });

  it('keeps telling about ordinary changes', () => {
    const heard: Save[] = [];
    const store = build(heard);
    const next = { ...store.save, lastSeenAt: 9 };
    store.replace(next);
    expect(heard).toEqual([next]);
  });
});
