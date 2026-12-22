import * as Phaser from 'phaser';
import { APP_SHELL } from '../../data/app/app-shell';
import type { AppShellService, BarEdge, BarIcons } from '../../services/app-shell/types';
import { contrastRatio } from '../../util/color';
import { safeBand } from './safe-area';

const cfg = APP_SHELL.statusBar;
const WHITE = 0xffffff;
const BLACK = 0x000000;
const EDGES: readonly BarEdge[] = ['top', 'bottom'];

/** The dark veils that dim the screen under a window (`createDimOverlay`), while they exist. */
const veils = new Set<Phaser.GameObjects.Rectangle>();
/** The colour of the run sky at an edge of the screen, per run scene that shows one. */
const skies = new Map<Phaser.Scene, (edge: BarEdge) => number>();

/** Counts a dark veil while it exists; it stops counting when it is destroyed. */
export function watchVeil<T extends Phaser.GameObjects.Rectangle>(veil: T): T {
  veils.add(veil);
  veil.once(Phaser.GameObjects.Events.DESTROY, () => veils.delete(veil));
  return veil;
}

/** A run scene tells what colour its sky has at the top and at the bottom, until the scene shuts down. */
export function watchRunSky(scene: Phaser.Scene, colorAt: (edge: BarEdge) => number): void {
  skies.set(scene, colorAt);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => skies.delete(scene));
}

/** Icons that read best over `color`: the one of white and black with more contrast. */
export function barIconsOver(color: number): BarIcons {
  return contrastRatio(color, WHITE) >= contrastRatio(color, BLACK) ? 'light' : 'dark';
}

/** On screen: running or paused under a window, and not hidden or asleep. */
function onShow(scene: Phaser.Scene): boolean {
  const sys = scene.sys;
  return sys.isVisible() && (sys.isActive() || sys.isPaused());
}

function veilDims(veil: Phaser.GameObjects.Rectangle): boolean {
  return (
    veil.visible &&
    veil.alpha * veil.fillAlpha >= cfg.veilDarkness &&
    veil.scene !== undefined &&
    onShow(veil.scene)
  );
}

/**
 * What stands under the bar at `edge` now: a dimmed screen (pause, a window, the results) and a dark
 * run sky (Stars, Space, a night or a storm) want light icons; the menus (the bright kitchen) and
 * a light sky want dark ones. With no inset at the edge the page does not reach under the bar
 * (Capacitor keeps an Android WebView older than 140 between the bars): the bar stands over the
 * dark background of the app and always wants light icons.
 */
export function currentBarIcons(edge: BarEdge): BarIcons {
  if (safeBand()[edge] === 0) return 'light';
  for (const veil of veils) if (veilDims(veil)) return 'light';
  for (const [scene, colorAt] of skies) if (onShow(scene)) return barIconsOver(colorAt(edge));
  return 'dark';
}

/**
 * Lets a new colour through only after `holdChecks` looks in a row agree on it (the first look
 * goes through at once): a window that opens and closes in a moment does not blink the bar.
 */
export class BarIconsHold {
  private shown: BarIcons | null = null;
  private pending: BarIcons | null = null;
  private count = 0;

  constructor(private readonly holdChecks: number) {}

  /** The icons to set now, `null` while nothing changes. */
  next(seen: BarIcons): BarIcons | null {
    if (this.shown === null || seen === this.shown) {
      const first = this.shown === null;
      this.shown = seen;
      this.pending = null;
      this.count = 0;
      return first ? seen : null;
    }
    if (seen !== this.pending) {
      this.pending = seen;
      this.count = 0;
    }
    this.count++;
    if (this.count < this.holdChecks) return null;
    this.shown = seen;
    this.pending = null;
    this.count = 0;
    return seen;
  }
}

/** Keeps the icons of both system bars in step with the screen (the app only; the browser keeps its own). */
export function followStatusBar(shell: AppShellService, read = currentBarIcons): () => void {
  if (!shell.native) return () => undefined;
  const holds = EDGES.map((edge) => ({ edge, hold: new BarIconsHold(cfg.holdChecks) }));
  const check = (): void => {
    for (const { edge, hold } of holds) {
      const icons = hold.next(read(edge));
      if (icons) shell.setBarIcons(edge, icons);
    }
  };
  check();
  const timer = setInterval(check, cfg.checkMs);
  return () => clearInterval(timer);
}
