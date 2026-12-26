# Тексты магазинов

Единственный источник текстов, которые копируются в App Store Connect и Google Play Console. Лимиты, правила поля ключевых слов и числа (12 существ, 6 зон) держит тест `scripts/store/store-listing.test.ts`; заголовок поля `### <магазин> <локаль> · <поле> (<лимит>)` — часть этого контракта, переименование роняет тест.

Как выбраны запросы, соседи и точка отсчёта позиций — `docs/store-stats.md`. Устройство поиска магазинов (какие поля индексируются, какие локали в каких витринах) — там же, раздел «Как ищут магазины».

**Описание App Store: перенести из App Store Connect (в этом файле его нет; черновик 1.0 лежит вне репозитория и устарел).**

Правила текстов: никаких чужих названий и брендов; ничего сверх того, что есть в игре на этой платформе (на Android нет Game Center и iCloud; Google Play Игры и Saved Games есть только на Android: в Google Play их упоминать можно, в App Store нельзя); ключевые слова в естественных фразах, без списков через запятую в описаниях; слово «бесплатно», цены и «лучший» — не в названии и не в подзаголовке.

**Что когда применяется.** App Store: рекламный текст меняется в любой момент без новой версии; название, подзаголовок и ключевые слова — только вместе с новой версией (при её отправке на проверку), описание тоже. Google Play: все поля меняются без новой сборки, проверку Google проходят отдельно; тексты, переводы, теги и картинки копятся здесь и в `tippy-treats-store-assets`, а в консоль заливаются одной финальной сессией по «ок» владельца; управляемая публикация включается только на выпуск 1.2, чтобы приложение, анкета и страница вышли вместе, и выключается после него. Полные описания Google Play в этом файле соответствуют Android 1.2 и вставляются в консоль не раньше его выпуска: пока в Google Play более ранняя версия, в игре нет ни Play Игр, ни облачного сохранения. Сейчас в Play Console (отправлено на проверку Google 2026-12-09 вместе с выпуском 1.1): тексты en-US и ru-RU и переводы es-419, es-ES, pt-BR, de-DE, fr-FR редакции 1.1, скриншоты планшетов 7" и 10" для en-US и ru-RU (`screenshots/play-tablet/`, у остальных языков их заменяет en-US); теги: Казуальные, Гиперказуальные игры, Аркады, Физические, Рестораны и кулинария. Поле «Видео» пустое.

## App Store

**Сейчас в App Store (1.1, 09.12):** рекламный текст — первый вариант v2 (en и ru, поставлен 09.12 без версии); en-US «Tippy Treats: Stack Tower» / «Stack & Collect Cute Desserts», ключевые слова `cake,one tap,casual,collect,creatures,timing,relax,offline,wobble,build,bakery,sweet,kawaii,arcade`; ru «Tippy Treats: башня десертов» / «Башня из живых десертов», ключевые слова `торт,десерт,казуальная,коллекция,существа,тайминг,офлайн,аркада,милая,сладости,стопка,типпи,типи`. Скриншоты 6,3": логотип, «Tap to stack!», «Don't let it tip!», дальше способности, коллекция, погода, космос, башня дня.

**Карточка v2** — всё ниже в этом разделе: три варианта названия и подзаголовка, у каждого своя строка ключевых слов (слова названия и подзаголовка в ней не повторяются, Apple их и так индексирует), рекламный текст и скриншоты. Уходит с ближайшей iOS-версией; рекламный текст можно поменять и раньше, без версии. Почему так — `docs/store-stats.md`, разделы «Запросы» и «Соседи».

Узкое место — поиск: за 30 дней по 07.12 из 606 показов в поиске страницу открыли 44 раза (7 %), в США 335 показов дали 5 загрузок. В выдаче человек видит значок, название, подзаголовок и первые три скриншота; поэтому v2 меняет прежде всего их, а ключевые слова держат узкие запросы, где соседи слабые.

**Выбран вариант A** (решение владельца 09.12, en и ru): название и подзаголовок, выбранные владельцем 06.12, и новые ключевые слова. B и C остаются для сравнения. «Cake tower», «cake stack», «dessert stacking» держат приложения с единицами оценок, а «stack», «stacking game», «tower stack» — игры с десятками и сотнями тысяч оценок, туда с двумя оценками не пробиться. Вариант B оставляет то же название, а подзаголовок отдаёт вызову «One Tap. How High Can You Go?» (так пишут Stack Jump и Wobbly Tower): цепляет в выдаче сильнее, но слова в нём почти не ищут. Вариант C меняет меньше всего: название прежнее, подзаголовок без повтора слова «stack».

В русских строках слова считаются по точному написанию: как App Store склоняет русские слова, Apple не пишет, поэтому важные формы стоят и в названии, и в ключевых словах разными словоформами. «Типпи» и «типи» остаются во всех вариантах (решение владельца с 1.0.2). Поле ключевых слов App Store Connect считает в байтах UTF-8 (кириллица — 2 байта на букву), поэтому каждая строка ключевых слов укладывается в 100 байт (проверяет тест): в русской остаются самые сильные слова — формы «торт» и «десерт» рядом с названием, «сладости», «стопка», «милая», «блоков» (запрос «башня из блоков») и «типпи», «типи».

### ios en-US · название A (30)
Tippy Treats: Cake Tower Stack

### ios en-US · подзаголовок A (30)
Cute Dessert Stacking Game

### ios en-US · ключевые слова A (100)
sweet,one,tap,kawaii,cozy,casual,collect,creatures,bakery,timing,arcade,builder,blocks,offline,relax

### ios en-US · название B (30)
Tippy Treats: Cake Tower Stack

### ios en-US · подзаголовок B (30)
One Tap. How High Can You Go?

### ios en-US · ключевые слова B (100)
sweet,cute,dessert,stacking,kawaii,cozy,casual,collect,creatures,bakery,timing,arcade,builder,blocks

### ios en-US · название C (30)
Tippy Treats: Stack Tower

### ios en-US · подзаголовок C (30)
Cute Cake Stacking Game

### ios en-US · ключевые слова C (100)
dessert,sweet,one,tap,kawaii,cozy,casual,collect,creatures,bakery,timing,arcade,builder,offline

### ios en-US · рекламный текст (170)
Tap to drop, stack it straight, don't let it tip! Build a wobbly tower of living desserts, team up 12 cute creatures and climb from the kitchen to space.

### ios en-US · рекламный текст, вариант 2 (170)
A new Daily Tower every day, the same for every player in the world. One tap, a one-minute run: how high can you stack the cakes? No sign-up, plays offline.

### ios en-US · рекламный текст, вариант 3 (170)
Short runs, real skill: stack living desserts with one tap, collect 12 creatures with powers and climb through 6 zones. Plays offline, no energy, no lives.

### ios ru · название A (30)
Tippy Treats: башня из тортов

### ios ru · подзаголовок A (30)
Построй башню одним касанием

### ios ru · ключевые слова A (100)
торт,десерт,сладости,стопка,милая,блоков,типпи,типи

### ios ru · название B (30)
Tippy Treats: башня из тортов

### ios ru · подзаголовок B (30)
Как высоко сложишь башню?

### ios ru · ключевые слова B (100)
торт,десерт,сладости,стопка,милая,построй,типпи,типи

### ios ru · название C (30)
Tippy Treats: башня десертов

### ios ru · подзаголовок C (30)
Милая игра: торты и существа

### ios ru · ключевые слова C (100)
торт,десерт,сладости,стопка,построй,блоков,типпи,типи

### ios ru · рекламный текст (170)
Коснись — корж падает. Ровно — башня растёт, криво — качается! Строй башню из живых десертов, собирай 12 милых существ и поднимайся от кухни до космоса.

### ios ru · рекламный текст, вариант 2 (170)
Башня дня одна для всех игроков мира и каждый день новая. Одно касание, забег на минуту: как высоко ты сложишь торты? Без регистрации, играй без интернета.

### ios ru · рекламный текст, вариант 3 (170)
Короткие забеги, настоящий навык: роняй живые десерты одним касанием, собирай 12 существ со способностями и проходи 6 зон. Без интернета, без энергии и жизней.

### Какой рекламный текст

Выбран первый (решение владельца 09.12; объясняет игру тому, кто видит её впервые; прежний начинался с «Новое: журнал пекаря», что новичку ничего не говорит). Второй — ставка на башню дня, третий — на честность (без энергии и жизней).

### Скриншоты App Store v2

Первые три кадра — то, что видно в выдаче поиска; каждый говорит одно и читается с маленькой картинки. Логотип с первого места уходит в конец: название и так написано рядом в выдаче. Остальные кадры — прежние, в новых размерах. Подписи крупнее прежних (до 13 % ширины кадра против 10,5 %), плашка выше. Русские подписи подобраны так, чтобы ложиться в две строки того же размера, что английские (короткие слова: в «12 способностей» одно длинное слово, оно встаёт в одну строку и выходит мельче).

| № | Кадр | en | ru |
|---|---|---|---|
| 1 | Высокая башня живых тортов в облаках, слой влетает сбоку, Искорка и Медок над плашкой | STACK CUTE CAKES! | БАШНЯ ИЗ ТОРТОВ! |
| 2 | Башня кренится, слои паникуют | ONE TAP. DON'T TIP! | КОСНИСЬ. НЕ УРОНИ! |
| 3 | Коллекция существ | COLLECT 12 CREATURES | СОБЕРИ 12 СУЩЕСТВ |
| 4 | Способность Радуги | 12 UNIQUE POWERS! | 12 СИЛ В ДЕЛЕ! |
| 5 | Космос | KITCHEN TO SPACE! | ОТ КУХНИ ДО КОСМОСА! |
| 6 | Гроза | RAIN & THUNDER! | ДОЖДЬ И ГРОЗА! |
| 7 | Башня дня | NEW TOWER DAILY! | НОВАЯ БАШНЯ КАЖДЫЙ ДЕНЬ! |
| 8 | Логотип | TIPPY TREATS | TIPPY TREATS |

Файлы: `tippy-treats-store-assets/screenshots/appstore-v2/6.9/<en|ru>/` (1320 × 2868, блок «iPhone with Dynamic Island (large display)») и `appstore-v2/6.5/<en|ru>/` (1284 × 2778, блок «iPhone with Face ID (large display)»), `01-tower.png` … `08-cover.png`; снимает `npm run store:shots -- --set v2` (`docs/11-release-store.md`, раздел 5). Набор 6,3" (`ios-6.3/`) остаётся как есть.

### Дополнительные локали только ради ключевых слов

По официальной таблице Apple витрины Великобритании, Грузии и Казахстана поддерживают только английский (Великобритания), Россия — русский и английский (Великобритания), США — английский (США) и ещё девять языков, среди них испанский (Мексика) и русский. Пользователь находит приложение по ключевым словам локали, если витрина поддерживает её язык. Поэтому:

- **en-GB** (рекомендация): та же пара, что в варианте A en-US, британское «cosy» вместо «cozy». Даёт английский поиск в витринах Великобритании, Грузии, Казахстана и Германии без опоры на запасной язык и добавляет английские слова к русским в витрине России.
- **es-MX** (на выбор владельца): та же пара, ключевые слова — другие английские слова из игры (десерты существ, глазурь, качка), их нет в en-US. Даёт США ещё 100 знаков. Что ключи дополнительной локали складываются в США, подтверждает только сторонний опыт (AppTweak), не Apple. Испаноязычные пользователи видят английский текст, как и сейчас.

### ios en-GB · название A (30)
Tippy Treats: Cake Tower Stack

### ios en-GB · подзаголовок A (30)
Cute Dessert Stacking Game

### ios en-GB · ключевые слова A (100)
sweet,one,tap,kawaii,cosy,casual,collect,creatures,bakery,timing,arcade,builder,blocks,offline,relax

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
Tippy Treats is a cute, casual one-tap stacking game about a wobbly cake tower of living desserts. A cake layer slides across the screen: tap to drop it. Stack it straight and the tower grows tall. Miss the center and the overhang is cut off, the next layer gets narrower and the tower starts to wobble. How high can you stack?

ONE TAP, REAL SKILL
Perfect drops in a row build a combo, widen the layer again and calm the wobble. Sloppy drops make every next drop harder. A run takes a minute or two, so it is easy to play one more.

12 CUTE DESSERT CREATURES WITH POWERS
Honey cake, jelly, a sprinkle donut, a macaron, a lemon tart, a meringue ghost and more. On every sixth layer a creature joins the tower and uses its power: Honey forgives a slightly off drop, Jelly calms the wobble, Caramel doubles your coins, Frosty slows the layers down, Brownie gives a shield against a miss.

BUILD YOUR TEAM AND LEVEL UP
Pick three creatures for a run and find the trio that fits how you play, careful or greedy. Level them up to make their powers stronger. At level 3 each creature gets a new look, and at level 5 a master effect.

EVERY LAYER IS ALIVE
The desserts blink, yawn, panic when the tower leans and cheer when you land a perfect drop. They squash when the next layer lands and doze off late at night.

RAIN, SNOW AND THUNDER
The weather changes from run to run. Rain runs down the window, snow settles on the ledges, leaves drift past, and a flash of lightning makes the whole tower jump.

FROM THE KITCHEN TO OUTER SPACE
Every 20 layers the tower climbs into a new zone with its own rule: Kitchen, Shop Window, Rooftop, Clouds, Stars and Space.

A NEW DAILY TOWER EVERY DAY
The Daily Tower is the same for every player in the world: one layout, one team for the day, three attempts, rewards for your best height.

ALWAYS SOMETHING TO DO
Every run counts: coins, experience, missions, a daily streak and a collection of cute creatures to complete. The Baker's Journal counts your layers, fallen towers and swatted flies, and the Climb Map shows every zone and your record.

NEW IN VERSION 1.2
Space is closer now! The tower speeds up more gently, so the Stars and Space are easier to reach, and a window on the Climb Map shows Space before you get there. Level 5 masters make a grand entrance, desserts lick off stuck leaves and snowflakes, and the game runs smoother. New on Android: sign in to Google Play Games for a height leaderboard, 29 achievements and a cloud copy of your progress. You can also play without signing in.

FAIR AND CALM
- No sign-up and no account needed.
- Plays offline, no internet needed: a casual game for the road, the queue or a quiet evening.
- No energy, no lives, no loot boxes. You cannot buy a win.
- Calm lofi music and soft colors.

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
Бери в забег трёх существ и ищи тройку под свой стиль: осторожный или жадный. Прокачивай их, чтобы способности становились сильнее. На 3-м уровне существо получает новый облик, на 5-м эффект мастера.

КАЖДЫЙ СЛОЙ ЖИВОЙ
Десерты моргают, зевают, паникуют, когда башня кренится, и радуются идеальному броску. Они сплющиваются, когда сверху падает следующий слой, и клюют носом поздно ночью.

ДОЖДЬ, СНЕГ И ГРОЗА
Погода меняется от забега к забегу. Дождь стекает по окну, снег ложится на выступы, мимо летят листья, а от вспышки молнии вздрагивает вся башня.

ОТ КУХНИ ДО КОСМОСА
Каждые 20 слоёв башня поднимается в новую зону со своим правилом: Кухня, Витрина, Крыша, Облака, Звёзды и Космос.

НОВАЯ БАШНЯ ДНЯ КАЖДЫЙ ДЕНЬ
Башня дня одна для всех игроков мира: одна раскладка, одна бригада на день, три попытки, награды за лучшую высоту.

ВСЕГДА ЕСТЬ ЧЕМ ЗАНЯТЬСЯ
Каждый забег идёт в зачёт: монеты, опыт, задания, серия дней и коллекция милых существ. Журнал пекаря считает слои, уроненные башни и прихлопнутых мушек, а карта подъёма показывает все зоны и твой рекорд.

НОВОЕ В ВЕРСИИ 1.2
До космоса стало ближе! Башня разгоняется мягче, до «Звёзд» и «Космоса» дойти легче, а окно на карте подъёма показывает «Космос» ещё до того, как ты туда доберёшься. Мастера 5-го уровня выходят торжественно, десерты слизывают прилипшие листья и снежинки, игра идёт плавнее. Новое на Android: войди в Google Play Игры, чтобы получить таблицу рекордов высоты, 29 достижений и копию прогресса в облаке. Играть можно и без входа.

ЧЕСТНО И СПОКОЙНО
- Регистрация и аккаунт не нужны.
- Играй оффлайн, без интернета: казуальная игра для дороги, очереди или тихого вечера.
- Ни энергии, ни жизней, ни лутбоксов. Победу нельзя купить.
- Спокойная lofi-музыка и мягкие цвета.

Tippy Treats бесплатна. Реклама за награду — только по твоему желанию; между некоторыми забегами может появиться короткая реклама, но не в первых забегах, и одна покупка убирает её навсегда. Необязательные покупки: ягоды и стартовый набор, их можно отключить в настройках устройства.

### Переводы карточки Google Play

Карточка переведена на испанский (Латинская Америка и Испания), португальский (Бразилия), немецкий и французский; сама игра на английском и русском, поэтому полное описание в этих языках начинается со строки об этом. Скриншоты и обложка в этих языках английские: Play показывает картинки языка по умолчанию. Ключевые фразы подобраны под язык, а не переведены дословно (es-419 «torre de pastel», «fila», «sin internet»; es-ES «tarta», «cola», «móvil»; pt-BR «torre de bolo», «jogo de empilhar»; de-DE «Torten stapeln», «Stapelspiel», «Tortenturm»; fr-FR «tour de gâteaux», «jeu d'empilement»). Имена существ — как в английской версии игры; у журнала пекаря, карты подъёма и башни дня в скобках английское название, которое игрок увидит в игре.

### play es-419 · название (30)
Tippy Treats: Torre de pastel

### play es-419 · краткое описание (80)
Apila postres vivos con un toque en una torre de pastel. Junta 12 criaturas

### play es-419 · полное описание (4000)
Idioma del juego: inglés y ruso (todavía no está traducido al español).

Tippy Treats es un juego casual y tierno de apilar con un solo toque: arma una torre de pastel tambaleante con postres vivos. Una capa de pastel se desliza por la pantalla: toca para soltarla. Si cae derecha, la torre crece alta. Si fallas el centro, el borde que sobra se corta, la siguiente capa sale más angosta y la torre empieza a tambalearse. ¿Qué tan alto puedes apilar?

UN TOQUE, HABILIDAD DE VERDAD
Varias caídas perfectas seguidas forman un combo, vuelven a ensanchar la capa y calman el bamboleo. Las caídas descuidadas hacen más difícil cada tiro siguiente. Una partida dura uno o dos minutos, así que siempre dan ganas de jugar otra.

12 CRIATURAS POSTRE TIERNAS CON PODERES
Pastel de miel, gelatina, una dona con chispas, un macaron, una tarta de limón, un fantasma de merengue y más. Cada sexta capa una criatura se une a la torre y usa su poder: Honey perdona una caída un poco torcida, Jelly calma el bamboleo, Caramel duplica tus monedas, Frosty hace más lentas las capas, Brownie te da un escudo contra un fallo.

ARMA TU EQUIPO Y SUBE DE NIVEL
Elige tres criaturas para cada partida y encuentra el trío que va con tu estilo: cuidadoso o ambicioso. Súbelas de nivel para que sus poderes sean más fuertes. En el nivel 3 cada criatura estrena un look nuevo y en el nivel 5, un efecto de maestro.

CADA CAPA ESTÁ VIVA
Los postres parpadean, bostezan, entran en pánico cuando la torre se inclina y celebran cuando logras una caída perfecta. Se aplastan cuando cae la siguiente capa y cabecean de sueño por la noche.

LLUVIA, NIEVE Y TORMENTA
El clima cambia de una partida a otra. La lluvia escurre por la ventana, la nieve se acumula en las repisas, pasan hojas volando y un relámpago hace saltar toda la torre.

DE LA COCINA AL ESPACIO
Cada 20 capas la torre sube a una nueva zona con su propia regla: Cocina, Vitrina, Azotea, Nubes, Estrellas y Espacio.

UNA TORRE NUEVA CADA DÍA
La Torre del día (Daily Tower) es la misma para todos los jugadores del mundo: una sola distribución, un equipo para el día, tres intentos y premios por tu mejor altura.

SIEMPRE HAY ALGO QUE HACER
Cada partida cuenta: monedas, experiencia, misiones, una racha diaria y una colección de criaturas tiernas por completar. El Diario del pastelero (Baker's Journal) cuenta tus capas, las torres caídas y las moscas aplastadas, y el Mapa de la subida (Climb Map) muestra todas las zonas y tu récord.

NOVEDADES DE LA VERSIÓN 1.2
¡El espacio está más cerca! La torre acelera con más suavidad, así que llegar a las Estrellas y al Espacio es más fácil, y una ventana en el Mapa de la subida muestra el Espacio antes de que llegues. Los maestros de nivel 5 hacen una gran entrada, los postres lamen las hojas y los copos que se les pegan y el juego va más fluido. Nuevo en Android: inicia sesión en Google Play Juegos para tener una tabla de récords de altura, 29 logros y una copia de tu progreso en la nube. También puedes jugar sin iniciar sesión.

JUSTO Y TRANQUILO
- No necesitas registro ni cuenta.
- Juega sin conexión, sin internet: un juego casual para el camino, la fila o una noche tranquila.
- Sin energía, sin vidas, sin cajas de botín. La victoria no se compra.
- Música lofi relajante y colores suaves.

Tippy Treats es gratis. Los anuncios con recompensa son siempre opcionales; entre algunas partidas puede aparecer un anuncio corto, pero no en tus primeras partidas, y una sola compra los quita para siempre. Compras opcionales dentro de la app: bayas y un paquete de inicio. Puedes desactivarlas en la configuración de tu dispositivo.

### play es-ES · название (30)
Tippy Treats: Torre de tartas

### play es-ES · краткое описание (80)
Toca y apila postres vivos en una torre de tartas. Colecciona 12 criaturas monas

### play es-ES · полное описание (4000)
Idioma del juego: inglés y ruso (aún no está traducido al español).

Tippy Treats es un juego casual y monísimo de apilar con un solo toque: construye una torre de tartas que se tambalea, hecha de postres vivos. Una capa de tarta se desliza por la pantalla: toca para soltarla. Si cae recta, la torre crece. Si fallas el centro, el borde que sobra se corta, la siguiente capa sale más estrecha y la torre empieza a tambalearse. ¿Hasta dónde puedes apilar?

UN TOQUE, HABILIDAD DE VERDAD
Varias caídas perfectas seguidas forman un combo, vuelven a ensanchar la capa y calman el bamboleo. Las caídas descuidadas complican cada tiro siguiente. Una partida dura uno o dos minutos, así que siempre apetece echar otra.

12 CRIATURAS POSTRE MONÍSIMAS CON PODERES
Bizcocho de miel, gelatina, un dónut con virutas, un macaron, una tarta de limón, un fantasma de merengue y muchos más. Cada sexta capa una criatura se une a la torre y usa su poder: Honey perdona una caída algo torcida, Jelly calma el bamboleo, Caramel duplica tus monedas, Frosty frena las capas, Brownie te da un escudo contra un fallo.

MONTA TU EQUIPO Y SUBE DE NIVEL
Elige tres criaturas para cada partida y encuentra el trío que encaja con tu estilo: prudente o ambicioso. Súbelas de nivel para que sus poderes sean más fuertes. En el nivel 3 cada criatura estrena un aspecto nuevo y en el nivel 5, un efecto de maestro.

CADA CAPA ESTÁ VIVA
Los postres parpadean, bostezan, entran en pánico cuando la torre se inclina y lo celebran cuando clavas una caída perfecta. Se aplastan cuando cae la siguiente capa y dan cabezadas a altas horas de la noche.

LLUVIA, NIEVE Y TORMENTA
El tiempo cambia de una partida a otra. La lluvia resbala por la ventana, la nieve se posa en las repisas, pasan hojas volando y un relámpago hace saltar toda la torre.

DE LA COCINA AL ESPACIO
Cada 20 capas la torre sube a una nueva zona con su propia regla: Cocina, Escaparate, Azotea, Nubes, Estrellas y Espacio.

UNA TORRE NUEVA CADA DÍA
La Torre del día (Daily Tower) es la misma para todos los jugadores del mundo: una sola distribución, un equipo para el día, tres intentos y premios por tu mejor altura.

SIEMPRE HAY ALGO QUE HACER
Cada partida cuenta: monedas, experiencia, misiones, una racha diaria y una colección de criaturas monísimas por completar. El Diario del pastelero (Baker's Journal) cuenta tus capas, las torres caídas y las moscas aplastadas, y el Mapa de la subida (Climb Map) muestra todas las zonas y tu récord.

NOVEDADES DE LA VERSIÓN 1.2
¡El espacio está más cerca! La torre acelera con más suavidad, así que llegar a las Estrellas y al Espacio es más fácil, y una ventana en el Mapa de la subida enseña el Espacio antes de que llegues. Los maestros de nivel 5 entran a lo grande, los postres quitan a lametazos las hojas y los copos que se les pegan y el juego va más fluido. Novedad en Android: inicia sesión en Google Play Juegos para tener una tabla de récords de altura, 29 logros y una copia de tu progreso en la nube. También puedes jugar sin iniciar sesión.

JUSTO Y TRANQUILO
- No necesitas registro ni cuenta.
- Juega sin conexión, sin internet: un juego casual para el móvil en el transporte, la cola o una tarde tranquila.
- Sin energía, sin vidas, sin cajas de botín. La victoria no se compra.
- Música lofi relajante y colores suaves.

Tippy Treats es gratis. Los anuncios con recompensa son siempre opcionales; entre algunas partidas puede aparecer un anuncio corto, pero no en tus primeras partidas, y una sola compra los elimina para siempre. Compras opcionales en la aplicación: bayas y un pack de inicio. Puedes desactivarlas en los ajustes de tu dispositivo.

### play pt-BR · название (30)
Tippy Treats: Torre de bolo

### play pt-BR · краткое описание (80)
Toque e empilhe doces vivos numa torre de bolo. Colecione 12 criaturas fofas

### play pt-BR · полное описание (4000)
Idioma do jogo: inglês e russo (ainda não tem tradução para o português).

Tippy Treats é um jogo casual e fofo de empilhar com um toque só: monte uma torre de bolo bamba feita de doces vivos. Uma camada de bolo desliza pela tela: toque para soltá-la. Caiu certinho, a torre cresce reta. Errou o centro, a sobra é cortada, a próxima camada fica mais estreita e a torre começa a balançar. Até onde você consegue empilhar?

UM TOQUE, HABILIDADE DE VERDADE
Quedas perfeitas seguidas formam um combo, alargam a camada de novo e acalmam o balanço. Quedas descuidadas deixam cada jogada seguinte mais difícil. Uma partida dura um ou dois minutos, então é fácil jogar só mais uma.

12 CRIATURAS DE SOBREMESA FOFAS COM PODERES
Bolo de mel, gelatina, uma rosquinha com granulado, um macaron, uma torta de limão, um fantasma de merengue e muito mais. A cada sexta camada uma criatura entra na torre e usa seu poder: Honey perdoa uma queda um pouco torta, Jelly acalma o balanço, Caramel dobra suas moedas, Frosty deixa as camadas mais lentas, Brownie dá um escudo contra um erro.

MONTE SEU TIME E SUBA DE NÍVEL
Escolha três criaturas para cada partida e encontre o trio que combina com o seu estilo: cuidadoso ou ousado. Suba o nível delas para deixar os poderes mais fortes. No nível 3 cada criatura ganha um visual novo e, no nível 5, um efeito de mestre.

CADA CAMADA ESTÁ VIVA
Os doces piscam, bocejam, entram em pânico quando a torre inclina e comemoram quando você acerta uma queda perfeita. Eles se achatam quando a próxima camada cai e cochilam tarde da noite.

CHUVA, NEVE E TROVOADA
O tempo muda de uma partida para outra. A chuva escorre pela janela, a neve se acumula nos parapeitos, folhas passam voando e um relâmpago faz a torre inteira dar um pulo.

DA COZINHA AO ESPAÇO
A cada 20 camadas a torre sobe para uma nova zona com sua própria regra: Cozinha, Vitrine, Telhado, Nuvens, Estrelas e Espaço.

UMA TORRE NOVA TODO DIA
A Torre do Dia (Daily Tower) é a mesma para todos os jogadores do mundo: uma só montagem, um time para o dia, três tentativas e prêmios pela sua melhor altura.

SEMPRE TEM O QUE FAZER
Toda partida conta: moedas, experiência, missões, uma sequência diária e uma coleção de criaturas fofas para completar. O Diário do Confeiteiro (Baker's Journal) conta as camadas, as torres derrubadas e as moscas esmagadas, e o Mapa da Subida (Climb Map) mostra todas as zonas e o seu recorde.

NOVIDADES DA VERSÃO 1.2
O espaço está mais perto! A torre acelera com mais suavidade, então ficou mais fácil chegar às Estrelas e ao Espaço, e uma janela no Mapa da Subida mostra o Espaço antes de você chegar lá. Os mestres de nível 5 entram em grande estilo, os doces lambem as folhas e os flocos que grudam neles e o jogo está mais fluido. Novidade no Android: faça login no Google Play Games para ter um placar de recordes de altura, 29 conquistas e uma cópia do seu progresso na nuvem. Também dá para jogar sem fazer login.

JUSTO E TRANQUILO
- Não precisa de cadastro nem de conta.
- Jogue offline, sem internet: um jogo casual para a viagem, a fila ou uma noite tranquila.
- Sem energia, sem vidas, sem caixas de recompensa. Não dá para comprar a vitória.
- Música lofi calma e cores suaves.

Tippy Treats é grátis. Anúncios com recompensa são sempre opcionais; um anúncio curto pode aparecer entre algumas partidas, mas não nas primeiras, e uma única compra remove esses anúncios para sempre. Compras opcionais no app: frutinhas e um pacote inicial. Você pode desativá-las nas configurações do aparelho.

### play de-DE · название (30)
Tippy Treats: Torten stapeln

### play de-DE · краткое описание (80)
Tippe und staple lebende Desserts zum wackligen Tortenturm. Sammle 12 Kreaturen

### play de-DE · полное описание (4000)
Spielsprache: Englisch und Russisch (eine deutsche Übersetzung gibt es noch nicht).

Tippy Treats ist ein süßes Casual-Stapelspiel mit nur einem Tipp: Baue einen wackligen Tortenturm aus lebendigen Desserts. Eine Tortenschicht gleitet über den Bildschirm: Tippe, um sie fallen zu lassen. Triffst du genau, wächst der Turm gerade in die Höhe. Verfehlst du die Mitte, wird der Überstand abgeschnitten, die nächste Schicht wird schmaler und der Turm fängt an zu wackeln. Wie hoch kannst du stapeln?

EIN TIPP, ECHTES KÖNNEN
Perfekte Landungen in Folge bauen eine Combo auf, machen die Schicht wieder breiter und beruhigen das Wackeln. Schlampige Landungen machen jeden nächsten Wurf schwerer. Eine Runde dauert ein, zwei Minuten, da spielt man gern noch eine.

12 SÜSSE DESSERT-KREATUREN MIT FÄHIGKEITEN
Honigkuchen, Wackelpudding, ein Donut mit Streuseln, ein Macaron, eine Zitronentarte, ein Baiser-Gespenst und viele mehr. Auf jeder sechsten Schicht kommt eine Kreatur in den Turm und setzt ihre Fähigkeit ein: Honey verzeiht eine leicht schiefe Landung, Jelly beruhigt das Wackeln, Caramel verdoppelt deine Münzen, Frosty bremst die Schichten, Brownie gibt dir einen Schild gegen einen Fehlwurf.

STELL DEIN TEAM ZUSAMMEN UND LEVEL ES AUF
Nimm drei Kreaturen mit in eine Runde und finde das Trio, das zu deinem Stil passt: vorsichtig oder gierig. Level sie auf, damit ihre Fähigkeiten stärker werden. Auf Stufe 3 bekommt jede Kreatur einen neuen Look, auf Stufe 5 einen Meistereffekt.

JEDE SCHICHT LEBT
Die Desserts blinzeln, gähnen, geraten in Panik, wenn der Turm sich neigt, und jubeln über eine perfekte Landung. Sie werden platt gedrückt, wenn die nächste Schicht aufsetzt, und nicken spät in der Nacht ein.

REGEN, SCHNEE UND GEWITTER
Das Wetter wechselt von Runde zu Runde. Regen läuft am Fenster herunter, Schnee bleibt auf den Simsen liegen, Blätter wehen vorbei, und ein Blitz lässt den ganzen Turm zusammenzucken.

VON DER KÜCHE BIS INS WELTALL
Alle 20 Schichten steigt der Turm in eine neue Zone mit eigener Regel: Küche, Schaufenster, Dach, Wolken, Sterne und Weltall.

JEDEN TAG EIN NEUER TAGESTURM
Der Tagesturm (Daily Tower) ist für alle Spieler der Welt gleich: ein Aufbau, ein Team für den Tag, drei Versuche und Belohnungen für deine beste Höhe.

IMMER ETWAS ZU TUN
Jede Runde zählt: Münzen, Erfahrung, Aufgaben, eine Tagesserie und eine Sammlung süßer Kreaturen, die vollständig werden will. Das Bäcker-Tagebuch (Baker's Journal) zählt Schichten, umgefallene Türme und erwischte Fliegen, und die Aufstiegskarte (Climb Map) zeigt alle Zonen und deinen Rekord.

NEU IN VERSION 1.2
Das Weltall ist jetzt näher! Der Turm beschleunigt sanfter, Sterne und Weltall sind also leichter zu erreichen, und ein Fenster auf der Aufstiegskarte zeigt das Weltall, noch bevor du dort bist. Meister auf Stufe 5 haben einen großen Auftritt, die Desserts schlecken hängen gebliebene Blätter und Schneeflocken ab, und das Spiel läuft flüssiger. Neu auf Android: Melde dich bei Google Play Spiele an und du bekommst eine Höhen-Bestenliste, 29 Erfolge und eine Cloud-Kopie deines Fortschritts. Du kannst auch ohne Anmeldung spielen.

FAIR UND ENTSPANNT
- Keine Anmeldung und kein Konto nötig.
- Offline spielbar, ohne Internet: ein Casual-Game für unterwegs, die Warteschlange oder einen ruhigen Abend.
- Keine Energie, keine Leben, keine Lootboxen. Einen Sieg kann man nicht kaufen.
- Entspannte Lofi-Musik und sanfte Farben.

Tippy Treats ist kostenlos spielbar. Werbung gegen Belohnung schaust du immer freiwillig; zwischen manchen Runden kann kurze Werbung erscheinen, aber nicht in deinen ersten Runden, und ein einziger Kauf entfernt sie für immer. Optionale In-App-Käufe: Beeren und ein Starterpaket. Sie lassen sich in den Geräteeinstellungen deaktivieren.

### play fr-FR · название (30)
Tippy Treats: Tour de gâteaux

### play fr-FR · краткое описание (80)
Empile des desserts vivants en tour de gâteaux et collectionne 12 créatures

### play fr-FR · полное описание (4000)
Langue du jeu : anglais et russe (pas encore de version française).

Tippy Treats est un jeu d'empilement casual et mignon à une seule touche : bâtis une tour de gâteaux bancale faite de desserts vivants. Une couche de gâteau glisse sur l'écran : touche pour la lâcher. Bien centrée, la tour grandit bien droite. À côté, le bord qui dépasse est coupé, la couche suivante rétrécit et la tour se met à vaciller. Jusqu'où pourras-tu empiler ?

UNE TOUCHE, DU VRAI SAVOIR-FAIRE
Les chutes parfaites à la suite forment un combo, élargissent à nouveau la couche et calment le vacillement. Les chutes bâclées rendent chaque lancer suivant plus difficile. Une partie dure une minute ou deux : facile d'en refaire une.

12 CRÉATURES-DESSERTS MIGNONNES AVEC DES POUVOIRS
Gâteau au miel, gelée, un donut aux vermicelles, un macaron, une tarte au citron, un fantôme en meringue et bien d'autres. Toutes les six couches, une créature rejoint la tour et utilise son pouvoir : Honey pardonne une chute un peu décalée, Jelly calme le vacillement, Caramel double tes pièces, Frosty ralentit les couches, Brownie offre un bouclier contre un raté.

FORME TON ÉQUIPE ET FAIS-LA PROGRESSER
Choisis trois créatures pour une partie et trouve le trio qui colle à ton style : prudent ou gourmand. Fais-les monter de niveau pour renforcer leurs pouvoirs. Au niveau 3, chaque créature change de look ; au niveau 5, elle gagne un effet de maître.

CHAQUE COUCHE EST VIVANTE
Les desserts clignent des yeux, bâillent, paniquent quand la tour penche et applaudissent une chute parfaite. Ils s'écrasent quand la couche suivante atterrit et piquent du nez tard le soir.

PLUIE, NEIGE ET ORAGE
La météo change d'une partie à l'autre. La pluie ruisselle sur la vitre, la neige se dépose sur les rebords, des feuilles passent en tourbillonnant et un éclair fait sursauter toute la tour.

DE LA CUISINE À L'ESPACE
Toutes les 20 couches, la tour monte dans une nouvelle zone avec sa propre règle : Cuisine, Vitrine, Toit, Nuages, Étoiles et Espace.

UNE NOUVELLE TOUR CHAQUE JOUR
La Tour du jour (Daily Tower) est la même pour tous les joueurs du monde : une seule disposition, une équipe pour la journée, trois essais et des récompenses pour ta meilleure hauteur.

TOUJOURS QUELQUE CHOSE À FAIRE
Chaque partie compte : pièces, expérience, missions, une série de jours et une collection de créatures mignonnes à compléter. Le Journal du pâtissier (Baker's Journal) compte les couches, les tours tombées et les mouches écrasées, et la Carte de l'ascension (Climb Map) montre toutes les zones et ton record.

NOUVEAUTÉS DE LA VERSION 1.2
L'espace est plus proche ! La tour accélère plus en douceur, les Étoiles et l'Espace sont donc plus faciles à atteindre, et une fenêtre sur la Carte de l'ascension montre l'Espace avant même que tu y sois. Les maîtres de niveau 5 font une entrée remarquée, les desserts lèchent les feuilles et les flocons qui se collent à eux, et le jeu est plus fluide. Nouveau sur Android : connecte-toi à Google Play Jeux pour un classement de hauteur, 29 succès et une copie de ta progression dans le cloud. Tu peux aussi jouer sans te connecter.

JUSTE ET APAISANT
- Pas besoin d'inscription ni de compte.
- Jouable hors ligne, sans internet : un jeu casual pour le trajet, la file d'attente ou une soirée tranquille.
- Pas d'énergie, pas de vies, pas de loot boxes. Impossible d'acheter la victoire.
- Musique lofi douce et couleurs pastel.

Tippy Treats est gratuit. Les pubs avec récompense restent toujours ton choix ; une courte pub peut apparaître entre certaines parties, mais pas lors de tes premières parties, et un seul achat les supprime pour de bon. Achats intégrés facultatifs : baies et un pack de départ. Ils peuvent être désactivés dans les réglages de ton appareil.
