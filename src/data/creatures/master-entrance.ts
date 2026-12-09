/**
 * The special entrance of a level-5 (master) creature layer (docs/06, "Выход мастера"): a gold
 * outline and a crown-star ride on the layer from its appearance, one gold ring spreads, the face
 * is proud for a moment. On landing the crown hops and breaks into sparks, the outline fades and
 * the two layers below look up at the master. Colours are those of `MASTERY_FRAME`.
 */
export const MASTER_ENTRANCE = {
  textures: {
    /** The gold outline, stretchable sideways: a dark rim, the gold band and a light line (own colours). */
    outline: 'fx_master_outline',
    /** The crown-star of the gold mastery frame, drawn alone (own colours). */
    crown: 'fx_master_crown',
  },
  outline: {
    /** Widths of the three strokes baked on one path: the dark rim, the gold band, the light line. */
    darkWidth: 16,
    goldWidth: 10,
    lightWidth: 3,
    /** The light line runs this far inside the path, towards the layer. */
    lightShift: 2,
    lightAlpha: 0.9,
    /** The outline fades in over this time from the spawn and out over `fadeOutMs` from the landing. */
    fadeInMs: 120,
    fadeOutMs: 300,
  },
  crown: {
    /** Radius of the star in the world, and how far its centre sits above the top edge of the layer. */
    radius: 34,
    rise: 2,
    /** The crown pops in with a spring (`backOut`) over this time. */
    popMs: 160,
    /** Full level: the crown sways by this angle each way along the flight, one swing per period. */
    swayDeg: 6,
    swayPeriodMs: 900,
    /** Full level, on landing: the crown hops this high in this time, then breaks into sparks. */
    hopPx: 44,
    hopMs: 200,
    /** The crown ends the hop this share of its size. */
    hopEndScale: 0.7,
    /** Lite level, on landing: the crown fades in this time where it is. */
    fadeMs: 200,
  },
  ring: {
    /** The gold ring that spreads from the layer on the appearance (the ring of a perfect drop, in gold). */
    scale: 1.15,
  },
  /** The face of the flying layer is proud (the "joy" face) for this long from the appearance. */
  proudMs: 500,
  /** On landing, the layers right below the master look up at it for `lookMs`, then look pleased for `joyMs`. */
  admire: { layers: 2, lookMs: 650, joyMs: 450 },
  /** Full level, on landing: sparks of the broken crown (the same shape as a particle style). */
  sparks: {
    count: 3,
    directionDeg: -90,
    style: {
      speed: [150, 280],
      gravity: 520,
      drag: 1.1,
      spin: [-200, 200],
      scale: [0.8, 1.2],
      scaleTo: 0.1,
      alpha: 1,
      holdShare: 0.4,
      lifeMs: [380, 560],
      spreadDeg: 150,
      tiltDeg: 0,
    },
  },
} as const;
