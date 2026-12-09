import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CREATURE_IDS } from '../../src/data/creatures/creatures';
import { ZONES } from '../../src/data/zones/zones';

/**
 * The store texts of docs/store-listing.md fit the store rules. The store forms cut a long field
 * silently or refuse it under a timer, so the limits are kept by this test, not by memory.
 *
 * A field is a heading `### <store> <locale> · <field> (<limit>)` and the text up to the next
 * heading or `---`. Store `ios` or `play`. The names of the fields the checks look for are part of
 * the contract: renaming one fails the perimeter check instead of switching a check off quietly.
 *
 * - length in Unicode characters (`[...s].length`), the way the stores count;
 * - App Store keywords: no space after a comma, no word twice, no word of the name and subtitle
 *   of the same variant (Apple indexes those already), each word longer than two letters;
 *   the spare line must fit 100 bytes (App Store Connect help counts the field in bytes);
 * - no "free" and no prices in a name or subtitle, no store-ranking claims, no emoji in a name;
 * - the numbers a text promises (creatures, zones) come from the game data.
 */
const FILE = join(__dirname, '..', '..', 'docs', 'store-listing.md');

interface Field {
  store: string;
  locale: string;
  field: string;
  limit: number;
  text: string;
}

const HEADING = /^### (ios|play) ([a-z]{2}(?:-(?:[A-Z]{2}|\d{3}))?) · (.+) \((\d+)\)$/;

function parseListing(md: string): Field[] {
  const fields: Field[] = [];
  let open: { head: Omit<Field, 'text'>; lines: string[] } | null = null;
  const close = (): void => {
    if (open) fields.push({ ...open.head, text: open.lines.join('\n').trim() });
    open = null;
  };
  for (const line of md.split(/\r?\n/)) {
    if (line.startsWith('#') || line.trim() === '---') {
      close();
      const m = HEADING.exec(line);
      if (m) {
        open = {
          head: { store: m[1] ?? '', locale: m[2] ?? '', field: m[3] ?? '', limit: Number(m[4]) },
          lines: [],
        };
      }
      continue;
    }
    open?.lines.push(line);
  }
  close();
  return fields;
}

const size = (s: string): number => [...s].length;
const bytes = (s: string): number => Buffer.byteLength(s, 'utf8');
const wordsOf = (s: string): string[] =>
  s
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

function keywordProblems(keywords: string, occupied: readonly string[]): string[] {
  const problems: string[] = [];
  if (/,\s/u.test(keywords)) problems.push('space after a comma');
  if (/\s,/u.test(keywords)) problems.push('space before a comma');
  if (keywords.split(',').some((part) => part.trim() === '')) problems.push('empty keyword');
  const seen = new Set<string>();
  const busy = new Set(occupied);
  for (const word of wordsOf(keywords)) {
    if (seen.has(word)) problems.push(`word twice: ${word}`);
    seen.add(word);
    if (busy.has(word)) problems.push(`word of the name or subtitle: ${word}`);
    if (size(word) <= 2) problems.push(`word of two letters or less: ${word}`);
    if (GENERIC.has(word)) problems.push(`generic word Apple says not to use: ${word}`);
  }
  return problems;
}

/** Words Apple asks not to put in the keywords (developer.apple.com/app-store/search/). */
const GENERIC = new Set(['app', 'apps', 'game', 'games', 'игра', 'игры', 'приложение']);

const FREE = /(?<!\p{L})(free|бесплатн|gratis|grátis|gratuit|kostenlos|umsonst)/iu;
const PRICE = /[$€₽]|\d+[.,]\d\d/u;
const RANKING = /#1|(?<!\p{L})((best|top|editor)(?!\p{L})|лучш|номер один)/iu;
const EMOJI = /\p{Extended_Pictographic}/u;

describe('parseListing', () => {
  const md = [
    '## App Store',
    '### ios en-US · название A (30)',
    'Tippy Treats: Stack Tower',
    '',
    '### play ru · полное описание (4000)',
    'Первая строка.',
    'Вторая.',
    '---',
    'вне поля',
    '### не поле',
  ].join('\n');

  it('reads store, locale, field, limit and the body up to --- or a heading', () => {
    expect(parseListing(md)).toEqual([
      {
        store: 'ios',
        locale: 'en-US',
        field: 'название A',
        limit: 30,
        text: 'Tippy Treats: Stack Tower',
      },
      {
        store: 'play',
        locale: 'ru',
        field: 'полное описание',
        limit: 4000,
        text: 'Первая строка.\nВторая.',
      },
    ]);
  });

  it('finds the keyword problems', () => {
    expect(keywordProblems('cake, tower', [])).toContain('space after a comma');
    expect(keywordProblems('cake,cake', [])).toContain('word twice: cake');
    expect(keywordProblems('cake,tower', ['tower'])).toContain(
      'word of the name or subtitle: tower',
    );
    expect(keywordProblems('cake,go', [])).toContain('word of two letters or less: go');
    expect(keywordProblems('cake,игра', [])).toContain('generic word Apple says not to use: игра');
    expect(keywordProblems('cake,sweet stack', ['tower'])).toEqual([]);
  });
});

const listing = parseListing(readFileSync(FILE, 'utf8'));
const get = (store: string, locale: string, field: string): Field | undefined =>
  listing.find((f) => f.store === store && f.locale === locale && f.field === field);
const iosLocales = [...new Set(listing.filter((f) => f.store === 'ios').map((f) => f.locale))];
const playLocales = [...new Set(listing.filter((f) => f.store === 'play').map((f) => f.locale))];
const VARIANTS = ['A', 'B', 'C'] as const;
/** Google Play: the game languages, then the page translations (the game itself is en and ru). */
const PLAY_LOCALES = ['en-US', 'ru-RU', 'es-419', 'es-ES', 'pt-BR', 'de-DE', 'fr-FR'] as const;
const PLAY_TRANSLATED: readonly string[] = PLAY_LOCALES.slice(2);

describe('the perimeter of docs/store-listing.md', () => {
  it('has the App Store languages of the page and the Google Play languages', () => {
    for (const locale of ['en-US', 'ru']) expect(iosLocales).toContain(locale);
    expect(playLocales.sort()).toEqual([...PLAY_LOCALES].sort());
  });

  it.each(['en-US', 'ru'])(
    'ios %s: three variants of name, subtitle and keywords, and the promo text',
    (locale) => {
      for (const v of VARIANTS) {
        for (const [name, limit] of [
          [`название ${v}`, 30],
          [`подзаголовок ${v}`, 30],
          [`ключевые слова ${v}`, 100],
        ] as const) {
          expect(get('ios', locale, name)?.limit, name).toBe(limit);
        }
      }
      expect(get('ios', locale, 'рекламный текст')?.limit).toBe(170);
    },
  );

  it.each(PLAY_LOCALES)('play %s: name, short and full description', (locale) => {
    expect(get('play', locale, 'название')?.limit).toBe(30);
    expect(get('play', locale, 'краткое описание')?.limit).toBe(80);
    expect(get('play', locale, 'полное описание')?.limit).toBe(4000);
  });
});

describe('every field', () => {
  it.each(listing.map((f) => [`${f.store} ${f.locale} · ${f.field}`, f] as const))(
    '%s fits its limit and is not empty',
    (_title, f) => {
      expect(size(f.text)).toBeGreaterThan(0);
      expect(size(f.text)).toBeLessThanOrEqual(f.limit);
    },
  );
});

describe('names and subtitles', () => {
  const short = listing.filter((f) => /^(название|подзаголовок|краткое описание)/.test(f.field));
  it.each(short.map((f) => [`${f.store} ${f.locale} · ${f.field}`, f] as const))(
    '%s: no "free", no price, no ranking claim, no emoji',
    (_title, f) => {
      expect(f.text).not.toMatch(FREE);
      expect(f.text).not.toMatch(PRICE);
      expect(f.text).not.toMatch(RANKING);
      expect(f.text).not.toMatch(EMOJI);
    },
  );

  it('every name keeps the brand at the start', () => {
    for (const f of listing.filter((x) => x.field.startsWith('название'))) {
      expect(f.text.startsWith('Tippy Treats'), `${f.locale} ${f.field}`).toBe(true);
    }
  });
});

describe('App Store keywords', () => {
  const cases = iosLocales.flatMap((locale) =>
    VARIANTS.filter((v) => get('ios', locale, `ключевые слова ${v}`)).map(
      (v) => [locale, v] as const,
    ),
  );

  it.each(cases)(
    'ios %s, variant %s: no spaces after commas, repeats or words of the name',
    (locale, v) => {
      const occupied = [
        ...wordsOf(get('ios', locale, `название ${v}`)?.text ?? ''),
        ...wordsOf(get('ios', locale, `подзаголовок ${v}`)?.text ?? ''),
      ];
      expect(
        keywordProblems(get('ios', locale, `ключевые слова ${v}`)?.text ?? '', occupied),
      ).toEqual([]);
    },
  );

  it.each(iosLocales.filter((l) => get('ios', l, 'ключевые слова A, запасная')))(
    'ios %s: the spare line of variant A fits 100 bytes and keeps the rules',
    (locale) => {
      const spare = get('ios', locale, 'ключевые слова A, запасная')?.text ?? '';
      expect(bytes(spare)).toBeLessThanOrEqual(100);
      const occupied = [
        ...wordsOf(get('ios', locale, 'название A')?.text ?? ''),
        ...wordsOf(get('ios', locale, 'подзаголовок A')?.text ?? ''),
      ];
      expect(keywordProblems(spare, occupied)).toEqual([]);
    },
  );
});

describe('the numbers the texts promise come from the game', () => {
  const facts: ReadonlyArray<readonly [string, number, RegExp]> = [
    [
      'creatures',
      CREATURE_IDS.length,
      /(\d+)\s+(?:[\p{L}-]+\s+){0,2}(?:creature|существ|criatura|kreatur|créature)/giu,
    ],
    ['zones', ZONES.length, /(\d+)\s+(?:zone|зон|zona)/giu],
  ];
  it.each(listing.map((f) => [`${f.store} ${f.locale} · ${f.field}`, f] as const))(
    '%s',
    (_t, f) => {
      for (const [what, value, re] of facts) {
        for (const m of f.text.matchAll(re))
          expect({ what, n: Number(m[1]) }).toEqual({ what, n: value });
      }
    },
  );
});

describe('Google Play translations', () => {
  it.each(PLAY_TRANSLATED)(
    'play %s: the full description opens with the line on the game languages',
    (locale) => {
      const first = get('play', locale, 'полное описание')?.text.split('\n')[0] ?? '';
      expect(first).toMatch(/inglés|inglês|Englisch|anglais/u);
      expect(first).toMatch(/ruso|russo|Russisch|russe/u);
    },
  );

  it.each(PLAY_TRANSLATED)('play %s: the creatures keep their English names', (locale) => {
    const text = get('play', locale, 'полное описание')?.text ?? '';
    for (const name of ['Honey', 'Jelly', 'Caramel', 'Frosty', 'Brownie'])
      expect(text).toContain(name);
  });
});
