import { DEPTH } from '../../common/depth';

/** Draw order of what is laid around the flying layer, derived from the scene depths. */
export const FLYING_FX_DEPTH = {
  /** Speed streaks and the golden trail: behind the layer. */
  behind: DEPTH.flying - 0.5,
  /** The red outline of a rush layer, over the layer and its coats. */
  outline: DEPTH.flyingCoat + 0.5,
  /** The gold outline and the crown of a master's entrance: over the layer and its coats. */
  masterOutline: DEPTH.flyingCoat + 0.52,
  masterCrown: DEPTH.flyingCoat + 0.56,
  /** Sparkles that circle the golden layer. */
  sparkles: DEPTH.flyingCoat + 0.6,
  /** A cloud bank: over everything that belongs to the layer, so that it hides all of it. */
  cloud: DEPTH.flyingCoat + 4,
  /** The two glowing arms of the space nebula, added over its veil. */
  cloudArms: DEPTH.flyingCoat + 4.25,
  /** The twinkling stars of the space nebula, over its puffs. */
  cloudStars: DEPTH.flyingCoat + 4.5,
} as const;
