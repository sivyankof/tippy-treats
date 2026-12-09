# Тексты магазинов

Единственный источник текстов, которые копируются в App Store Connect и Google Play Console. Лимиты, правила поля ключевых слов и числа (12 существ, 6 зон) держит тест `scripts/store/store-listing.test.ts`; заголовок поля `### <магазин> <локаль> · <поле> (<лимит>)` — часть этого контракта, переименование роняет тест.

Как выбраны запросы, соседи и точка отсчёта позиций — `docs/store-stats.md`. Устройство поиска магазинов (какие поля индексируются, какие локали в каких витринах) — там же, раздел «Как ищут магазины».

Правила текстов: никаких чужих названий и брендов; ничего сверх того, что есть в игре на этой платформе (в Google Play сейчас 1.0.2, Android 1.1 выходит без Game Center и iCloud: полное описание с разделом «Новое в версии 1.1» заливается в консоль вместе с выпуском Android 1.1); ключевые слова в естественных фразах, без списков через запятую в описаниях; слово «бесплатно», цены и «лучший» — не в названии и не в подзаголовке.

**Что когда применяется.** App Store: рекламный текст меняется в любой момент без новой версии; название, подзаголовок и ключевые слова — только вместе с новой версией (при её отправке на проверку), описание тоже. Google Play: все поля меняются без новой сборки, проверку Google проходят отдельно; в консоль заливаются по «ок» владельца.

## App Store

Название и подзаголовок — три варианта на выбор, у каждого своя строка ключевых слов (слова названия и подзаголовка в ней не повторяются, Apple их и так индексирует). Почему так — `docs/store-stats.md`, раздел «Запросы». Рекомендация — вариант A: «cake tower», «cake stack», «stack cake», «sweet stack» держат приложения с единицами оценок (кроме одного соседа с 23 тыс.), а «stack», «stack game», «tower game» — игры с сотнями тысяч оценок, туда с двумя оценками не пробиться. Вариант B меняет меньше всего (название прежнее), вариант C делает ставку на «sweet stack».

В русских строках слова считаются по точному написанию: как App Store склоняет русские слова, Apple не пишет, поэтому важные формы стоят и в названии, и в ключевых словах разными словоформами. Справка App Store Connect считает поле ключевых слов в байтах (кириллица — 2 байта на букву), страница поиска Apple — в символах; если форма откажет русской строке, вставить запасную (до 100 байт).

### ios en-US · название A (30)
Tippy Treats: Cake Tower Stack

### ios en-US · подзаголовок A (30)
Cute Dessert Stacking Game

### ios en-US · ключевые слова A (100)
sweet,one tap,casual,collect,creatures,kawaii,cozy,offline,bakery,timing,arcade,builder,blocks,relax

### ios en-US · название B (30)
Tippy Treats: Stack Tower

### ios en-US · подзаголовок B (30)
Cute Cake Stacking Game

### ios en-US · ключевые слова B (100)
dessert,sweet,one tap,casual,collect,creatures,kawaii,cozy,offline,bakery,timing,arcade,blocks,relax

### ios en-US · название C (30)
Tippy Treats: Sweet Stack

### ios en-US · подзаголовок C (30)
One-Tap Cake Tower Game

### ios en-US · ключевые слова C (100)
dessert,cute,stacking,casual,collect,creatures,kawaii,cozy,offline,bakery,timing,arcade,blocks,relax

### ios en-US · рекламный текст (170)
New: the Baker's Journal and a map of your climb. Stack living desserts, team up creatures with powers and climb from the kitchen to outer space.

### ios ru · название A (30)
Tippy Treats: башня из тортов

### ios ru · подзаголовок A (30)
Построй башню одним касанием

### ios ru · ключевые слова A (100)
десерт,сладости,милая,стопка,касание,казуальная,коллекция,существа,офлайн,аркада,блоков,кондитерская

### ios ru · ключевые слова A, запасная (100)
десерт,сладости,милая,стопка,блоков,офлайн,торт

### ios ru · название B (30)
Tippy Treats: башня десертов

### ios ru · подзаголовок B (30)
Построй башню одним касанием

### ios ru · ключевые слова B (100)
торт,сладости,милая,стопка,касание,казуальная,коллекция,существа,офлайн,аркада,блоков,кондитерская

### ios ru · название C (30)
Tippy Treats: сладкая башня

### ios ru · подзаголовок C (30)
Милая игра: торты и существа

### ios ru · ключевые слова C (100)
десерт,стопка,построй,касание,казуальная,коллекция,офлайн,аркада,блоков,кондитерская,башню

### ios ru · рекламный текст (170)
Новое: журнал пекаря и карта подъёма. Роняй живые десерты, собирай бригаду существ со способностями и поднимайся от кухни до космоса.

### Дополнительные локали только ради ключевых слов

По официальной таблице Apple витрины Великобритании, Грузии и Казахстана поддерживают только английский (Великобритания), Россия — русский и английский (Великобритания), США — английский (США) и ещё девять языков, среди них испанский (Мексика) и русский. Пользователь находит приложение по ключевым словам локали, если витрина поддерживает её язык. Поэтому:

- **en-GB** (рекомендация): та же пара, что в en-US, британское «cosy» вместо «cozy». Даёт английский поиск в витринах Великобритании, Грузии, Казахстана и Германии без опоры на запасной язык и добавляет английские слова к русским в витрине России.
- **es-MX** (на выбор владельца): та же пара, ключевые слова — другие английские слова из игры (десерты существ, глазурь, качка), их нет в en-US. Даёт США ещё 100 знаков. Что ключи дополнительной локали складываются в США, подтверждает только сторонний опыт (AppTweak), не Apple. Испаноязычные пользователи видят английский текст, как и сейчас.

### ios en-GB · название A (30)
Tippy Treats: Cake Tower Stack

### ios en-GB · подзаголовок A (30)
Cute Dessert Stacking Game

### ios en-GB · ключевые слова A (100)
sweet,one tap,casual,collect,creatures,kawaii,cosy,offline,bakery,timing,arcade,builder,blocks,relax

### ios es-MX · название A (30)
Tippy Treats: Cake Tower Stack

### ios es-MX · подзаголовок A (30)
Cute Dessert Stacking Game

### ios es-MX · ключевые слова A (100)
donut,macaron,brownie,honey,glaze,jelly,sprinkles,lemon,rainbow,wobble,balance,skill,daily,climb

---

## Google Play

Название совпадает с вариантом A App Store (при выборе другого варианта меняется вместе с ним), но Google ищет и по полному описанию: ключевые фразы стоят в первых строках и в заголовках разделов, каждая один-два раза.

### play en-US · название (30)
Tippy Treats: Cake Tower Stack

### play en-US · краткое описание (80)
Tap to stack living desserts into a wobbly cake tower. Collect 12 cute creatures

### play en-US · полное описание (4000)
Tippy Treats is a cute, casual one-tap stacking game about a wobbly cake tower of living desserts. A cake layer slides across the screen: tap to drop it. Stack it straight and the tower grows tall. Miss the centre and the overhang is cut off, the next layer gets narrower and the tower starts to wobble. How high can you stack?

ONE TAP, REAL SKILL
Perfect drops in a row build a combo, widen the layer again and calm the wobble. Sloppy drops make every next drop harder. A run takes a minute or two, so it is easy to play one more.

12 CUTE DESSERT CREATURES WITH POWERS
Honey cake, jelly, a sprinkle donut, a macaron, a lemon tart, a meringue ghost and more. On every sixth layer a creature joins the tower and uses its power: Honey forgives a slightly off drop, Jelly calms the wobble, Caramel doubles your coins, Frosty slows the layers down, Brownie gives a shield against a miss.

BUILD YOUR TEAM AND LEVEL UP
Pick three creatures for a run and find the trio that fits how you play, careful or greedy. Level them up to make their powers stronger. At mastery each creature gets a new look.

EVERY LAYER IS ALIVE
The desserts blink, yawn, panic when the tower leans and cheer when you land a perfect drop. They squash when the next layer lands and doze off late at night.

RAIN, SNOW AND THUNDER
The weather changes from run to run. Rain runs down the window, snow settles on the ledges, leaves drift past, and a flash of lightning makes the whole tower jump.

FROM THE KITCHEN TO OUTER SPACE
Every 20 layers the tower climbs into a new zone with its own rule: Kitchen, Shop Window, Rooftop, Clouds, Stars and Space.

A NEW DAILY TOWER EVERY DAY
The Daily Tower is the same for every player in the world: one layout, one team for the day, three attempts, rewards for your best height.

ALWAYS SOMETHING TO DO
Every run counts: coins, experience, missions, a daily streak and a collection of cute creatures to complete.

NEW IN VERSION 1.1
A reason to come back! The Baker's Journal keeps count of the layers you have baked, the towers you have dropped and the flies you have swatted. The Climb Map shows every zone and your record on one ribbon. And a line in the run marks your previous result, so you can see how far you have to stack to beat yourself.

FAIR AND CALM
- No sign-up and no account.
- Plays offline, no internet needed: a casual game for the road, the queue or a quiet evening.
- No energy, no lives, no loot boxes. You cannot buy a win.
- Calm lofi music and soft colours.

Tippy Treats is free to play. Ads for a reward are always your choice; a short ad may appear between some runs, but not in your first runs, and one purchase removes those for good. Optional in-app purchases: berries and a starter pack. They can be turned off in your device settings.

### play ru-RU · название (30)
Tippy Treats: башня из тортов

### play ru-RU · краткое описание (80)
Роняй живые десерты и строй шаткую башню из тортов. Собери 12 милых существ!

### play ru-RU · полное описание (4000)
Tippy Treats — милая казуальная игра на одно касание: складывай шаткую башню из тортов и живых десертов. Корж торта едет по экрану: коснись, чтобы его уронить. Попал точно — башня растёт ровно. Попал криво — свисающий край откусывается, следующий слой становится уже, а башня начинает качаться. Как высоко ты сложишь башню?

ОДНО КАСАНИЕ, НАСТОЯЩИЙ НАВЫК
Идеальные броски подряд копят комбо, возвращают ширину слоя и гасят качку. Неточные делают каждый следующий бросок труднее. Забег длится минуту-две, поэтому легко сыграть ещё раз.

12 МИЛЫХ СУЩЕСТВ-ДЕСЕРТОВ СО СПОСОБНОСТЯМИ
Медовик, желе, пончик с посыпкой, макарон, лимонный тарт, безе-привидение и другие. На каждом шестом слое существо встаёт в башню и включает способность: Медок прощает чуть неточный бросок, Желейка гасит качку, Карамелька удваивает монеты, Морозко замедляет слои, Брауни даёт щит от промаха.

СОБЕРИ БРИГАДУ И ПРОКАЧИВАЙ
Бери в забег трёх существ и ищи тройку под свой стиль: осторожный или жадный. Прокачивай их, чтобы способности становились сильнее. На уровне мастера каждое существо получает новый облик.

КАЖДЫЙ СЛОЙ ЖИВОЙ
Десерты моргают, зевают, паникуют, когда башня кренится, и радуются идеальному броску. Они сплющиваются, когда сверху падает следующий слой, и клюют носом поздно ночью.

ДОЖДЬ, СНЕГ И ГРОЗА
Погода меняется от забега к забегу. Дождь стекает по окну, снег ложится на выступы, мимо летят листья, а от вспышки молнии вздрагивает вся башня.

ОТ КУХНИ ДО КОСМОСА
Каждые 20 слоёв башня поднимается в новую зону со своим правилом: Кухня, Витрина, Крыша, Облака, Звёзды и Космос.

НОВАЯ БАШНЯ ДНЯ КАЖДЫЙ ДЕНЬ
Башня дня одна для всех игроков мира: одна раскладка, одна бригада на день, три попытки, награды за лучшую высоту.

ВСЕГДА ЕСТЬ ЧЕМ ЗАНЯТЬСЯ
Каждый забег идёт в зачёт: монеты, опыт, задания, серия дней и коллекция милых существ.

НОВОЕ В ВЕРСИИ 1.1
Причина вернуться! Журнал пекаря считает, сколько слоёв испечено, башен уронено и мушек прихлопнуто. Карта подъёма показывает все зоны и твой рекорд на одной ленте. А линия прошлого результата прямо в забеге подскажет, сколько слоёв осталось сложить, чтобы обогнать себя вчерашнего.

ЧЕСТНО И СПОКОЙНО
- Без регистрации и аккаунта.
- Играй оффлайн, без интернета: казуальная игра для дороги, очереди или тихого вечера.
- Ни энергии, ни жизней, ни лутбоксов. Победу нельзя купить.
- Спокойная lofi-музыка и мягкие цвета.

Tippy Treats бесплатна. Реклама за награду — только по твоему желанию; между некоторыми забегами может появиться короткая реклама, но не в первых забегах, и одна покупка убирает её навсегда. Необязательные покупки: ягоды и стартовый набор, их можно отключить в настройках устройства.
