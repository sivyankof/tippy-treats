import { BALANCE } from '../../../data/tower/balance';

/** How a piece falls from now on: world y down, px and seconds. */
export interface PieceFall {
  y: number;
  vy: number;
  gravity: number;
  /** Life left, ms. */
  leftMs: number;
  width: number;
}

/** Lowest world y any part of the piece reaches in the rest of its life, however it is turned. */
export function lowestReach({ y, vy, gravity, leftMs, width }: Readonly<PieceFall>): number {
  const t = Math.max(0, leftMs) / 1000;
  const lowest = Math.max(y, y + vy * t + (gravity * t * t) / 2);
  // Half the diagonal of the layer with a layer's height of room around it for what it wears.
  const { height } = BALANCE.layer;
  return lowest + Math.hypot(width / 2, height * 1.5);
}
