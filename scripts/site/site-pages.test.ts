import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, posix } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SITE } from '../../src/data/app/site';
import { CREATURE_IDS } from '../../src/data/creatures/creatures';
import en from '../../src/i18n/en.json';
import ru from '../../src/i18n/ru.json';
import { LANGS } from '../../src/i18n';
import { buildSite, creatureSlug } from './gen-site';
import { SITE_LANGS, type SiteImages } from './site-content';

/**
 * The search pages of the site (docs/11-release-store.md, section 9, "Поисковые страницы"):
 * site/ is what gen-site.ts builds, every page carries what a search engine needs, every local
 * link leads to a file, and nothing is loaded from another host.
 */
const ROOT = join(__dirname, '..', '..');
const SITE_DIR = join(ROOT, 'site');
const files = buildSite();
const pages = Object.entries(files).filter(([name]) => name.endsWith('.html'));
const langPages = pages.filter(([name]) => name !== 'index.html');
const images = JSON.parse(
  readFileSync(join(ROOT, 'scripts', 'site', 'site-images.json'), 'utf8'),
) as SiteImages;

/** The public address of a file of site/ (`en/index.html` → `<base>en/`). */
const addressOf = (name: string): string =>
  SITE.base + (name.endsWith('index.html') ? name.slice(0, -'index.html'.length) : name);

const attr = (html: string, re: RegExp): string[] => [...html.matchAll(re)].map((m) => m[1] ?? '');
const head = (html: string, re: RegExp): string | undefined => re.exec(html)?.[1];

describe('site/ is the build of gen-site.ts', () => {
  it.each(Object.keys(files))('%s matches (run npx tsx scripts/site/gen-site.ts)', (name) => {
    const path = join(SITE_DIR, name);
    expect(existsSync(path)).toBe(true);
    expect(readFileSync(path, 'utf8')).toBe(files[name]);
  });

  it('has a page for every creature in every language, named by the English name', () => {
    for (const lang of SITE_LANGS) {
      for (const id of CREATURE_IDS) {
        expect(files[`${lang}/creatures/${creatureSlug(id)}.html`]).toBeDefined();
      }
    }
    expect(langPages).toHaveLength(SITE_LANGS.length * (CREATURE_IDS.length + 5));
  });

  it('names the creatures as the game does', () => {
    const game = { en, ru } as unknown as Record<
      string,
      { creature: Record<string, { name: string }> }
    >;
    for (const lang of SITE_LANGS) {
      for (const id of CREATURE_IDS) {
        const html = files[`${lang}/creatures/${creatureSlug(id)}.html`] ?? '';
        expect(head(html, /<h1>([^<]*)<\/h1>/)).toBe(game[lang]?.creature[id]?.name);
      }
    }
  });

  it('speaks the languages of the game', () => {
    expect([...SITE_LANGS].sort()).toEqual([...LANGS].sort());
  });

  it('keeps the old addresses the stores and the game link to', () => {
    for (const page of [...Object.values(SITE.pages), 'index.html', '404.html']) {
      expect(existsSync(join(SITE_DIR, page)), page).toBe(true);
    }
  });
});

describe('every page of a language', () => {
  it.each(langPages.map(([name, html]) => [name, html] as const))('%s', (name, html) => {
    const lang = name.split('/')[0] ?? '';
    expect(head(html, /<html lang="([a-z]+)">/)).toBe(lang);
    const title = head(html, /<title>([^<]*)<\/title>/) ?? '';
    const desc = head(html, /<meta name="description" content="([^"]*)"/) ?? '';
    expect([...title].length).toBeGreaterThan(20);
    expect([...title].length).toBeLessThanOrEqual(65);
    expect([...desc].length).toBeGreaterThanOrEqual(70);
    expect([...desc].length).toBeLessThanOrEqual(160);
    expect(head(html, /<link rel="canonical" href="([^"]*)"/)).toBe(addressOf(name));
    expect(head(html, /<meta property="og:url" content="([^"]*)"/)).toBe(addressOf(name));
    expect(html).toContain('<meta property="og:image" content="');
    expect(html).toContain('<meta name="apple-itunes-app" content="app-id=');
    expect((html.match(/<h1>/g) ?? []).length).toBe(1);
  });

  it('link each other with hreflang both ways, and x-default', () => {
    const byAddress = new Map(pages.map(([name, html]) => [addressOf(name), html]));
    for (const [name, html] of pages) {
      const alternates = [
        ...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g),
      ];
      const langs = alternates.map((m) => m[1]);
      expect(langs, name).toEqual([...SITE_LANGS, 'x-default']);
      for (const [, hreflang, href] of alternates) {
        const target = byAddress.get(href ?? '');
        expect(target, `${name} → ${String(href)}`).toBeDefined();
        if (hreflang !== 'x-default') expect(target).toContain(`href="${addressOf(name)}"`);
      }
    }
  });

  it('carry valid schema.org data', () => {
    for (const [name, html] of pages) {
      for (const block of attr(html, /<script type="application\/ld\+json">(.*?)<\/script>/g)) {
        const data = JSON.parse(block.replace(/<\\\//g, '</')) as { '@context'?: string };
        expect(data['@context'], name).toBe('https://schema.org');
      }
    }
  });
});

describe('links and pictures', () => {
  const ALLOWED_HOSTS = ['apps.apple.com', 'play.google.com', new URL(SITE.base).host];

  it('every local link and picture leads to a file of site/', () => {
    for (const [name, html] of pages) {
      const refs = [
        ...attr(html, /(?:href|src|poster|data-src)="([^"]+)"/g),
        ...attr(html, /url\(([^)'"]+)\)/g),
      ];
      for (const ref of refs) {
        if (/^(https?:|mailto:)/.test(ref)) continue;
        const path = posix.normalize(posix.join(posix.dirname(name), ref.split(/[?#]/)[0] ?? ''));
        const file = join(SITE_DIR, path);
        const target =
          existsSync(file) && statSync(file).isDirectory() ? join(file, 'index.html') : file;
        expect(
          existsSync(target) || files[posix.join(path, 'index.html')] !== undefined,
          `${name}: ${ref}`,
        ).toBe(true);
      }
    }
  });

  it('nothing is loaded from another host, and links leave only to the stores', () => {
    for (const [name, html] of pages) {
      for (const src of attr(html, /src="([^"]+)"/g))
        expect(src, name).not.toMatch(/^(https?:)?\/\//);
      for (const css of attr(html, /<link rel="stylesheet" href="([^"]+)"/g)) {
        expect(css, name).not.toMatch(/^(https?:)?\/\//);
      }
      for (const href of attr(html, /href="(https?:[^"]+)"/g)) {
        expect(ALLOWED_HOSTS, `${name}: ${href}`).toContain(
          new URL(href.replace(/&amp;/g, '&')).host,
        );
      }
    }
  });

  it('every picture of a page has its size and the file exists', () => {
    for (const [name, html] of pages) {
      for (const tag of attr(html, /(<img [^>]+>)/g)) {
        expect(tag, name).toMatch(/ width="\d+" height="\d+"/);
        expect(tag, name).toMatch(/ alt="/);
      }
    }
    for (const path of Object.keys(images))
      expect(existsSync(join(SITE_DIR, path)), path).toBe(true);
  });
});

describe('the sitemap', () => {
  const xml = files['sitemap.xml'] ?? '';
  const locs = attr(xml, /<loc>([^<]+)<\/loc>/g);

  it('lists every page once, the root first', () => {
    expect(locs[0]).toBe(SITE.base);
    expect([...locs].sort()).toEqual(pages.map(([name]) => addressOf(name)).sort());
    expect(new Set(locs).size).toBe(locs.length);
  });

  it('lives where robots.txt of the host root names it', () => {
    const robots = readFileSync(join(ROOT, 'site-root', 'robots.txt'), 'utf8');
    expect(robots).toContain(`Sitemap: ${SITE.base}sitemap.xml`);
  });
});
