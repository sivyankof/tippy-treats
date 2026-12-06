import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

/**
 * site/go.js (docs/11-release-store.md, section 9, "Поисковые страницы"): the root takes a
 * visitor on to a language (?lang=, then the remembered choice, then the browser language, then
 * English), and a click on a language link anywhere is remembered.
 */
const SOURCE = readFileSync(join(__dirname, '..', '..', 'site', 'go.js'), 'utf8');
const KEY = 'tippy-treats-lang';

interface Visit {
  search?: string;
  browser?: string;
  stored?: string | null;
  /** Storage throws on every call, as in a locked-down private window. */
  storageOff?: boolean;
  /** The script tag of the root page (`data-root`); other pages load go.js without it. */
  root?: boolean;
}

interface FakeLink {
  closest: (selector: string) => FakeLink | null;
  getAttribute: (name: string) => string | null;
}

function visit(o: Visit) {
  const store = new Map<string, string>();
  if (o.stored != null) store.set(KEY, o.stored);
  const off = (): never => {
    throw new Error('SecurityError');
  };
  const replaced: string[] = [];
  let onClick: ((event: { target: FakeLink | null }) => void) | null = null;
  const root = o.root ?? true;
  const win = {
    URLSearchParams,
    location: { search: o.search ?? '', hash: '', replace: (to: string) => replaced.push(to) },
    navigator: { language: o.browser ?? 'en-US' },
    localStorage: {
      getItem: (k: string) => (o.storageOff ? off() : (store.get(k) ?? null)),
      setItem: (k: string, v: string) => (o.storageOff ? off() : store.set(k, v)),
    },
    document: {
      currentScript: { hasAttribute: (name: string) => root && name === 'data-root' },
      addEventListener: (type: string, fn: typeof onClick) => {
        if (type === 'click') onClick = fn;
      },
    },
  };
  runInNewContext(SOURCE, { globalThis: win });
  const click = (pick: string | null): void => {
    const link: FakeLink = {
      closest: (selector) => (selector === '[data-pick]' && pick !== null ? link : null),
      getAttribute: (name) => (name === 'data-pick' ? pick : null),
    };
    onClick?.({ target: link });
  };
  return { replaced, store, click };
}

describe('site/go.js: the language of the root', () => {
  it('a Russian browser goes to ru/, any other to en/', () => {
    expect(visit({ browser: 'ru-RU' }).replaced).toEqual(['ru/']);
    expect(visit({ browser: 'RU' }).replaced).toEqual(['ru/']);
    expect(visit({ browser: 'en-GB' }).replaced).toEqual(['en/']);
    expect(visit({ browser: 'de-DE' }).replaced).toEqual(['en/']);
    expect(visit({ browser: '' }).replaced).toEqual(['en/']);
  });

  it('the remembered choice wins over the browser language', () => {
    expect(visit({ browser: 'en-US', stored: 'ru' }).replaced).toEqual(['ru/']);
    expect(visit({ browser: 'ru-RU', stored: 'en' }).replaced).toEqual(['en/']);
  });

  it('a remembered value that is not a site language is ignored', () => {
    expect(visit({ browser: 'ru-RU', stored: 'de' }).replaced).toEqual(['ru/']);
  });

  it('old links with ?lang= go to that language, over a remembered choice', () => {
    expect(visit({ search: '?lang=ru', browser: 'en-US' }).replaced).toEqual(['ru/']);
    expect(visit({ search: '?lang=en', browser: 'ru-RU', stored: 'ru' }).replaced).toEqual(['en/']);
    expect(visit({ search: '?lang=de', browser: 'ru-RU' }).replaced).toEqual(['ru/']);
  });

  it('?choose keeps the language choice on screen', () => {
    expect(visit({ search: '?choose', browser: 'ru-RU', stored: 'ru' }).replaced).toEqual([]);
  });

  it('storage that throws falls back to the browser language', () => {
    const v = visit({ browser: 'ru-RU', storageOff: true });
    expect(v.replaced).toEqual(['ru/']);
    expect(() => {
      v.click('en');
    }).not.toThrow();
  });

  it('pages other than the root never move the visitor', () => {
    expect(visit({ root: false, browser: 'ru-RU', stored: 'ru' }).replaced).toEqual([]);
  });
});

describe('site/go.js: the manual choice', () => {
  it('a click on a language link is remembered, other clicks are not', () => {
    const v = visit({ root: false });
    v.click(null);
    expect(v.store.get(KEY)).toBeUndefined();
    v.click('ru');
    expect(v.store.get(KEY)).toBe('ru');
    v.click('xx');
    expect(v.store.get(KEY)).toBe('ru');
    v.click('en');
    expect(v.store.get(KEY)).toBe('en');
  });
});
