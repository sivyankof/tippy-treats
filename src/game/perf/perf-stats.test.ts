import { describe, expect, it } from 'vitest';
import {
  budgetOver,
  isAutomatedBrowser,
  budgetVerdict,
  formatBudgetLine,
  formatContext,
  formatHeader,
  formatTable,
  percentile,
  SegmentSamples,
  summaryRows,
  type SegmentStats,
} from './perf-stats';

describe('percentile', () => {
  it('takes the nearest rank', () => {
    const sorted = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    expect(percentile(sorted, 0.95)).toBe(10);
    expect(percentile(sorted, 0.5)).toBe(5);
    expect(percentile(sorted, 0.1)).toBe(1);
  });

  it('is 0 for no frames and clamps the share', () => {
    expect(percentile([], 0.95)).toBe(0);
    expect(percentile([3, 4], 0)).toBe(3);
    expect(percentile([3, 4], 2)).toBe(4);
  });
});

describe('SegmentSamples', () => {
  it('sums up mean, p95 and worst of the frames', () => {
    const samples = new SegmentSamples();
    for (let i = 1; i <= 100; i++) samples.add(i, 10, 1000 + i * 10);
    const stats = samples.summary('calm', 0.95);
    expect(stats.frames).toBe(100);
    expect(stats.meanMs).toBeCloseTo(50.5);
    expect(stats.p95Ms).toBe(95);
    expect(stats.worstMs).toBe(100);
    expect(stats.drawCallsMean).toBe(10);
    expect(stats.intervalMeanMs).toBeCloseTo(10);
    expect(stats.intervalP95Ms).toBe(10);
    expect(stats.wallMs).toBe(990);
    expect(stats.fps).toBeCloseTo(100);
  });

  it('grows past its first capacity', () => {
    const samples = new SegmentSamples();
    for (let i = 0; i < 10000; i++) samples.add(1, null, i);
    const stats = samples.summary('x', 0.95);
    expect(stats.frames).toBe(10000);
    expect(stats.meanMs).toBe(1);
  });

  it('reports no draw calls when one frame could not count them', () => {
    const samples = new SegmentSamples();
    samples.add(1, 5, 0);
    samples.add(1, null, 16);
    expect(samples.summary('x', 0.95).drawCallsMean).toBeNull();
  });

  it('measures the gaps between frames, not the first frame', () => {
    const samples = new SegmentSamples();
    for (const at of [100, 116, 132, 200]) samples.add(1, null, at);
    const stats = samples.summary('x', 0.95);
    expect(stats.intervalMeanMs).toBeCloseTo(100 / 3);
    expect(stats.intervalP95Ms).toBe(68);
  });

  it('keeps the gaps when the capacity grows', () => {
    const samples = new SegmentSamples();
    for (let i = 0; i < 5000; i++) samples.add(1, null, i * 2);
    expect(samples.summary('x', 0.95).intervalMeanMs).toBe(2);
  });

  it('sums up the frames of a zone cross-fade apart', () => {
    const samples = new SegmentSamples();
    samples.add(3, 30, 0);
    samples.add(9, 52, 16, true);
    samples.add(4, 48, 32, true);
    samples.add(20, 31, 48);
    const stats = samples.summary('transition-80', 0.95);
    expect(stats.fade).toEqual({
      frames: 2,
      drawsMax: 52,
      drawsMean: 50,
      calmDrawsMean: 31,
      worstMs: 9,
    });
    expect(stats.worstMs).toBe(20);
  });

  it('holds the fade to the busier of the quiet runs before and after it', () => {
    const samples = new SegmentSamples();
    samples.add(1, 30, 0);
    samples.add(1, 32, 16);
    samples.add(1, 45, 32, true);
    samples.add(1, 38, 48);
    samples.add(1, 40, 64);
    expect(samples.summary('transition-40', 0.95).fade?.calmDrawsMean).toBe(39);
  });

  it('has no fade stats without a cross-fade, and no fade draws when one was not counted', () => {
    const plain = new SegmentSamples();
    plain.add(1, 10, 0);
    expect(plain.summary('x', 0.95).fade).toBeNull();
    const uncounted = new SegmentSamples();
    uncounted.add(1, null, 0, true);
    expect(uncounted.summary('x', 0.95).fade?.drawsMax).toBeNull();
  });

  it('is all zeros for an empty window', () => {
    const stats = new SegmentSamples().summary('x', 0.95);
    expect(stats).toMatchObject({
      frames: 0,
      meanMs: 0,
      p95Ms: 0,
      worstMs: 0,
      intervalMeanMs: 0,
      intervalP95Ms: 0,
      fps: 0,
    });
    expect(stats.drawCallsMean).toBeNull();
  });
});

describe('formatTable', () => {
  it('prints a markdown row per segment', () => {
    const row = new SegmentSamples();
    row.add(2, 12, 0);
    row.add(4, 14, 16);
    const text = formatTable([row.summary('calm', 0.95, 'ok')], 2);
    const lines = text.split('\n');
    expect(lines).toHaveLength(3);
    expect(lines[2]).toBe('| calm | 3.00 | 4.00 | 4.00 | 16.00 | 16.00 | 2 | 13.0 | 62.5 | ok |');
  });
});

function stats(over: Partial<SegmentStats>): SegmentStats {
  return {
    id: 'calm',
    frames: 100,
    meanMs: 3,
    p95Ms: 4,
    worstMs: 10,
    intervalMeanMs: 16,
    intervalP95Ms: 17,
    drawCallsMean: 30,
    wallMs: 1600,
    fps: 60,
    note: '',
    ...over,
  };
}

describe('budget', () => {
  it('holds light and heavy segments to different draw call limits', () => {
    expect(budgetOver(stats({ id: 'calm', drawCallsMean: 41 })).draws).toBe(true);
    expect(budgetOver(stats({ id: 'calm', drawCallsMean: 40 })).draws).toBe(false);
    expect(budgetOver(stats({ id: 'tower', drawCallsMean: 59 })).draws).toBe(false);
    expect(budgetOver(stats({ id: 'tower', drawCallsMean: 61 })).draws).toBe(true);
  });

  it('holds a transition segment to its own worst frame and to the cross-fade draws', () => {
    expect(budgetOver(stats({ id: 'transition-80', worstMs: 12 })).worst).toBe(false);
    expect(budgetOver(stats({ id: 'transition-80', worstMs: 13 })).worst).toBe(true);
    expect(budgetOver(stats({ id: 'tower', worstMs: 13 })).worst).toBe(false);
    const fade = { frames: 90, drawsMax: 61, drawsMean: 40, calmDrawsMean: 38, worstMs: 5 };
    expect(budgetOver(stats({ id: 'transition-80', fade })).fadeDraws).toBe(true);
    expect(
      budgetOver(stats({ id: 'transition-80', fade: { ...fade, drawsMax: 60 } })).fadeDraws,
    ).toBe(false);
    // The mean of the fade may stand at most 6 over the quiet frames around it.
    const near = { ...fade, drawsMax: 50, drawsMean: 44, calmDrawsMean: 38 };
    expect(budgetOver(stats({ id: 'transition-80', fade: near })).fadeDraws).toBe(false);
    expect(
      budgetOver(stats({ id: 'transition-80', fade: { ...near, drawsMean: 44.1 } })).fadeDraws,
    ).toBe(true);
    expect(
      budgetOver(stats({ id: 'transition-80', fade: { ...near, calmDrawsMean: null } })).fadeDraws,
    ).toBe(false);
    expect(budgetOver(stats({ fade: null })).fadeDraws).toBe(false);
  });

  it('puts the cross-fade into the note', () => {
    const row = stats({
      id: 'transition-40',
      note: 'run ended early',
      fade: { frames: 90, drawsMax: 64, drawsMean: 41.2, calmDrawsMean: 36, worstMs: 6.2 },
    });
    expect(formatTable([row], 1).split('\n')[2]).toBe(
      '| transition-40 ! | 3.0 | 4.0 | 10.0 | 16.0 | 17.0 | 100 | 30.0 | 60.0 | fade 90 frames, draws mean 41.2 max 64!, calm 36.0, worst 6.2 ms, run ended early |',
    );
  });

  it('skips the draw calls of a segment that has no count', () => {
    expect(budgetOver(stats({ drawCallsMean: null })).draws).toBe(false);
  });

  it('holds a segment to its own draw limit when it has one', () => {
    expect(budgetOver(stats({ id: 'home', drawCallsMean: 70 })).draws).toBe(false);
    expect(budgetOver(stats({ id: 'home', drawCallsMean: 80 })).draws).toBe(true);
    expect(budgetOver(stats({ id: 'shop', drawCallsMean: 130 })).draws).toBe(false);
  });

  it('marks the values over and the row', () => {
    const lines = formatTable([stats({ meanMs: 9, worstMs: 60, intervalMeanMs: 20 })], 1).split(
      '\n',
    );
    expect(lines[2]).toBe('| calm ! | 9.0! | 4.0 | 60.0! | 20.0! | 17.0 | 100 | 30.0 | 60.0 |  |');
  });

  it('leaves a row within the budget unmarked', () => {
    expect(formatTable([stats({})], 1)).not.toContain('!');
  });

  it('gives the verdict line', () => {
    expect(formatBudgetLine(budgetVerdict([]))).toBe('budget: ok');
    expect(formatBudgetLine(budgetVerdict([stats({})]))).toBe('budget: ok');
    const rows = [
      stats({ id: 'edge', meanMs: 9 }),
      stats({ id: 'tower' }),
      stats({ id: 'space', worstMs: 51 }),
    ];
    expect(budgetVerdict(rows)).toEqual({ ok: false, over: ['edge', 'space'] });
    expect(formatBudgetLine(budgetVerdict(rows))).toBe('budget: over in 2 segments (edge, space)');
    expect(formatBudgetLine(budgetVerdict([stats({ meanMs: 9 })]))).toBe(
      'budget: over in 1 segment (calm)',
    );
  });
});

describe('automated browser', () => {
  it('detects webdriver and a headless user agent', () => {
    expect(isAutomatedBrowser({ webdriver: true, userAgent: 'iPhone' })).toBe(true);
    expect(isAutomatedBrowser({ userAgent: 'Mozilla HeadlessChrome/120' })).toBe(true);
    expect(isAutomatedBrowser({ webdriver: false, userAgent: 'iPhone' })).toBe(false);
    expect(isAutomatedBrowser({})).toBe(false);
  });

  it('detects a phone user agent on a desktop platform or without touch', () => {
    const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)';
    expect(isAutomatedBrowser({ userAgent: iphone, platform: 'Win32' })).toBe(true);
    expect(isAutomatedBrowser({ userAgent: iphone, userAgentData: { platform: 'Linux' } })).toBe(
      true,
    );
    expect(isAutomatedBrowser({ userAgent: iphone, platform: 'iPhone', maxTouchPoints: 0 })).toBe(
      true,
    );
    expect(isAutomatedBrowser({ userAgent: iphone, platform: 'iPhone', maxTouchPoints: 5 })).toBe(
      false,
    );
    expect(
      isAutomatedBrowser({
        userAgent: 'Mozilla/5.0 (Linux; Android 14)',
        platform: 'Linux armv8l',
        userAgentData: { platform: 'Android' },
        maxTouchPoints: 5,
      }),
    ).toBe(false);
    expect(
      isAutomatedBrowser({ userAgent: 'Mozilla/5.0 (Windows NT 10.0)', platform: 'Win32' }),
    ).toBe(false);
  });

  it('keeps the interval out of the verdict and the marks, but still checks the rest', () => {
    const slow = stats({ intervalMeanMs: 20 });
    expect(budgetOver(slow).interval).toBe(true);
    expect(budgetOver(slow, true).interval).toBe(false);
    expect(budgetVerdict([slow])).toEqual({ ok: false, over: ['calm'] });
    expect(budgetVerdict([slow], true)).toEqual({ ok: true, over: [] });
    expect(formatTable([slow], 1, true)).not.toContain('!');
    expect(budgetVerdict([stats({ intervalMeanMs: 20, meanMs: 9 })], true).ok).toBe(false);
    expect(budgetVerdict([stats({ drawCallsMean: 99 })], true).ok).toBe(false);
  });
});

describe('formatHeader', () => {
  it('names the canvas, the density and what was changed for the run', () => {
    const line = formatHeader({
      fx: 'full',
      canvas: { width: 780, height: 1688 },
      css: { width: 390, height: 843.9 },
      devicePixelRatio: 3,
      densityCap: 2,
      textureUnits: 1,
      maxTextureUnits: 16,
      hidden: ['bg', 'hud'],
      automated: false,
    });
    expect(line).toBe(
      'fx=full canvas=780x1688px css=390x844 dpr=3 density=2.00 cap=2 units=1/16 gl=- hidden=nobg,nohud intervals: counted (device)',
    );
  });

  it('prints the attributes the context really has', () => {
    const line = formatHeader({
      fx: 'full',
      canvas: { width: 780, height: 1688 },
      css: { width: 390, height: 844 },
      devicePixelRatio: 3,
      densityCap: 2,
      textureUnits: 1,
      maxTextureUnits: 16,
      hidden: [],
      context: { antialias: false, stencil: false, depth: true, powerPreference: 'low-power' },
      automated: true,
    });
    expect(line).toContain('units=1/16 gl=aa:0,stencil:0,depth:1,power:low-power hidden=-');
  });

  it('names what the game asked for and did not get, and nothing when it got all of it', () => {
    const context = { antialias: true, stencil: false, depth: true, powerPreference: 'default' };
    const asked = { antialias: true, stencil: true, depth: true, powerPreference: 'default' };
    expect(formatContext(context, asked)).toBe(
      'gl=aa:1,stencil:0,depth:1,power:default ask=stencil:1',
    );
    expect(formatContext({ ...context, stencil: true }, asked)).toBe(
      'gl=aa:1,stencil:1,depth:1,power:default',
    );
    expect(
      formatContext(context, { ...asked, antialias: false, powerPreference: 'low-power' }),
    ).toBe('gl=aa:1,stencil:0,depth:1,power:default ask=aa:0,stencil:1,power:low-power');
    expect(formatContext(null, asked)).toBe('gl=-');
  });

  it('names the weather and the place when it is given them', () => {
    const line = formatHeader({
      fx: 'full',
      canvas: { width: 780, height: 1688 },
      css: { width: 390, height: 844 },
      devicePixelRatio: 2,
      densityCap: 2,
      textureUnits: 1,
      maxTextureUnits: 16,
      hidden: [],
      automated: true,
      look: { weather: 'rain', place: 'shop' },
    });
    expect(line).toContain('hidden=- weather=rain place=shop intervals: reference');
  });

  it('marks what was left as it is', () => {
    const line = formatHeader({
      fx: 'lite',
      canvas: { width: 1080, height: 2337 },
      css: { width: 0, height: 0 },
      devicePixelRatio: 1,
      densityCap: null,
      textureUnits: 16,
      maxTextureUnits: 16,
      hidden: [],
      automated: true,
    });
    expect(line).toBe(
      'fx=lite canvas=1080x2337px css=0x0 dpr=1 density=0.00 cap=- units=16/16 gl=- hidden=- intervals: reference (automated)',
    );
  });
});

describe('atlas peak', () => {
  it('passes on one page with enough spare and fails on a second page or too little spare', async () => {
    const { atlasOk, formatAtlas } = await import('./perf-stats');
    expect(atlasOk({ pages: 1, usedShare: 0.75 })).toBe(true);
    expect(atlasOk({ pages: 1, usedShare: 0.9 })).toBe(false);
    expect(atlasOk({ pages: 2, usedShare: 0.5 })).toBe(false);
    expect(formatAtlas({ pages: 1, usedShare: 0.75 })).toBe('atlas=pages:1 peak:0.75 spare:0.25');
    expect(formatAtlas({ pages: 2, usedShare: 0.9 })).toBe('atlas=pages:2 peak:0.90 spare:0.10!');
  });
});

describe('summaryRows', () => {
  it('gives draws, worst frame and fps per segment with the values over the budget flagged', () => {
    const [calm, tower] = summaryRows(
      [
        stats({ id: 'calm', drawCallsMean: 41.26, worstMs: 9.5, fps: 59.94 }),
        stats({ id: 'tower', drawCallsMean: null, worstMs: 51, intervalMeanMs: 19 }),
      ],
      1,
    );
    expect(calm).toEqual({
      id: 'calm',
      draws: '41.3',
      worst: '9.5',
      fps: '59.9',
      over: { draws: true, worst: false, fps: false, any: true },
    });
    expect(tower?.draws).toBe('-');
    expect(tower?.over).toEqual({ draws: false, worst: true, fps: true, any: true });
  });

  it('never flags the fps of an automated browser and counts the cross-fade draws and the mean', () => {
    const fade = { frames: 90, drawsMax: 61, drawsMean: 40, calmDrawsMean: 38, worstMs: 5 };
    const [row] = summaryRows([stats({ id: 'transition-80', fade, intervalMeanMs: 30 })], 2, true);
    expect(row?.over).toEqual({ draws: true, worst: false, fps: false, any: true });
    const [slow] = summaryRows([stats({ meanMs: 9 })], 2);
    expect(slow?.over.any).toBe(true);
    expect(slow?.over.draws || slow?.over.worst || slow?.over.fps).toBe(false);
  });
});
