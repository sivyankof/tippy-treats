/**
 * The shared atlas: small baked pictures that are drawn many times per frame (layer pictures,
 * face parts, shades, glaze drips, toppers, effect sprites, HUD plates) live as frames of a few
 * big textures, so a phone that batches one texture per draw call draws a whole layer in one
 * call (docs/08-architecture.md, section 12).
 */
export const SHARED_ATLAS = {
  /**
   * Size of one atlas page, in pixels; a new page is opened only when the last one is full. One
   * 4096 x 4096 page holds every picture of a run, so the pictures of one frame never sit on two
   * textures (docs/08-architecture.md, section 12, the journal entry of the page size).
   */
  pageWidth: 4096,
  pageHeight: 4096,
  /** Height of the pages on a device whose GPU cannot make a `pageHeight` page (too small a maximum texture size, or the page failed). */
  fallbackPageHeight: 2048,
  /** A WebGL context lost within this many ms after the big page was made counts against it: the pages are rebuilt at the fallback height. */
  bigPageStrikeMs: 5000,
  /** The edge pixels of every picture are repeated this far outwards, so a scaled or cropped picture samples like a texture of its own. */
  extrude: 2,
  /** A picture larger than this on either side keeps a texture of its own. */
  maxSide: 1024,
  /**
   * After a picture leaves a page, the free places of the page are worked out again a few pictures
   * per frame (`RectPacker.tidy`), so the frame that bakes the next picture does not pay for all of them.
   */
  tidyCellsPerFrame: 24,
  /**
   * Texture keys starting with one of these go to the atlas. The far backdrop pictures `bd_mountains` (768 x 540) and
   * `bd_planet_*` (440 x 440) are left out on purpose: together they needed one tall band (544 px, 13% of the page
   * height) the page ran out of at the peak; each costs one more draw call in its zone and nothing else.
   */
  keyPrefixes: [
    'layer_',
    'shade_',
    'glaze_drip_',
    'face_',
    'fx_',
    'tr_',
    'topper_',
    'tray',
    'tempo_',
    'ui_hud_',
    'ui_bar_',
    'ui_plate_chip',
    'ui_icon_',
    'ui_zone_',
    'ui_mastery_',
    'bd_sv_',
    'bd_win',
  ],
  /**
   * Keys under those prefixes that must keep their own texture: `fx_dash` is repeated by a TileSprite; `tr_lap_edge` (4 x 360, a
   * 368 px band for a sliver) and the cloud figure `tr_cloud` (1000 x 360) and the nebula `tr_nebula` (three 1000 x 360 frames) are drawn only in
   * their zones, each a draw call more there, and they would hold two more tall bands.
   */
  ownTexture: ['fx_dash', 'tr_lap_edge', 'tr_cloud', 'tr_nebula'],
} as const;
