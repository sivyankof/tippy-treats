# Статистика магазинов и поиск

Журнал замеров: каждая проверка — новая строка сверху таблицы. В отчёте владельцу называть дату прошлого замера и что изменилось с него. Тексты магазинов — `docs/store-listing.md`, сайт — `docs/11-release-store.md`, раздел 9, «Поисковые страницы».

## Журнал

| Дата | App Store | Google Play | Сайт и веб-поиск |
|---|---|---|---|
| 06.12.2026 (поисковые кабинеты) | без изменений | без изменений | Google Search Console: ресурс на весь хост `https://sivyankof.github.io/` уже подтверждён, отдельный не добавлялся; в нём отправлена карта `/tippy-treats-site/sitemap.xml` — статус «Не получено», найдено 0 страниц (Google её ещё не забрал; у карты Arcanum, отправленной в тот же день, так же); проверка URL: главная, `/en/`, `/ru/` — «URL неизвестен Google», запрошено индексирование всех трёх. Яндекс Вебмастер: добавлен весь хост `https://sivyankof.github.io`; инструмент «Файлы Sitemap» у Яндекса временно только для чтения, карту добавить нельзя (Яндекс прочитает её из строки Sitemap в `robots.txt` корня); переобход главной, `/en/`, `/ru/` отправлен, статус «В очереди». Новых файлов в корне хоста не понадобилось |
| 06.12.2026 (вечер) | без изменений | без изменений | опубликован поисковый сайт (35 адресов в `sitemap.xml`, en и ru), `robots.txt` корня хоста называет его карту; Search Console и Яндекс Вебмастер ещё не подключены |
| 06.12.2026 (до правки текстов) | 1.1 в продаже; «Tippy Treats: Stack Tower» / «Stack & Collect Cute Desserts», страница en и ru; 2 оценки; видео-превью нет; за 30 дней 627 показов, 13 загрузок, единственный источник — поиск App Store | рабочей версии нет, заявка на доступ подана 05.12 | заглушка `tippy-treats-site`; Bing по названию игры не показывает ни App Store, ни сайт |

Повторить замер поиска через 2–3 недели после выхода новых названия, подзаголовка и ключевых слов (они уходят только с новой версией), тем же способом и по тем же запросам.

## Точка отсчёта поиска App Store (06.12.2026)

**Способ — приближённый.** Открытый поиск iTunes (`https://itunes.apple.com/search?term=<запрос>&country=<страна>&entity=software&limit=200`, для русских запросов `&lang=ru_ru`), место — номер Tippy Treats (id 6835430596) в ответе. Это не настоящая выдача App Store: настоящая учитывает поле ключевых слов, установки, оценки и самого пользователя; ответ iTunes сильно тянет к популярным приложениям (по «stack tower» мы не в первых 200, хотя эти слова стоят в названии). Сравнивать замеры между собой, а не с выдачей на телефоне. В Грузии и Казахстане русские запросы почти ничего не возвращают (0–41 приложение), там «нет» ненадёжно.

«—» — нет в первых 200.

| Запрос | США | Великобритания | Грузия | Россия | Казахстан | Германия |
|---|---|---|---|---|---|---|
| tippy treats | 1 | 1 | 1 | 1 | 1 | 1 |
| tippy | 102 | 49 | 1 | 9 | 17 | 38 |
| dessert creatures | — | — | 1 | 1 | 1 | 1 |
| dessert stack | 62 | — | 7 | 11 | 14 | 28 |
| sweet tower | — | — | 9 | 10 | 25 | 24 |
| cake tower | — | — | 11 | 14 | 20 | 21 |
| sweet stack | 71 | — | 17 | 19 | 37 | 49 |
| stack cake | — | — | 17 | 28 | 40 | 55 |
| cake stacking | — | — | 23 | 32 | 39 | 54 |
| cute creatures | — | — | 27 | 42 | 80 | — |
| cute dessert game | — | — | 35 | 36 | 95 | 81 |
| stack tower game | — | — | 139 | — | — | — |
| stack tower, tower stack, stack, stack game, stacking game, tower game, one tap, one tap game, cake stack, cake game, dessert game, bakery game, cute game, kawaii game, cozy game, offline game, casual game, timing game, tower builder, block stacking | — | — | — | — | — | — |

| Запрос (ru) | Россия | США | Казахстан | Грузия |
|---|---|---|---|---|
| башня десертов | 1 | 1 | — | — |
| десерты башня | 1 | 1 | — | — |
| башня из блоков | 47 | — | — | — |
| стопка | 54 | 59 | — | — |
| башня из тортов | 97 | 54 | — | — |
| башня, построй башню, игра башня, десерты игра, торт игра, сладости, милая игра, игра без интернета, одно касание, казуальная игра | — | — | — | — |

**Веб-поиск по названию** (06.12, из Грузии, один замер): Bing по «tippy treats», «tippy treats game», «tippy treats stack tower», «tippy treats игра» и «"tippy treats" app store» не показывает ни страницу App Store, ни сайт: «tippy treats» он исправляет на чужие сайты, остальное — нерелевантные страницы. DuckDuckGo ответил проверкой на робота, обходить её не стали. Google не проверялся (страница выдачи требует проверки на робота); проверить в Search Console после подтверждения сайта.

## Как ищут магазины

**App Store** (https://developer.apple.com/app-store/search/, https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information):

- Текстовая релевантность — название (30), подзаголовок (30), поле ключевых слов (100) и категории. Рекламный текст на поиск не влияет. Описание Apple среди полей поиска не называет, оно идёт в веб-поиск.
- Ключевые слова — через запятую без пробелов; не повторять слова названия, подзаголовка, категории и имени разработчика, не ставить множественное число уже указанных слов и слова «app», «game»; чужие названия запрещены (правило 2.3.7: https://developer.apple.com/app-store/review/guidelines/). Справка App Store Connect считает поле в байтах, страница поиска — в символах.
- Название, подзаголовок и ключевые слова меняются только с новой версией.
- Локали по витринам (официальная таблица: https://developer.apple.com/help/app-store-connect/reference/app-information/app-store-localizations): США — английский (США) и ещё девять, среди них русский и испанский (Мексика); Великобритания, Грузия, Казахстан — только английский (Великобритания); Россия — русский, английский (Великобритания), украинский; Германия — немецкий и английский (Великобритания). Поиск по ключевым словам локали работает там, где витрина поддерживает её язык (https://developer.apple.com/help/app-store-connect/manage-app-information/localize-app-information/). Следствие: русские ключевые слова в Грузии и Казахстане официально не работают. Что ключи дополнительной локали складываются с основными в одной витрине, подтверждает только сторонний опыт AppTweak (https://www.apptweak.com/en/aso-blog/how-to-benefit-from-cross-localization-on-the-app-store).

**Google Play** (https://support.google.com/googleplay/android-developer/answer/13393723, политика метаданных https://support.google.com/googleplay/android-developer/answer/9898842):

- Поля: название (30), краткое описание (80), полное описание (4000); поля ключевых слов нет, ищет по тексту. Главное — в начале; краткое не повторять в полном.
- Запрещены повторы и списки ключевых слов, эмодзи и капс в названии, «#1», «лучший», «Editor's choice», цены и акции.

**Веб** (Google Search Central, Яндекс Вебмастер): `robots.txt` читается только из корня хоста (https://developers.google.com/search/docs/crawling-indexing/robots/robots_txt); hreflang требует взаимных ссылок и `x-default` (https://developers.google.com/search/docs/specialty/international/localized-versions), Яндекс берёт hreflang только из тегов страницы (https://yandex.com/support/webmaster/robot-workings/supported-languages.html); расширенный результат для приложения требует оценок или отзывов на странице (https://developers.google.com/search/docs/appearance/structured-data/software-app), у нас их нет; баннер App Store — `apple-itunes-app` (https://developer.apple.com/documentation/webkit/promoting-apps-with-smart-app-banners).

## Запросы

Спрос — оценка по выдаче (сколько и каких приложений собирает запрос); точной популярности запроса открытые источники не дают, её показывает Apple Search Ads (вход владельца). Конкуренция — по первой десятке США: сколько приложений больше чем с 1000 и 100 000 оценок.

| Запрос | Спрос | Конкуренция | Подходим | Решение |
|---|---|---|---|---|
| stack, stack game, stacking game, tower game, casual game, offline game, cute game, игра без интернета | высокий | очень высокая: 5–9 из 10 с 100 тыс.+ оценок | да, но не пробиться | слова держим в названии и ключах, ставку не делаем |
| stack tower, tower stack, block stacking | высокий | высокая: «Stack» (61 тыс.), Perfect Tower (20 тыс.) | да | в названии вариантов A и B |
| cake tower | средний | средняя: одна игра с 23 тыс., дальше сотни и единицы | да | название варианта A |
| cake stack, stack cake, cake stacking | низкий | слабая: первые места у приложений с 0–10 оценок, одно с 7 тыс. | да | название и подзаголовок варианта A |
| sweet stack, sweet tower, dessert stack | низкий | слабая | да | ключевое слово sweet, подзаголовок A |
| cute dessert game, dessert game, cake game | средний | средняя, это игры «готовь и украшай» | частично (мы не готовим) | подзаголовок A, без обещаний готовки |
| cute creatures, dessert creatures | низкий | слабая | да | подзаголовок и ключевое слово creatures |
| kawaii game, cozy game | средний | средняя–высокая | частично | ключевые слова |
| one tap, one tap game, timing game, tower builder | средний | средняя–слабая | да | ключевые слова |
| построй башню, башня из блоков, одно касание, сладости, милая игра, десерты игра | низкий | слабая: до 4 из 10 с 1000+ оценок | да | подзаголовок и ключевые слова ru |
| башня, игра башня, торт игра, стопка | средний | средняя | да | название и ключевые слова ru |
| башня десертов | очень низкий | нет | да | уже первые, но запрос почти никто не набирает |

Вывод: две оценки и 13 загрузок в месяц — поднять позицию по широким запросам текстом нельзя, нужны установки и оценки. Текст даёт право попасть в выдачу по узким запросам, где соседи слабые: торт и десерты в стопке («cake tower», «cake stack», «sweet stack»), милые существа, русские «построй башню», «башня из блоков». Поэтому вариант A ставит в название «Cake Tower Stack».

## Соседи

По данным iTunes (США, 06.12.2026); подзаголовок — со страницы App Store.

| Приложение | Подзаголовок | Оценок (средняя) | Первые места по запросам (США) |
|---|---|---|---|
| Stack (Ketchapp) | The best block-stacking game | 61 тыс. (4,4) | stack, stack game, stack tower, tower stack, cake stack, one tap game и ещё 10 |
| Hamster Jump: Cake Tower! | Jump and stack, play anywhere! | 23 тыс. (4,8) | cake tower; 2-е sweet tower; 3-е stack cake |
| Perfect Tower | Build the tallest tower | 20 тыс. (4,5) | sweet tower; 2-е tower stack |
| Stack Colors! (Voodoo) | Stack them up and Kick em! | 181 тыс. (4,6) | 7-е stacking game |
| Bakery Stack Cooking Games | DIY Baking: Cake Maker | 7 тыс. (4,5) | 2-е stack cake, cake stack |
| Coffee Stack (Rollic) | Cup stacking game for barista | 549 тыс. (4,7) | 6-е dessert stack |
| Perfect Cream: Dessert Games | Put some icing on the cake | 270 тыс. (4,6) | 4-е dessert game (готовка, не стопка) |
| Cats&Soup | Cute kitty home in forest ASMR | 340 тыс. (4,9) | 3-е cozy game |
| Tower Stack Hero: Build Game | Block Stacking & Tower Builder | 2 | 5-е tower stack, 6-е «башня», «построй башню» |
| Stack Cake | One-tap addictive casual fun! | 0 | stack cake |
| Cake Stacking | — | 0 | cake stacking |
| Stack Tower | Build the tallest tower | 3 | 4-е stack tower |
| Stack Tower Game | — | 0 | stack tower game |
| Sweet Stacks - Stacking Game | — | 0 | 5-е sweet stack |
| Sweet Stack 3D | Amaze the clients with muffin! | 3 | 2-е sweet stack |
| Capybara Jump: Stack Tower | How high can your Capy jump? | 74 | — |
| CapyJump: Cake Tower! | How high can you jump? | 5 | 4-е cake tower |
| TINDIH - Stack Slab Into Tower | Endless block stacking game | 134 | 8-е cake tower |
| Pancake Tower Decorating | Let's decorate! | 578 | 5-е cake tower |
| Block Stack - Tower Physics | Drag Drop Build Real Gravity | 3 | 2-е block stacking |
| Cute Creatures Merge & Collect | Hatch, Match & Evolve Pets! | 0 | cute creatures |

Что видно: почти никто не сочетает стопку с существами и коллекцией; ни у кого из соседей нет «бригады» и правил зон; в названиях ниши «cake / sweet stack» — пустые приложения без оценок, то есть место в выдаче там определяет текст.

### Первые скриншоты соседей (США, 09.12.2026)

Выдача iTunes по «stack», «tower stack», «cake stack», «stacking game»; подзаголовок — со страницы App Store, оценки — iTunes.

| Приложение | Подзаголовок | Оценок (средняя) | Первые три скриншота | Что цепляет |
|---|---|---|---|---|
| Stack (Ketchapp) | The best block-stacking game | 61 тыс. (4,4) | три кадра игры без подписей, крупный счёт 12 / 21 / 36 | игра понятна с одного взгляда: башня и цифра высоты |
| Stack Jump (Voodoo) | How high can you climb? | 299 тыс. (4,6) | без подписей: герой на башне, «New Highscore!», космос | вызов в подзаголовке, высота растёт от кадра к кадру |
| Perfect Tower | Build the tallest tower | 20 тыс. (4,5) | без подписей: кривые башни из предметов, счёт и линия рекорда | смешные шаткие башни, линия рекорда |
| Hamster Jump: Cake Tower! | Jump and stack, play anywhere! | 23 тыс. (4,8) | плакат «JUMP THE HIGHEST WITH CUTE HAMSTER!» сверху; «SUPER EASY & ADDICTIVE GAMEPLAY», «BEAT NEW CHALLENGES & GET REWARDS» снизу | милый герой крупно, подпись в 2–4 слова на ярком поле |
| Coffee Stack (Rollic) | Cup stacking game for barista | 549 тыс. (4,7) | подписи снизу на цветной ленте: «ENHANCE COFFEE FLAVORS», «HAPPIER CUSTOMERS», «CREATE MAGICAL COFFEE» | одна мысль на кадр, крупные буквы |
| Bakery Stack Cooking Games | DIY Baking: Cake Maker Ganes | 7 тыс. (4,5) | без подписей, бегущая дорожка с пончиками и деньгами | тема выпечки; стопки как таковой нет |
| Tower Stack: World Tour | Build Higher, Block Stacking | 0 | без подписей: дома на кране, Париж | узнаваемые города; у нас аналог — зоны |
| Stack Cake | One-tap addictive casual fun! | 0 | меню с логотипом, затем башня 10 и 50 | ключевое «one-tap» в подзаголовке |
| Wobbly Tower – Stack the Tower | Who has the tallest tower? | 0 | меню с логотипом, выбор режима, игра | слово «wobbly» и рожицы у блоков; первые кадры — меню, слабо |
| Tippy Treats (мы) | Stack & Collect Cute Desserts | 2 (5,0) | логотип, «TAP TO STACK!», «DON'T LET IT TIP!» снизу на розовой плашке | милые живые слои; но первый кадр — логотип, а подзаголовок повторяет «stack» из названия |

Вывод для карточки v2 (`docs/store-listing.md`): первый кадр — сама игра (высокая башня с рожицами и цифрой высоты), а не логотип; подпись — 2–4 слова крупно, одна мысль на кадр; в первых трёх кадрах — механика, вызов (качка) и то, чего нет у соседей (коллекция существ). Подзаголовок не повторяет слов названия.
