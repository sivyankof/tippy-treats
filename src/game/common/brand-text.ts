import { DICTIONARIES, keysOf, t } from '../../i18n';
import { gamesBrand } from '../../services';

/**
 * A text that names the platform's game services or its cloud (Game Center and iCloud) has a Play
 * Games variant with `play` after its first part: `cloud.found.text` → `cloud.play.found.text`.
 * The dictionary is the one list: a key with such a variant is branded.
 */
export function playKey(key: string): string {
  const split = key.indexOf('.');
  return `${key.slice(0, split)}.play${key.slice(split)}`;
}

/** Keys of the dictionary that have a Play Games variant; built on the first use where Play Games run. */
let playKeys: ReadonlySet<string> | null = null;

/** `t` that names this platform's services: the Play Games variant of a key where they run and it has one. */
export function brandText(key: string, params?: Record<string, string | number>): string {
  if (gamesBrand !== 'play_games') return t(key, params);
  playKeys ??= new Set(keysOf(DICTIONARIES.en));
  const play = playKey(key);
  return t(playKeys.has(play) ? play : key, params);
}
