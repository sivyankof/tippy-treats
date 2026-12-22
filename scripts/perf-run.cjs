/* global process, console, window, require, URL, URLSearchParams */
/*
 * The `?perf=1` benchmark from the command line: headless Chromium with an iPhone user agent,
 * 390x844 at scale 3. Prints the header, the table and the budget line of every run, then the
 * median of the runs per segment.
 *
 *   node scripts/perf-run.cjs [--url <page>] [--throttle 4] [--runs 3] [--out <file.json>]
 *     [--only calm,edge] [--fx lite] [--query mastery=master] [--shots <dir>]
 *
 * Without --url it starts its own vite on a free port. --query adds any other parameter of the
 * page. --shots takes the stills (`&still=`) into the directory instead of measuring.
 * See docs/08-architecture.md, section 9.
 */
/* eslint-disable @typescript-eslint/no-require-imports */
const { mkdirSync, writeFileSync } = require('node:fs');
const { dirname, join } = require('node:path');
const { IPHONE_UA, findPlaywright, gpuArgs, parseArgs, startVite } = require('./dev-tools.cjs');

const VIEWPORT = { width: 390, height: 844 };
const SCALE = 3;
const STILLS = ['tower', 'tongue', 'arc'];
/** First load of a cold dev server, and the longest a whole benchmark may take. */
const LOAD_MS = 120_000;
const DONE_MS = 25 * 60_000;
const POLL_MS = 1000;

const { options } = parseArgs(process.argv.slice(2), [
  'url',
  'throttle',
  'runs',
  'out',
  'only',
  'fx',
  'query',
  'shots',
  'playwright',
]);

/** The address of a page with the benchmark parameters on top of those it already has. */
function pageUrl(base, extra) {
  const url = new URL(base);
  const add = (query) =>
    new URLSearchParams(query).forEach((value, key) => url.searchParams.set(key, value));
  url.searchParams.set('perf', '1');
  if (options.query) add(options.query);
  if (options.only) url.searchParams.set('only', options.only);
  if (options.fx) url.searchParams.set('fx', options.fx);
  add(extra);
  return url.href;
}

/** Opens the page on a fresh profile and waits until `window.__tippyPerf.done`. */
async function openAndWait(browser, url, throttle) {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: SCALE,
    isMobile: true,
    hasTouch: true,
    userAgent: IPHONE_UA,
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => console.error(`pageerror: ${error.message}`));
  if (throttle > 1) {
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  }
  await page.goto(url, { timeout: LOAD_MS });
  const until = Date.now() + DONE_MS;
  while (Date.now() < until) {
    // A page in the background is throttled to a few frames per second.
    await page.bringToFront();
    if (await page.evaluate(() => window.__tippyPerf?.done === true)) return { context, page };
    await page.waitForTimeout(POLL_MS);
  }
  throw new Error(`the benchmark did not finish in ${DONE_MS / 60_000} minutes`);
}

function median(values) {
  const known = values.filter((value) => typeof value === 'number').sort((a, b) => a - b);
  if (known.length === 0) return null;
  const middle = known.length >> 1;
  return known.length % 2 ? known[middle] : (known[middle - 1] + known[middle]) / 2;
}

/** The median of the runs per segment, and in how many of them the segment was over the budget. */
function medianTable(reports) {
  const show = (value, decimals) => (value === null ? '-' : value.toFixed(decimals));
  const lines = [
    '| segment | mean ms | p95 ms | worst ms | worst of runs | draws/frame | over |',
    '|---|---|---|---|---|---|---|',
  ];
  for (const { id } of reports[0].segments) {
    const rows = reports.map((report) => report.segments.find((row) => row.id === id));
    const of = (key) => median(rows.map((row) => row[key]));
    const over = reports.filter((report) => report.budget.over.includes(id)).length;
    const worst = Math.max(...rows.map((row) => row.worstMs));
    lines.push(
      `| ${id} | ${show(of('meanMs'), 2)} | ${show(of('p95Ms'), 2)} | ${show(of('worstMs'), 1)} | ${worst.toFixed(1)} | ${show(of('drawCallsMean'), 1)} | ${over}/${reports.length} |`,
    );
  }
  const peaks = reports.map((report) => /peak:([\d.]+)/.exec(report.header)?.[1] ?? '-');
  lines.push(`atlas peak of each run: ${peaks.join(', ')}`);
  return lines.join('\n');
}

async function main() {
  const throttle = Number(options.throttle ?? 1);
  const runs = Number(options.runs ?? 1);
  const playwright = findPlaywright(options.playwright);
  if (!playwright) throw new Error('needs PLAYWRIGHT_PATH or --playwright <package dir>');
  const { chromium } = require(playwright);
  const server = options.url ? { url: options.url, stop: () => {} } : await startVite();
  let browser = null;
  try {
    browser = await chromium.launch({
      args: [...gpuArgs(), '--autoplay-policy=no-user-gesture-required'],
    });
    if (options.shots) {
      mkdirSync(options.shots, { recursive: true });
      for (const still of STILLS) {
        const url = pageUrl(server.url, { still });
        const { context, page } = await openAndWait(browser, url, 1);
        await page.screenshot({ path: join(options.shots, `${still}.png`) });
        await context.close();
      }
      console.log(`perf:run: stills ${STILLS.join(', ')} in ${options.shots}`);
      return;
    }
    const reports = [];
    for (let run = 1; run <= runs; run++) {
      const { context, page } = await openAndWait(browser, pageUrl(server.url, {}), throttle);
      const report = await page.evaluate(() => window.__tippyPerf);
      await context.close();
      reports.push(report);
      console.log(
        `\nrun ${run}/${runs}, x${throttle}: ${report.header}\n${report.table}\n${report.slowFrames ?? ''}`,
      );
    }
    const table = medianTable(reports);
    if (runs > 1) console.log(`\nmedian of ${runs} runs, x${throttle}\n${table}`);
    if (options.out) {
      mkdirSync(dirname(options.out), { recursive: true });
      writeFileSync(options.out, JSON.stringify({ throttle, table, reports }, null, 1));
    }
  } finally {
    await browser?.close();
    server.stop();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
