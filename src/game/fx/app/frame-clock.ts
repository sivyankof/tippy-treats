let stepStartMs = 0;

/** Notes the start of a frame's game step (`bindFrameWork` calls it in PRE_STEP). */
export function markFrameStart(nowMs: number): void {
  stepStartMs = nowMs;
}

/** When the game step of the frame being made started, ms (`performance.now`). */
export function frameStartMs(): number {
  return stepStartMs;
}

/** The work of the frame being made so far, ms: from the start of its game step to now. */
export function frameElapsedMs(): number {
  return performance.now() - stepStartMs;
}
