import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const repo = resolve(import.meta.dirname, '../..');
const read = (path: string): string => readFileSync(resolve(repo, path), 'utf8');

describe('resources kept from the shrinker of the Android release build', () => {
  it('include the notification icon that capacitor.config.json names', () => {
    const config = JSON.parse(read('capacitor.config.json')) as {
      plugins: { LocalNotifications: { smallIcon: string } };
    };
    const kept = /tools:keep="([^"]*)"/.exec(read('android/app/src/main/res/raw/keep.xml'))?.[1];
    expect(kept?.split(',')).toContain(`@drawable/${config.plugins.LocalNotifications.smallIcon}`);
  });
});
