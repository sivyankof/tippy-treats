import { BALANCE } from '../../data/tower/balance';
import { runMissHooks } from '../abilities/run';
import type { RunConfig, SimEvent, SimPhase, TowerState } from './sim-types';

/** How a layer fell: its offset from the top layer's centre (absolute) and its width. */
export interface MissFall {
  dx: number;
  width: number;
}

/** What the sim does after a miss. */
export interface MissOutcome {
  /** Width of the next layer to spawn. */
  nextWidth: number;
  /** `pause` when the shield ate the miss, otherwise the continue offer or the end of the run. */
  next: Extract<SimPhase, 'pause' | 'await_continue' | 'over'>;
}

/**
 * Applies a miss: breaks the combo, lets the brownie shield eat it, or decides between the
 * continue offer and the end of the run. Pushes the `miss` event; the caller enters the phase.
 * `fall` is how the layer fell (carried by the event). `shielded` is the shield of the landing the miss belongs to (a sneeze passes its own), and
 * `shieldLevel` the level of that shield (master effect "Change").
 */
export function applyMiss(
  s: TowerState,
  events: SimEvent[],
  mode: RunConfig['mode'],
  nextWidth: number,
  shielded: boolean,
  fall: MissFall,
  shieldLevel = s.shieldLevel,
): MissOutcome {
  s.combo = 0;
  const emit = (event: SimEvent): number => events.push(event);
  if (shielded) {
    // The shield eats the miss: the run goes on and the same layer (drop miss) comes back,
    // or the narrow layer stays and the next one is restored (sneeze miss). Either way the
    // next layer is at least `shieldRestoreWidth` wide.
    s.shield = 0;
    s.shieldLevel = 0;
    events.push({ type: 'miss', shielded: true, dx: fall.dx, width: fall.width });
    runMissHooks(s, emit, shieldLevel);
    return { nextWidth: Math.max(nextWidth, BALANCE.team.shieldRestoreWidth), next: 'pause' };
  }
  events.push({ type: 'miss', shielded: false, dx: fall.dx, width: fall.width });
  runMissHooks(s, emit, null);
  const canContinue = mode === 'classic' && s.continuesUsed < BALANCE.continues.max;
  return { nextWidth, next: canContinue ? 'await_continue' : 'over' };
}

/** Accepts a continue: the missed layer comes back no narrower than the restore width. */
export function applyContinue(s: TowerState, nextWidth: number): number {
  s.continuesUsed += 1;
  s.wobble = 0;
  return Math.max(nextWidth, BALANCE.continues.restoreWidth);
}
