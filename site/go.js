// Tippy Treats: the root page of the site is the language choice (x-default for search engines),
// so it stays where it is. Only an old link with an explicit language, such as
// index.html?lang=ru, is taken to the pages of that language. No network and no stored state.
// `globalThis` is used so the root eslint config needs no browser globals.
(function () {
  var win = globalThis;
  var query = new win.URLSearchParams(win.location.search).get('lang');
  if (query === 'en' || query === 'ru') win.location.replace(query + '/');
})();
