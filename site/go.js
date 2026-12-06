// Tippy Treats: the language a visitor lands on. Loaded by every page of the site.
// - Every page: a click on a language link (`data-pick`: the EN/RU switch, the buttons of the
//   root page) is remembered, so the root opens that language next time.
// - The root page only (the script tag carries `data-root`): the visitor goes straight on to
//   the pages of a language: an old link with ?lang= first, then the remembered choice, then
//   the browser language, then English. `?choose` keeps the language choice on screen.
// The choice page stays in the markup: without JavaScript, and for search engines, it is what
// the root shows. No network; the only stored state is the chosen language.
// `globalThis` is used so the root eslint config needs no browser globals.
(function () {
  var win = globalThis;
  var doc = win.document;
  var SUPPORTED = ['en', 'ru'];
  var FALLBACK = 'en';
  var KEY = 'tippy-treats-lang';

  function supported(lang) {
    return SUPPORTED.indexOf(lang) !== -1 ? lang : null;
  }

  function stored() {
    try {
      return win.localStorage.getItem(KEY);
    } catch {
      return null;
    }
  }

  function remember(lang) {
    if (!supported(lang)) {
      return;
    }
    try {
      win.localStorage.setItem(KEY, lang);
    } catch {
      // Storage is off (private mode, blocked cookies): the choice is simply not remembered.
    }
  }

  // auxclick: a middle click opens the language in a new tab, which is a choice too.
  function onPick(event) {
    var link = event.target && event.target.closest ? event.target.closest('[data-pick]') : null;
    if (link) {
      remember(link.getAttribute('data-pick'));
    }
  }
  doc.addEventListener('click', onPick, true);
  doc.addEventListener('auxclick', onPick, true);

  var script = doc.currentScript;
  if (!script || !script.hasAttribute('data-root')) {
    return;
  }

  var params = new win.URLSearchParams(win.location.search);
  if (params.has('choose') && !params.get('lang')) {
    return;
  }

  var lang =
    supported(params.get('lang')) ||
    supported(stored()) ||
    supported((win.navigator.language || '').slice(0, 2).toLowerCase()) ||
    FALLBACK;
  win.location.replace(lang + '/' + win.location.hash);
})();
