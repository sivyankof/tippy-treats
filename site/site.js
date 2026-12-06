// Tippy Treats: the motion of the site pages (site/style.css holds the rest).
// Sections appear on scroll, creatures blink, the sky moves at different speeds, sprinkles fall,
// the tower of the home page grows layer by layer, and the run recording loads only near the screen.
// Nothing runs with prefers-reduced-motion or on the calm pages (body.calm). No network but the
// page's own pictures and video, no stored state. `globalThis` keeps the root eslint config free
// of browser globals.
(function () {
  var win = globalThis;
  var doc = win.document;
  var root = doc.documentElement;
  var reduce = win.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var calm = doc.body.classList.contains('calm');
  var still = reduce || calm;
  var hasIO = 'IntersectionObserver' in win;

  function rnd(a, b) {
    return a + Math.random() * (b - a);
  }

  function all(selector) {
    return Array.prototype.slice.call(doc.querySelectorAll(selector));
  }

  // Sections appear when they come into view.
  var reveals = all('.reveal');
  if (hasIO && !still) {
    var io = new win.IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.06 },
    );
    reveals.forEach(function (el) {
      io.observe(el);
    });
  } else {
    reveals.forEach(function (el) {
      el.classList.add('in');
    });
  }

  // The tower keeps its size in step with the window (the first size is set in <head>).
  function towerScale() {
    var desk = win.innerWidth >= 900;
    var room = desk ? Math.min(win.innerHeight - 150, 760) : win.innerHeight - 400;
    var wide = desk ? Math.min(win.innerWidth * 0.36, 420) : win.innerWidth - 40;
    var s = Math.max(0.24, Math.min(room / 940, wide / 420, 0.82));
    root.style.setProperty('--ts', s.toFixed(3));
    root.style.setProperty('--th', Math.round(940 * s) + 'px');
  }
  if (doc.getElementById('towerWrap')) {
    win.addEventListener('resize', towerScale);
  }

  // The run recording: the source goes in only when it comes into view, and it plays only while seen.
  all('video[data-src]').forEach(function (video) {
    if (still || !hasIO) return;
    new win.IntersectionObserver(
      function (entries) {
        var e = entries[0];
        if (e.isIntersecting) {
          if (!video.getAttribute('src')) video.setAttribute('src', video.getAttribute('data-src'));
          var played = video.play();
          if (played && played.catch) played.catch(function () {});
        } else if (video.getAttribute('src')) {
          video.pause();
        }
      },
      { rootMargin: '0px' },
    ).observe(video);
  });

  if (still) return;

  // Creatures blink: the shut frame for 140 ms every 3-6 s, each on its own beat.
  all('[data-blink]').forEach(function (el) {
    (function next(first) {
      win.setTimeout(
        function () {
          if (!doc.hidden) {
            el.classList.add('blink');
            win.setTimeout(function () {
              el.classList.remove('blink');
            }, 140);
          }
          next(3000);
        },
        rnd(first, first + 3000),
      );
    })(800);
  });

  // Sprinkles in the top part of the sky.
  var sprinkles = doc.getElementById('sprinkles');
  if (sprinkles) {
    var colours = ['#ff7aa5', '#ffd24a', '#7fe0b8', '#b99cff', '#fff', '#ff9a5a'];
    var count = win.innerWidth < 600 ? 14 : 22;
    for (var i = 0; i < count; i++) {
      var s = doc.createElement('i');
      s.style.cssText =
        'left:' +
        rnd(2, 98).toFixed(1) +
        '%;background:' +
        colours[i % colours.length] +
        ';--t:' +
        rnd(13, 22).toFixed(1) +
        's;--dl:-' +
        rnd(0, 20).toFixed(1) +
        's;--r:' +
        Math.round(rnd(0, 180)) +
        'deg;--dx:' +
        Math.round(rnd(-60, 60)) +
        'px';
      sprinkles.appendChild(s);
    }
  }

  // Parallax: far layers lag behind the scroll, near ones run ahead.
  var layers = all('[data-k]');
  var centres = [];
  var ticking = false;
  function measure() {
    layers.forEach(function (el, n) {
      el.style.transform = '';
      var box = el.getBoundingClientRect();
      centres[n] = box.top + win.scrollY + box.height / 2;
    });
    update();
  }
  function update() {
    ticking = false;
    var y = win.scrollY + win.innerHeight / 2;
    for (var n = 0; n < layers.length; n++) {
      var k = Number(layers[n].getAttribute('data-k'));
      var shift = Math.max(-240, Math.min(240, (y - centres[n]) * k));
      layers[n].style.transform = 'translate3d(0,' + shift.toFixed(1) + 'px,0)';
    }
  }
  if (layers.length > 0) {
    win.addEventListener(
      'scroll',
      function () {
        if (!ticking) {
          ticking = true;
          win.requestAnimationFrame(update);
        }
      },
      { passive: true },
    );
    win.addEventListener('load', measure);
    win.addEventListener('resize', measure);
    measure();
  }

  // The tower of the home page: a layer slides above the top, drops, squashes, the tower sways.
  var wrap = doc.getElementById('towerWrap');
  if (wrap) tower(wrap);

  function tower(towerWrap) {
    var stage = doc.getElementById('stage');
    var flyer = doc.getElementById('flyer');
    var groups = [doc.getElementById('g0'), doc.getElementById('g1'), doc.getElementById('g2')];
    var imgBase = towerWrap.getAttribute('data-img');
    var sizes = JSON.parse(towerWrap.getAttribute('data-sizes'));
    var ids = Object.keys(sizes);
    var PLATE = 840;
    var STEP = 118;
    var SHADOW = 31;
    var BASE = 4;
    var TOP = 6;
    var GAP = 64;
    var last = '';
    var stack = [];
    var T = 0;

    all('#stack .layer').forEach(function (el) {
      stack.push({ el: el, nb: rnd(900, 3500), bu: 0 });
    });

    function pick() {
      var id;
      do {
        id = ids[Math.floor(Math.random() * ids.length)];
      } while (id === last);
      last = id;
      return id;
    }

    function make(k) {
      var id = pick();
      var w = sizes[id][0];
      var h = sizes[id][1];
      var el = doc.createElement('div');
      el.className = 'layer';
      var hh = Math.round((h * 360) / w);
      el.innerHTML =
        '<div class="sq"><img class="o" src="' +
        imgBase +
        id +
        '-open.webp" width="360" height="' +
        hh +
        '" alt=""><img class="b" src="' +
        imgBase +
        id +
        '-blink.webp" width="360" height="' +
        hh +
        '" alt=""></div>';
      el.firstChild.style.transformOrigin = '50% ' + (hh - SHADOW) + 'px';
      return {
        el: el,
        sq: el.firstChild,
        x: 0,
        y: 0,
        nb: T + rnd(900, 3500),
        bu: 0,
        restY: PLATE - STEP * k + SHADOW - hh,
        dropAt: 1400 + Math.random() * 1200,
      };
    }

    function put(L) {
      L.el.style.transform = 'translate3d(' + L.x.toFixed(1) + 'px,' + L.y.toFixed(1) + 'px,0)';
    }

    var k = BASE;
    var phase = 'slide';
    var cur = null;
    var tp = 0;
    var fallFrom = 0;
    var raf = 0;
    var prev = 0;
    var seen = true;
    var dust = [0, 1].map(function () {
      var d = doc.createElement('i');
      d.className = 'dust';
      stage.appendChild(d);
      return d;
    });

    function spawn() {
      cur = make(k);
      cur.y = cur.restY - GAP;
      put(cur);
      flyer.appendChild(cur.el);
      stack.push(cur);
      phase = 'slide';
      tp = T;
    }

    function land() {
      var L = cur;
      var bottom = PLATE - STEP * k + 6;
      L.y = L.restY;
      put(L);
      L.sq.animate(
        [
          { transform: 'scale(1,1)' },
          { transform: 'scale(1.1,0.82)', offset: 0.28 },
          { transform: 'scale(0.97,1.07)', offset: 0.62 },
          { transform: 'scale(1,1)' },
        ],
        { duration: 460, easing: 'ease-out' },
      );
      dust.forEach(function (d, side) {
        var dir = side ? 1 : -1;
        d.style.left = 210 + L.x + dir * 110 + 'px';
        d.style.top = bottom + 'px';
        d.animate(
          [
            { opacity: 0.9, transform: 'translateX(0) scale(0.4)' },
            { opacity: 0, transform: 'translateX(' + dir * 26 + 'px) scale(1.5)' },
          ],
          { duration: 520, easing: 'ease-out' },
        );
      });
      groups[2].appendChild(L.el);
      k++;
      tp = T;
      phase = k >= TOP ? 'hold' : 'wait';
    }

    function reset() {
      phase = 'reset';
      var added = stack.slice(BASE).reverse();
      var done = 0;
      added.forEach(function (L, n) {
        var a = L.el.animate(
          [
            { opacity: 1, translate: '0 0', scale: '1' },
            { opacity: 0, translate: '0 60px', scale: '0.85' },
          ],
          { duration: 450, delay: n * 170, easing: 'ease-in', fill: 'forwards' },
        );
        a.onfinish = function () {
          L.el.remove();
          if (++done === added.length) {
            stack = stack.slice(0, BASE);
            k = BASE;
            spawn();
          }
        };
      });
    }

    function frame(now) {
      raf = win.requestAnimationFrame(frame);
      var dt = Math.min(now - prev, 60);
      prev = now;
      T += dt;
      var amp = 0.3 + 0.12 * k;
      groups[0].style.transform = 'rotate(' + (Math.sin(T / 1500) * amp * 0.8).toFixed(3) + 'deg)';
      groups[1].style.transform = 'rotate(' + (Math.sin(T / 1100 + 1) * amp).toFixed(3) + 'deg)';
      groups[2].style.transform =
        'rotate(' + (Math.sin(T / 850 + 2) * amp * 1.2).toFixed(3) + 'deg)';
      if (phase === 'slide') {
        var e = T - tp;
        var x = Math.sin(e / 330) * 78;
        cur.x = x;
        put(cur);
        if (e > cur.dropAt && Math.abs(x) < 9) {
          phase = 'fall';
          tp = T;
          fallFrom = cur.y;
        }
      } else if (phase === 'fall') {
        var p = Math.min((T - tp) / 340, 1);
        cur.y = fallFrom + (cur.restY - fallFrom) * p * p;
        put(cur);
        if (p >= 1) land();
      } else if (phase === 'wait') {
        if (T - tp > 350) spawn();
      } else if (phase === 'hold') {
        if (T - tp > 1600) reset();
      }
      for (var n = 0; n < stack.length; n++) {
        var L = stack[n];
        if (!L.bu && T > L.nb) {
          L.bu = T + 140;
          L.el.classList.add('blink');
        } else if (L.bu && T > L.bu) {
          L.bu = 0;
          L.nb = T + rnd(2500, 5500);
          L.el.classList.remove('blink');
        }
      }
    }

    function sync() {
      var run = seen && !doc.hidden;
      root.classList.toggle('hero-off', !run);
      if (run && !raf) {
        prev = win.performance.now();
        raf = win.requestAnimationFrame(frame);
      } else if (!run && raf) {
        win.cancelAnimationFrame(raf);
        raf = 0;
      }
    }

    if (hasIO) {
      new win.IntersectionObserver(
        function (entries) {
          seen = entries[0].isIntersecting;
          sync();
        },
        { rootMargin: '80px' },
      ).observe(towerWrap);
    }
    doc.addEventListener('visibilitychange', sync);
    spawn();
    sync();
  }
})();
