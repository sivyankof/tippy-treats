/**
 * Frozen texts of a screen (`game/ui/common/text-freeze.ts`): once a screen has settled, its texts are
 * copied onto one sheet and drawn from it, so neighbouring texts share one draw call.
 */
export const TEXT_FREEZE = {
  /** How long a text must stay unchanged before it may be frozen, ms. */
  settleMs: 400,
  /** Time between two looks at the texts of the screen while it waits to settle, ms. */
  scanMs: 100,
  /** The texts waiting to be frozen are frozen at the latest this long after they were first seen, with the texts that have settled, ms. */
  maxWaitMs: 3000,
  /** Most times a screen is frozen (again), so texts that never settle cannot make sheets for ever. */
  maxFreezes: 6,
  /** Pixels per unit a Graphics is copied at (the canvas density of a phone), so it stays as sharp as drawn. */
  graphicsScale: 2,
  /** Width of the sheet, px. */
  sheetWidth: 2048,
  /** Tallest the sheet may grow, px; texts that do not fit stay as they are. */
  sheetMaxHeight: 4096,
  /** Empty pixels kept around every copy so linear sampling never reads a neighbour. */
  gap: 2,
  /** Shelf height step of the sheet packer, px. */
  shelfStep: 8,
} as const;
