/* ==========================================================================
   C&I Media — client story pages (hello-*.html)

   One scene on screen at a time. Scroll, swipe, tap or press a key to move
   on. Inside a scene, things arrive in the order they appear in the HTML.

   Markup (see hello-daniel.html):
     <section class="scene" id="…">  one screen. Its id becomes the URL hash,
                                     so hello-daniel.html#ideas opens there.
       data-glow="x y a"             where the red glow sits for this scene
                                     (% across, % down) and how strong (0-1)
     data-in                         fades up into place
     data-in="pop"                   springs up into place
     data-words                      its words arrive one at a time
     data-draw="fill" | "outline"    one line of display text, drawn stroke by
                                     stroke. "fill" then fills it in white.
     data-wait="600"                 extra pause (ms) before this element
     data-step="80"                  gap (ms) before the next element
     data-count="30.1"               counts up to this number as it arrives
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var story = document.getElementById('story');
  if (!story || !root.classList.contains('story-on')) return;

  var scenes = Array.prototype.slice.call(story.querySelectorAll('.scene'));
  var total = scenes.length;
  if (!total) { root.classList.remove('story-on'); return; }

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var touch = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  if (touch) root.classList.add('is-touch');

  // Timing in ms. arrive and leave mirror --t-in and --t-out in story.css;
  // draw and fill mirror its draw animations.
  var T = {
    first: 450,  // a beat of black before the first scene
    base: 280,   // the next scene waits this long for the last one to fade
    leave: 500,
    lock: 850,   // shortest gap between two moves
    arrive: 1150,
    step: 170,   // gap between two elements
    word: 80,    // gap between two words
    letter: 95,  // gap between two drawn letters
    draw: 1900,  // one letter's stroke
    fill: 2250   // stroke, then the white fill (data-draw="fill")
  };

  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };
  var num = function (v, d) { var n = parseFloat(v); return isNaN(n) ? d : n; };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };

  /* ---------- [data-words]: one span per word, inner markup kept ---------- */
  function splitWords(el) {
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span');
            w.className = 'w';
            w.setAttribute('data-in', 'word');
            w.textContent = part;
            frag.appendChild(w);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== 'BR') {
          walk(child);
        }
      });
    })(el);
  }

  /* ---------- [data-draw]: a line rebuilt as SVG letters ---------- */
  var SVGNS = 'http://www.w3.org/2000/svg';
  var FS = 100; // the drawing is laid out at 100 units = 1em
  var ctx = document.createElement('canvas').getContext('2d');

  function buildDraw(el) {
    var text = el.textContent.replace(/\s+/g, ' ').trim();
    var chars = Array.from(text.toUpperCase());
    var svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('class', 'draw');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');

    var letters = [];
    chars.forEach(function (ch, i) {
      if (/\s/.test(ch)) return;
      var t = document.createElementNS(SVGNS, 'text');
      t.textContent = ch;
      t._i = i;
      svg.appendChild(t);
      letters.push(t);
    });

    var label = document.createElement('span');
    label.className = 'sr-only';
    label.textContent = text;
    el.textContent = '';
    el.appendChild(label);
    el.appendChild(svg);
    el.setAttribute('data-in', 'draw');
    el._draw = { svg: svg, chars: chars, letters: letters };
  }

  // Put each letter where a browser would set it in a line of text (kerning
  // included) and fit the viewBox to the ink. Runs again if the web font
  // arrives after we stopped waiting for it.
  function layoutDraw(el) {
    var d = el._draw;
    if (!d) return;
    var cs = getComputedStyle(el);
    ctx.font = cs.fontWeight + ' ' + FS + 'px ' + cs.fontFamily;

    var m = ctx.measureText(d.chars.join(''));
    var p = 6; // room for the stroke
    var left = m.actualBoundingBoxLeft || 0;
    var right = m.actualBoundingBoxRight || m.width;
    var asc = m.actualBoundingBoxAscent || FS * .8;
    var desc = m.actualBoundingBoxDescent || FS * .12;
    var vb = [-left - p, -asc - p, left + right + p * 2, asc + desc + p * 2];

    d.svg.setAttribute('viewBox', vb.map(function (v) { return v.toFixed(2); }).join(' '));
    d.svg.style.setProperty('--w', (vb[2] / FS).toFixed(4));
    d.svg.style.setProperty('--h', (vb[3] / FS).toFixed(4));

    d.letters.forEach(function (t) {
      var upto = d.chars.slice(0, t._i + 1).join('');
      var x = ctx.measureText(upto).width - ctx.measureText(d.chars[t._i]).width;
      t.setAttribute('x', x.toFixed(2));
      t.setAttribute('y', '0');
    });
  }

  /* ---------- timeline: when each element of a scene arrives ---------- */
  function plan(scene) {
    var t = 0, end = 0;
    each(scene.querySelectorAll('[data-words], [data-in]'), function (el) {
      if (el.classList.contains('w')) return; // timed together with their line
      t += num(el.getAttribute('data-wait'), 0);
      var step = num(el.getAttribute('data-step'), T.step);

      if (el.hasAttribute('data-words')) {
        var words = el.querySelectorAll('.w');
        each(words, function (w, i) { w.style.setProperty('--d', (t + i * T.word) + 'ms'); });
        end = Math.max(end, t + (words.length - 1) * T.word + T.arrive);
        t += words.length * T.word + step;
      } else if (el._draw) {
        var letters = el._draw.letters;
        var gap = Math.min(T.letter, 1100 / letters.length);
        letters.forEach(function (l, i) { l.style.setProperty('--d', Math.round(t + i * gap) + 'ms'); });
        var dur = el.getAttribute('data-draw') === 'fill' ? T.fill : T.draw;
        end = Math.max(end, t + (letters.length - 1) * gap + dur);
        t += letters.length * gap + num(el.getAttribute('data-step'), 360);
      } else {
        el.style.setProperty('--d', t + 'ms');
        end = Math.max(end, t + T.arrive);
        t += step;
      }
    });
    scene._end = reduced ? 0 : end;
  }

  /* ---------- [data-count]: numbers that count up ---------- */
  function stopCounter(el) {
    clearTimeout(el._timer);
    cancelAnimationFrame(el._raf);
  }

  function startCounters(scene, base) {
    each(scene.querySelectorAll('[data-count]'), function (el) {
      var raw = el.getAttribute('data-count');
      var target = num(raw, 0);
      var places = (raw.split('.')[1] || '').length;
      stopCounter(el);
      if (reduced) { el.textContent = target.toFixed(places); return; }

      el.textContent = (0).toFixed(places);
      var host = el.closest('[data-in]');
      var delay = base + (host ? num(host.style.getPropertyValue('--d'), 0) : 0) + 200;
      el._timer = setTimeout(function () {
        var t0 = 0;
        var frame = function (now) {
          if (!t0) t0 = now;
          var p = Math.min(1, (now - t0) / 1500);
          el.textContent = (target * (1 - Math.pow(1 - p, 3))).toFixed(places);
          if (p < 1) el._raf = requestAnimationFrame(frame);
        };
        el._raf = requestAnimationFrame(frame);
      }, delay);
    });
  }

  /* ---------- moving between scenes ---------- */
  var cur = -1;
  var lockUntil = 0;
  var readyTimer = 0;
  var glow = story.querySelector('.story__glow');

  var bar = document.getElementById('sbar');
  var prog = document.getElementById('sprog');
  var countNow = document.getElementById('scountNow');
  var countTotal = document.getElementById('scountTotal');
  var nextBtn = document.getElementById('snext');
  var nextLabel = nextBtn ? nextBtn.querySelector('.snext__label') : null;
  var segs = [];

  function setGlow(scene) {
    if (!glow) return;
    var g = (scene.getAttribute('data-glow') || '50 50 .12').trim().split(/\s+/);
    glow.style.transform = 'translate3d(' + num(g[0], 50) + 'vw,' + num(g[1], 50) + 'vh,0)';
    glow.style.opacity = num(g[2], .12);
  }

  function enter(scene, base) {
    if (reduced) base = 0;
    scene.style.setProperty('--base', base + 'ms');
    scene.removeAttribute('aria-hidden');
    scene.inert = false;
    scene.scrollTop = 0;
    void scene.offsetWidth; // start from the hidden state, so the entrance always plays
    scene.classList.add('is-active');
    startCounters(scene, base);
    setGlow(scene);
    readyTimer = setTimeout(function () { root.classList.add('is-ready'); },
      Math.max(0, base + scene._end - 700));
    try { scene.focus({ preventScroll: true }); } catch (e) { /* very old browser */ }
  }

  function leave(scene) {
    scene.setAttribute('aria-hidden', 'true');
    scene.inert = true;
    scene.classList.add('is-leaving');
    each(scene.querySelectorAll('[data-count]'), stopCounter);
    setTimeout(function () {
      scene.classList.remove('is-active', 'is-leaving');
    }, reduced ? 0 : T.leave);
  }

  function go(i, dir) {
    if (i < 0 || i >= total || i === cur) return false;
    var now = Date.now();
    if (now < lockUntil) return false;
    lockUntil = now + (reduced ? 250 : T.lock);

    var from = scenes[cur];
    story.style.setProperty('--dir', dir || (i > cur ? 1 : -1));
    clearTimeout(readyTimer);
    root.classList.remove('is-ready');

    var was = cur;
    if (from) leave(from);
    cur = i;
    enter(scenes[i], from ? T.base : T.first);
    syncUI();

    // Tells posthog.js which scene is on screen (to see where people stop).
    try {
      document.dispatchEvent(new CustomEvent('story:scene', { detail: {
        number: i + 1,
        id: scenes[i].id || '',
        total: total,
        move: was < 0 ? 'start' : i === was + 1 ? 'next' : i < was ? 'back' : 'jump'
      } }));
    } catch (e) { /* very old browser */ }
    return true;
  }

  function next() { return go(cur + 1); }
  function prev() { return go(cur - 1); }

  function syncUI() {
    segs.forEach(function (b, k) {
      b.classList.toggle('is-done', k < cur);
      b.classList.toggle('is-current', k === cur);
      if (k === cur) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    });
    if (countNow) countNow.textContent = pad(cur + 1);
    if (bar) bar.classList.toggle('is-on', cur > 0);

    var last = cur === total - 1;
    root.classList.toggle('is-last', last);
    if (nextLabel) {
      nextLabel.textContent = last ? 'Watch again' : touch ? 'Swipe up to continue' : 'Scroll to continue';
    }

    var id = scenes[cur].id;
    try {
      history.replaceState(null, '', cur === 0 || !id ? location.pathname + location.search : '#' + id);
    } catch (e) { /* not allowed here (some file:// setups) */ }
  }

  // A scene taller than the screen (small phones held sideways) scrolls
  // before the story moves on.
  function canScroll(el, dir) {
    if (!el) return false;
    return dir > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0;
  }

  /* ---------- input: wheel and trackpad ---------- */
  // One gesture moves one scene. Trackpads keep sending fading "inertia"
  // events for a second or more, so those are ignored; a fresh flick on top
  // of them (a sudden jump in speed) counts as a new gesture.
  var W = { last: 0, acc: 0, used: false, hist: [] };

  window.addEventListener('wheel', function (e) {
    if (e.ctrlKey || cur < 0) return; // pinch-to-zoom
    var k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
    var dy = e.deltaY * k;
    if (!dy || Math.abs(e.deltaX * k) > Math.abs(dy)) return;

    var now = Date.now();
    if (now - W.last > 250) { W.acc = 0; W.used = false; W.hist = []; }
    W.last = now;
    var abs = Math.abs(dy);
    var recent = W.hist.slice(-6);
    var flick = recent.length >= 3 && abs > 10 && abs > 2 * Math.min.apply(null, recent);
    W.hist.push(abs);
    if (W.hist.length > 12) W.hist.shift();

    var scene = scenes[cur];
    if (canScroll(scene, dy)) {
      W.used = true; W.acc = 0;
      if (!scene.contains(e.target)) { e.preventDefault(); scene.scrollTop += dy; }
      return;
    }

    e.preventDefault();
    if (now < lockUntil) { W.used = true; W.acc = 0; return; } // mid-move: gesture spent
    if (flick) { W.used = false; W.acc = 0; }
    if (W.used) return;
    W.acc += dy;
    if (Math.abs(W.acc) >= 30) {
      W.used = true; W.acc = 0;
      if (dy > 0) next(); else prev();
    }
  }, { passive: false });

  /* ---------- input: keyboard ---------- */
  document.addEventListener('keydown', function (e) {
    if (cur < 0 || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    var k = e.key;
    var onControl = e.target.closest && e.target.closest('a, button, input, select, textarea, [contenteditable]');
    var dir = 0;

    if (k === 'ArrowDown' || k === 'ArrowRight' || k === 'PageDown') dir = 1;
    else if (k === 'ArrowUp' || k === 'ArrowLeft' || k === 'PageUp') dir = -1;
    else if ((k === ' ' || k === 'Spacebar' || k === 'Enter') && !onControl) dir = e.shiftKey ? -1 : 1;
    else if (k === 'Home' || k === 'End') {
      e.preventDefault();
      go(k === 'Home' ? 0 : total - 1);
      return;
    }
    if (!dir) return;
    e.preventDefault();

    var scene = scenes[cur];
    if (k !== 'ArrowLeft' && k !== 'ArrowRight' && canScroll(scene, dir)) {
      var by = k.indexOf('Page') === 0 || k === ' ' || k === 'Spacebar' ? .85 : .2;
      scene.scrollBy({ top: dir * scene.clientHeight * by, behavior: reduced ? 'auto' : 'smooth' });
      return;
    }
    if (dir > 0) next(); else prev();
  });

  /* ---------- input: touch ---------- */
  var tp = null;

  story.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) { tp = null; return; }
    var p = e.touches[0], scene = scenes[cur];
    tp = { x: p.clientX, y: p.clientY, up: canScroll(scene, -1), down: canScroll(scene, 1) };
  }, { passive: true });

  story.addEventListener('touchmove', function (e) {
    if (!tp || e.touches.length !== 1) return;
    var dy = e.touches[0].clientY - tp.y;
    // Nothing to scroll that way: keep the page from bouncing or reloading.
    if ((dy < 0 && !tp.down) || (dy > 0 && !tp.up)) e.preventDefault();
  }, { passive: false });

  story.addEventListener('touchend', function (e) {
    if (!tp) return;
    var p = e.changedTouches[0];
    var dx = p.clientX - tp.x, dy = p.clientY - tp.y;
    var s = tp;
    tp = null;
    if (Math.abs(dy) > 40 && Math.abs(dy) > Math.abs(dx) * 1.2) {
      if (dy < 0 && !s.down) next();
      else if (dy > 0 && !s.up) prev();
    } else if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) next(); else prev();
    }
  }, { passive: true });

  story.addEventListener('touchcancel', function () { tp = null; }, { passive: true });

  /* ---------- input: tap or click anywhere that isn't a link ---------- */
  story.addEventListener('click', function (e) {
    if (e.target.closest('a, button, input, select, textarea, label, [data-stay]')) return;
    if (window.getSelection && String(window.getSelection())) return; // selecting text
    next();
  });

  if (nextBtn) {
    nextBtn.addEventListener('click', function () {
      if (cur === total - 1) go(0, 1); else next();
    });
  }

  window.addEventListener('hashchange', function () {
    scenes.forEach(function (s, i) { if (s.id && '#' + s.id === location.hash) go(i); });
  });

  /* ---------- set up ---------- */
  scenes.forEach(function (scene, i) {
    scene.setAttribute('tabindex', '-1');
    scene.setAttribute('role', 'group');
    scene.setAttribute('aria-roledescription', 'slide');
    scene.setAttribute('aria-label', (i + 1) + ' of ' + total);
    scene.setAttribute('aria-hidden', 'true');
    scene.inert = true;
    each(scene.querySelectorAll('[data-words]'), splitWords);
    each(scene.querySelectorAll('[data-draw]'), buildDraw);

    if (prog) {
      var li = document.createElement('li');
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Go to part ' + (i + 1) + ' of ' + total);
      b.addEventListener('click', function () { go(i); });
      li.appendChild(b);
      prog.appendChild(li);
      segs.push(b);
    }
  });
  if (countTotal) countTotal.textContent = pad(total);

  // YouTube has no maxres thumbnail for some videos: fall back to hq.
  each(document.querySelectorAll('img[data-yt]'), function (img) {
    var fallback = function () {
      if (img.getAttribute('data-yt') === 'hq') return;
      img.setAttribute('data-yt', 'hq');
      img.src = img.src.replace(/\/(maxresdefault|sddefault)\.jpg/, '/hqdefault.jpg');
    };
    img.addEventListener('error', fallback);
    img.addEventListener('load', function () { if (img.naturalWidth <= 120) fallback(); });
    if (img.complete && img.naturalWidth <= 120) fallback();
  });

  var started = false;
  function start() {
    if (started) return;
    started = true;
    each(story.querySelectorAll('[data-draw]'), layoutDraw);
    scenes.forEach(plan);
    var at = 0;
    scenes.forEach(function (s, i) { if (s.id && '#' + s.id === location.hash) at = i; });
    go(at);
  }

  // The drawn lines are measured in the display font, so wait for it
  // (but never longer than 2.5 s).
  if (document.fonts && document.fonts.load) {
    Promise.race([
      document.fonts.load('700 100px Antonio'),
      new Promise(function (resolve) { setTimeout(resolve, 2500); })
    ]).then(start, start);
    if (document.fonts.addEventListener) {
      document.fonts.addEventListener('loadingdone', function () {
        each(story.querySelectorAll('[data-draw]'), layoutDraw);
      });
    }
  } else {
    start();
  }

  // Tells the safety net in the page's <head> that the stage is running.
  window.storyReady = true;
})();
