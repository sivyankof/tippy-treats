/**
 * The run recordings of the site's home page (docs/11-release-store.md, section 9, "Поисковые страницы"):
 *
 *   npx tsx scripts/site/site-video.ts [--url http://localhost:5200/]
 *
 * For every language the game plays a real run by itself (`?bot=`, a fixed seed and team, clear weather)
 * in headless Chromium with the game language of the browser locale. The page clock is stopped and moved
 * frame by frame, so the recording is smooth whatever the speed of the computer. The frames become
 * `site/media/run-<lang>.mp4` (H.264, no sound) through ffmpeg, and the first frame the poster
 * `site/media/run-<lang>.webp`. Needs ffmpeg on the PATH (a tool of this computer, not of the site).
 */
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_LANGS, type SiteImages } from './site-content';

const require = createRequire(import.meta.url);
const tools = require('../dev-tools.cjs') as typeof import('../dev-tools.cjs');

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const MANIFEST = join(ROOT, 'scripts', 'site', 'site-images.json');

/** The run: a bot of small timing error, a team that shows powers early, the same seed each time. */
const RUN_QUERY = '?bot=10&seed=21&team=honey,jelly,sprinkle&weather=clear';
const LOCALES = { en: 'en-US', ru: 'ru-RU' } as const;
const FPS = 30;
const FRAMES = 270;
/** Real time the run plays before the recording starts (the first layers). */
const WARM_MS = 6000;
const VIEW = { width: 390, height: 844 };
const PAGE_TIMEOUT_MS = 120_000;

interface Page {
  goto(url: string, options?: { timeout?: number }): Promise<unknown>;
  waitForFunction(
    fn: () => boolean,
    arg?: unknown,
    options?: { timeout?: number },
  ): Promise<unknown>;
  waitForTimeout(ms: number): Promise<void>;
  screenshot(options: { path: string }): Promise<unknown>;
  evaluate<R, A>(fn: (arg: A) => R | Promise<R>, arg: A): Promise<R>;
  clock: {
    install(): Promise<void>;
    pauseAt(time: number): Promise<void>;
    runFor(ms: number): Promise<void>;
  };
}
interface Browser {
  newContext(options: {
    viewport: { width: number; height: number };
    deviceScaleFactor: number;
    locale: string;
  }): Promise<{ newPage(): Promise<Page>; close(): Promise<void> }>;
  close(): Promise<void>;
}
interface Playwright {
  chromium: { launch(options: { args: string[]; headless: boolean }): Promise<Browser> };
}
interface GameWindow {
  tippyGame?: {
    isBooted: boolean;
    scene: { getScenes(active: boolean): Array<{ sys: { settings: { key: string } } }> };
  };
}

function option(name: string): string | null {
  const at = process.argv.indexOf(name);
  return at === -1 ? null : (process.argv[at + 1] ?? null);
}

async function record(
  browser: Browser,
  base: string,
  lang: (typeof SITE_LANGS)[number],
  dir: string,
): Promise<void> {
  const context = await browser.newContext({
    viewport: VIEW,
    deviceScaleFactor: 2,
    locale: LOCALES[lang],
  });
  try {
    const page = await context.newPage();
    await page.clock.install();
    await page.goto(`${base}${RUN_QUERY}`, { timeout: PAGE_TIMEOUT_MS });
    await page.waitForFunction(
      () => {
        const g = (window as unknown as GameWindow).tippyGame;
        return (
          g?.isBooted === true && g.scene.getScenes(true).some((s) => s.sys.settings.key === 'game')
        );
      },
      undefined,
      { timeout: PAGE_TIMEOUT_MS },
    );
    await page.waitForTimeout(WARM_MS);
    await page.clock.pauseAt(Date.now() + 10);
    for (let i = 0; i < FRAMES; i++) {
      await page.clock.runFor(1000 / FPS);
      await page.screenshot({ path: join(dir, `f${String(i).padStart(4, '0')}.png`) });
    }
  } finally {
    await context.close();
  }
}

async function main(): Promise<void> {
  const playwrightDir = tools.findPlaywright(option('--playwright') ?? undefined);
  if (!playwrightDir) throw new Error('needs Playwright: PLAYWRIGHT_PATH or --playwright <dir>');
  execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
  const playwright = require(playwrightDir) as Playwright;
  const given = option('--url');
  const server = given ? { url: given, stop: () => {} } : await tools.startVite();
  const images = JSON.parse(readFileSync(MANIFEST, 'utf8')) as SiteImages;
  const media = join(ROOT, 'site', 'media');
  mkdirSync(media, { recursive: true });
  try {
    const base = server.url.endsWith('/') ? server.url : `${server.url}/`;
    const browser = await playwright.chromium.launch({ args: tools.gpuArgs(), headless: true });
    try {
      for (const lang of SITE_LANGS) {
        const dir = mkdtempSync(join(tmpdir(), 'tippy-run-'));
        try {
          await record(browser, base, lang, dir);
          const video = join(media, `run-${lang}.mp4`);
          execFileSync('ffmpeg', [
            '-loglevel',
            'error',
            '-y',
            '-framerate',
            String(FPS),
            '-i',
            join(dir, 'f%04d.png'),
            '-vf',
            `scale=${String(VIEW.width)}:-2,format=yuv420p`,
            '-c:v',
            'libx264',
            '-preset',
            'veryslow',
            '-crf',
            '30',
            '-tune',
            'animation',
            '-movflags',
            '+faststart',
            '-an',
            video,
          ]);
          const posterPng = join(dir, 'poster.png');
          execFileSync('ffmpeg', [
            '-loglevel',
            'error',
            '-y',
            '-i',
            join(dir, 'f0000.png'),
            '-vf',
            `scale=${String(VIEW.width)}:-2`,
            posterPng,
          ]);
          const posterContext = await browser.newContext({
            viewport: VIEW,
            deviceScaleFactor: 1,
            locale: 'en-US',
          });
          const page = await posterContext.newPage();
          const webp = await page.evaluate(
            async (src) => {
              const image = new Image();
              image.src = src;
              await image.decode();
              const canvas = document.createElement('canvas');
              canvas.width = image.naturalWidth;
              canvas.height = image.naturalHeight;
              canvas.getContext('2d')?.drawImage(image, 0, 0);
              return {
                url: canvas.toDataURL('image/webp', 0.8),
                width: canvas.width,
                height: canvas.height,
              };
            },
            `data:image/png;base64,${readFileSync(posterPng).toString('base64')}`,
          );
          await posterContext.close();
          writeFileSync(
            join(media, `run-${lang}.webp`),
            Buffer.from(webp.url.split(',')[1] ?? '', 'base64'),
          );
          images[`media/run-${lang}.webp`] = [webp.width, webp.height];
          images[`media/run-${lang}.mp4`] = [webp.width, webp.height];
        } finally {
          rmSync(dir, { recursive: true, force: true });
        }
      }
    } finally {
      await browser.close();
    }
  } finally {
    server.stop();
  }
  const sorted = Object.fromEntries(Object.entries(images).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(MANIFEST, `${JSON.stringify(sorted, null, 2)}\n`);
  console.log('site-video: run-en and run-ru written to site/media');
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
