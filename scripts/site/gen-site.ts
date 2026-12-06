/**
 * The search pages of the site (docs/11-release-store.md, section 9, "Поисковые страницы"):
 *
 *   npx tsx scripts/site/gen-site.ts          writes the pages into site/
 *   npx tsx scripts/site/gen-site.ts --check  writes nothing, fails when site/ differs from the build
 *
 * Writes `site/<lang>/…` (home, how to play, creatures with a page per creature, zones, FAQ),
 * `site/index.html` (the language choice, x-default) and `site/sitemap.xml`. The legal pages
 * (privacy, terms, support), `404.html`, `lang.js` and `style.css` are written by hand. Names,
 * characters and powers of the creatures and the zone names come from the game; the rest of the
 * words from `site-content.ts`; picture sizes from `site-images.json` (`site-art.ts`).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE } from '../../src/data/app/site';
import {
  CREATURE_IDS,
  CREATURES,
  type CreatureId,
  type UnlockDef,
} from '../../src/data/creatures/creatures';
import { DAILY } from '../../src/data/progression/daily';
import { LEVEL_REWARDS } from '../../src/data/progression/progression';
import { BALANCE } from '../../src/data/tower/balance';
import { ZONES } from '../../src/data/zones/zones';
import en from '../../src/i18n/en.json';
import ru from '../../src/i18n/ru.json';
import {
  APP_STORE_ID,
  PLAY_LIVE,
  PLAY_PACKAGE,
  SITE_LANGS,
  SITE_SHOTS,
  STORE_NAMES,
  TEXT as SOURCE_TEXT,
  UPDATED,
  type Block,
  type LangText,
  type SiteImages,
  type SiteLang,
} from './site-content';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SITE_DIR = join(ROOT, 'site');
const IMAGES = JSON.parse(
  readFileSync(join(ROOT, 'scripts', 'site', 'site-images.json'), 'utf8'),
) as SiteImages;

const ZONE_LAYERS = BALANCE.zones.length;

/** Numbers the texts name, filled from the game data, so a balance change reaches the pages. */
const DAILY_LEVEL = Number(
  Object.entries(LEVEL_REWARDS).find(([, reward]) => reward.dailyTower)?.[0] ?? NaN,
);
export const FACTS = { zoneLayers: ZONE_LAYERS, attempts: DAILY.attempts, dailyLevel: DAILY_LEVEL };

/** `{name}` placeholders of every string of a text tree filled from `values` (others stay). */
function fillDeep<T>(node: T, values: Record<string, string | number>): T {
  if (typeof node === 'string') return fill(node, values) as T;
  if (Array.isArray(node)) return node.map((x: unknown) => fillDeep(x, values)) as T;
  if (node && typeof node === 'object') {
    return Object.fromEntries(
      Object.entries(node).map(([k, v]) => [k, fillDeep(v as unknown, values)]),
    ) as T;
  }
  return node;
}

interface GameCreature {
  name: string;
  desc: string;
  trait: string;
  bio: { character: string; likes: string; dislikes: string };
}
interface GameStrings {
  creature: Record<CreatureId, GameCreature>;
  zone: Record<string, { name: string } | string>;
  rarity: Record<string, string>;
}
const GAME: Record<SiteLang, GameStrings> = {
  en: en as unknown as GameStrings,
  ru: ru as unknown as GameStrings,
};

const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const fill = (template: string, values: Record<string, string | number>): string =>
  template.replace(/\{(\w+)\}/g, (_m, key: string) => String(values[key] ?? `{${key}}`));

const TEXT: Record<SiteLang, LangText> = fillDeep(SOURCE_TEXT, FACTS);

/** The power's layers: how many layers after the creature the effect lasts (level 1). */
function powerLayers(id: CreatureId): number | string {
  const a = CREATURES[id].ability as { layers?: unknown; springLayers?: unknown };
  const layers = Array.isArray(a.layers) ? (a.layers[0] as number) : a.layers;
  return typeof layers === 'number'
    ? layers
    : typeof a.springLayers === 'number'
      ? a.springLayers
      : '{layers}';
}

/** The plain-words power of a creature with its numbers from the data. */
const powerText = (lang: SiteLang, id: CreatureId): string =>
  fill(TEXT[lang].creaturePowers[id], { layers: powerLayers(id) });

/** The support address placeholder of a text becomes a mail link (filled in at publication). */
const withMail = (escaped: string): string =>
  escaped.split('[SUPPORT_EMAIL]').join('<a href="mailto:[SUPPORT_EMAIL]">[SUPPORT_EMAIL]</a>');

export const creatureSlug = (id: CreatureId): string =>
  GAME.en.creature[id].name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

/** The power's name, as the game writes it before the colon of the description. */
export const abilityName = (lang: SiteLang, id: CreatureId): string => {
  const desc = GAME[lang].creature[id].desc;
  const named = TEXT[lang].abilityNames[id];
  if (named) return named;
  if (!desc.includes(':'))
    throw new Error(`no power name for ${id} (${lang}): add it to abilityNames`);
  return desc.split(':')[0]?.trim() ?? '';
};

const zoneName = (lang: SiteLang, id: string): string => {
  const zone = GAME[lang].zone[id];
  return typeof zone === 'string' ? zone : (zone?.name ?? id);
};

const appStoreUrl = `https://apps.apple.com/app/id${APP_STORE_ID}`;
const playUrl = (lang: SiteLang): string =>
  `https://play.google.com/store/apps/details?id=${PLAY_PACKAGE}&hl=${lang}`;

/** A page of one language: its path under the language folder ('' for home). */
interface PageSpec {
  lang: SiteLang;
  rel: string;
  title: string;
  desc: string;
  body: string;
  ld: object[];
  ogType?: string;
}

function json(data: object): string {
  return `    <script type="application/ld+json">${JSON.stringify(data).replace(/<\//g, '<\\/')}</script>\n`;
}

function img(up: string, path: string, alt: string, cls = '', lazy = true): string {
  const size = IMAGES[path];
  if (!size) throw new Error(`no size for ${path}: run scripts/site/site-art.ts`);
  const [w, h] = size;
  return (
    `<img src="${up}${path}" width="${String(w)}" height="${String(h)}" alt="${esc(alt)}"` +
    `${cls ? ` class="${cls}"` : ''}${lazy ? ' loading="lazy" decoding="async"' : ''} />`
  );
}

function storeButtons(t: LangText, lang: SiteLang): string {
  const play = PLAY_LIVE
    ? `<a class="store-button" href="${esc(playUrl(lang))}" rel="noopener">${esc(t.play.big)}</a>`
    : `<span class="store-button off" aria-disabled="true">${esc(t.play.soon)}</span>`;
  return (
    `<p class="store-buttons"><a class="store-button" href="${appStoreUrl}" rel="noopener" ` +
    `aria-label="${esc(t.appStore.aria)}">${esc(t.appStore.big)}</a>${play}</p>`
  );
}

function blocks(list: readonly Block[], level = 'h2'): string {
  return list
    .map(
      (b) => `<${level}>${esc(b.h)}</${level}>\n` + b.p.map((p) => `<p>${esc(p)}</p>`).join('\n'),
    )
    .join('\n');
}

const url = (lang: SiteLang, rel: string): string => `${SITE.base}${lang}/${rel}`;

function breadcrumbs(items: ReadonlyArray<[string, string]>): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, item], i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item,
    })),
  };
}

function page(spec: PageSpec): string {
  const { lang, rel } = spec;
  const t = TEXT[lang];
  const depth = rel.split('/').length;
  const up = '../'.repeat(depth);
  const canonical = url(lang, rel);
  const alternates =
    SITE_LANGS.map(
      (l) => `    <link rel="alternate" hreflang="${l}" href="${url(l, rel)}" />\n`,
    ).join('') +
    `    <link rel="alternate" hreflang="x-default" href="${rel ? url('en', rel) : SITE.base}" />\n`;
  const switcher = SITE_LANGS.map(
    (l) =>
      `<a href="${up}${l}/${rel}" hreflang="${l}" lang="${l}"` +
      (l === lang ? ' class="active" aria-current="page"' : '') +
      `>${l.toUpperCase()}</a>`,
  ).join('');
  const nav: Array<[string, string]> = [
    ['how-to-play.html', t.nav.howTo],
    ['creatures/', t.nav.creatures],
    ['zones.html', t.nav.zones],
    ['faq.html', t.nav.faq],
  ];
  const navLinks = nav
    .map(
      ([href, label]) =>
        `<a href="${up}${lang}/${href}"${href === rel ? ' aria-current="page"' : ''}>${esc(label)}</a>`,
    )
    .join('');
  const og = `img/og-${lang}.jpg`;
  const [ogW, ogH] = IMAGES[og] ?? [0, 0];
  const other = SITE_LANGS.filter((l) => l !== lang).map((l) => TEXT[l].locale);
  const legal = (page: 'privacy' | 'terms' | 'support', label: string): string =>
    `<a href="${up}${SITE.pages[page]}?lang=${lang}">${esc(label)}</a>`;
  return `<!doctype html>
<html lang="${lang}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${esc(spec.title)}</title>
    <meta name="description" content="${esc(spec.desc)}" />
    <link rel="canonical" href="${canonical}" />
${alternates}    <meta property="og:title" content="${esc(spec.title)}" />
    <meta property="og:description" content="${esc(spec.desc)}" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:type" content="${spec.ogType ?? 'website'}" />
    <meta property="og:site_name" content="Tippy Treats" />
    <meta property="og:locale" content="${t.locale}" />
${other.map((l) => `    <meta property="og:locale:alternate" content="${l}" />\n`).join('')}    <meta property="og:image" content="${SITE.base}${og}" />
    <meta property="og:image:width" content="${String(ogW)}" />
    <meta property="og:image:height" content="${String(ogH)}" />
    <meta property="og:image:alt" content="Tippy Treats" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="apple-itunes-app" content="app-id=${APP_STORE_ID}" />
    <meta name="theme-color" content="#fff6ec" />
    <link rel="icon" href="${up}img/icon-64.png" />
    <link rel="apple-touch-icon" href="${up}img/icon-192.png" />
    <link rel="stylesheet" href="${up}style.css" />
${spec.ld.map(json).join('')}  </head>
  <body>
    <header class="site-header">
      <div class="wrap">
        <a class="brand" href="${up}${lang}/"><img src="${up}img/icon-64.png" width="32" height="32" alt="" />${esc(t.brand)}</a>
        <nav class="lang-switch" aria-label="Language">${switcher}</nav>
      </div>
      <nav class="site-nav" aria-label="Tippy Treats"><div class="wrap">${navLinks}</div></nav>
    </header>

    <main>
      <div class="wrap">
${spec.body}
      </div>
    </main>

    <footer class="site-footer">
      <div class="wrap">
        ${storeButtons(t, lang)}
        <div class="footer-links">${legal('privacy', t.footer.privacy)}${legal('terms', t.footer.terms)}${legal('support', t.footer.support)}</div>
        <p><a href="mailto:[SUPPORT_EMAIL]">[SUPPORT_EMAIL]</a></p>
        <p>${esc(t.footer.made)}</p>
      </div>
    </footer>
  </body>
</html>
`;
}

function gameLd(lang: SiteLang): object {
  const t = TEXT[lang];
  return {
    '@context': 'https://schema.org',
    '@type': ['VideoGame', 'MobileApplication'],
    name: 'Tippy Treats',
    alternateName: STORE_NAMES[lang],
    description: t.home.desc,
    url: url(lang, ''),
    image: `${SITE.base}img/icon-192.png`,
    screenshot: SITE_SHOTS.map((s) => `${SITE.base}img/shots/${lang}-${s}.webp`),
    inLanguage: [...SITE_LANGS],
    operatingSystem: 'iOS',
    applicationCategory: 'GameApplication',
    genre: lang === 'ru' ? ['Казуальная', 'Аркада'] : ['Casual', 'Arcade'],
    gamePlatform: ['iPhone', 'iPad'],
    playMode: 'SinglePlayer',
    installUrl: appStoreUrl,
    sameAs: [appStoreUrl],
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  };
}

function homePage(lang: SiteLang): PageSpec {
  const t = TEXT[lang];
  const up = '../';
  const shots = SITE_SHOTS.map(
    (s) => `<li>${img(up, `img/shots/${lang}-${s}.webp`, t.shotAlt[s], 'shot')}</li>`,
  ).join('\n');
  const more: Array<[string, string]> = [
    ['how-to-play.html', t.home.more.howTo],
    ['creatures/', t.home.more.creatures],
    ['zones.html', t.home.more.zones],
    ['faq.html', t.home.more.faq],
  ];
  const cards = CREATURE_IDS.map((id) => creatureCard(lang, id, up)).join('\n');
  const body = `<h1>${esc(t.home.h1)}</h1>
${img(up, `img/og-${lang}.jpg`, t.home.h1, 'hero', false)}
${storeButtons(t, lang)}
${t.home.lead.map((p) => `<p class="lead">${esc(p)}</p>`).join('\n')}
${blocks(t.home.features)}
<h2>${esc(t.home.shotsH)}</h2>
<ul class="shots">
${shots}
</ul>
<h2>${esc(t.nav.creatures)}</h2>
<ul class="cards">
${cards}
</ul>
<h2>${esc(t.home.moreH)}</h2>
<ul class="more">
${more.map(([href, label]) => `<li><a href="${href}">${esc(label)}</a></li>`).join('\n')}
</ul>`;
  return { lang, rel: '', title: t.home.title, desc: t.home.desc, body, ld: [gameLd(lang)] };
}

function creatureCard(lang: SiteLang, id: CreatureId, up: string): string {
  const g = GAME[lang].creature[id];
  const rarity = CREATURES[id].rarity;
  return (
    `<li class="card rarity-${rarity}"><a href="${up}${lang}/creatures/${creatureSlug(id)}.html">` +
    `${img(up, `img/creatures/${id}.webp`, `${g.name}, ${TEXT[lang].creatureDesserts[id]}`)}` +
    `<span class="card-name">${esc(g.name)}</span>` +
    `<span class="card-power">${esc(abilityName(lang, id))}</span></a></li>`
  );
}

function howToPage(lang: SiteLang): PageSpec {
  const t = TEXT[lang];
  const body = `<h1>${esc(t.howTo.h1)}</h1>
<p class="lead">${esc(t.howTo.lead)}</p>
${img('../', `img/shots/${lang}-02-tap.webp`, t.shotAlt['02-tap'], 'shot side')}
${t.howTo.blocks
  .map((b, i) =>
    i === t.howTo.blocks.length - 1
      ? `<h2>${esc(b.h)}</h2>\n<ul>\n${b.p.map((p) => `<li>${esc(p)}</li>`).join('\n')}\n</ul>`
      : blocks([b]),
  )
  .join('\n')}`;
  return {
    lang,
    rel: 'how-to-play.html',
    title: t.howTo.title,
    desc: t.howTo.desc,
    body,
    ld: [
      breadcrumbs([
        [t.nav.home, url(lang, '')],
        [t.nav.howTo, url(lang, 'how-to-play.html')],
      ]),
    ],
  };
}

function creaturesPage(lang: SiteLang): PageSpec {
  const t = TEXT[lang];
  const g = GAME[lang];
  const rarities = ['common', 'rare', 'epic', 'legendary'] as const;
  const groups = rarities
    .map((r) => {
      const ids = CREATURE_IDS.filter((id) => CREATURES[id].rarity === r);
      return (
        `<h2>${esc(g.rarity[r] ?? r)}</h2>\n<ul class="cards">\n` +
        ids.map((id) => creatureCard(lang, id, '../../')).join('\n') +
        '\n</ul>'
      );
    })
    .join('\n');
  const body = `<nav class="crumbs" aria-label="breadcrumb"><a href="../">${esc(t.nav.home)}</a> › ${esc(t.nav.creatures)}</nav>
<h1>${esc(t.creatures.h1)}</h1>
<p class="lead">${esc(t.creatures.lead)}</p>
${groups}
<h2>${esc(t.creatures.teamsH)}</h2>
${blocks(t.creatures.teams, 'h3')}`;
  const list = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: CREATURE_IDS.map((id, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: g.creature[id].name,
      url: url(lang, `creatures/${creatureSlug(id)}.html`),
    })),
  };
  return {
    lang,
    rel: 'creatures/',
    title: t.creatures.title,
    desc: t.creatures.desc,
    body,
    ld: [
      breadcrumbs([
        [t.nav.home, url(lang, '')],
        [t.nav.creatures, url(lang, 'creatures/')],
      ]),
      list,
    ],
  };
}

function unlockText(lang: SiteLang, u: UnlockDef): string {
  const t = TEXT[lang].unlock;
  switch (u.kind) {
    case 'tutorial':
      return t.tutorial;
    case 'bakerLevel':
      return fill(t.bakerLevel, { n: u.level });
    case 'shop': {
      const price =
        u.coins !== undefined
          ? fill(t.coins, { n: u.coins })
          : fill(t.berries, { n: u.berries ?? 0 });
      const level = u.minBakerLevel !== undefined ? fill(t.fromLevel, { n: u.minBakerLevel }) : '';
      return `${price}${level}.`;
    }
    case 'streak':
      return fill(t.streak, { n: u.day });
    case 'record':
      return fill(t.record, { n: u.height });
    case 'iap':
      return t.starter;
  }
}

function creaturePage(lang: SiteLang, id: CreatureId, index: number): PageSpec {
  const t = TEXT[lang];
  const c = t.creature;
  const g = GAME[lang].creature[id];
  const rarity = GAME[lang].rarity[CREATURES[id].rarity] ?? CREATURES[id].rarity;
  const dessert = t.creatureDesserts[id];
  const values = {
    name: g.name,
    dessert,
    ability: abilityName(lang, id),
    rarity: rarity.toLowerCase(),
    power: powerText(lang, id),
  };
  const count = CREATURE_IDS.length;
  const prev = CREATURE_IDS[(index + count - 1) % count] as CreatureId;
  const next = CREATURE_IDS[(index + 1) % count] as CreatureId;
  const up = '../../';
  const power = powerText(lang, id);
  const body = `<nav class="crumbs" aria-label="breadcrumb"><a href="../">${esc(t.nav.home)}</a> › <a href="./">${esc(t.nav.creatures)}</a> › ${esc(g.name)}</nav>
<article class="creature rarity-${CREATURES[id].rarity}">
${img(up, `img/creatures/${id}.webp`, `${g.name}, ${t.creatureDesserts[id]}`, 'creature-art', false)}
<h1>${esc(fill(c.h1, values))}</h1>
<p class="lead">${esc(g.trait)}</p>
<dl class="facts">
<dt>${esc(c.rarity)}</dt><dd>${esc(rarity)}</dd>
<dt>${esc(c.dessert)}</dt><dd>${esc(t.creatureDesserts[id])}</dd>
</dl>
<h2>${esc(c.power)}: ${esc(values.ability)}</h2>
<p>${esc(power.charAt(0).toUpperCase() + power.slice(1))}</p>
<p>${esc(c.perfect)} ${esc(c.mastery)}</p>
<h2>${esc(c.get)}</h2>
<ul>
${CREATURES[id].unlock.map((u) => `<li>${esc(unlockText(lang, u))}</li>`).join('\n')}
</ul>
<h2>${esc(c.about)}</h2>
<dl class="facts">
<dt>${esc(c.character)}</dt><dd>${esc(g.bio.character)}</dd>
<dt>${esc(c.likes)}</dt><dd>${esc(g.bio.likes)}</dd>
<dt>${esc(c.dislikes)}</dt><dd>${esc(g.bio.dislikes)}</dd>
</dl>
</article>
<nav class="pager" aria-label="${esc(t.nav.creatures)}">
<a href="${creatureSlug(prev)}.html" rel="prev">← ${esc(GAME[lang].creature[prev].name)}</a>
<a href="./">${esc(c.all)}</a>
<a href="${creatureSlug(next)}.html" rel="next">${esc(GAME[lang].creature[next].name)} →</a>
</nav>`;
  const rel = `creatures/${creatureSlug(id)}.html`;
  return {
    lang,
    rel,
    title: fill(dessert === g.name.toLowerCase() ? c.titleSame : c.title, values),
    desc: fill(dessert === g.name.toLowerCase() ? c.descSame : c.desc, values),
    body,
    ogType: 'article',
    ld: [
      breadcrumbs([
        [t.nav.home, url(lang, '')],
        [t.nav.creatures, url(lang, 'creatures/')],
        [g.name, url(lang, rel)],
      ]),
    ],
  };
}

function zonesPage(lang: SiteLang): PageSpec {
  const t = TEXT[lang];
  const z = t.zones;
  const items = ZONES.map(({ id }, i) => {
    const from = i * ZONE_LAYERS + 1;
    const range =
      i === ZONES.length - 1
        ? fill(z.layersFrom, { from })
        : fill(z.layers, { from, to: (i + 1) * ZONE_LAYERS });
    return `<li class="zone zone-${id}"><h2>${String(i + 1)}. ${esc(zoneName(lang, id))}</h2>
<p class="range">${esc(range)}</p>
<p>${esc(z.rules[id])}</p></li>`;
  }).join('\n');
  const body = `<nav class="crumbs" aria-label="breadcrumb"><a href="./">${esc(t.nav.home)}</a> › ${esc(t.nav.zones)}</nav>
<h1>${esc(z.h1)}</h1>
<p class="lead">${esc(z.lead)}</p>
${img('../', `img/shots/${lang}-07-space.webp`, t.shotAlt['07-space'], 'shot side')}
<ol class="zones">
${items}
</ol>
${blocks(z.after)}`;
  return {
    lang,
    rel: 'zones.html',
    title: z.title,
    desc: z.desc,
    body,
    ld: [
      breadcrumbs([
        [t.nav.home, url(lang, '')],
        [t.nav.zones, url(lang, 'zones.html')],
      ]),
    ],
  };
}

function faqPage(lang: SiteLang): PageSpec {
  const t = TEXT[lang];
  const body = `<nav class="crumbs" aria-label="breadcrumb"><a href="./">${esc(t.nav.home)}</a> › ${esc(t.nav.faq)}</nav>
<h1>${esc(t.faq.h1)}</h1>
<dl class="faq">
${t.faq.items.map((f) => `<dt>${esc(f.q)}</dt>\n<dd>${withMail(esc(f.a))}</dd>`).join('\n')}
</dl>`;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: t.faq.items.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
  return {
    lang,
    rel: 'faq.html',
    title: t.faq.title,
    desc: t.faq.desc,
    body,
    ld: [
      ld,
      breadcrumbs([
        [t.nav.home, url(lang, '')],
        [t.nav.faq, url(lang, 'faq.html')],
      ]),
    ],
  };
}

/** The root page: x-default, a choice of language; a visitor is taken to their language at once. */
function rootPage(): string {
  const t = TEXT.en;
  const alternates = SITE_LANGS.map(
    (l) => `    <link rel="alternate" hreflang="${l}" href="${url(l, '')}" />\n`,
  ).join('');
  const choices = SITE_LANGS.map(
    (l) =>
      `<li><a class="store-button" href="${l}/" hreflang="${l}" lang="${l}">${esc(TEXT[l].langName)}</a></li>`,
  ).join('\n');
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${esc(t.root.title)}</title>
    <meta name="description" content="${esc(t.root.desc)}" />
    <link rel="canonical" href="${SITE.base}" />
${alternates}    <link rel="alternate" hreflang="x-default" href="${SITE.base}" />
    <meta property="og:title" content="${esc(t.root.title)}" />
    <meta property="og:description" content="${esc(t.root.desc)}" />
    <meta property="og:url" content="${SITE.base}" />
    <meta property="og:type" content="website" />
    <meta property="og:image" content="${SITE.base}img/og-en.jpg" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="apple-itunes-app" content="app-id=${APP_STORE_ID}" />
    <link rel="icon" href="img/icon-64.png" />
    <link rel="apple-touch-icon" href="img/icon-192.png" />
    <link rel="stylesheet" href="style.css" />
    <script src="go.js"></script>
${json({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'Tippy Treats',
  url: SITE.base,
  inLanguage: [...SITE_LANGS],
})}  </head>
  <body>
    <main class="root-choice">
      <div class="wrap">
        <img src="img/icon-192.png" width="96" height="96" alt="" class="root-icon" />
        <h1>Tippy Treats</h1>
        <p class="lead">${esc(t.root.desc)}</p>
        <p class="lead" lang="ru">${esc(TEXT.ru.root.desc)}</p>
        <ul class="root-langs">
${choices}
        </ul>
      </div>
    </main>
  </body>
</html>
`;
}

function sitemap(specs: readonly PageSpec[]): string {
  const rels = [...new Set(specs.map((s) => s.rel))];
  const entry = (loc: string, rel: string | null): string => {
    const alts =
      rel === null
        ? SITE_LANGS.map(
            (l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${url(l, '')}" />\n`,
          ).join('') +
          `    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE.base}" />\n`
        : SITE_LANGS.map(
            (l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${url(l, rel)}" />\n`,
          ).join('') +
          `    <xhtml:link rel="alternate" hreflang="x-default" href="${rel ? url('en', rel) : SITE.base}" />\n`;
    return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${UPDATED}</lastmod>\n${alts}  </url>\n`;
  };
  let out =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n';
  out += entry(SITE.base, null);
  for (const rel of rels) for (const l of SITE_LANGS) out += entry(url(l, rel), rel);
  return `${out}</urlset>\n`;
}

/** Every page of a language, in the order of the sitemap. */
export function pageSpecs(): PageSpec[] {
  const specs: PageSpec[] = [];
  for (const lang of SITE_LANGS) {
    specs.push(homePage(lang), howToPage(lang), creaturesPage(lang));
    CREATURE_IDS.forEach((id, i) => specs.push(creaturePage(lang, id, i)));
    specs.push(zonesPage(lang), faqPage(lang));
  }
  return specs;
}

/** The generated files: path under site/ → text. */
export function buildSite(): Record<string, string> {
  const specs = pageSpecs();
  const files: Record<string, string> = {};
  for (const spec of specs) {
    const file = spec.rel === '' || spec.rel.endsWith('/') ? `${spec.rel}index.html` : spec.rel;
    files[`${spec.lang}/${file}`] = page(spec);
  }
  files['index.html'] = rootPage();
  files['sitemap.xml'] = sitemap(specs);
  return files;
}

function main(): void {
  const check = process.argv.includes('--check');
  const files = buildSite();
  const differ: string[] = [];
  for (const [name, text] of Object.entries(files)) {
    const path = join(SITE_DIR, name);
    const now = existsSync(path) ? readFileSync(path, 'utf8') : null;
    if (now === text) continue;
    differ.push(name);
    if (!check) {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, text);
    }
  }
  if (check && differ.length > 0) {
    console.error(`gen-site: site/ differs from the build: ${differ.join(', ')}`);
    process.exit(1);
  }
  console.log(
    `gen-site: ${String(Object.keys(files).length)} files, ${check ? 'all match' : `${String(differ.length)} written`}`,
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
