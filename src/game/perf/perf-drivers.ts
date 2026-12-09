import { TimingBot } from '../../core/tower/bot';
import { Rng } from '../../core/common/rng';
import type { SimEvent, TowerSim } from '../../core/tower/tower-sim';
import { BALANCE } from '../../data/tower/balance';
import type { PerfDriverSpec } from '../../data/debug/perf';

/** Who drops the layers of a run: the dev bot (`TimingBot`) and the benchmark's drivers all fit. */
export interface DropDriver {
  observe(events: readonly SimEvent[]): void;
  shouldDrop(sim: Pick<TowerSim, 'state' | 'topLayerX' | 'currentModifiers'>): boolean;
}

/** Nobody taps: the flying layer keeps bouncing between the walls. */
export class IdleDriver implements DropDriver {
  observe(): void {}
  shouldDrop(): boolean {
    return false;
  }
}

/**
 * A tap that cannot land on the tower: it waits to be armed, then drops once the layer is far enough
 * to the side. A layer too wide to miss anywhere in its flight is first cut down near the wall; the
 * next, narrow layer is then missed.
 */
export class MissDriver implements DropDriver {
  private armed = false;
  private tapped = false;

  /** From now on the driver taps at the first certain miss. */
  arm(): void {
    this.armed = true;
  }

  /** The miss has been tapped (or a cut-down tap went off the tower). */
  get fired(): boolean {
    return this.tapped;
  }

  observe(events: readonly SimEvent[]): void {
    if (this.armed && events.some((event) => event.type === 'miss' && !event.shielded)) {
      this.tapped = true;
    }
  }

  shouldDrop(sim: Pick<TowerSim, 'state' | 'topLayerX'>): boolean {
    const { flying, phase } = sim.state;
    if (!this.armed || this.tapped || phase !== 'flying' || !flying) return false;
    const offset = Math.abs(flying.x - sim.topLayerX());
    if (offset >= missOffset(flying.width)) {
      this.tapped = true;
      return true;
    }
    if (missReachable(flying.width)) return false;
    return offset >= FLIGHT_REACH_PX - CUT_DOWN_WINDOW_PX;
  }
}

/** `resolveDrop` calls it a miss from `width - missMargin` on; a few pixels more for the sway. */
const MISS_SLACK_PX = 4;
/** How close to the end of its flight a layer too wide to miss is cut down, px. */
const CUT_DOWN_WINDOW_PX = 20;
/** The farthest the flying layer gets from the tray centre: it only travels between the wall centres. */
const FLIGHT_REACH_PX = Math.max(
  BALANCE.tray.centerX - BALANCE.layer.minCenterX,
  BALANCE.layer.maxCenterX - BALANCE.tray.centerX,
);

const missOffset = (layerWidth: number): number =>
  layerWidth - BALANCE.drop.missMargin + MISS_SLACK_PX;

/** Can `MissDriver` tap a miss with a layer this wide at once, without cutting it down first? */
export function missReachable(layerWidth: number): boolean {
  return FLIGHT_REACH_PX >= missOffset(layerWidth);
}

/** Width of the window of `OffsetDriver`, a share of the layer width. */
const OFFSET_WINDOW = 0.06;

/**
 * Taps when the flying layer is off the tower by `share` of its width: a cut of about that size
 * (the cuts segment of the benchmark and the dev hook `window.tippyCut`). `onDrop` is told once the tap is made.
 */
export class OffsetDriver implements DropDriver {
  constructor(
    private readonly share: number,
    private readonly onDrop?: () => void,
  ) {}

  observe(): void {}

  shouldDrop(sim: Pick<TowerSim, 'state' | 'topLayerX'>): boolean {
    const { flying, phase } = sim.state;
    if (phase !== 'flying' || !flying) return false;
    // Only inside a narrow window past the wanted offset: a layer far off the tower would miss.
    const off = Math.abs(flying.x - sim.topLayerX()) / flying.width;
    if (off < this.share || off > this.share + OFFSET_WINDOW) return false;
    this.onDrop?.();
    return true;
  }
}

/** The driver of a segment. */
export function createDriver(spec: PerfDriverSpec, seed: number): DropDriver {
  if (spec.kind === 'bot') return new TimingBot(spec.sdMs, new Rng(seed).fork('bot'));
  if (spec.kind === 'cut') return new OffsetDriver(spec.share);
  return spec.kind === 'miss' ? new MissDriver() : new IdleDriver();
}
