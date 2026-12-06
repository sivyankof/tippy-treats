/**
 * The pictures of the site's search pages (docs/11-release-store.md, section 9, "Поисковые страницы"):
 *
 *   npx tsx scripts/site/site-art.ts [--assets ../tippy-treats-store-assets] [--url http://localhost:5200/]
 *
 * - `site/img/creatures/<id>-open.webp` and `<id>-blink.webp`: every creature drawn by the game itself
 *   (`window.tippyStore.creatureArt`, the same in-game painter as the App Store pictures) on a transparent
 *   background, eyes open and eyes shut (the blink frame of the pages);
 * - `site/img/bd/<key>.webp`: pieces of the zone backdrops (`SITE_BACKDROPS`), read from the textures the
 *   game bakes for a run in each zone (clear weather);
 * - `site/img/shots/<lang>-<name>.webp`: the App Store screenshots of `npm run store:shots`, made small;
 * - `site/img/og-<lang>.jpg`: the Google Play feature graphic, the picture links show when shared;
 * - `site/img/icon-<size>.png`: the app icon of the store page.
 *
 * Only pictures of the game: nothing is drawn by hand and nothing is downloaded. The browser does the
 * resizing and the WebP / JPEG encoding, so no image tool is needed. Sizes of the written pictures go
 * to `scripts/site/site-images.json` (the generator puts them into width/height of every <img>).
 * Run it again when a creature or a store screenshot changes, then `npx tsx scripts/site/gen-site.ts`.
 */
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CREATURE_IDS } from '../../src/data/creatures/creatures';
import type { CreatureArtSpec } from '../../src/game/debug/store-stage';
import { SITE_BACKDROPS, SITE_SHOTS, SITE_LANGS, type SiteImages } from './site-content';

const require = createRequire(import.meta.url);
const tools = require('../dev-tools.cjs') as typeof import('../dev-tools.cjs');

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const IMG = join(ROOT, 'site', 'img');
const MANIFEST = join(ROOT, 'scripts', 'site', 'site-images.json');

/** Width of a creature picture: twice the largest size a page shows it at. */
const CREATURE_WIDTH = 480;
/** Width of a screenshot: twice the width a page shows it at. */
const SHOT_WIDTH = 520;
const WEBP_QUALITY = 0.82;
const JPEG_QUALITY = 0.86;
const ICON_SIZES = [64, 192] as const;
const PAGE_TIMEOUT_MS = 120_000;
/** Time a zone run gets to bake its backdrop before its textures are read. */
const ZONE_SETTLE_MS = 6000;

interface Page {
  goto(url: string, options?: { timeout?: number }): Promise<unknown>;
  evaluate<R, A>(fn: (arg: A) => R | Promise<R>, arg: A): Promise<R>;
  evaluate<R>(fn: () => R | Promise<R>): Promise<R>;
  waitForTimeout(ms: number): Promise<void>;
  close(): Promise<void>;
  waitForFunction(
    fn: () => boolean,
    arg?: unknown,
    options?: { timeout?: number },
  ): Promise<unknown>;
}
interface Browser {
  newPage(options?: { viewport?: { width: number; height: number } }): Promise<Page>;
  close(): Promise<void>;
}
interface Playwright {
  chromium: { launch(options: { args: string[]; headless?: boolean }): Promise<Browser> };
}
interface ArtWindow {
  tippyStore?: { creatureArt(spec: CreatureArtSpec): Promise<string> };
  tippyGame?: {
    isBooted: boolean;
    scene: { getScenes(active: boolean): unknown[] };
    textures: { getTextureKeys(): string[]; getBase64(key: string): string };
  };
}

/** First layer of a run in each zone: the run bakes that zone's backdrop (docs/02-gameplay.md, section 8). */
const ZONE_STARTS = [1, 25, 45, 65, 85, 105] as const;
/** Faces of the two frames of a creature: eyes open and the happy squint used as a blink. */
const FACES = { open: 'none', blink: 'joy' } as const;

const gameReady = (): boolean => {
  const w = window as unknown as ArtWindow;
  return (
    w.tippyStore !== undefined &&
    w.tippyGame?.isBooted === true &&
    w.tippyGame.scene.getScenes(true).length > 0
  );
};

function option(name: string): string | null {
  const at = process.argv.indexOf(name);
  return at === -1 ? null : (process.argv[at + 1] ?? null);
}

function writeDataUrl(path: string, dataUrl: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64'));
}

/**
 * Re-encodes a picture in the page: `width` (height keeps the proportion; `null` keeps the size),
 * `type` image/webp | image/jpeg | image/png. Returns the data URL and the size.
 */
async function encode(
  page: Page,
  source: string,
  width: number | null,
  type: string,
  quality: number,
): Promise<{ url: string; width: number; height: number }> {
  return page.evaluate(
    async ({ source, width, type, quality }) => {
      const image = new Image();
      image.src = source;
      await image.decode();
      const w = width ?? image.naturalWidth;
      const h = Math.round((image.naturalHeight * w) / image.naturalWidth);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('no 2d context');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(image, 0, 0, w, h);
      return { url: canvas.toDataURL(type, quality), width: w, height: h };
    },
    { source, width, type, quality },
  );
}

const pngUrl = (path: string): string =>
  `data:image/png;base64,${readFileSync(path).toString('base64')}`;

async function main(): Promise<void> {
  const assets = resolve(ROOT, option('--assets') ?? '../tippy-treats-store-assets');
  const playwrightDir = tools.findPlaywright(option('--playwright') ?? undefined);
  if (!playwrightDir) throw new Error('needs Playwright: PLAYWRIGHT_PATH or --playwright <dir>');
  const playwright = require(playwrightDir) as Playwright;
  const given = option('--url');
  const server = given ? { url: given, stop: () => {} } : await tools.startVite();
  const images: SiteImages = {};
  try {
    const base = server.url.endsWith('/') ? server.url : `${server.url}/`;
    const browser = await playwright.chromium.launch({ args: tools.gpuArgs(), headless: true });
    try {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      await page.goto(base, { timeout: PAGE_TIMEOUT_MS });
      await page.waitForFunction(gameReady, undefined, { timeout: PAGE_TIMEOUT_MS });
      for (const creature of CREATURE_IDS) {
        for (const [frame, face] of Object.entries(FACES)) {
          const spec: CreatureArtSpec = {
            creature,
            level: 1,
            grown: false,
            face,
            widthPx: CREATURE_WIDTH,
          };
          const png = await page.evaluate(
            (s) => (window as unknown as ArtWindow).tippyStore!.creatureArt(s),
            spec,
          );
          const out = await encode(page, png, null, 'image/webp', WEBP_QUALITY);
          const name = `img/creatures/${creature}-${frame}.webp`;
          writeDataUrl(join(ROOT, 'site', name), out.url);
          images[name] = [out.width, out.height];
        }
      }
      const wanted = new Set<string>(SITE_BACKDROPS);
      for (const start of ZONE_STARTS) {
        const zone = await browser.newPage({ viewport: { width: 390, height: 844 } });
        await zone.goto(`${base}?start=${String(start)}&weather=clear&seed=7`, {
          timeout: PAGE_TIMEOUT_MS,
        });
        await zone.waitForFunction(gameReady, undefined, { timeout: PAGE_TIMEOUT_MS });
        await zone.waitForTimeout(ZONE_SETTLE_MS);
        const keys = await zone.evaluate(() =>
          (window as unknown as ArtWindow).tippyGame!.textures.getTextureKeys(),
        );
        for (const key of keys.filter((k) => wanted.has(k))) {
          const png = await zone.evaluate(
            (k) => (window as unknown as ArtWindow).tippyGame!.textures.getBase64(k),
            key,
          );
          const out = await encode(zone, png, null, 'image/webp', WEBP_QUALITY);
          const name = `img/bd/${key}.webp`;
          writeDataUrl(join(ROOT, 'site', name), out.url);
          images[name] = [out.width, out.height];
          wanted.delete(key);
        }
        await zone.close();
      }
      if (wanted.size > 0)
        throw new Error(`backdrops the game did not bake: ${[...wanted].join(', ')}`);
      for (const lang of SITE_LANGS) {
        for (const shot of SITE_SHOTS) {
          const source = join(assets, 'screenshots', 'ios', lang, `${shot}.png`);
          const out = await encode(page, pngUrl(source), SHOT_WIDTH, 'image/webp', WEBP_QUALITY);
          const name = `img/shots/${lang}-${shot}.webp`;
          writeDataUrl(join(ROOT, 'site', name), out.url);
          images[name] = [out.width, out.height];
        }
        const feature = join(assets, 'screenshots', 'android', `feature-graphic-${lang}.png`);
        const og = await encode(page, pngUrl(feature), null, 'image/jpeg', JPEG_QUALITY);
        writeDataUrl(join(IMG, `og-${lang}.jpg`), og.url);
        images[`img/og-${lang}.jpg`] = [og.width, og.height];
      }
      const icon = join(assets, 'screenshots', 'android', 'icon-512.png');
      for (const size of ICON_SIZES) {
        const out = await encode(page, pngUrl(icon), size, 'image/png', 1);
        writeDataUrl(join(IMG, `icon-${String(size)}.png`), out.url);
        images[`img/icon-${String(size)}.png`] = [out.width, out.height];
      }
    } finally {
      await browser.close();
    }
  } finally {
    server.stop();
  }
  // Sizes this script does not make (the run recordings of site-video.ts) stay in the manifest.
  const kept = existsSync(MANIFEST)
    ? (JSON.parse(readFileSync(MANIFEST, 'utf8')) as SiteImages)
    : {};
  for (const name of Object.keys(kept)) if (name.startsWith('img/')) delete kept[name];
  const sorted = Object.fromEntries(
    Object.entries({ ...kept, ...images }).sort(([a], [b]) => a.localeCompare(b)),
  );
  writeFileSync(MANIFEST, `${JSON.stringify(sorted, null, 2)}\n`);
  console.log(`site-art: ${String(Object.keys(images).length)} pictures, sizes in ${MANIFEST}`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
