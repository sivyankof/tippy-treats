import { PALETTE } from '../common/palette';
import type { CreatureId } from '../creatures/creatures';

/**
 * The store screenshots (docs/11-release-store.md, section 5): `npm run store:shots` plays the
 * game in a headless browser with a stopped clock, brings it to the moment of each shot and lays a
 * caption plate and a large creature over the frame. Every number of the layout and every caption
 * lives here; nothing of it reaches the game itself.
 */

export type StorePlatform =
  'ios' | 'android' | 'tablet7' | 'tablet10' | 'ios69' | 'ios65' | 'ios63';
export type StoreLang = 'en' | 'ru';

/** The platforms of the first set (the pages as they are). */
export const STORE_PLATFORMS: readonly StorePlatform[] = ['ios', 'android', 'tablet7', 'tablet10'];
/**
 * The platforms of the second App Store set (`--set v2`): iPhone 6.9", 6.5" and 6.3". The last is the
 * screen of `ios` under its own id: the creative assets and the review shot of the purchases go with `ios`.
 */
export const STORE_V2_PLATFORMS: readonly StorePlatform[] = ['ios69', 'ios65', 'ios63'];
const ALL_PLATFORMS: readonly StorePlatform[] = [...STORE_PLATFORMS, ...STORE_V2_PLATFORMS];
export const STORE_LANGS: readonly StoreLang[] = ['en', 'ru'];

export interface StoreDevice {
  /** The browser window in CSS pixels; times `density` it is the size of the shot. */
  cssWidth: number;
  cssHeight: number;
  density: number;
  /** Safe-area insets of the phone (`?safe=top,bottom`), CSS pixels. */
  safeTop: number;
  safeBottom: number;
  userAgent: string;
  /** Folder of the platform's shots inside the output folder. */
  folder: string;
  /** Height of the caption plate, a share of the shot width (the top of its waves). */
  plateHeight: number;
}

const ANDROID_PHONE_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';
/** An Android tablet: Chrome leaves `Mobile` out of the agent string there. */
const ANDROID_TABLET_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel Tablet) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';

/**
 * An Android tablet held upright, `cssWidth` dp wide (a multiple of 9, so the height is whole) at density 2. Google Play takes tablet
 * screenshots only in 16:9 or 9:16, so the window is 9:16: the game fills it with no bars, drawn in
 * the pixels of the tablet. No insets and the plate of the Android phone (the same proportions).
 */
function androidTablet(cssWidth: number, folder: string): StoreDevice {
  return {
    cssWidth,
    cssHeight: (cssWidth * 16) / 9,
    density: 2,
    safeTop: 0,
    safeBottom: 0,
    folder,
    userAgent: ANDROID_TABLET_UA,
    plateHeight: 0.3,
  };
}

const IPHONE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

/** An iPhone screen of `cssWidth` x `cssHeight` points at density 3, the home indicator below. */
function iphone(cssWidth: number, cssHeight: number, safeTop: number, folder: string): StoreDevice {
  return {
    cssWidth,
    cssHeight,
    density: 3,
    safeTop,
    safeBottom: 34,
    folder,
    userAgent: IPHONE_UA,
    plateHeight: 0.33,
  };
}

/** The iPhone 6.3" screen of both sets. */
const IPHONE_63 = iphone(402, 874, 62, 'ios-6.3');

/**
 * iPhone 6.3" (1206 x 2622, the iPhone 16 Pro screen: the size of the App Store Connect block
 * "iPhone with Dynamic Island (medium display)", which it accepts; 1320 x 2868 was rejected), an Android phone of 9:16 (1080 x 1920, the size Google Play asks for)
 * and Android tablets of 7" and 10" for Google Play. The second App Store set adds iPhone 6.9"
 * (1320 x 2868, the iPhone 16 Pro Max screen: the block "iPhone with Dynamic Island (large display)")
 * and 6.5" (1284 x 2778, the iPhone 13 Pro Max screen: "iPhone with Face ID (large display)") and
 * 6.3" again: it goes to the App Store from `ios-6.3`, the first set's shots stay apart in `ios-6.3-v1`.
 * Each is the game drawn in the size of its screen, not one picture squeezed.
 */
export const STORE_DEVICES: Readonly<Record<StorePlatform, StoreDevice>> = {
  ios: { ...IPHONE_63, folder: 'ios-6.3-v1' },
  android: {
    cssWidth: 360,
    cssHeight: 640,
    density: 3,
    // No inset: the game needs 1920 logical pixels of height under the inset, and a 9:16 screen
    // with one would get bars at the sides (a 9:16 phone has no cutout).
    safeTop: 0,
    safeBottom: 0,
    folder: 'android',
    userAgent: ANDROID_PHONE_UA,
    plateHeight: 0.3,
  },
  // 7" (1224 x 2176) and 10" (1620 x 2880): the sides Google Play asks for are 320-3840 and 1080-7680 px.
  tablet7: androidTablet(612, 'play-tablet/7in'),
  tablet10: androidTablet(810, 'play-tablet/10in'),
  ios69: iphone(440, 956, 62, 'appstore-v2/6.9'),
  ios65: iphone(428, 926, 47, 'appstore-v2/6.5'),
  ios63: IPHONE_63,
};

/** Size of a shot of `platform` in pixels. */
export function storeShotSize(platform: StorePlatform): { width: number; height: number } {
  const d = STORE_DEVICES[platform];
  return { width: d.cssWidth * d.density, height: d.cssHeight * d.density };
}

/** The game clock of every shot is stopped at this local time and moves only frame by frame. */
export const STORE_CLOCK = {
  start: '2026-11-20T12:00:00',
  /** One game frame, ms. */
  frameMs: 16,
  /** Seed of `Math.random` (the menus and decorations use it; the runs have their own seeds). */
  randomSeed: 12345,
  /** A shot whose moment has not come after this much game time fails. */
  maxGameMs: 90_000,
  /** How long the face of a big creature keeps its expression (longer than the picture takes). */
  artFaceMs: 60_000,
} as const;

/** The save every shot starts from: a player some weeks in, with nothing personal in it. */
export const STORE_SAVE = {
  installId: 'store-shots',
  coins: 4280,
  berries: 135,
  bakerLevel: 24,
  creatures: {
    honey: 5,
    puff: 4,
    jelly: 5,
    caramel: 4,
    frosty: 3,
    brownie: 3,
    sprinkle: 5,
    ghost: 2,
    twins: 2,
    rainbow: 5,
  } as Readonly<Partial<Record<CreatureId, number>>>,
  team: ['rainbow', 'honey', 'jelly'] as readonly [CreatureId, CreatureId, CreatureId],
  records: { classicHeight: 148, classicScore: 21_450, bestCombo: 23, dailyBest: 52 },
  stats: { runs: 64, totalLayers: 4210, perfects: 912, adsWatched: 9, flies: 30 },
  streak: { count: 6, best: 9 },
  daily: { attemptsUsed: 1, best: 37 },
  /** Finished interstitial-free sessions, so no first-session rule changes a screen. */
  sessions: 30,
} as const;

/** How the in-game director drops the layers before the moment of a shot. */
export type StoreDriver =
  /** Every layer lands in the middle of the tower, `drops` of them. */
  | { kind: 'perfect'; drops: number }
  /** Every layer lands `share` of its width to the right, `drops` of them: a tower that leans and wobbles. */
  | { kind: 'offset'; share: number; drops: number };

/** The moment the frame is taken, after the driver is done. */
export type StoreMoment =
  /** At least `afterMs` after the driver is done, the flying layer is `share` of its width right of the top of the tower, in the open (no cloud or nebula over it or coming). */
  | { kind: 'flying'; share: number; afterMs: number }
  /** The wobble is at least `atLeast` (of `BALANCE.wobble.max`), and the top of the sway is reached. */
  | { kind: 'wobble'; atLeast: number }
  /** `afterMs` after the ability of `creature` went off. */
  | { kind: 'ability'; creature: CreatureId; afterMs: number }
  /** `ms` after the last layer of the driver has landed. */
  | { kind: 'landed'; ms: number }
  /** `waitMs` after the driver is done a flash of lightning comes (the storm weather); the frame is `afterMs` after it. */
  | { kind: 'lightning'; waitMs: number; afterMs: number };

export type StoreScreen = 'collection' | 'daily' | 'shop';

export type StoreStage =
  | {
      kind: 'run';
      /** Query of the game page: seed, team, start height, weather (the debug parameters of docs/08, section 9). */
      query: string;
      driver: StoreDriver;
      moment: StoreMoment;
      /** The HUD is hidden (only the cover, which shows the world behind the title). */
      hideHud?: boolean;
    }
  | { kind: 'screen'; screen: StoreScreen; settleMs: number };

/** A point and size on the shot: `x`, `width` are shares of its width, `y` a share of its height. */
export interface StorePlace {
  x: number;
  y: number;
  width: number;
  /** Turn in degrees, clockwise. */
  angle?: number;
}

/** A face of the big creature (`Reaction` of `objects/creatures/face-state.ts`). */
export type StoreFace = 'joy' | 'wink' | 'horror' | 'panic' | 'gape' | 'none';

export type StoreOverlay =
  | {
      kind: 'creature';
      creature: CreatureId;
      level: number;
      /** The grown look of mastery (a crown, a bow...). */
      grown: boolean;
      face: StoreFace;
      /** A layout without a place has no such creature. */
      place: Readonly<Partial<Record<StorePlatform, StorePlace>>>;
    }
  /** The glossy render of the hero the owner gave (`tippy-icon-hero-transparent.png`): the cover and the feature graphic only. */
  | { kind: 'hero'; place: Readonly<Record<StorePlatform, StorePlace>> };

type FirstShotId =
  'cover' | 'tap' | 'wobble' | 'powers' | 'collect' | 'weather' | 'space' | 'daily';
/** The shots of the second App Store set are `v2-` and the first set's id, or their own. */
export type StoreShotId = FirstShotId | `v2-${FirstShotId | 'tower'}`;

export interface StoreShot {
  id: StoreShotId;
  /** File name without the extension; the number keeps the order of the store page. */
  file: string;
  caption: Readonly<Record<StoreLang, string>>;
  stage: StoreStage;
  overlays: readonly StoreOverlay[];
  /** A higher plate for this shot on a platform: added to the device's `plateHeight` (a share of the width). */
  plateGrow?: Readonly<Partial<Record<StorePlatform, number>>>;
  /** The largest caption, a share of the shot width (`STORE_CAPTION.maxSize` when absent). */
  captionMaxSize?: number;
}

/** The big creatures that peek over the plate (the plate hides their bottom). */
export const PEEK = {
  /** Width of a creature, a share of the shot width. */
  width: 0.46,
  /** Its centre from the side, a share of the shot width. */
  inset: 0.19,
  /** Its centre above the top of the plate, a share of the shot width. */
  rise: 0.11,
  /** Turn away from the middle, degrees. */
  angle: 9,
  /** The one in the middle (the cover) is this much larger. */
  centreScale: 1.15,
} as const;

/** Top of the plate (its wave line), a share of the shot height. */
export function plateTopShare(platform: StorePlatform): number {
  const d = STORE_DEVICES[platform];
  return 1 - (d.plateHeight * d.cssWidth) / d.cssHeight;
}

type PeekSide = 'left' | 'right' | 'centre';

/**
 * A grown creature of level 5 peeking over a corner or the middle of the plate; `rise` overrides
 * `PEEK.rise`, `platforms` names the layouts that have it.
 */
function peek(
  side: PeekSide,
  creature: CreatureId,
  face: StoreFace,
  rise: number = PEEK.rise,
  platforms: readonly StorePlatform[] = ALL_PLATFORMS,
): StoreOverlay {
  const centre = side === 'centre';
  const place = (platform: StorePlatform): StorePlace => {
    const d = STORE_DEVICES[platform];

    const x = { left: PEEK.inset, right: 1 - PEEK.inset, centre: 0.5 }[side];
    const angle = { left: -PEEK.angle, right: PEEK.angle, centre: 0 }[side];
    return {
      x,
      y: plateTopShare(platform) - (rise * d.cssWidth) / d.cssHeight,
      width: PEEK.width * (centre ? PEEK.centreScale : 1),
      angle,
    };
  };
  return {
    kind: 'creature',
    creature,
    level: 5,
    grown: true,
    face,
    place: Object.fromEntries(platforms.map((p) => [p, place(p)])),
  };
}

/** How high the creature of the collection stands over the plate. */
const COLLECT_RISE = 0.05;

/** How high the creatures of the cover stand over the plate (`PEEK.rise`). */
const COVER_SIDE_RISE = 0.2;
const COVER_CENTRE_RISE = 0.08;

/** The eight shots, in the order of the store page. */
export const STORE_SHOTS: readonly StoreShot[] = [
  {
    id: 'cover',
    file: '01-cover',
    caption: { en: 'TIPPY TREATS', ru: 'TIPPY TREATS' },
    stage: {
      kind: 'run',
      query: 'tutorial=0&team=rainbow,sprinkle,jelly&level=5&start=44&seed=4401&weather=sunset',
      driver: { kind: 'perfect', drops: 2 },
      // Right after a landing, before the next layer flies in behind the hero.
      moment: { kind: 'landed', ms: 40 },
      hideHud: true,
    },
    overlays: [
      {
        kind: 'hero',
        place: {
          ios: { x: 0.5, y: 0.3, width: 1.04 },
          android: { x: 0.5, y: 0.3, width: 0.92 },
          tablet7: { x: 0.5, y: 0.3, width: 0.92 },
          tablet10: { x: 0.5, y: 0.3, width: 0.92 },
          ios69: { x: 0.5, y: 0.3, width: 1.04 },
          ios65: { x: 0.5, y: 0.3, width: 1.04 },
          ios63: { x: 0.5, y: 0.3, width: 1.04 },
        },
      },
      // Two higher at the sides behind, one lower in the middle in front: a little crowd.
      peek('left', 'jelly', 'joy', COVER_SIDE_RISE),
      peek('right', 'honey', 'wink', COVER_SIDE_RISE),
      peek('centre', 'rainbow', 'joy', COVER_CENTRE_RISE),
    ],
  },
  {
    id: 'tap',
    file: '02-tap',
    caption: { en: 'TAP TO STACK!', ru: 'КОСНИСЬ И РОНЯЙ!' },
    stage: {
      kind: 'run',
      query: 'tutorial=1&start=5&seed=7',
      driver: { kind: 'perfect', drops: 0 },
      moment: { kind: 'flying', share: 0.12, afterMs: 2400 },
    },
    overlays: [peek('right', 'honey', 'joy')],
  },
  {
    id: 'wobble',
    file: '03-wobble',
    caption: { en: "DON'T LET IT TIP!", ru: 'НЕ ДАЙ ЕЙ УПАСТЬ!' },
    stage: {
      kind: 'run',
      query: 'tutorial=0&team=honey,puff,sprinkle&level=3&start=10&seed=21',
      driver: { kind: 'offset', share: 0.13, drops: 5 },
      moment: { kind: 'wobble', atLeast: 85 },
    },
    overlays: [peek('left', 'jelly', 'horror')],
  },
  {
    id: 'powers',
    file: '04-powers',
    caption: { en: '12 UNIQUE POWERS!', ru: '12 СПОСОБНОСТЕЙ!' },
    stage: {
      kind: 'run',
      query: 'tutorial=0&team=rainbow,caramel,jelly&level=5&start=20&seed=11',
      // Off the middle by more than the perfect tolerance (20 px): on a perfect landing the game
      // writes "Boosted!" and "Perfect!" in one place over each other. The frame is taken when the
      // arc has reached the next layer and paints it in rainbow colours.
      driver: { kind: 'offset', share: 0.05, drops: 99 },
      moment: { kind: 'ability', creature: 'rainbow', afterMs: 550 },
    },
    overlays: [peek('left', 'rainbow', 'wink')],
  },
  {
    id: 'collect',
    file: '05-collect',
    caption: { en: 'COLLECT & LEVEL UP!', ru: 'СОБИРАЙ И ПРОКАЧИВАЙ!' },
    stage: { kind: 'screen', screen: 'collection', settleMs: 1500 },
    // Low: on the shorter Android screen the stars of the third row are right above the plate.
    overlays: [peek('right', 'sprinkle', 'joy', COLLECT_RISE)],
  },
  {
    id: 'weather',
    file: '06-weather',
    caption: { en: 'RAIN & THUNDER!', ru: 'ДОЖДЬ И ГРОЗА!' },
    stage: {
      kind: 'run',
      // The Roof: the storm sky is open there (in the Kitchen it shows only through the small window).
      query: 'tutorial=0&team=honey,frosty,brownie&level=3&start=44&seed=41&weather=storm',
      driver: { kind: 'perfect', drops: 1 },
      moment: { kind: 'lightning', waitMs: 1200, afterMs: 90 },
    },
    overlays: [peek('left', 'frosty', 'gape')],
  },
  {
    id: 'space',
    file: '07-space',
    caption: { en: 'KITCHEN TO SPACE!', ru: 'ОТ КУХНИ ДО КОСМОСА!' },
    stage: {
      kind: 'run',
      query: 'tutorial=0&team=rainbow,ghost,lemon&level=5&start=104&seed=104',
      driver: { kind: 'perfect', drops: 3 },
      moment: { kind: 'flying', share: 0.2, afterMs: 600 },
    },
    overlays: [peek('right', 'ghost', 'joy')],
  },
  {
    id: 'daily',
    file: '08-daily',
    caption: { en: 'NEW TOWER DAILY!', ru: 'НОВАЯ БАШНЯ КАЖДЫЙ ДЕНЬ!' },
    stage: { kind: 'screen', screen: 'daily', settleMs: 1500 },
    // No big creature: the attempts row and the play button stand right above the plate, and a
    // creature low enough to leave them free would show no face. The team cards show three.
    overlays: [],
    // The play button stands under the plate on the taller iPhone screen (the layout spreads its gaps
    // there): the plate rises to hide it whole instead of leaving a sliver of it above the waves.
    plateGrow: { ios: 0.045 },
  },
];

/**
 * The second App Store set (docs/store-listing.md, «Скриншоты App Store v2»): the first three
 * shots are what a search result shows, so they tell the game at a glance (a tall tower of cute
 * cakes, the wobble, the creatures to collect) with larger captions on a higher plate; the logo
 * goes last. The others are the first set's shots in the new sizes.
 */
export const STORE_V2 = {
  /** The largest caption, a share of the shot width (the first set: `STORE_CAPTION.maxSize`). */
  captionMaxSize: 0.13,
  /** The plate is this much higher than the device's (a share of the width), for two large lines. */
  plateGrow: 0.05,
} as const;

function firstShot(id: FirstShotId): StoreShot {
  const shot = STORE_SHOTS.find((s) => s.id === id);
  if (!shot) throw new Error(`no store shot ${id}`);
  return shot;
}

/** A shot of the second set: `base`'s stage and creatures under a new file name and caption (a `v2-` base keeps its id). */
function secondSet(
  base: StoreShot,
  file: string,
  caption: Readonly<Record<StoreLang, string>> = base.caption,
): StoreShot {
  const grow = base.plateGrow?.ios ?? 0;
  return {
    ...base,
    id: base.id.startsWith('v2-') ? base.id : `v2-${base.id as FirstShotId}`,
    file,
    caption,
    captionMaxSize: STORE_V2.captionMaxSize,
    plateGrow: Object.fromEntries(STORE_V2_PLATFORMS.map((p) => [p, STORE_V2.plateGrow + grow])),
  };
}

/** The eight shots of the second set, in the order of the store page. */
export const STORE_SHOTS_V2: readonly StoreShot[] = [
  secondSet(
    {
      id: 'v2-tower',
      file: '',
      caption: { en: '', ru: '' },
      stage: {
        kind: 'run',
        // The Clouds: a bright sky behind a tall tower, the layer flying in above it.
        query: 'tutorial=0&team=rainbow,honey,sprinkle&level=5&start=70&seed=70&weather=clear',
        driver: { kind: 'perfect', drops: 4 },
        // Left of the tower: the marker of the last result stands at the right edge at this height.
        moment: { kind: 'flying', share: -0.3, afterMs: 600 },
      },
      overlays: [peek('left', 'sprinkle', 'joy'), peek('right', 'honey', 'wink')],
    },
    '01-tower',
    { en: 'STACK CUTE CAKES!', ru: 'БАШНЯ ИЗ ТОРТОВ!' },
  ),
  secondSet(firstShot('wobble'), '02-wobble', {
    en: "ONE TAP. DON'T TIP!",
    ru: 'КОСНИСЬ. НЕ УРОНИ!',
  }),
  secondSet(firstShot('collect'), '03-collect', {
    en: 'COLLECT 12 CREATURES',
    ru: 'СОБЕРИ 12 СУЩЕСТВ',
  }),
  // The first set's Russian caption is one long word on one line, smaller than the English one.
  secondSet(firstShot('powers'), '04-powers', { en: '12 UNIQUE POWERS!', ru: '12 СИЛ В ДЕЛЕ!' }),
  secondSet(firstShot('space'), '05-space'),
  secondSet(firstShot('weather'), '06-weather'),
  secondSet(firstShot('daily'), '07-daily'),
  secondSet(firstShot('cover'), '08-cover'),
];

/** The sets of `npm run store:shots -- --set <id>`: their shots and platforms. */
export type StoreSetId = 'v1' | 'v2';
export const STORE_SETS: Readonly<
  Record<StoreSetId, { shots: readonly StoreShot[]; platforms: readonly StorePlatform[] }>
> = {
  v1: { shots: STORE_SHOTS, platforms: STORE_PLATFORMS },
  v2: { shots: STORE_SHOTS_V2, platforms: STORE_V2_PLATFORMS },
};

/** The shot `id` of any set. */
export function findStoreShot(id: string): StoreShot | undefined {
  return [...STORE_SHOTS, ...STORE_SHOTS_V2].find((s) => s.id === id);
}

/** The shop as it is, without a caption: the review screenshot of the in-app purchases (App Store Connect). */
export const STORE_IAP_SHOT = {
  file: 'shop',
  platform: 'ios' as StorePlatform,
  lang: 'en' as StoreLang,
  stage: { kind: 'screen', screen: 'shop', settleMs: 1500 } as StoreStage,
} as const;

/** The caption plate at the bottom of a shot; lengths are shares of the shot width. */
export const STORE_PLATE = {
  /** `PALETTE.accent`. */
  color: '#ff5c8a',
  /** A lighter rim along the waves. */
  rimColor: '#ff8fb0',
  rimWidth: 0.012,
  /** A soft shadow over the frame above the waves. */
  shadowColor: 'rgba(59, 42, 74, 0.28)',
  shadowBlur: 0.03,
  waveAmplitude: 0.02,
  /** Length of one wave. */
  waveLength: 0.5,
  /** Where the first crest is, a share of a wave. */
  wavePhase: 0.25,
} as const;

/** The caption on the plate: Nunito Black, slanted, white with a dark outline. */
export const STORE_CAPTION = {
  /** `PALETTE.textLight` and `PALETTE.textDark`. */
  fill: '#ffffff',
  outline: '#3b2a4a',
  /** Outline width, a share of the font size (drawn outside the letters). */
  outlineWidth: 0.16,
  /** Dark pink drop under the letters, a share of the font size. */
  dropColor: '#c93a68',
  drop: 0.07,
  weight: 900,
  /** The slant of the letters: x moves by this share of y (about 11 degrees). */
  slant: 0.2,
  /** Font size of a one-line caption at most, and the smallest allowed, shares of the shot width. */
  maxSize: 0.105,
  minSize: 0.06,
  /** The text fits this share of the shot width. */
  maxWidth: 0.84,
  /** At most this many lines; a line breaks only between words. */
  maxLines: 2,
  lineHeight: 1.0,
  /** A word of this many letters or fewer goes to the next line with the word after it (no hanging `И`, `ДО`, `&`). */
  glueUpTo: 2,
  /** One more line must make the text this much larger to be worth it (one line at 0.85 of the size of two still wins). */
  moreLinesCost: 0.85,
  /** Room kept free inside the plate: below the lowest point of the waves and above the bottom edge, a share of the shot width. */
  padding: 0.035,
} as const;

/**
 * The feature graphic of Google Play: 1024 x 500, no alpha. Google crops the edges and may put a
 * play button in the middle: the tower and the hero stand left of it, the title right of it.
 */
export const STORE_FEATURE = {
  width: 1024,
  height: 500,
  /**
   * The background: a frame of its own (the bright Showcase street, HUD hidden), its whole width,
   * a band centred at `centreY` of the frame height (above the tower of the frame).
   */
  background: {
    platform: 'ios' as StorePlatform,
    stage: {
      kind: 'run',
      query: 'tutorial=0&team=rainbow,sprinkle,jelly&level=5&start=20&seed=2001&weather=clear',
      driver: { kind: 'perfect', drops: 7 },
      moment: { kind: 'landed', ms: 40 },
      hideHud: true,
    } as StoreStage,
    centreY: 0.25,
  },
  /**
   * A short tower of creatures on the left, as the game draws them (bottom first): centre `x`,
   * the bottom of the lowest at `bottom`, each `width` wide (shares of the width) and `step` above
   * the one below (a share of the height), every other one shifted by `shift` (of the width).
   */
  tower: {
    creatures: [
      { creature: 'rainbow', level: 5, grown: false, face: 'joy' },
      { creature: 'puff', level: 5, grown: false, face: 'wink' },
    ] as ReadonlyArray<{ creature: CreatureId; level: number; grown: boolean; face: StoreFace }>,
    x: 0.25,
    bottom: 0.95,
    width: 0.25,
    step: 0.2,
    shift: 0.015,
  },
  /** The hero standing on the tower: its centre is `rise` (of the height) above the top creature's centre; height a share of the height. */
  hero: { rise: 0.29, height: 0.56 },
  /** The title and the line under it, one block centred at `x`, `centreY` (shares); sizes are shares of the width. */
  text: { x: 0.77, centreY: 0.5, maxWidth: 0.36, gap: 0.02 },
  title: { text: 'TIPPY TREATS', maxSize: 0.12, minSize: 0.06, maxLines: 2 },
  subtitle: {
    text: { en: 'Stack & collect cute desserts', ru: 'Башня из живых десертов' } as Readonly<
      Record<StoreLang, string>
    >,
    maxSize: 0.045,
    minSize: 0.03,
    maxLines: 2,
  },
} as const;

export type StoreCreativeId = 'header' | 'search' | 'universal';

/** A rectangle in pixels: top-left corner and size. */
export interface StoreRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface StoreCreative {
  id: StoreCreativeId;
  width: number;
  height: number;
  /** Apple's art safe area of the placement, pixels of the picture (Creative assets specifications). */
  safe: StoreRect;
}

/**
 * The App Store creative assets (docs/11-release-store.md, section 5): the product page header, the
 * search results picture and the universal one, sizes and art safe areas as Apple's page gives them
 * (checked 2026-11-21). The poster of the feature graphic (its tower, hero and text, the same
 * shares) is laid out inside the safe area; the background fills the rest, where the App Store
 * crops the picture and lays the name and the button over it.
 */
export const STORE_CREATIVES: readonly StoreCreative[] = [
  { id: 'header', width: 3840, height: 1646, safe: { x: 1097, y: 493, width: 1646, height: 661 } },
  { id: 'search', width: 3840, height: 2560, safe: { x: 836, y: 765, width: 2168, height: 1030 } },
  {
    id: 'universal',
    width: 5244,
    height: 2950,
    safe: { x: 1921, y: 660, width: 1402, height: 962 },
  },
];

/** A creature of the decor of the App Store pictures, as the game draws it (level 5, usual look). */
export interface StoreDecorCreature {
  creature: CreatureId;
  face: StoreFace;
}

/** The layouts of the App Store pictures the owner chooses from (docs/11, section 5). */
export type StoreVariant = 'a' | 'b' | 'c';
export const STORE_VARIANTS: readonly StoreVariant[] = ['a', 'b', 'c'];

export const STORE_CREATIVE = {
  /** Folder of the pictures inside the output folder; a variant goes to `variants/<variant>/<id>-<lang>.png`. */
  folder: 'ios',
  variantsFolder: 'variants',
  /** Beside every picture: `-safe` (the safe area alone, 1:1) and `-full` (the whole picture this wide). */
  previewWidth: 1500,
  /** The comparison sheet of variant C (`compare-<id>-<lang>.png`): over each `-full` picture a white band of this height with its label, px. */
  compare: { band: 90, labelSize: 60, labelX: 24 },
  /** Room kept free inside the safe area around the poster, a share of its smaller side. */
  inset: 0.03,
  /**
   * The game's pictures of the background (the showcase tiles, coins, berries, sprinkles) are
   * drawn by the game's own bakers at picture width / `sceneWidth` times their size in the game:
   * vector, at the size they are shown.
   */
  sceneWidth: 1300,
  /**
   * The creatures come from the game as pictures of its 280 px layer; up to `sharpScale` times
   * larger they stay sharp. A creature drawn larger goes out of focus on purpose (a near
   * foreground picture), blurred by `blur` of the picture width.
   */
  sharpScale: 1.8,
  artLayerWidth: 280,
  /** Level of every decor creature (the grown look stays off: the same look as the poster's). */
  level: 5,
  /** Out of focus layers, a share of the picture width: the street behind the glass, the panes, a near picture. */
  blur: { street: 0.0022, panes: 0.0008, near: 0.0035 },
  /**
   * The background, shares of a 512 px tile of the game (`showcase-zone.ts`): the street and the
   * panes tile the whole picture (moved by `offset` of a tile), the awning hangs at the top, the
   * garland under it (`garlandGap` below the awning's scallops, out of the safe area), the shelf of treats stands at the
   * bottom (`bottomGap` of the picture height under it), and more shelves above it while they keep
   * `shelfClear` (of the picture height) from the safe area.
   */
  backdrop: {
    streetOffset: { x: 0.3, y: 0.45 },
    panesOffset: { x: 0.12, y: 0 },
    /** The rows of the tiles that hold the awning (scallops included) and the shelf with the treats, px of a tile. */
    awningRows: [0, 100],
    treatsRows: [300, 416],
    shelfTop: 386,
    garlandGap: 0.04,
    /** How far the garland reaches down (its sag and a bulb), px of the game, and the room it keeps above the safe area (of the height). */
    garlandDepth: 110,
    garlandClear: 0.015,
    bottomGap: 0.03,
    shelfSpacing: 1.35,
    shelfClear: 0.02,
  },
  /**
   * A short tower of creatures on the lowest shelf at each side, outside the safe area: each
   * `width` (a share of the gap beside the safe area, at most `sharpScale` times the layer), its
   * centre `edge` of its width in from the outer edge (below 0.5 a part goes off the picture), each
   * a layer above the one below as in the game's tower, leaning out by `lean` degrees per creature.
   */
  stacks: {
    left: [
      { creature: 'jelly', face: 'joy' },
      { creature: 'honey', face: 'wink' },
      { creature: 'sprinkle', face: 'joy' },
    ] as readonly StoreDecorCreature[],
    right: [
      { creature: 'caramel', face: 'wink' },
      { creature: 'frosty', face: 'joy' },
      { creature: 'brownie', face: 'joy' },
    ] as readonly StoreDecorCreature[],
    width: 0.62,
    edge: 0.32,
    /** The lowest one's picture goes this share of its height below the shelf line (its shadow). */
    sink: 0.1,
    lean: 3,
  },
  /**
   * Glass jars of sweets on the lowest shelf, between the side towers and the safe area: in a row
   * from the safe area outwards, the first one's centre `first` of a jar width off the safe area,
   * each next `spacing` widths further, at most `most` a side and only where they stand clear of the
   * side tower; size in px of the game (scaled like the background); a lid colour each (the
   * palette: accent, second accent, success, coins).
   */
  jars: {
    first: 0.75,
    spacing: 1.2,
    most: 2,
    width: 84,
    height: 112,
    /** Room around the jar for its outline, px of the game. */
    pad: 6,
    lids: [PALETTE.accent, PALETTE.accentSecondary, PALETTE.success, PALETTE.gold],
    glass: 0xd6f0ff,
  },
  /**
   * A layer flying in above the poster's tower, outside the safe area: as wide as the tower's
   * creatures, `gap` of its height above the safe area, turned by `angle` degrees.
   */
  flyer: { creature: 'twins', face: 'joy', gap: 0.12, angle: -8 } as const,
  /**
   * Near pictures at the top corners, out of focus: a layer tumbling past, `width` of the picture
   * height, its centre at `x`, `y` of its own width and height off the corner, turned by `angle`.
   */
  near: [
    { creature: 'ghost', face: 'joy', width: 0.36, x: 0.18, y: 0.32, angle: 14 },
    { creature: 'honey', face: 'joy', width: 0.32, x: 0.2, y: 0.36, angle: -12 },
  ] as ReadonlyArray<StoreDecorCreature & { width: number; x: number; y: number; angle: number }>,
  /**
   * Coins, berries and sprinkles of the game floating outside the safe area, placed by a seeded
   * random stream: so many per million px of the room outside it, each `size` of the picture
   * height, no two closer than `spacing` of their sizes, `clear` (of the height) off the safe area.
   */
  scatter: {
    seed: 'store-creative',
    perMegapixel: { coin: 0.5, berry: 0.4, sprinkle: 3 },
    size: { coin: 0.05, berry: 0.06, sprinkle: 0.022 },
    spacing: 2.2,
    clear: 0.08,
    /** Tries for each item before it is left out. */
    tries: 60,
  },
  /**
   * Variant B: the tower is taller and larger and goes on below the safe area to the lowest
   * shelf, the hero on top of it inside the safe area, the title at the right. Sizes are shares of
   * the height of the poster box (the safe area less the inset); x, of its width.
   */
  b: {
    /** Under the poster's two (`STORE_FEATURE.tower`, at the top), top first, as many as reach the bottom edge (the list repeats). */
    below: [
      { creature: 'honey', face: 'joy' },
      { creature: 'jelly', face: 'wink' },
      { creature: 'caramel', face: 'joy' },
      { creature: 'frosty', face: 'joy' },
      { creature: 'sprinkle', face: 'wink' },
      { creature: 'brownie', face: 'joy' },
    ] as readonly StoreDecorCreature[],
    towerX: 0.27,
    /** Creature width (of the box height, at most `sharpScale` times the layer); they stack a layer apart as in the game. */
    width: 0.62,
    shift: 0.015,
    /** The hero: `height` of the box height, its bottom `sink` of its height below the top creature's centre. */
    hero: { height: 0.74, sink: 0.02, top: 0.045 },
    /** The text block, right of the hero (its left edge is kept off the hero's picture in any case). */
    text: { x: 0.75, centreY: 0.5, maxWidth: 0.44, gap: 0.016 },
    title: { maxSize: 0.11, minSize: 0.05, maxLines: 2 },
    subtitle: { maxSize: 0.042, minSize: 0.025, maxLines: 2 },
  },
  /**
   * Variant C: B made as large as the safe area takes. The hero's drawn part (the render less its
   * empty margin) fills the box from top to bottom with its shadow, at its left edge; the title
   * takes the rest of the width at the right; the tower goes on below as in B. The scene around
   * is larger to match, its small decor thinned out to a few large pieces.
   */
  c: {
    creatives: ['header', 'search'] as readonly StoreCreativeId[],
    /**
     * The hero render (`tippy-icon-hero-transparent.png`) and its drawn part, px of the render (the
     * bounds of its opaque pixels). The compose page measures the file and fails if they differ.
     */
    hero: { width: 1254, height: 1254, ink: { x: 245, y: 193, width: 731, height: 918 } },
    /** Room kept free inside the safe area, a share of its smaller side (the shadows and the outline are inside it). */
    inset: 0.012,
    /** The background pictures are drawn at picture width / `sceneWidth` (B: `STORE_CREATIVE.sceneWidth`). */
    sceneWidth: 900,
    /** The top tower creature's centre is `sink` of the hero's picture height above its bottom, as in B. */
    heroSink: 0.02,
    /** Tower creature width, times the width of the hero's drawn part (at most `sharpScale` times the layer). */
    towerWidth: 1.25,
    /**
     * Pictures whose tower is as wide as the hero's drawn part times this, wider than a game picture
     * stays sharp: the game draws those creatures at its own layer width (`artLayerWidth`, one
     * texture pixel to one picture pixel) and the compose page enlarges them with high-quality
     * smoothing (the picture is shown several times smaller on a phone). Elsewhere `towerWidth`
     * and the sharp limit hold.
     */
    towerEnlarged: { search: 1 } as Readonly<Partial<Record<StoreCreativeId, number>>>,
    /** Between the hero's shadow and the text, a share of the box width. */
    textGap: 0.02,
    /** Between the title and the line under it, a share of the title size (their outlines stay apart). */
    lineGap: 0.2,
    title: { minSize: 0.05, maxLines: 2 },
    /** The line under the title: `ratio` of the title size at most. */
    subtitle: { ratio: 0.4, minSize: 0.02, maxLines: 2 },
    /**
     * The side towers, `scale` times as wide as B's: wider than a game picture stays sharp, so they
     * are a near foreground, evenly out of focus (`blur` of the picture width). The lowest one's
     * body centre is at `base` of the picture height; the centre `edge` of a width in from the
     * outer edge.
     */
    stacks: { scale: 1.75, edge: 0.25, base: 0.96, blur: 0.0022 },
    /** One jar a side at most, right at the safe area (`first` of a jar width off it, see `jars`), where it stands clear of the side tower. */
    jars: { most: 1, first: 0.5 },
    /** The garland is too deep to hang under the larger awning above the safe area: it goes over the awning. */
    garlandOverAwning: true,
    /** No layer flying above the tower: over the larger awning it would cover the garland's bulbs. */
    flyer: false,
    /** A few large coins and berries instead of the scatter, kept off the awning and the garland: how many in a picture, size a share of its height. */
    scatter: {
      count: { coin: 2, berry: 2, sprinkle: 0 },
      size: { coin: 0.075, berry: 0.085, sprinkle: 0.03 },
    },
  },
} as const;

/** The pictures a variant is made in: variant C has no universal picture (it is not used). */
export function variantMakes(variant: StoreVariant, id: StoreCreativeId): boolean {
  return variant !== 'c' || STORE_CREATIVE.c.creatives.includes(id);
}

/** The Google Play icon: the iOS icon scaled down. */
export const STORE_ICON = { size: 512, maxBytes: 1024 * 1024 } as const;
