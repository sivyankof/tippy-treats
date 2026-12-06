# Правка корня хоста sivyankof.github.io

Поисковики читают `robots.txt` только из корня хоста, поэтому карта сайта игры
(`https://sivyankof.github.io/tippy-treats-site/sitemap.xml`) называется в `robots.txt` общего
репозитория `sivyankof/sivyankof.github.io` (он же раздаёт `app-ads.txt` и файлы подтверждения
Google и Яндекса, общий с Arcanum).

`robots.txt` здесь — файл корня целиком, как он должен стать: прежние строки (в том числе карта Arcanum)
и одна новая строка `Sitemap` игры. Остальные файлы корня (`app-ads.txt`, `index.html`, `README.md`,
`google*.html`, `yandex_*.html`) не трогаются. Правка корня — только по «ок» владельца, через `gh` (API содержимого
репозитория), коммит с обезличенным адресом GitHub (`noreply`).
