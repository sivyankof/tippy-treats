import en from './en.json';
import ru from './ru.json';
import { langOfChoice, langOfLocales } from '../util/boot/boot-screen';

export type Lang = 'en' | 'ru';

type Dictionary = { [key: string]: string | Dictionary };

export const DICTIONARIES: Record<Lang, Dictionary> = { en, ru };

let current: Lang = 'en';

/** Russian when the system (first) locale is Russian, English otherwise (the boot screen picks the same way). */
export function detectLang(locales: readonly string[]): Lang {
  return langOfLocales(locales);
}

/** The language a saved choice stands for: `auto` follows the system locales. */
export function resolveLang(choice: Lang | 'auto', locales: readonly string[]): Lang {
  return langOfChoice(choice, locales);
}

export function setLang(lang: Lang): void {
  current = lang;
}

export function getLang(): Lang {
  return current;
}

/** Every language of the game. */
export const LANGS: readonly Lang[] = ['ru', 'en'];

/** Runs `fn` once per language with that language set, then puts the current one back. */
export function forBothLangs(fn: (lang: Lang) => void): void {
  const lang = current;
  try {
    for (const l of LANGS) {
      current = l;
      fn(l);
    }
  } finally {
    current = lang;
  }
}

function lookup(dictionary: Dictionary, key: string): string | undefined {
  let node: string | Dictionary | undefined = dictionary;
  for (const part of key.split('.')) {
    if (node === undefined || typeof node === 'string') return undefined;
    node = node[part];
  }
  return typeof node === 'string' ? node : undefined;
}

/** Translated string for a dotted key; `{name}` placeholders are filled from params. */
export function t(key: string, params: Record<string, string | number> = {}): string {
  const template = lookup(DICTIONARIES[current], key) ?? lookup(DICTIONARIES.en, key) ?? key;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

const pluralRules = new Map<Lang, Intl.PluralRules>();

/** The forms of a plural entry (`one=text|other=text`) by category; a form without a category is left out. */
export function pluralForms(entry: string): Map<string, string> {
  const forms = new Map<string, string>();
  for (const form of entry.split('|')) {
    const split = form.indexOf('=');
    if (split > 0) forms.set(form.slice(0, split), form.slice(split + 1));
  }
  return forms;
}

/**
 * Translated string whose form depends on the number `n` (also filled in as `{n}`).
 * The entry lists the forms as `category=text` separated by `|` (`one`, `few`, `many`, `other`
 * from `Intl.PluralRules`): ru `one={n} слой|few=...|other=...`. A missing category falls back
 * to `other`, then to the last form.
 */
export function tn(key: string, n: number, params: Record<string, string | number> = {}): string {
  const entry = t(key, { ...params, n });
  let rules = pluralRules.get(current);
  if (!rules) {
    rules = new Intl.PluralRules(current);
    pluralRules.set(current, rules);
  }
  const forms = pluralForms(entry);
  return forms.get(rules.select(n)) ?? forms.get('other') ?? [...forms.values()].at(-1) ?? entry;
}

const GROUP_SIZE_PATTERN = /\B(?=(\d{3})+(?!\d))/g;
const separators = new Map<Lang, string>();

/** Thousands separator of the language, taken from Intl (a thin space for ru, a comma for en). */
function groupSeparator(lang: Lang): string {
  let separator = separators.get(lang);
  if (separator === undefined) {
    const parts = new Intl.NumberFormat(lang).formatToParts(1_000_000);
    separator = parts.find((part) => part.type === 'group')?.value ?? ',';
    separators.set(lang, separator);
  }
  return separator;
}

/**
 * Integer with thousands separators for the current language: `1 250` or `1,250`.
 * Grouping is always applied, even to four digits (Intl skips it for ru).
 */
export function formatNumber(value: number): string {
  return String(Math.round(value)).replace(GROUP_SIZE_PATTERN, groupSeparator(current));
}

const decimalFormats = new Map<Lang, Intl.NumberFormat>();

/** A number with up to two decimals in the style of the language: `2,5` or `2.5`. */
export function formatDecimal(value: number): string {
  let format = decimalFormats.get(current);
  if (!format) {
    format = new Intl.NumberFormat(current, { maximumFractionDigits: 2 });
    decimalFormats.set(current, format);
  }
  return Number.isInteger(value) ? formatNumber(value) : format.format(value);
}

/** Every dotted key of a dictionary, sorted. */
export function keysOf(dictionary: Dictionary, prefix = ''): string[] {
  return Object.entries(dictionary)
    .flatMap(([name, value]) =>
      typeof value === 'string' ? [prefix + name] : keysOf(value, `${prefix}${name}.`),
    )
    .sort();
}
