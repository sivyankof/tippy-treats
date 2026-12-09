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
  APP_STORE_PROVIDER,
  GOATCOUNTER_CODE,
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
const playUrl = `https://play.google.com/store/apps/details?id=${PLAY_PACKAGE}`;
/** The one script the pages load from another host: GoatCounter's counter. */
export const GOATCOUNTER_JS = 'https://gc.zgo.at/count.js';

/** Where a pair of store buttons stands: the campaign of its links and the name of its click events. */
export type StorePlace = 'header' | 'hero' | 'footer' | 'root';

/** The App Store link of a place: an App Analytics campaign (`ct`), with the provider token when known. */
export function appStoreLink(place: StorePlace): string {
  const pt = APP_STORE_PROVIDER ? `pt=${APP_STORE_PROVIDER}&` : '';
  return `${appStoreUrl}?${pt}ct=landing-${place}&mt=8`;
}

/**
 * The Google Play link of a place: the store page in the language of the site page, the install
 * referrer carries the UTM campaign to Play Console.
 */
export function playLink(place: StorePlace, lang: SiteLang): string {
  const referrer = `utm_source=landing&utm_medium=web&utm_campaign=${place}`;
  return `${playUrl}&hl=${lang}&referrer=${encodeURIComponent(referrer)}`;
}

/** The click event of a store button (GoatCounter); the title says the language of the page. */
function storeEvent(store: 'ios' | 'android', place: StorePlace, lang: SiteLang): string {
  return ` data-goatcounter-click="store-${store}-${place}" data-goatcounter-title="${lang}"`;
}

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** Width and height of a PNG, read from its header. */
function pngSize(path: string): [number, number] {
  const bytes = readFileSync(join(SITE_DIR, path));
  if (!bytes.subarray(0, 8).equals(PNG_SIGNATURE)) throw new Error(`${path} is not a PNG`);
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
}

/** The official Google Play badge of the language (Google's artwork as it is, transparent margin trimmed). */
function playBadge(t: LangText, lang: SiteLang, place: StorePlace, up: string): string {
  const path = `img/badges/google-play-${lang}.png`;
  const [w, h] = pngSize(path);
  return (
    `<a class="play-badge" href="${esc(playLink(place, lang))}" rel="noopener"${storeEvent('android', place, lang)}>` +
    `<img src="${up}${path}" width="${String(w)}" height="${String(h)}" alt="${esc(t.play.badge)}" /></a>`
  );
}

/** The look of a page's sky: the whole climb (home, zones), a day sky (other pages). */
type SkyKind = 'climb' | 'day';

/** A page of one language: its path under the language folder ('' for home). */
interface PageSpec {
  lang: SiteLang;
  rel: string;
  title: string;
  desc: string;
  body: string;
  ld: object[];
  sky: SkyKind;
  ogType?: string;
}

function json(data: object): string {
  return `    <script type="application/ld+json">${JSON.stringify(data).replace(/<\//g, '<\\/')}</script>\n`;
}

function size(path: string): [number, number] {
  const found = IMAGES[path];
  if (!found) throw new Error(`no size for ${path}: run scripts/site/site-art.ts`);
  return found;
}

function img(up: string, path: string, alt: string, cls = '', lazy = true, width?: number): string {
  const [w, h] = size(path);
  const shown = width ?? w;
  const shownH = Math.round((h * shown) / w);
  return (
    `<img src="${up}${path}" width="${String(shown)}" height="${String(shownH)}" alt="${esc(alt)}"` +
    `${cls ? ` class="${cls}"` : ''}${lazy ? ' loading="lazy" decoding="async"' : ''} />`
  );
}

/** A creature that blinks: the open frame over the shut one (site.js toggles `blink`). */
function blinker(up: string, id: CreatureId, alt: string, lazy = true): string {
  const open = `img/creatures/${id}-open.webp`;
  const shut = `img/creatures/${id}-blink.webp`;
  return (
    `<span class="blinker">${img(up, open, alt, 'o', lazy)}` +
    `${img(up, shut, '', 'b', true).replace('alt=""', 'alt="" aria-hidden="true"')}</span>`
  );
}

function storeButtons(t: LangText, lang: SiteLang, place: StorePlace, up: string): string {
  return (
    `<p class="store-buttons"><a class="btn" href="${esc(appStoreLink(place))}" rel="noopener"${storeEvent('ios', place, lang)}>` +
    `${esc(t.appStore.big)}</a>${playBadge(t, lang, place, up)}</p>`
  );
}

/** Panels of text blocks; a creature peeks over each when `peeks` names them. */
function panels(
  list: readonly Block[],
  up: string,
  peeks: readonly CreatureId[] = [],
  wide = false,
): string {
  return list
    .map((b, i) => {
      const id = peeks[i];
      const peek = id
        ? `<span class="peek" data-blink style="--i:${String(i)}">${blinker(up, id, '')}</span>`
        : '';
      return (
        `<section class="panel reveal${id ? ' peeked' : ''}${wide ? ' wide' : ''}">${peek}<h2>${esc(b.h)}</h2>\n` +
        b.p.map((p) => `<p>${esc(p)}</p>`).join('\n') +
        '</section>'
      );
    })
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

/** A repeating band of a backdrop piece that drifts sideways; `k` is its parallax speed. */
function band(
  up: string,
  key: string,
  y: string,
  k: number,
  dur: number,
  rev = false,
  extra = '',
): string {
  const [w, h] = size(`img/bd/${key}.webp`);
  return (
    `<div class="px${extra}" data-k="${String(k)}" style="--y:${y};--tw:${String(w)}px;--th:${String(h)}px;--dur:${String(dur)}s">` +
    `<div class="drift${rev ? ' rev' : ''}" style="background-image:url(${up}img/bd/${key}.webp)"></div></div>`
  );
}

/** A single piece crossing the sky (plane, balloon, bird, satellite). */
function flyer(up: string, key: string, cls: string, y: string, k: number): string {
  const [w, h] = size(`img/bd/${key}.webp`);
  return (
    `<div class="px cross" data-k="${String(k)}" style="--y:${y};height:${String(h)}px">` +
    `${img(up, `img/bd/${key}.webp`, '', `fly ${cls}`, true, w)}</div>`
  );
}

/** The sky behind a page: the game's zones, layer by layer, at different parallax speeds. */
function sky(kind: SkyKind, up: string): string {
  const parts =
    kind === 'climb'
      ? [
          band(up, 'bd_c_near', '10%', -0.08, 170),
          band(up, 'bd_c_far', '26%', 0.35, 210),
          band(up, 'bd_c_mid', '30%', 0.18, 150, true),
          flyer(up, 'bd_c_plane', 'plane', '22%', 0.5),
          flyer(up, 'bd_c_balloon', 'balloon', '29%', 0.3),
          `<div class="px" data-k="0.25" style="--y:41%;--tw:360px">${img(up, 'img/bd/tr_cloud.webp', '', 'bigcloud', true, 560)}</div>`,
          band(up, 'bd_r_far', '40%', 0.32, 300),
          band(up, 'bd_mountains', '45%', 0.2, 400),
          band(up, 'bd_r_mid', '47%', 0.12, 260, true),
          band(up, 'bd_far_clouds', '56%', 0.3, 190),
          band(up, 'bd_c_mid', '62%', 0.1, 140, true),
          flyer(up, 'bd_r_bird', 'bird', '59%', 0.4),
          band(up, 'bd_t_sparkles', '74%', 0.35, 500, false, ' tw'),
          band(up, 'bd_p_sparkles', '80%', 0.15, 380, true, ' tw'),
          `<div class="px" data-k="0.28" style="--y:76%;height:240px"><div class="moon">${img(up, 'img/bd/bd_t_moon.webp', '', '', true, 150)}</div></div>`,
          band(up, 'bd_p_nebula', '88%', 0.2, 420, true),
          `<div class="px" data-k="-0.1" style="--y:92%;height:200px"><div class="planet">${img(up, 'img/bd/bd_planet_cookie.webp', '', '', true, 150)}</div></div>`,
          flyer(up, 'bd_p_satellite', 'sat', '96%', 0.3),
        ]
      : [
          band(up, 'bd_c_near', '8%', -0.08, 170),
          band(up, 'bd_c_far', '24%', 0.35, 210),
          band(up, 'bd_c_mid', '38%', 0.18, 150, true),
          flyer(up, 'bd_c_plane', 'plane', '30%', 0.5),
          flyer(up, 'bd_c_balloon', 'balloon', '46%', 0.3),
          `<div class="px" data-k="0.25" style="--y:58%;--tw:360px">${img(up, 'img/bd/tr_cloud.webp', '', 'bigcloud', true, 560)}</div>`,
          band(up, 'bd_far_clouds', '70%', 0.3, 190),
          band(up, 'bd_r_far', '86%', 0.2, 300),
          band(up, 'bd_r_mid', '92%', 0.12, 260, true),
        ];
  return (
    `    <div class="sky sky-${kind}" aria-hidden="true">\n      ${parts.join('\n      ')}\n` +
    `      <div class="sprinkles" id="sprinkles"></div>\n    </div>\n`
  );
}

/**
 * GoatCounter (docs/11-release-store.md, section 9): page views and the click events of the store
 * buttons, no cookies. Nothing until `GOATCOUNTER_CODE` is set.
 */
function counter(): string {
  if (!GOATCOUNTER_CODE) return '';
  return `    <script data-goatcounter="https://${GOATCOUNTER_CODE}.goatcounter.com/count" async src="${GOATCOUNTER_JS}"></script>\n`;
}

/** The head of every page: tags for search engines and sharing, the font of the language, the style. */
function head(o: {
  lang: SiteLang;
  title: string;
  desc: string;
  canonical: string;
  alternates: string;
  ogType: string;
  up: string;
  ld: object[];
  /** The root page: go.js runs at once and takes the visitor on to a language. */
  root?: boolean;
}): string {
  const t = TEXT[o.lang];
  const og = `img/og-${o.lang}.jpg`;
  const [ogW, ogH] = size(og);
  const other = SITE_LANGS.filter((l) => l !== o.lang).map((l) => TEXT[l].locale);
  const font =
    o.lang === 'ru' ? 'nunito-cyrillic-wght-normal.woff2' : 'nunito-latin-wght-normal.woff2';
  return `  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${esc(o.title)}</title>
    <meta name="description" content="${esc(o.desc)}" />
    <link rel="canonical" href="${o.canonical}" />
${o.alternates}    <meta property="og:title" content="${esc(o.title)}" />
    <meta property="og:description" content="${esc(o.desc)}" />
    <meta property="og:url" content="${o.canonical}" />
    <meta property="og:type" content="${o.ogType}" />
    <meta property="og:site_name" content="Tippy Treats" />
    <meta property="og:locale" content="${t.locale}" />
${other.map((l) => `    <meta property="og:locale:alternate" content="${l}" />\n`).join('')}    <meta property="og:image" content="${SITE.base}${og}" />
    <meta property="og:image:width" content="${String(ogW)}" />
    <meta property="og:image:height" content="${String(ogH)}" />
    <meta property="og:image:alt" content="Tippy Treats" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="apple-itunes-app" content="app-id=${APP_STORE_ID}" />
    <meta name="theme-color" content="#ffd9b8" />
    <link rel="icon" href="${o.up}img/icon-64.png" />
    <link rel="apple-touch-icon" href="${o.up}img/icon-192.png" />
    <link rel="preload" href="${o.up}fonts/${font}" as="font" type="font/woff2" crossorigin />
    <link rel="stylesheet" href="${o.up}style.css" />
    <script src="${o.up}go.js"${o.root ? ' data-root' : ' defer'}></script>
    <script>${INLINE_HEAD}</script>
${counter()}${o.ld.map(json).join('')}  </head>`;
}

/**
 * Runs before the first paint: marks JS on, and sizes the home tower for this window, so the
 * first frame already has the final layout. The same function (`window.tippyTowerSize`) is the
 * one site.js calls again on resize: the sum lives only here. The tower takes the room left
 * under the header for the h1 card and the App Store button (400 px on phones).
 */
const INLINE_HEAD =
  "(function(r,w){r.classList.add('js');function f(){var d=w.innerWidth>=900,h=d?Math.min(w.innerHeight-150,760):w.innerHeight-400," +
  'x=d?Math.min(w.innerWidth*0.36,420):w.innerWidth-40,s=Math.max(0.24,Math.min(h/940,x/420,0.82));' +
  "r.style.setProperty('--ts',s.toFixed(3));r.style.setProperty('--th',Math.round(940*s)+'px')}f();w.tippyTowerSize=f})(document.documentElement,window)";

function header(t: LangText, lang: SiteLang, rel: string, up: string): string {
  const switcher = SITE_LANGS.map(
    (l) =>
      `<a href="${up}${l}/${rel}" hreflang="${l}" lang="${l}" data-pick="${l}"` +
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
  return `    <header class="site-header">
      <div class="bar">
        <a class="brand" href="${up}${lang}/"><img src="${up}img/icon-64.png" width="32" height="32" alt="" />${esc(t.brand)}</a>
        <nav class="site-nav" aria-label="Tippy Treats">${navLinks}</nav>
        <nav class="lang-switch" aria-label="Language">${switcher}</nav>
        <span class="header-stores"><a class="btn small" href="${esc(appStoreLink('header'))}" rel="noopener" aria-label="${esc(t.appStore.aria)}"${storeEvent('ios', 'header', lang)}>${esc(t.appStore.small)}</a>${playBadge(t, lang, 'header', up)}</span>
      </div>
    </header>`;
}

function footer(t: LangText, lang: SiteLang, up: string): string {
  const legal = (page: 'privacy' | 'terms' | 'support', label: string): string =>
    `<a href="${up}${SITE.pages[page]}?lang=${lang}">${esc(label)}</a>`;
  return `    <footer class="site-footer">
      <div class="wrap">
        <div class="panel foot reveal">
          ${storeButtons(t, lang, 'footer', up)}
          <div class="footer-links">${legal('privacy', t.footer.privacy)}${legal('terms', t.footer.terms)}${legal('support', t.footer.support)}</div>
          <p><a href="mailto:[SUPPORT_EMAIL]">[SUPPORT_EMAIL]</a></p>
          <p>${esc(t.footer.made)}</p>
          <p class="marks">${esc(t.footer.marks)}</p>
        </div>
      </div>
    </footer>`;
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
  return `<!doctype html>
<html lang="${lang}">
${head({ lang, title: spec.title, desc: spec.desc, canonical, alternates, ogType: spec.ogType ?? 'website', up, ld: spec.ld })}
  <body>
${sky(spec.sky, up)}
${header(t, lang, rel, up)}

    <main>
      <div class="wrap">
${spec.body}
      </div>
    </main>

${footer(t, lang, up)}
    <script src="${up}site.js" defer></script>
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
    operatingSystem: 'iOS, Android',
    applicationCategory: 'GameApplication',
    genre: lang === 'ru' ? ['Казуальная', 'Аркада'] : ['Casual', 'Arcade'],
    gamePlatform: ['iPhone', 'iPad', 'Android'],
    playMode: 'SinglePlayer',
    installUrl: appStoreUrl,
    sameAs: [appStoreUrl, playUrl],
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  };
}

/** Creatures that peek over the panels: a different one for each panel of a page. */
const HOME_PEEKS: readonly CreatureId[] = [
  'honey',
  'jelly',
  'sprinkle',
  'twins',
  'frosty',
  'rainbow',
];
const HOWTO_PEEKS: readonly CreatureId[] = [
  'puff',
  'caramel',
  'ghost',
  'brownie',
  'crumb',
  'lemon',
  'jelly',
];
/** The four layers the tower of the home page starts with (bottom first) and the run's side guests. */
const TOWER_BASE: readonly CreatureId[] = ['brownie', 'jelly', 'honey', 'sprinkle'];
const RUN_SIDES: readonly CreatureId[] = ['honey', 'puff', 'jelly', 'rainbow'];

/** Geometry of the tower stage (stage pixels, before the scale of `--ts`). */
const TOWER = { plate: 840, step: 118, shadow: 31, width: 360 };

function towerScene(lang: SiteLang): string {
  const up = '../';
  const t = TEXT[lang];
  const heights = Object.fromEntries(
    CREATURE_IDS.map((id) => [id, size(`img/creatures/${id}-open.webp`)]),
  );
  const layers = TOWER_BASE.map((id, k) => {
    const [w, h] = size(`img/creatures/${id}-open.webp`);
    const hh = Math.round((h * TOWER.width) / w);
    const y = TOWER.plate - TOWER.step * k + TOWER.shadow - hh;
    const x = [4, -5, 6, -3][k] ?? 0;
    return (
      `<div class="layer" style="transform:translate3d(${String(x)}px,${String(y)}px,0)">` +
      `<div class="sq" style="transform-origin:50% ${String(hh - TOWER.shadow)}px">` +
      `<img class="o" src="${up}img/creatures/${id}-open.webp" width="${String(TOWER.width)}" height="${String(hh)}" alt="" />` +
      `<img class="b" src="${up}img/creatures/${id}-blink.webp" width="${String(TOWER.width)}" height="${String(hh)}" alt="" /></div></div>`
    );
  });
  const [l0, l1, l2, l3] = layers;
  return `<div class="tower-wrap" id="towerWrap" role="img" aria-label="${esc(t.towerAlt)}" data-img="${up}img/creatures/" data-sizes='${JSON.stringify(heights)}'>
<div class="stage" id="stage"><i class="aura"></i><i class="bshadow"></i><div class="plate"><i></i></div><div class="stack" id="stack"><div class="g g0" id="g0">${l0 ?? ''}${l1 ?? ''}<div class="g g1" id="g1">${l2 ?? ''}${l3 ?? ''}<div class="g g2" id="g2"></div></div></div></div><div class="flyer" id="flyer"></div></div>
</div>`;
}

/** The kitchen behind the tower: pieces of the game's kitchen backdrop in layers. */
function kitchen(): string {
  const up = '../';
  const piece = (key: string, cls: string, width: number, k: number): string =>
    `<div class="layer-k" data-k="${String(k)}">${img(up, `img/bd/${key}.webp`, '', cls, false, width)}</div>`;
  return `<div class="kitchen" aria-hidden="true">
<div class="layer-k tiles" data-k="0.06"></div>
<div class="layer-k far" data-k="0.1" style="background:url(${up}img/bd/bd_far_kitchen.webp) 50% 40% / 380px auto repeat-x;opacity:.5"></div>
${piece('bd_k_utensils', 'k-utensils', 120, 0.14)}
${piece('bd_k_clock', 'k-clock', 64, 0.16)}
${piece('bd_k_shelves', 'k-shelf-l', 220, 0.2)}
${piece('bd_k_mug', 'k-mug', 46, 0.2)}
${piece('bd_k_shelves', 'k-shelf-r', 220, 0.24)}
${piece('bd_k_pot', 'k-pot', 92, 0.24)}
</div>`;
}

function runSection(lang: SiteLang): string {
  const up = '../';
  const t = TEXT[lang];
  const [w, h] = size(`media/run-${lang}.mp4`);
  const side = (ids: readonly CreatureId[], cls: string, from: number): string =>
    `<span class="run-side ${cls}" aria-hidden="true">${ids
      .map(
        (id, i) =>
          `<span class="cr" data-blink style="--i:${String(from + i)};top:${String(10 + i * 52)}%">${blinker(up, id, '')}</span>`,
      )
      .join('')}</span>`;
  return `<section class="run reveal">
<div class="run-phone">${side(RUN_SIDES.slice(0, 2), 'l', 0)}<div class="run-frame"><video muted playsinline loop preload="none" width="${String(w)}" height="${String(h)}" poster="${up}media/run-${lang}.webp" data-src="${up}media/run-${lang}.mp4" aria-label="${esc(t.runAlt)}"></video></div>${side(RUN_SIDES.slice(2), 'r', 2)}</div>
</section>`;
}

function homePage(lang: SiteLang): PageSpec {
  const t = TEXT[lang];
  const up = '../';
  const shots = SITE_SHOTS.map(
    (s) =>
      `<li><span class="phone">${img(up, `img/shots/${lang}-${s}.webp`, t.shotAlt[s], 'shot')}</span></li>`,
  ).join('\n');
  const more: Array<[string, string]> = [
    ['how-to-play.html', t.home.more.howTo],
    ['creatures/', t.home.more.creatures],
    ['zones.html', t.home.more.zones],
    ['faq.html', t.home.more.faq],
  ];
  const cards = CREATURE_IDS.map((id, i) => creatureCard(lang, id, up, i)).join('\n');
  const body = `<section class="hero">
${kitchen()}
<div class="panel hero-card">
<h1>${esc(t.home.h1)}</h1>
${storeButtons(t, lang, 'hero', up)}
${t.home.lead.map((p) => `<p class="lead">${esc(p)}</p>`).join('\n')}
</div>
${towerScene(lang)}
</section>
${runSection(lang)}
${panels(t.home.features, up, HOME_PEEKS)}
<section class="panel reveal wide"><h2>${esc(t.home.shotsH)}</h2>
<ul class="shots">
${shots}
</ul>
</section>
<section class="panel reveal wide"><h2>${esc(t.nav.creatures)}</h2>
<ul class="cards">
${cards}
</ul>
</section>
<section class="panel reveal wide"><h2>${esc(t.home.moreH)}</h2>
<ul class="more">
${more.map(([href, label]) => `<li><a href="${href}">${esc(label)}</a></li>`).join('\n')}
</ul>
</section>`;
  return {
    lang,
    rel: '',
    title: t.home.title,
    desc: t.home.desc,
    body,
    ld: [gameLd(lang)],
    sky: 'climb',
  };
}

function creatureCard(lang: SiteLang, id: CreatureId, up: string, i: number): string {
  const g = GAME[lang].creature[id];
  const rarity = CREATURES[id].rarity;
  return (
    `<li class="card rarity-${rarity}" data-blink style="--i:${String(i)}"><a href="${up}${lang}/creatures/${creatureSlug(id)}.html">` +
    `<span class="pic"><i class="glow"></i><span class="breath">${blinker(up, id, `${g.name}, ${TEXT[lang].creatureDesserts[id]}`)}</span></span>` +
    `<span class="card-name">${esc(g.name)}</span>` +
    `<span class="card-power">${esc(abilityName(lang, id))}</span></a></li>`
  );
}

function howToPage(lang: SiteLang): PageSpec {
  const t = TEXT[lang];
  const up = '../';
  const blocks = t.howTo.blocks;
  const tips = blocks[blocks.length - 1];
  const body = `<section class="panel wide">
${img(up, `img/shots/${lang}-02-tap.webp`, t.shotAlt['02-tap'], 'shot side', false)}
<h1>${esc(t.howTo.h1)}</h1>
<p class="lead">${esc(t.howTo.lead)}</p>
</section>
${panels(blocks.slice(0, -1), up, HOWTO_PEEKS)}
${tips ? `<section class="panel reveal peeked wide"><span class="peek" data-blink style="--i:7">${blinker(up, HOWTO_PEEKS[HOWTO_PEEKS.length - 1] ?? 'honey', '')}</span><h2>${esc(tips.h)}</h2>\n<ul>\n${tips.p.map((p) => `<li>${esc(p)}</li>`).join('\n')}\n</ul></section>` : ''}`;
  return {
    lang,
    rel: 'how-to-play.html',
    title: t.howTo.title,
    desc: t.howTo.desc,
    body,
    sky: 'day',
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
  let n = 0;
  const groups = rarities
    .map((r) => {
      const ids = CREATURE_IDS.filter((id) => CREATURES[id].rarity === r);
      return (
        `<section class="panel reveal wide"><h2>${esc(g.rarity[r] ?? r)}</h2>\n<ul class="cards">\n` +
        ids.map((id) => creatureCard(lang, id, '../../', n++)).join('\n') +
        '\n</ul></section>'
      );
    })
    .join('\n');
  const body = `<section class="panel wide">
<nav class="crumbs" aria-label="breadcrumb"><a href="../">${esc(t.nav.home)}</a> › ${esc(t.nav.creatures)}</nav>
<h1>${esc(t.creatures.h1)}</h1>
<p class="lead">${esc(t.creatures.lead)}</p>
</section>
${groups}
<section class="panel reveal wide"><h2>${esc(t.creatures.teamsH)}</h2>
${t.creatures.teams.map((b) => `<h3>${esc(b.h)}</h3>\n${b.p.map((p) => `<p>${esc(p)}</p>`).join('\n')}`).join('\n')}
</section>`;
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
    sky: 'day',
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
  const body = `<article class="panel creature rarity-${CREATURES[id].rarity} wide">
<nav class="crumbs" aria-label="breadcrumb"><a href="../">${esc(t.nav.home)}</a> › <a href="./">${esc(t.nav.creatures)}</a> › ${esc(g.name)}</nav>
<div class="creature-stage" data-blink><i class="glow"></i><i class="glow"></i><div class="pedestal"><i></i></div><span class="breath">${blinker(up, id, `${g.name}, ${dessert}`, false)}</span></div>
<h1>${esc(fill(c.h1, values))}</h1>
<p class="lead">${esc(g.trait)}</p>
<dl class="facts">
<dt>${esc(c.rarity)}</dt><dd>${esc(rarity)}</dd>
<dt>${esc(c.dessert)}</dt><dd>${esc(dessert)}</dd>
</dl>
</article>
<section class="panel reveal"><h2>${esc(c.power)}: ${esc(values.ability)}</h2>
<p>${esc(power.charAt(0).toUpperCase() + power.slice(1))}</p>
<p>${esc(c.perfect)} ${esc(c.mastery)}</p>
</section>
<section class="panel reveal"><h2>${esc(c.get)}</h2>
<ul>
${CREATURES[id].unlock.map((u) => `<li>${esc(unlockText(lang, u))}</li>`).join('\n')}
</ul>
</section>
<section class="panel reveal wide"><h2>${esc(c.about)}</h2>
<dl class="facts">
<dt>${esc(c.character)}</dt><dd>${esc(g.bio.character)}</dd>
<dt>${esc(c.likes)}</dt><dd>${esc(g.bio.likes)}</dd>
<dt>${esc(c.dislikes)}</dt><dd>${esc(g.bio.dislikes)}</dd>
</dl>
</section>
<nav class="pager wide" aria-label="${esc(t.nav.creatures)}">
<a href="${creatureSlug(prev)}.html" rel="prev">← ${esc(GAME[lang].creature[prev].name)}</a>
<a href="./">${esc(c.all)}</a>
<a href="${creatureSlug(next)}.html" rel="next">${esc(GAME[lang].creature[next].name)} →</a>
</nav>`;
  const rel = `creatures/${creatureSlug(id)}.html`;
  const same = dessert === g.name.toLowerCase();
  return {
    lang,
    rel,
    title: fill(same ? c.titleSame : c.title, values),
    desc: fill(same ? c.descSame : c.desc, values),
    body,
    sky: 'day',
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

/** The picture of each zone: its sky (style.css) and pieces of its backdrop from the game. */
function zoneScene(id: string): string {
  const up = '../';
  const p = (key: string, style: string, width: number, cls = ''): string =>
    img(up, `img/bd/${key}.webp`, '', cls, true, width).replace('/>', `style="${style}" />`);
  /** A layer of houses or roofs that repeats along the whole width of the picture. */
  const bandOf = (key: string, tile: string, at: string, opacity = '1', extra = ''): string => {
    size(`img/bd/${key}.webp`);
    return `<span class="band" style="background-image:url(${up}img/bd/${key}.webp);background-size:${tile} auto;background-position:${at};opacity:${opacity}${extra}"></span>`;
  };
  const scenes: Record<string, string> = {
    kitchen:
      p('bd_far_kitchen', 'left:0;bottom:-40px;opacity:.7', 300) +
      p('bd_k_clock', 'right:22%;top:14px', 52) +
      p('bd_k_shelves', 'left:4%;top:70px', 200) +
      p('bd_k_mug', 'left:14%;top:52px', 40) +
      p('bd_k_pot', 'right:6%;bottom:6px', 84),
    showcase:
      p('bd_far_showcase', 'left:-10px;bottom:-110px;opacity:.9', 260) +
      p('bd_s_awning', 'left:0;top:-4px;width:100%;height:auto', 512) +
      p('bd_s_treats', 'right:2%;bottom:-130px', 220) +
      p('bd_s_cake', 'left:56%;bottom:10px', 70, 'drifty'),
    roof:
      p('bd_mountains', 'left:-10px;bottom:-62px;opacity:.75', 300) +
      bandOf('bd_r_far', '170px', '0 34px', '.85') +
      p('bd_r_chimney', 'right:16%;bottom:14px', 34) +
      bandOf('bd_r_mid', '200px', '-30px 44px', '1', ';clip-path:inset(48px 0 0 0)') +
      p('bd_r_rope', 'left:6%;top:30px', 200) +
      p('bd_r_shirt', 'left:16%;top:34px', 34, 'drifty') +
      p('bd_r_sock', 'left:34%;top:34px', 18, 'drifty') +
      p('bd_r_bird', 'right:30%;top:22px', 40, 'drifty') +
      bandOf('bd_r_near', '256px', '0 100%'),
    clouds:
      p('bd_c_far', 'left:-30px;top:-60px', 280) +
      p('bd_c_mid', 'right:-40px;bottom:-110px', 300) +
      p('bd_c_balloon', 'left:58%;top:12px', 70, 'drifty'),
    stars:
      p('bd_t_sparkles', 'left:0;top:0', 300) +
      p('bd_t_sparkles', 'right:0;bottom:-120px', 280) +
      p('bd_t_moon', 'right:12%;top:20px', 96, 'drifty'),
    space:
      p('bd_p_nebula', 'left:-40px;top:-90px;opacity:.5', 340) +
      p('bd_p_sparkles', 'right:0;top:-40px', 280) +
      p('bd_planet_cookie', 'left:12%;top:26px', 96, 'drifty') +
      p('bd_p_satellite', 'right:14%;top:60px', 80),
  };
  return `<div class="zone-sky" aria-hidden="true">${scenes[id] ?? ''}</div>`;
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
    return `<li class="panel zone zone-${id} reveal">${zoneScene(id)}<div class="zone-body"><h2>${String(i + 1)}. ${esc(zoneName(lang, id))}</h2>
<p class="range">${esc(range)}</p>
<p>${esc(z.rules[id])}</p></div></li>`;
  }).join('\n');
  const body = `<section class="panel wide">
${img('../', `img/shots/${lang}-07-space.webp`, t.shotAlt['07-space'], 'shot side', false)}
<nav class="crumbs" aria-label="breadcrumb"><a href="./">${esc(t.nav.home)}</a> › ${esc(t.nav.zones)}</nav>
<h1>${esc(z.h1)}</h1>
<p class="lead">${esc(z.lead)}</p>
</section>
<ol class="zones wide">
${items}
</ol>
${panels(z.after, '../', [], true)}`;
  return {
    lang,
    rel: 'zones.html',
    title: z.title,
    desc: z.desc,
    body,
    sky: 'climb',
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
  const body = `<section class="panel wide">
<nav class="crumbs" aria-label="breadcrumb"><a href="./">${esc(t.nav.home)}</a> › ${esc(t.nav.faq)}</nav>
<h1>${esc(t.faq.h1)}</h1>
<dl class="faq">
${t.faq.items.map((f) => `<dt>${esc(f.q)}</dt>\n<dd>${withMail(esc(f.a))}</dd>`).join('\n')}
</dl>
</section>`;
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
    sky: 'day',
    ld: [
      ld,
      breadcrumbs([
        [t.nav.home, url(lang, '')],
        [t.nav.faq, url(lang, 'faq.html')],
      ]),
    ],
  };
}

/** The root page: x-default, a choice of language; with JavaScript go.js goes on to a language. */
function rootPage(): string {
  const t = TEXT.en;
  const alternates =
    SITE_LANGS.map(
      (l) => `    <link rel="alternate" hreflang="${l}" href="${url(l, '')}" />\n`,
    ).join('') + `    <link rel="alternate" hreflang="x-default" href="${SITE.base}" />\n`;
  const choices = SITE_LANGS.map(
    (l) =>
      `<li><a class="btn" href="${l}/" hreflang="${l}" lang="${l}" data-pick="${l}">${esc(TEXT[l].langName)}</a></li>`,
  ).join('\n');
  const site = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Tippy Treats',
    url: SITE.base,
    inLanguage: [...SITE_LANGS],
  };
  return `<!doctype html>
<html lang="en">
${head({ lang: 'en', title: t.root.title, desc: t.root.desc, canonical: SITE.base, alternates, ogType: 'website', up: '', ld: [site], root: true })}
  <body class="calm">
    <div class="sky sky-calm" aria-hidden="true"></div>
    <main class="root-choice">
      <div class="panel">
        <img src="img/icon-192.png" width="96" height="96" alt="" class="root-icon" />
        <h1>Tippy Treats</h1>
        <p class="lead">${esc(t.root.desc)}</p>
        <p class="lead" lang="ru">${esc(TEXT.ru.root.desc)}</p>
        <ul class="root-langs">
${choices}
        </ul>
        ${storeButtons(t, 'en', 'root', '')}
        <p class="marks">${esc(t.footer.marks)}</p>
      </div>
    </main>
  </body>
</html>
`;
}

function sitemap(specs: readonly PageSpec[]): string {
  const rels = [...new Set(specs.map((s) => s.rel))];
  const entry = (loc: string, rel: string | null): string => {
    const target = rel ?? '';
    const alts =
      SITE_LANGS.map(
        (l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${url(l, target)}" />\n`,
      ).join('') +
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${target ? url('en', target) : SITE.base}" />\n`;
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
