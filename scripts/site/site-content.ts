/**
 * The words of the site's search pages (docs/11-release-store.md, section 9, "Поисковые страницы").
 * The names, characters and powers of the creatures and the names of the zones come from the game
 * (`src/i18n`, `src/data`), so a page never says what the game does not; this file holds only what
 * the game has no string for. Facts here follow docs/02, 03, 04 and 05: change them together.
 */
import type { CreatureId } from '../../src/data/creatures/creatures';
import type { ZoneId } from '../../src/data/zones/zones';

/** The languages of the site: the languages of the game (`LANGS`, the test keeps them equal), English first. */
export const SITE_LANGS = ['en', 'ru'] as const;
export type SiteLang = (typeof SITE_LANGS)[number];

/** App Store id of the game (the store page and the Smart App Banner). */
export const APP_STORE_ID = '6835430596';
/** App Store provider token: `pt` of a campaign link (App Store Connect → App Analytics → Campaigns). */
export const APP_STORE_PROVIDER = '129372124';
/** Google Play package (`appId` of capacitor.config.json). */
export const PLAY_PACKAGE = 'app.tippytreats.game';
/**
 * GoatCounter site code (`<code>.goatcounter.com`): page views and clicks on the store buttons.
 * Empty, the pages load no counter (the buttons still carry their event names).
 */
export const GOATCOUNTER_CODE = 'tippytreats';
/** Store names now in App Store Connect (structured data); change them with the chosen variant of docs/store-listing.md. */
export const STORE_NAMES = {
  en: 'Tippy Treats: Stack Tower',
  ru: 'Tippy Treats: башня десертов',
} as const;
/** Date of the texts: goes into the sitemap; change it when the texts of the pages change. */
export const UPDATED = '2026-12-23';

/** App Store screenshots (`npm run store:shots`) the pages show, in this order. */
export const SITE_SHOTS = [
  '02-tap',
  '03-wobble',
  '04-powers',
  '05-collect',
  '07-space',
  '08-daily',
] as const;

/** Pieces of the zone backdrops the pages draw their skies from (game texture keys, `site-art.ts`). */
export const SITE_BACKDROPS = [
  'bd_k_tiles',
  'bd_k_shelves',
  'bd_k_clock',
  'bd_k_mug',
  'bd_k_pot',
  'bd_k_utensils',
  'bd_far_kitchen',
  'tr_cloud',
  'bd_far_showcase',
  'bd_s_awning',
  'bd_s_treats',
  'bd_s_cake',
  'bd_r_far',
  'bd_r_mid',
  'bd_r_near',
  'bd_r_chimney',
  'bd_r_pipes',
  'bd_r_rope',
  'bd_r_shirt',
  'bd_r_sock',
  'bd_mountains',
  'bd_r_bird',
  'bd_c_far',
  'bd_c_mid',
  'bd_c_near',
  'bd_c_balloon',
  'bd_c_plane',
  'bd_far_clouds',
  'bd_far_stars',
  'bd_t_moon',
  'bd_t_sparkles',
  'bd_p_nebula',
  'bd_p_sparkles',
  'bd_p_satellite',
  'bd_planet_cookie',
] as const;

/** Sizes of the site pictures: path under site/ → [width, height] (written by site-art.ts). */
export type SiteImages = Record<string, [number, number]>;

export interface Block {
  h: string;
  p: string[];
}

export interface Faq {
  q: string;
  a: string;
}

export interface LangText {
  locale: string;
  brand: string;
  nav: { home: string; howTo: string; creatures: string; zones: string; faq: string };
  appStore: { small: string; big: string; aria: string };
  /** The Google Play badge: its words, the alt text of the official picture. */
  play: { badge: string };
  footer: { privacy: string; terms: string; support: string; made: string; marks: string };
  langName: string;
  /** Accessible names of the living tower of the home page and of its run recording. */
  towerAlt: string;
  runAlt: string;
  shotAlt: Record<(typeof SITE_SHOTS)[number], string>;
  home: {
    title: string;
    desc: string;
    h1: string;
    lead: string[];
    features: Block[];
    shotsH: string;
    moreH: string;
    more: { howTo: string; creatures: string; zones: string; faq: string };
  };
  howTo: { title: string; desc: string; h1: string; lead: string; blocks: Block[] };
  creatures: {
    title: string;
    desc: string;
    h1: string;
    lead: string;
    rarityH: string;
    teamsH: string;
    teams: Block[];
  };
  creature: {
    /** {name} {dessert} {ability} are put in. */
    title: string;
    desc: string;
    /** The same without the dessert, for a creature named after it (Brownie). */
    titleSame: string;
    descSame: string;
    h1: string;
    power: string;
    get: string;
    about: string;
    character: string;
    likes: string;
    dislikes: string;
    rarity: string;
    dessert: string;
    perfect: string;
    mastery: string;
    prev: string;
    next: string;
    all: string;
  };
  unlock: {
    tutorial: string;
    bakerLevel: string;
    coins: string;
    berries: string;
    fromLevel: string;
    streak: string;
    record: string;
    starter: string;
  };
  zones: {
    title: string;
    desc: string;
    h1: string;
    lead: string;
    layers: string;
    layersFrom: string;
    rules: Record<ZoneId, string>;
    after: Block[];
  };
  faq: { title: string; desc: string; h1: string; items: Faq[] };
  root: { title: string; desc: string; choose: string };
  creatureDesserts: Record<CreatureId, string>;
  /** Power names the game gives no prefix for in its description (`creature.<id>.desc`). */
  abilityNames: Partial<Record<CreatureId, string>>;
  /** A plain-words power of each creature for the site (the game's string carries pixels and placeholders). */
  creaturePowers: Record<CreatureId, string>;
}

export const TEXT: Record<SiteLang, LangText> = {
  en: {
    locale: 'en_US',
    brand: 'Tippy Treats',
    nav: { home: 'Home', howTo: 'How to play', creatures: 'Creatures', zones: 'Zones', faq: 'FAQ' },
    appStore: {
      small: 'App Store',
      big: 'Download on the App Store',
      aria: 'Tippy Treats in the App Store',
    },
    play: { badge: 'Get it on Google Play' },
    footer: {
      privacy: 'Privacy Policy',
      terms: 'Terms of Use',
      support: 'Support',
      made: 'Tippy Treats is made and supported by an independent developer.',
      marks: 'Google Play and the Google Play logo are trademarks of Google LLC.',
    },
    langName: 'English',
    towerAlt: 'Dessert creatures of the game stack into a wobbly tower',
    runAlt: 'A real run of Tippy Treats',
    shotAlt: {
      '02-tap': 'A dessert layer flies over the tower: tap to drop it',
      '03-wobble': 'The tower of desserts wobbles and the faces panic',
      '04-powers': 'A creature lands and its power goes off',
      '05-collect': 'The collection of dessert creatures and a creature card',
      '07-space': 'A tall tower of desserts in the Space zone',
      '08-daily': 'The Daily Tower screen',
    },
    home: {
      title: 'Tippy Treats: Stack Tower, a cute dessert stacking game',
      desc: 'Tippy Treats: tap to stack living desserts into a wobbly tower, collect 12 cute dessert creatures with powers and climb from the kitchen to space.',
      h1: 'Tippy Treats: stack a wobbly tower of living desserts',
      lead: [
        'Tippy Treats is a one-tap stacking game for iPhone, iPad and Android. A cake layer slides across the screen, you tap, it drops. Land it dead centre and the tower grows straight and tall. Land it off-centre and the overhang is cut off, the next layer gets narrower and the tower starts to wobble.',
        'Every layer is a living dessert with a face: it blinks, yawns, panics when the tower leans and cheers when you land a perfect drop. How high can you go?',
      ],
      features: [
        {
          h: 'One tap, real skill',
          p: [
            'Runs take a minute or two. Perfect drops in a row build a combo, widen the layer back and calm the wobble. Sloppy drops make every next drop harder.',
          ],
        },
        {
          h: '12 dessert creatures with powers',
          p: [
            'Honey cake, jelly, a sprinkle donut, a macaron, a lemon tart, a meringue ghost and more. A creature lands in your tower on every sixth layer and uses its power: a shield against a miss, slower layers, double coins, guides to the perfect spot.',
          ],
        },
        {
          h: 'Your team of three',
          p: [
            'Pick three creatures for a run and find the trio that fits how you play, careful or greedy. Level them up to make their powers stronger; at mastery each one gets a new look.',
          ],
        },
        {
          h: 'From the kitchen to outer space',
          p: [
            'Every {zoneLayers} layers the tower climbs into a new zone with its own rule: Kitchen, Shop Window, Rooftop, Clouds, Stars and Space. Rain, snow, thunder and falling leaves change from run to run.',
          ],
        },
        {
          h: 'A new Daily Tower every day',
          p: [
            'The Daily Tower is the same for every player in the world: one layout, one team for the day, {attempts} attempts, rewards for your best height.',
          ],
        },
        {
          h: 'Fair and calm',
          p: [
            'Free to play, no account, plays offline. No energy, no lives, no loot boxes. Calm lofi music, a Baker’s Journal of your progress and a map of your climb; on iPhone also Game Center leaderboards and achievements and an iCloud save.',
          ],
        },
      ],
      shotsH: 'Screenshots',
      moreH: 'Learn more',
      more: {
        howTo: 'How to play and tips for a taller tower',
        creatures: 'All 12 creatures and their powers',
        zones: 'The six zones and their rules',
        faq: 'Questions and answers',
      },
    },
    howTo: {
      title: 'How to play Tippy Treats: rules and tips',
      desc: 'How a run of Tippy Treats works: drops, perfect combos, the wobble, creatures, coins, berries and the Daily Tower. Plus tips to stack a taller tower.',
      h1: 'How to play Tippy Treats',
      lead: 'One finger is all you need. Here is how a run works and how to stack a taller tower.',
      blocks: [
        {
          h: 'Tap to drop the layer',
          p: [
            'A dessert layer slides back and forth above the tower. Tap anywhere to drop it. The part that hangs over the edge of the layer below is cut off, and the next layer is only as wide as what is left.',
            'If the layer misses the tower completely, the run is over, unless you continue: the first time for an ad or berries, the second time for berries. The Daily Tower has no continues.',
          ],
        },
        {
          h: 'Perfect drops and combos',
          p: [
            'Land a layer almost exactly on the one below and it counts as perfect: nothing is cut, the layer snaps to the centre and your combo grows. From the second perfect drop in a row every perfect drop widens the layer again, so you can win back lost width. After five perfect drops in a row the next three layers fly a little slower: a short breather.',
          ],
        },
        {
          h: 'Watch the wobble',
          p: [
            'Every off-centre drop adds to the wobble meter and the top of the tower starts to sway. The aim point moves with it. Perfect drops calm the tower down, and so does a little time. When the meter is full the tower sneezes and the top layer loses some width.',
          ],
        },
        {
          h: 'Creatures join the tower',
          p: [
            'You take three creatures into a run. On every sixth layer one of them lands in the tower and its power goes off: a creature can calm the wobble, slow the layers, double your coins or give you a shield against a miss. A perfect drop of the creature layer makes its power stronger.',
          ],
        },
        {
          h: 'Coins, berries and golden layers',
          p: [
            'Coins float near the tower: shift your drop to collect them, or play it safe in the centre. Coins buy and level up creatures. Berries continue a run after a miss; you get a few for free from golden layers, the streak and new baker levels.',
          ],
        },
        {
          h: 'Zones and checkpoints',
          p: [
            'Every {zoneLayers} layers you reach a new zone with its own rule. Once you have reached a zone from the ground in Classic, you can start a later run right there.',
          ],
        },
        {
          h: 'Tips for a taller tower',
          p: [
            'Watch the layer below, not the flying one: tap when their edges line up.',
            'A narrow layer is not a lost run: a few perfect drops in a row make it wider again.',
            'When the tower wobbles, slow down and go for perfect drops: they calm it.',
            'Meringue shows guides to the perfect spot, Brownie forgives a miss, Jelly calms the wobble. A steady team of three goes higher than a greedy one.',
          ],
        },
      ],
    },
    creatures: {
      title: 'Tippy Treats creatures: all 12 and their powers',
      desc: 'All 12 creatures of Tippy Treats, from Honey to Rainbow: their powers, rarity, characters and how to get each one into your team.',
      h1: 'All 12 creatures of Tippy Treats',
      lead: 'Every creature is a dessert with a face, a character and a power. Take three into a run: one of them lands in the tower on every sixth layer and uses its power.',
      rarityH: 'Rarity',
      teamsH: 'Teams to try',
      teams: [
        {
          h: 'Steady',
          p: [
            'Honey, Jelly, Brownie: forgiving drops, a calm tower and a shield. For height and records.',
          ],
        },
        { h: 'Greedy', p: ['Caramel, Crumb, Zesty: more coins and more risk.'] },
      ],
    },
    creature: {
      title: '{name}, the {dessert}: “{ability}” · Tippy Treats',
      titleSame: '{name}: power “{ability}” · Tippy Treats',
      descSame: '{name}, a creature of Tippy Treats. “{ability}”: {power}',
      desc: '{name} ({dessert}) in Tippy Treats. “{ability}”: {power}',
      h1: '{name}',
      power: 'Power',
      get: 'How to get',
      about: 'Personality',
      character: 'Character',
      likes: 'Likes',
      dislikes: 'Dislikes',
      rarity: 'Rarity',
      dessert: 'Dessert',
      perfect: 'A perfect drop of the creature layer makes the power stronger.',
      mastery:
        'Creatures have 5 levels: each level makes the power stronger, and at mastery the creature gets a new look.',
      prev: 'Previous',
      next: 'Next',
      all: 'All creatures',
    },
    unlock: {
      tutorial: 'Joins you in the first, tutorial run.',
      bakerLevel: 'A reward for baker level {n}.',
      coins: 'In the shop for {n} coins',
      berries: 'In the shop for {n} berries',
      fromLevel: ' from baker level {n}',
      streak: 'A reward for day {n} of the daily streak.',
      record: 'A reward for a Classic record of {n} layers.',
      starter: 'In the starter pack.',
    },
    zones: {
      title: 'Tippy Treats zones: from the kitchen to outer space',
      desc: 'The six zones of Tippy Treats: Kitchen, Shop Window, Rooftop, Clouds, Stars and Space. Every {zoneLayers} layers the tower climbs higher and the rules change.',
      h1: 'Six zones: from the kitchen to outer space',
      lead: 'Every {zoneLayers} layers the tower climbs into a new zone: a new background, a new music layer and a new rule for the flying layer. Higher zones also give more points per layer.',
      layers: 'Layers {from}–{to}',
      layersFrom: 'Layers {from} and up',
      rules: {
        kitchen: 'The warm-up zone with no special rule. A good place to learn the timing.',
        showcase:
          'Layers come in from a random side, and every few layers one flies faster: it is outlined in red in advance.',
        roof: 'The layer slows down near the edges and is quicker in the middle.',
        clouds: 'Clouds drift across and hide the flying layer for a moment: aim by its shadow.',
        stars: 'A trick: sometimes a layer stops for a split second and turns back.',
        space:
          'Every layer gets a random rule of the zones below; higher up, two at once. A see-through nebula drifts instead of clouds. Space goes on in laps of {zoneLayers} layers, and from the second lap the maximum layer width shrinks a little with each lap.',
      },
      after: [
        {
          h: 'Start from a checkpoint',
          p: [
            'Reach a zone from the ground in Classic and it opens as a checkpoint: a later run can start right there. Your record still counts the best height of any run.',
          ],
        },
      ],
    },
    faq: {
      title: 'Tippy Treats FAQ: free, offline, Android, progress',
      desc: 'Tippy Treats questions: is it free, does it play offline, is it on Android, where progress is saved and how to restore purchases.',
      h1: 'Questions and answers',
      items: [
        {
          q: 'Is Tippy Treats free?',
          a: 'Yes, the game is free to play. Ads for a reward are always your choice; a short ad may appear between some runs, but never in your first runs, and the one-time “Remove Ads” purchase turns those off for good. Berries and a starter pack can also be bought. There are no loot boxes, no energy and no lives.',
        },
        {
          q: 'Does it play offline?',
          a: 'Yes. Runs, the collection and the Daily Tower work without the internet. Ads and purchases need a connection.',
        },
        {
          q: 'Is there an Android version?',
          a: 'Yes. Tippy Treats is on Google Play for Android and on the App Store for iPhone and iPad; the buttons on this site lead to both.',
        },
        {
          q: 'Which languages does the game speak?',
          a: 'English and Russian.',
        },
        {
          q: 'Do I need an account?',
          a: 'No. The game has no sign-up and no account.',
        },
        {
          q: 'Where is my progress saved?',
          a: 'On your device. On iPhone and iPad a copy is also kept in your own iCloud, if iCloud is on for your Apple account, so progress can come back on a new device. On Android, starting with version 1.2, a copy is kept in Google Play Games, if you are signed in; without that, progress stays on the device. The Android system backup can also bring progress back, if it is turned on on the phone.',
        },
        {
          q: 'What is the Daily Tower?',
          a: 'A tower that is the same for every player in the world and changes every day. The team of three is given for the day, you get {attempts} attempts without continues, and rewards count your best attempt. It opens at baker level {dailyLevel}.',
        },
        {
          q: 'Are there leaderboards and achievements?',
          a: 'On iPhone and iPad, yes: Game Center leaderboards for the Classic record and the Daily Tower, and achievements. On Android, starting with version 1.2: a Google Play Games leaderboard for the height record, and achievements.',
        },
        {
          q: 'How do I restore my purchases?',
          a: 'Open the Shop or Settings and tap “Restore Purchases”, signed in to the same store account you bought with.',
        },
        {
          q: 'How do I contact support?',
          a: 'Write to [SUPPORT_EMAIL]. Please include the app version, your phone model and what happened.',
        },
      ],
    },
    root: {
      title: 'Tippy Treats · Choose your language · Выбери язык',
      desc: 'Tippy Treats, a one-tap stacking game: stack living desserts into a wobbly tower and collect 12 cute dessert creatures. Choose your language.',
      choose: 'Choose your language',
    },
    abilityNames: { puff: 'Puff Up' },
    creatureDesserts: {
      honey: 'honey cake',
      puff: 'marshmallow',
      jelly: 'jelly',
      caramel: 'caramel flan',
      frosty: 'ice cream sandwich',
      brownie: 'brownie',
      sprinkle: 'sprinkle donut',
      crumb: 'cookie',
      ghost: 'meringue ghost',
      twins: 'macaron',
      lemon: 'lemon tart',
      rainbow: 'rainbow cake',
    },
    creaturePowers: {
      honey: 'for the next {layers} layers a slightly off drop still counts as perfect.',
      puff: 'puffs up and makes the layer wider at once.',
      jelly:
        'calms the wobble at once, and for the next {layers} layers a drop springs back towards the centre.',
      caramel: 'coins are doubled for the next layers.',
      frosty: 'the next {layers} layers fly slower.',
      brownie: 'a shield: the next miss does not end the run, the layer comes back.',
      sprinkle: 'the score is multiplied for the next {layers} layers.',
      crumb: 'for the next {layers} layers every bitten-off edge turns into coins.',
      ghost: 'dotted guides show where the perfect spot is for the next layers.',
      twins: 'counts as 2 layers of height and gives bonus points.',
      lemon:
        'for the next {layers} layers the layers fly faster, but the score is multiplied and every perfect drop gives a coin.',
      rainbow: 'the next layers are not cut wherever they land; a complete miss is still a miss.',
    },
  },
  ru: {
    locale: 'ru_RU',
    brand: 'Tippy Treats',
    nav: {
      home: 'Главная',
      howTo: 'Как играть',
      creatures: 'Существа',
      zones: 'Зоны',
      faq: 'Вопросы',
    },
    appStore: {
      small: 'App Store',
      big: 'Загрузить в App Store',
      aria: 'Tippy Treats в App Store',
    },
    play: { badge: 'Скачать из Google Play' },
    footer: {
      privacy: 'Политика конфиденциальности',
      terms: 'Условия использования',
      support: 'Поддержка',
      made: 'Tippy Treats разрабатывает и поддерживает независимый разработчик.',
      marks: 'Google Play и логотип Google Play являются товарными знаками Google LLC.',
    },
    langName: 'Русский',
    towerAlt: 'Существа-десерты из игры складываются в шаткую башню',
    runAlt: 'Настоящий забег в Tippy Treats',
    shotAlt: {
      '02-tap': 'Слой-десерт летит над башней: коснись, чтобы уронить',
      '03-wobble': 'Башня из десертов качается, лица в панике',
      '04-powers': 'Существо приземлилось, срабатывает способность',
      '05-collect': 'Коллекция существ-десертов и карточка существа',
      '07-space': 'Высокая башня из десертов в зоне «Космос»',
      '08-daily': 'Экран башни дня',
    },
    home: {
      title: 'Tippy Treats — башня десертов: игра на одно касание',
      desc: 'Tippy Treats — игра про шаткую башню из живых десертов: роняй слои одним касанием, собирай 12 милых существ и поднимайся от кухни до космоса.',
      h1: 'Tippy Treats: шаткая башня из живых десертов',
      lead: [
        'Tippy Treats — игра на одно касание для iPhone, iPad и Android. Корж торта едет по экрану, ты касаешься, он падает. Попал точно в центр — башня растёт ровно. Попал криво — свисающий край откусывается, следующий слой становится уже, а башня начинает качаться.',
        'Каждый слой — живой десерт с лицом: моргает, зевает, паникует, когда башня кренится, и радуется идеальному броску. Как высоко заберёшься ты?',
      ],
      features: [
        {
          h: 'Одно касание, настоящий навык',
          p: [
            'Забег длится минуту-две. Идеальные броски подряд копят комбо, возвращают ширину слоя и гасят качку. Неточные броски делают каждый следующий труднее.',
          ],
        },
        {
          h: '12 существ-десертов со способностями',
          p: [
            'Медовик, желе, пончик с посыпкой, макарон, лимонный тарт, безе-привидение и другие. На каждом шестом слое существо встаёт в башню и включает способность: щит от промаха, медленные слои, двойные монеты, подсказку идеального места.',
          ],
        },
        {
          h: 'Своя бригада из трёх',
          p: [
            'Бери в забег трёх существ и ищи тройку под свой стиль: осторожный или жадный. Прокачивай их, чтобы способности становились сильнее; на уровне мастера каждое получает новый облик.',
          ],
        },
        {
          h: 'От кухни до космоса',
          p: [
            'Каждые {zoneLayers} слоёв башня поднимается в новую зону со своим правилом: Кухня, Витрина, Крыша, Облака, Звёзды и Космос. Дождь, снег, гроза и листопад меняются от забега к забегу.',
          ],
        },
        {
          h: 'Новая башня дня каждый день',
          p: [
            'Башня дня одна для всех игроков мира: одна раскладка, одна бригада на день, попыток: {attempts}, награды за лучшую высоту.',
          ],
        },
        {
          h: 'Честно и спокойно',
          p: [
            'Бесплатно, без регистрации, работает без интернета. Ни энергии, ни жизней, ни лутбоксов. Спокойная lofi-музыка, журнал пекаря с твоими успехами и карта подъёма; на iPhone ещё таблицы рекордов и достижения Game Center и сохранение в iCloud.',
          ],
        },
      ],
      shotsH: 'Скриншоты',
      moreH: 'Подробнее',
      more: {
        howTo: 'Как играть и как построить башню выше',
        creatures: 'Все 12 существ и их способности',
        zones: 'Шесть зон и их правила',
        faq: 'Вопросы и ответы',
      },
    },
    howTo: {
      title: 'Как играть в Tippy Treats: правила и советы',
      desc: 'Как устроен забег в Tippy Treats: броски и комбо, качка, существа, монеты, ягоды и башня дня. И советы, как построить башню выше.',
      h1: 'Как играть в Tippy Treats',
      lead: 'Нужен один палец. Вот как устроен забег и как построить башню выше.',
      blocks: [
        {
          h: 'Коснись, чтобы уронить слой',
          p: [
            'Слой-десерт ездит туда-обратно над башней. Коснись экрана в любом месте, чтобы его уронить. Часть, которая свисает за край нижнего слоя, откусывается, и следующий слой будет такой же ширины, как остаток.',
            'Если слой падает мимо башни, забег кончается, если не продолжить: первый раз за рекламу или ягоды, второй — за ягоды. В башне дня продолжений нет.',
          ],
        },
        {
          h: 'Идеальные броски и комбо',
          p: [
            'Если слой лёг почти точно на нижний, бросок идеальный: ничего не откусывается, слой встаёт по центру, комбо растёт. Со второго идеального броска подряд каждый следующий снова расширяет слой — так можно отыграть потерянную ширину. После пяти идеальных подряд следующие три слоя летят чуть медленнее: короткая передышка.',
          ],
        },
        {
          h: 'Следи за качкой',
          p: [
            'Каждый неточный бросок добавляет качки, и верхушка башни начинает раскачиваться. Точка, куда целиться, двигается вместе с ней. Идеальные броски и немного времени башню успокаивают. Когда шкала заполнена, башня чихает и верхний слой теряет часть ширины.',
          ],
        },
        {
          h: 'Существа встают в башню',
          p: [
            'В забег берутся три существа. На каждом шестом слое одно из них встаёт в башню и включает способность: гасит качку, замедляет слои, удваивает монеты или даёт щит от промаха. Идеальный бросок слоя-существа усиливает способность.',
          ],
        },
        {
          h: 'Монеты, ягоды и золотые слои',
          p: [
            'Рядом с башней висят монеты: сдвинь бросок, чтобы собрать монету, или играй надёжно по центру. За монеты покупаются и прокачиваются существа. Ягоды продолжают забег после промаха; немного ягод дают бесплатно золотые слои, серия дней и новые уровни пекаря.',
          ],
        },
        {
          h: 'Зоны и контрольные точки',
          p: [
            'Каждые {zoneLayers} слоёв — новая зона со своим правилом. Если ты хоть раз дошёл до зоны с нуля в Классике, следующий забег можно начать прямо с неё.',
          ],
        },
        {
          h: 'Советы, как построить башню выше',
          p: [
            'Смотри на нижний слой, а не на летящий: касайся, когда края совпадают.',
            'Узкий слой — ещё не конец: несколько идеальных бросков подряд снова его расширят.',
            'Когда башня качается, не спеши и целься в идеальный бросок: он её успокаивает.',
            'Безешка показывает направляющие к идеальному месту, Брауни прощает промах, Желейка гасит качку. Надёжная тройка забирается выше жадной.',
          ],
        },
      ],
    },
    creatures: {
      title: 'Существа Tippy Treats: все 12 десертов и их способности',
      desc: 'Все 12 существ Tippy Treats, от Медка до Радужки: способности, редкость, характер и как получить каждое в свою бригаду.',
      h1: 'Все 12 существ Tippy Treats',
      lead: 'Каждое существо — десерт с лицом, характером и способностью. Бери в забег троих: на каждом шестом слое одно из них встаёт в башню и включает способность.',
      rarityH: 'Редкость',
      teamsH: 'Бригады для пробы',
      teams: [
        {
          h: 'Надёжная',
          p: [
            'Медок, Желейка, Брауни: прощают неточность, гасят качку и дают щит. Для высоты и рекордов.',
          ],
        },
        { h: 'Жадная', p: ['Карамелька, Кроха, Кислинка: больше монет и больше риска.'] },
      ],
    },
    creature: {
      title: '{name} ({dessert}): «{ability}» · Tippy Treats',
      titleSame: '{name}: способность «{ability}» · Tippy Treats',
      descSame: '{name}, существо Tippy Treats. «{ability}»: {power}',
      desc: '{name} ({dessert}) в Tippy Treats. «{ability}»: {power}',
      h1: '{name}',
      power: 'Способность',
      get: 'Как получить',
      about: 'Нрав',
      character: 'Характер',
      likes: 'Любит',
      dislikes: 'Не любит',
      rarity: 'Редкость',
      dessert: 'Десерт',
      perfect: 'Идеальный бросок слоя-существа усиливает способность.',
      mastery:
        'У существа 5 уровней: каждый уровень усиливает способность, а на уровне мастера существо получает новый облик.',
      prev: 'Назад',
      next: 'Дальше',
      all: 'Все существа',
    },
    unlock: {
      tutorial: 'Приходит в первом, обучающем забеге.',
      bakerLevel: 'Награда за уровень пекаря {n}.',
      coins: 'В магазине за {n} монет',
      berries: 'В магазине за {n} ягод',
      fromLevel: ' с уровня пекаря {n}',
      streak: 'Награда за {n}-й день серии.',
      record: 'Награда за рекорд Классики {n} слоёв.',
      starter: 'В стартовом наборе.',
    },
    zones: {
      title: 'Зоны Tippy Treats: от кухни до космоса',
      desc: 'Шесть зон Tippy Treats: Кухня, Витрина, Крыша, Облака, Звёзды и Космос. Каждые {zoneLayers} слоёв башня поднимается выше, и правила меняются.',
      h1: 'Шесть зон: от кухни до космоса',
      lead: 'Каждые {zoneLayers} слоёв башня поднимается в новую зону: новый фон, новый слой музыки и новое правило для летящего слоя. В верхних зонах за слой дают больше очков.',
      layers: 'Слои {from}–{to}',
      layersFrom: 'Слои с {from}-го',
      rules: {
        kitchen: 'Разминка без особых правил. Здесь удобно привыкнуть к ритму.',
        showcase:
          'Слой появляется со случайной стороны, а раз в несколько слоёв один летит быстрее: он заранее обведён красным.',
        roof: 'Слой замедляется у краёв и быстрее идёт в середине.',
        clouds: 'По экрану плывут облака и ненадолго закрывают летящий слой: целься по тени.',
        stars: 'Обманка: иногда слой на миг замирает и поворачивает назад.',
        space:
          'Каждый слой получает случайное правило нижних зон, а выше — сразу два. Вместо облаков плывёт полупрозрачная туманность. Космос идёт витками по {zoneLayers} слоёв, и со второго витка наибольшая ширина слоя понемногу уменьшается.',
      },
      after: [
        {
          h: 'Старт с контрольной точки',
          p: [
            'Дошёл до зоны с нуля в Классике — она открывается как контрольная точка, и следующий забег можно начать прямо с неё. Рекорд по-прежнему считается по лучшей высоте любого забега.',
          ],
        },
      ],
    },
    faq: {
      title: 'Tippy Treats: вопросы и ответы',
      desc: 'Вопросы о Tippy Treats: бесплатна ли игра, работает ли без интернета, есть ли на Android, где хранится прогресс и как вернуть покупки.',
      h1: 'Вопросы и ответы',
      items: [
        {
          q: 'Tippy Treats бесплатная?',
          a: 'Да, играть можно бесплатно. Реклама за награду — только по твоему желанию; между некоторыми забегами может появиться короткая реклама, но не в первых забегах, а разовая покупка «Без рекламы» убирает её навсегда. Ещё можно купить ягоды и стартовый набор. Лутбоксов, энергии и жизней нет.',
        },
        {
          q: 'Работает ли игра без интернета?',
          a: 'Да. Забеги, коллекция и башня дня работают без интернета. Для рекламы и покупок нужна сеть.',
        },
        {
          q: 'Есть ли версия для Android?',
          a: 'Да. Tippy Treats есть в Google Play для Android и в App Store для iPhone и iPad; кнопки на этом сайте ведут в оба магазина.',
        },
        {
          q: 'На каких языках игра?',
          a: 'На русском и английском.',
        },
        {
          q: 'Нужна ли регистрация?',
          a: 'Нет, регистрации и аккаунта в игре нет.',
        },
        {
          q: 'Где хранится прогресс?',
          a: 'На устройстве. На iPhone и iPad копия хранится ещё и в твоём собственном iCloud, если iCloud включён для аккаунта Apple, поэтому прогресс вернётся на новом устройстве. На Android, начиная с версии 1.2, копия хранится в Google Play Играх, если ты вошёл; без этого прогресс остаётся на устройстве. Прогресс может вернуть и системная резервная копия Android, если она включена на телефоне.',
        },
        {
          q: 'Что такое башня дня?',
          a: 'Башня, одинаковая для всех игроков мира, которая меняется каждый день. Бригада из трёх существ выдаётся на день, попыток {attempts}, и без продолжений, награда считается по лучшей попытке. Открывается на {dailyLevel}-м уровне пекаря.',
        },
        {
          q: 'Есть ли таблицы рекордов и достижения?',
          a: 'На iPhone и iPad — да: таблицы рекордов Game Center для рекорда Классики и башни дня, а также достижения. На Android, начиная с версии 1.2: таблица «Рекорд высоты» в Google Play Играх и достижения.',
        },
        {
          q: 'Как восстановить покупки?',
          a: 'Открой магазин или настройки и нажми «Восстановить покупки», войдя в тот же аккаунт магазина, с которого покупал.',
        },
        {
          q: 'Как написать в поддержку?',
          a: 'Пиши на [SUPPORT_EMAIL]. Укажи версию приложения, модель телефона и что случилось.',
        },
      ],
    },
    root: {
      title: 'Tippy Treats — башня десертов: игра на одно касание',
      desc: 'Роняй живые десерты одним касанием и строй шаткую башню. Собери 12 милых существ-десертов. Выбери язык.',
      choose: 'Выбери язык',
    },
    abilityNames: {},
    creatureDesserts: {
      honey: 'медовик',
      puff: 'зефир',
      jelly: 'желе',
      caramel: 'карамельный флан',
      frosty: 'мороженое-сэндвич',
      brownie: 'брауни',
      sprinkle: 'пончик с посыпкой',
      crumb: 'печенье',
      ghost: 'безе-привидение',
      twins: 'макарон',
      lemon: 'лимонный тарт',
      rainbow: 'радужный торт',
    },
    creaturePowers: {
      honey: 'на следующих {layers} слоях чуть неточный бросок всё равно считается идеальным.',
      puff: 'раздувается и сразу делает слой шире.',
      jelly: 'сразу гасит качку, а на следующих {layers} слоях бросок пружинит к центру.',
      caramel: 'на следующих слоях монеты удваиваются.',
      frosty: 'следующие {layers} слоя летят медленнее.',
      brownie: 'щит: следующий промах не заканчивает забег, слой возвращается.',
      sprinkle: 'на следующих {layers} слоях очки умножаются.',
      crumb: 'на следующих {layers} слоях каждый откушенный край превращается в монеты.',
      ghost: 'на следующих слоях пунктирные направляющие показывают идеальное место.',
      twins: 'засчитывается как 2 слоя высоты и даёт дополнительные очки.',
      lemon:
        'на следующих {layers} слоях слои летят быстрее, зато очки умножаются, а каждый идеальный бросок даёт монету.',
      rainbow: 'следующие слои не обрезаются, куда бы ни упали; полный промах всё равно промах.',
    },
  },
};
