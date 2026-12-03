(function () {
  var root = document.documentElement;
  var LABELS = {
    de: { copy: 'Kopieren', ok: '✓ Kopiert', top: 'Nach oben', link: 'Link zu diesem Abschnitt', pager: 'Kapitel',
          full: 'Ganze Seite', fullT: 'Alle Kapitel auf einer Seite anzeigen',
          paged: 'Kapitelweise', pagedT: 'Ein Kapitel nach dem anderen anzeigen',
          dark: 'Dunkles Design', light: 'Helles Design', search: 'Suchen',
          ph: 'In der Anleitung suchen …', hint: 'Mindestens 2 Zeichen eingeben.', none: 'Keine Treffer für' },
    en: { copy: 'Copy', ok: '✓ Copied', top: 'Back to top', link: 'Link to this section', pager: 'Chapters',
          full: 'Full page', fullT: 'Show all chapters on one page',
          paged: 'By chapter', pagedT: 'Show one chapter at a time',
          dark: 'Dark theme', light: 'Light theme', search: 'Search',
          ph: 'Search the tutorial …', hint: 'Type at least 2 characters.', none: 'No results for' }
  };
  function $(id) { return document.getElementById(id); }
  function all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  var sb = $('sidebar'), tg = $('navtoggle'), scrim = $('scrim');
  var navLinks = all('a', sb);
  var sections = all('section.page');
  var bar = $('progress'), totop = $('totop');

  /* ---------- chapter furniture: label, heading anchors, previous / next ---------- */
  function linkLabel(a) {
    return Array.prototype.filter.call(a.children, function (c) { return !c.classList.contains('rung'); })
      .map(function (c) { return c.outerHTML; }).join('');
  }
  function groupOf(a) {
    var el = a.previousElementSibling;
    while (el && el.tagName !== 'H4') el = el.previousElementSibling;
    return el;
  }
  function addAnchor(h, id) {
    var a = document.createElement('a');
    a.className = 'anchor'; a.href = '#' + id; a.textContent = '#';
    h.appendChild(a);
  }
  navLinks.forEach(function (link, i) {
    var id = link.getAttribute('href').slice(1);
    var sec = $(id);
    if (!sec) return;
    var h1 = sec.querySelector('.page-head h1');
    var g = groupOf(link);
    if (h1) {
      var k = document.createElement('span');
      k.className = 'kicker';
      k.innerHTML = g ? g.innerHTML : '';
      h1.parentNode.insertBefore(k, h1);
      addAnchor(h1, id);
    }
    all('h2', sec).forEach(function (h, j) {
      if (!h.id) h.id = id + '-' + (j + 1);
      addAnchor(h, h.id);
    });
    var prev = navLinks[i - 1], next = navLinks[i + 1];
    var pager = document.createElement('nav');
    pager.className = 'pager';
    if (prev) pager.innerHTML += '<a class="prev" href="' + prev.getAttribute('href') + '"><small><span class="de">← Zurück</span><span class="en">← Previous</span></small>' + linkLabel(prev) + '</a>';
    if (next) pager.innerHTML += '<a class="next" href="' + next.getAttribute('href') + '"><small><span class="de">Weiter →</span><span class="en">Next →</span></small>' + linkLabel(next) + '</a>';
    sec.appendChild(pager);
  });
  all('figure.shot figcaption').forEach(function (c) {
    c.insertAdjacentHTML('beforeend', '<span class="zoomhint"><span class="de">· Klicken zum Vergrößern</span><span class="en">· Click to enlarge</span></span>');
  });
  if (/Mac|iPhone|iPad/.test(navigator.platform || '')) all('#searchbtn kbd').forEach(function (k) { k.textContent = '⌘ K'; });

  /* ---------- labels that depend on language, theme and view ---------- */
  function updateLabels() {
    var L = LABELS[root.lang] || LABELS.de;
    var paged = isPaged(), dark = root.getAttribute('data-theme') === 'dark';
    $('viewlbl').textContent = paged ? L.full : L.paged;
    $('viewbtn').title = paged ? L.fullT : L.pagedT;
    $('viewbtn').setAttribute('aria-label', paged ? L.fullT : L.pagedT);
    $('themebtn').title = dark ? L.light : L.dark;
    $('themebtn').setAttribute('aria-label', dark ? L.light : L.dark);
    $('searchbtn').setAttribute('aria-label', L.search);
    $('searchinput').placeholder = L.ph;
    totop.setAttribute('aria-label', L.top);
    all('.anchor').forEach(function (a) { a.setAttribute('aria-label', L.link); });
    all('.pager').forEach(function (n) { n.setAttribute('aria-label', L.pager); });
  }

  /* ---------- language ---------- */
  function setLang(l) {
    root.lang = l;
    document.title = l === 'en' ? 'KOSMOS-KI Data Visualizer Training' : 'KOSMOS-KI Data Visualizer Schulung';
    all('.lang button').forEach(function (b) { b.classList.toggle('on', b.dataset.lang === l); });
    all('.copy').forEach(function (b) { if (!b.classList.contains('ok')) b.textContent = LABELS[l].copy; });
    store('dv-tutorial-lang', l);
    updateLabels();
    if (search.classList.contains('open')) runSearch();
  }

  /* ---------- theme ---------- */
  function setTheme(t, save) {
    root.setAttribute('data-theme', t);
    if (save) store('dv-theme', t);
    updateLabels();
  }
  $('themebtn').addEventListener('click', function () {
    setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true);
  });
  var mq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  if (mq && mq.addEventListener) mq.addEventListener('change', function (e) {
    if (!load('dv-theme')) setTheme(e.matches ? 'dark' : 'light', false);
  });
  // always print in the light theme
  var themeBeforePrint = null;
  window.addEventListener('beforeprint', function () { themeBeforePrint = root.getAttribute('data-theme'); root.setAttribute('data-theme', 'light'); });
  window.addEventListener('afterprint', function () { if (themeBeforePrint) root.setAttribute('data-theme', themeBeforePrint); });

  /* ---------- view: one chapter at a time, or the full page ---------- */
  function isPaged() { return root.getAttribute('data-view') === 'paged'; }
  function currentSection() { return document.querySelector('section.page.active') || sections[0]; }
  function setActive(sec) {
    sections.forEach(function (s) { s.classList.toggle('active', s === sec); });
    navLinks.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + sec.id); });
  }
  function jumpTop() { window.scrollTo({ top: 0, behavior: 'instant' }); }
  function route() {
    var id = decodeURIComponent(location.hash.slice(1));
    var target = id ? $(id) : null;
    var sec = target ? target.closest('section.page') : null;
    if (!isPaged()) { if (sec) setActive(sec); return; }
    if (!sec) { if (id) return; sec = sections[0]; }   // e.g. the skip link (#main): stay where we are
    setActive(sec);
    if (target && target !== sec) target.scrollIntoView({ behavior: 'instant' });
    else jumpTop();
    onScroll();
  }
  window.addEventListener('hashchange', route);
  navLinks.forEach(function (a) {
    a.addEventListener('click', function () { if (a.getAttribute('href') === location.hash) route(); });
  });
  function setView(v) {
    var sec = currentSection();
    root.setAttribute('data-view', v);
    store('dv-view', v);
    updateLabels();
    setActive(sec);
    if (v === 'paged') {
      if (location.hash !== '#' + sec.id) history.replaceState(null, '', '#' + sec.id);
      jumpTop();
    } else {
      sec.scrollIntoView({ behavior: 'instant' });
    }
    onScroll();
  }
  $('viewbtn').addEventListener('click', function () { setView(isPaged() ? 'full' : 'paged'); });

  /* ---------- copy buttons ---------- */
  function copyText(text, btn) {
    var done = function () {
      btn.classList.add('ok'); btn.textContent = LABELS[root.lang].ok;
      setTimeout(function () { btn.classList.remove('ok'); btn.textContent = LABELS[root.lang].copy; }, 1600);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else { fallback(); }
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      document.body.removeChild(ta);
    }
  }
  all('[data-copy]').forEach(function (box) {
    var btn = box.querySelector('.copy');
    btn.addEventListener('click', function () {
      // copy the prompt in the language currently shown, braces included
      var pre = box.querySelector('pre.' + root.lang) || box.querySelector('pre');
      copyText(pre.textContent, btn);
    });
  });
  // field boxes: each button copies the value of its own field
  all('.fieldbox .field').forEach(function (row) {
    var btn = row.querySelector('.copy'), val = row.querySelector('.fval');
    if (btn && val) btn.addEventListener('click', function () { copyText(val.textContent, btn); });
  });

  /* ---------- mobile navigation ---------- */
  function setNav(open) {
    sb.classList.toggle('open', open); scrim.classList.toggle('open', open);
    tg.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  tg.addEventListener('click', function () { setNav(!sb.classList.contains('open')); });
  scrim.addEventListener('click', function () { setNav(false); });
  sb.addEventListener('click', function (e) { if (e.target.closest('a')) setNav(false); });

  /* ---------- enlarge screenshots ---------- */
  var lb = document.createElement('div'), lbImg = document.createElement('img'), lastImg = null;
  lb.className = 'lightbox'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true');
  lb.appendChild(lbImg); document.body.appendChild(lb);
  function openLb(img) {
    lbImg.src = img.currentSrc || img.src; lbImg.alt = img.alt; lastImg = img;
    lb.classList.add('open'); document.body.style.overflow = 'hidden';
  }
  function closeLb() {
    lb.classList.remove('open'); document.body.style.overflow = '';
    if (lastImg) lastImg.focus();
  }
  all('figure.shot img').forEach(function (img) {
    img.tabIndex = 0;
    img.addEventListener('click', function () { openLb(img); });
    img.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLb(img); } });
  });
  lb.addEventListener('click', closeLb);

  /* ---------- animated GIFs: first frame + play button, then play / pause / replay / stop ----------
     Browsers cannot pause a GIF, so the file is decoded into its frames and played on a canvas.
     If decoding fails (e.g. opened from file://), the plain GIF is used and only Replay / Stop are offered. */

  // LZW decompression of one GIF image (returns colour indices)
  function gifLzw(minSize, data, n) {
    var out = new Uint8Array(n), clear = 1 << minSize, eoi = clear + 1;
    var size = minSize + 1, mask = (1 << size) - 1, next = eoi + 1, old = -1, first = 0;
    var prefix = new Int16Array(4096), suffix = new Uint8Array(4096), stack = new Uint8Array(4097);
    for (var i = 0; i < clear; i++) { prefix[i] = -1; suffix[i] = i; }
    var bits = 0, cur = 0, op = 0, dp = 0;
    while (op < n) {
      while (bits < size) { if (dp >= data.length) return out; cur |= data[dp++] << bits; bits += 8; }
      var code = cur & mask; cur >>>= size; bits -= size;
      if (code === clear) { size = minSize + 1; mask = (1 << size) - 1; next = eoi + 1; old = -1; continue; }
      if (code === eoi) break;
      if (old === -1) { out[op++] = suffix[code]; old = first = code; continue; }
      var inCode = code, sp = 0;
      if (code >= next) { stack[sp++] = first; code = old; }
      while (code >= clear) { stack[sp++] = suffix[code]; code = prefix[code]; }
      first = suffix[code]; stack[sp++] = first;
      if (next < 4096) {
        prefix[next] = old; suffix[next] = first; next++;
        if ((next & mask) === 0 && next < 4096) { size++; mask = (1 << size) - 1; }
      }
      old = inCode;
      while (sp > 0 && op < n) out[op++] = stack[--sp];
    }
    return out;
  }
  // GIF file -> { w, h, frames: [{ data: ImageData, delay: ms }] }, with transparency and disposal applied
  function decodeGif(buf) {
    var b = new Uint8Array(buf), p = 6;
    function u16() { var v = b[p] | (b[p + 1] << 8); p += 2; return v; }
    if (String.fromCharCode(b[0], b[1], b[2]) !== 'GIF') throw new Error('not a GIF');
    var W = u16(), H = u16(), f = b[p]; p += 3;
    var gct = null;
    if (f & 0x80) { var gn = 3 << ((f & 7) + 1); gct = b.subarray(p, p + gn); p += gn; }
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var cx = cv.getContext('2d');
    var frames = [], disp = 0, delay = 0, trans = -1;
    while (p < b.length) {
      var t = b[p++];
      if (t === 0x3b) break;                                    // trailer
      if (t === 0x21) {                                         // extension
        if (b[p++] === 0xf9) {                                  // graphic control
          p++; var pf = b[p++]; disp = (pf >> 2) & 7; delay = u16() * 10; trans = (pf & 1) ? b[p] : -1; p += 2;
        } else { while (b[p]) p += b[p] + 1; p++; }
        continue;
      }
      if (t !== 0x2c) throw new Error('bad GIF block');
      var x = u16(), y = u16(), w = u16(), h = u16(), lf = b[p++], ct = gct;
      if (lf & 0x80) { var ln = 3 << ((lf & 7) + 1); ct = b.subarray(p, p + ln); p += ln; }
      var minCode = b[p++], len = 0, q = p;
      while (b[q]) { len += b[q]; q += b[q] + 1; }
      var data = new Uint8Array(len), o = 0;
      while (b[p]) { var s = b[p++]; data.set(b.subarray(p, p + s), o); o += s; p += s; }
      p++;
      var idx = gifLzw(minCode, data, w * h);
      var rows = [];
      if (lf & 0x40) [[0, 8], [4, 8], [2, 4], [1, 2]].forEach(function (pass) { for (var r = pass[0]; r < h; r += pass[1]) rows.push(r); });
      var saved = disp === 3 ? cx.getImageData(0, 0, W, H) : null;
      var img = cx.getImageData(x, y, w, h), px = img.data;
      for (var i = 0; i < h; i++) {
        var dr = rows.length ? rows[i] : i;
        for (var c = 0; c < w; c++) {
          var k = idx[i * w + c];
          if (k === trans) continue;
          var j = (dr * w + c) * 4;
          px[j] = ct[k * 3]; px[j + 1] = ct[k * 3 + 1]; px[j + 2] = ct[k * 3 + 2]; px[j + 3] = 255;
        }
      }
      cx.putImageData(img, x, y);
      frames.push({ data: cx.getImageData(0, 0, W, H), delay: delay > 10 ? delay : 100 });   // browsers treat tiny delays as 100 ms
      if (disp === 2) cx.clearRect(x, y, w, h); else if (saved) cx.putImageData(saved, 0, 0);
      disp = 0; delay = 0; trans = -1;
    }
    if (!frames.length) throw new Error('no frames');
    return { w: W, h: H, frames: frames };
  }

  function bi(de, en) { return '<span class="de">' + de + '</span><span class="en">' + en + '</span>'; }
  all('figure.shot.gif').forEach(function (fig) {
    var img = fig.querySelector('img'), src = img.getAttribute('src');
    var steps = fig.getAttribute('data-steps');
    var stage = document.createElement('div'), poster = document.createElement('canvas');
    stage.className = 'gif-stage is-paused';
    poster.className = 'gif-poster'; poster.setAttribute('aria-hidden', 'true');
    img.parentNode.insertBefore(stage, img);
    stage.appendChild(poster); stage.appendChild(img);
    stage.insertAdjacentHTML('beforeend',
      '<span class="gif-badge">GIF' + (steps ? ' · ' + bi(steps + ' Schritte', steps + ' steps') : '') + '</span>' +
      '<button type="button" class="gif-play">' +
        '<span class="gif-play-icon" aria-hidden="true">▶</span>' +
        bi('Animation abspielen', 'Play animation') + '</button>' +
      '<span class="gif-ctrl">' +
        '<button type="button" class="gif-start">▶ ' + bi('Abspielen', 'Play') + '</button>' +
        '<button type="button" class="gif-pause">❚❚ ' + bi('Pause', 'Pause') + '</button>' +
        '<button type="button" class="gif-resume">▶ ' + bi('Weiter', 'Resume') + '</button>' +
        '<button type="button" class="gif-replay">↻ ' + bi('Von vorn', 'Replay') + '</button>' +
        '<button type="button" class="gif-stop">■ ' + bi('Stopp', 'Stop') + '</button>' +
      '</span>');
    function btn(c) { return stage.querySelector('.gif-' + c); }
    var pc = poster.getContext('2d'), anim = null, frame = 0, timer = null;

    // state: 'stopped' (first frame + big play button), 'playing' or 'held' (paused on the current frame)
    function setState(s) {
      stage.classList.toggle('is-paused', s === 'stopped');
      stage.classList.toggle('is-held', s === 'held');
    }
    function show(k) { frame = k; pc.putImageData(anim.frames[k].data, 0, 0); }
    function tick() {
      timer = setTimeout(function () { show((frame + 1) % anim.frames.length); tick(); }, anim.frames[frame].delay);
    }
    function halt() { clearTimeout(timer); timer = null; }

    // fallback: first frame of the plain GIF as poster; a new URL restarts the GIF from frame 1
    function drawPoster() {
      if (anim) return;
      try {
        poster.width = img.naturalWidth; poster.height = img.naturalHeight;
        pc.drawImage(img, 0, 0);
      } catch (e) { setState('playing'); }   // no poster possible: just show the GIF
    }
    if (img.complete && img.naturalWidth) drawPoster(); else img.addEventListener('load', drawPoster, { once: true });

    fetch(src).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(function (buf) {
        var a = decodeGif(buf);
        anim = a; poster.width = a.w; poster.height = a.h;
        stage.classList.add('is-frames');
        if (stage.classList.contains('is-paused')) show(0);
        else { img.src = src; show(0); tick(); }   // already playing as plain GIF: continue on the canvas
      })
      .catch(function () { /* keep the plain-GIF fallback */ });

    function play() {
      if (anim) { halt(); show(0); tick(); } else img.src = src + '?play=' + Date.now();
      setState('playing'); btn('stop').focus();
    }
    function pause() { halt(); setState('held'); btn('resume').focus(); }
    function resume() { tick(); setState('playing'); btn('pause').focus(); }
    function stop() {
      if (anim) { halt(); show(0); } else img.src = src;
      setState('stopped'); btn('play').focus();
    }
    btn('play').addEventListener('click', play);
    btn('start').addEventListener('click', play);
    btn('pause').addEventListener('click', pause);
    btn('resume').addEventListener('click', resume);
    btn('replay').addEventListener('click', play);
    btn('stop').addEventListener('click', stop);
    // first frame: click starts; while playing on the canvas: click enlarges (the lightbox shows the GIF)
    poster.addEventListener('click', function () { if (stage.classList.contains('is-paused')) play(); else openLb(img); });
  });

  /* ---------- search ---------- */
  var search = $('search'), sIn = $('searchinput'), sRes = $('searchresults');
  var BLOCKS = 'h1,h2,h3,p,li,td,th,pre,figcaption,summary';
  var index = null, indexLang = null, hits = [], sel = 0, lastFocus = null;

  // lower-case and strip accents while keeping every character's position, so matches can be highlighted
  function norm(s) {
    var o = '';
    for (var i = 0; i < s.length; i++) {
      var c = s[i].normalize('NFD')[0], lc = c.toLowerCase();
      o += lc.length === 1 ? lc : c;
    }
    return o;
  }
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function cleanText(el) {
    var other = root.lang === 'de' ? '.en' : '.de';
    var c = el.cloneNode(true);
    all(other + ', .anchor, .zoomhint, .kicker, .copy', c).forEach(function (x) { x.remove(); });
    return c.textContent.replace(/\s+/g, ' ').trim();
  }
  function buildIndex() {
    var other = root.lang === 'de' ? '.en' : '.de', idx = [];
    sections.forEach(function (sec) {
      var h1 = sec.querySelector('h1'), title = h1 ? cleanText(h1) : '';
      all(BLOCKS, sec).forEach(function (el) {
        if (el.closest(other) || el.closest('.pager')) return;
        var t = cleanText(el);
        if (!t) return;
        var tag = el.tagName, rank = tag === 'H1' ? 0 : (tag === 'H2' || tag === 'H3' || tag === 'SUMMARY') ? 1 : 2;
        idx.push({ el: el, sec: sec, title: title, text: t, n: norm(t), rank: rank });
      });
    });
    return idx;
  }
  function snippet(h, terms) {
    var t = h.text, n = h.n, i = Math.max(0, n.indexOf(terms[0]));
    var start = Math.max(0, i - 50), end = Math.min(t.length, i + terms[0].length + 110);
    if (start > 0) { var sp = t.indexOf(' ', start); if (sp > -1 && sp < i) start = sp + 1; }
    var part = t.slice(start, end), np = n.slice(start, end), marks = [];
    terms.forEach(function (q) {
      var p = 0, k;
      while ((k = np.indexOf(q, p)) > -1) { marks.push([k, k + q.length]); p = k + q.length; }
    });
    marks.sort(function (a, b) { return a[0] - b[0]; });
    var out = '', pos = 0;
    marks.forEach(function (m) {
      if (m[0] < pos) return;
      out += esc(part.slice(pos, m[0])) + '<mark>' + esc(part.slice(m[0], m[1])) + '</mark>';
      pos = m[1];
    });
    out += esc(part.slice(pos));
    return (start > 0 ? '… ' : '') + out + (end < t.length ? ' …' : '');
  }
  function runSearch() {
    var L = LABELS[root.lang], raw = sIn.value.trim(), q = norm(raw);
    hits = []; sel = 0;
    if (q.length < 2) { sRes.innerHTML = '<li class="search-empty">' + L.hint + '</li>'; return; }
    if (!index || indexLang !== root.lang) { index = buildIndex(); indexLang = root.lang; }
    var terms = q.split(/\s+/).filter(Boolean);
    hits = index.filter(function (h) { return terms.every(function (t) { return h.n.indexOf(t) > -1; }); })
      .sort(function (a, b) { return a.rank - b.rank; }).slice(0, 40);
    if (!hits.length) { sRes.innerHTML = '<li class="search-empty">' + L.none + ' „' + esc(raw) + '“</li>'; return; }
    sRes.innerHTML = hits.map(function (h, i) {
      return '<li role="option"><a href="#' + h.sec.id + '" data-i="' + i + '"' + (i === 0 ? ' class="sel"' : '') + '>' +
        '<span class="where">' + esc(h.title) + '</span><span class="snip">' + snippet(h, terms) + '</span></a></li>';
    }).join('');
  }
  function moveSel(d) {
    if (!hits.length) return;
    sel = (sel + d + hits.length) % hits.length;
    var as = all('a', sRes);
    as.forEach(function (a, i) { a.classList.toggle('sel', i === sel); });
    as[sel].scrollIntoView({ block: 'nearest' });
  }
  function openSearch() {
    lastFocus = document.activeElement;
    search.classList.add('open'); document.body.style.overflow = 'hidden';
    sIn.focus(); sIn.select(); runSearch();
  }
  function closeSearch() {
    search.classList.remove('open'); document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function goTo(h) {
    closeSearch();
    var d = h.el.closest('details'); if (d) d.open = true;
    if (isPaged() && !h.sec.classList.contains('active')) { history.pushState(null, '', '#' + h.sec.id); setActive(h.sec); }
    h.el.scrollIntoView({ block: 'center', behavior: 'instant' });
    h.el.classList.remove('hit-flash'); void h.el.offsetWidth; h.el.classList.add('hit-flash');
    setTimeout(function () { h.el.classList.remove('hit-flash'); }, 1800);
    onScroll();
  }
  $('searchbtn').addEventListener('click', openSearch);
  sIn.addEventListener('input', runSearch);
  sIn.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); moveSel(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); moveSel(-1); }
    else if (e.key === 'Enter') { e.preventDefault(); if (hits[sel]) goTo(hits[sel]); }
    else if (e.key === 'Tab') { e.preventDefault(); }
  });
  sRes.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-i]');
    if (!a) return;
    e.preventDefault(); goTo(hits[+a.dataset.i]);
  });
  search.addEventListener('click', function (e) { if (e.target === search) closeSearch(); });

  /* ---------- keyboard shortcuts ---------- */
  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName) || '';
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (e.target && e.target.isContentEditable);
    var open = search.classList.contains('open');
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); if (open) closeSearch(); else openSearch(); return; }
    if (e.key === '/' && !typing && !open) { e.preventDefault(); openSearch(); return; }
    if (e.key !== 'Escape') return;
    if (open) closeSearch();
    else if (lb.classList.contains('open')) closeLb();
    else if (sb.classList.contains('open')) setNav(false);
  });

  /* ---------- reading progress + back to top ---------- */
  function onScroll() {
    var d = document.documentElement, max = d.scrollHeight - d.clientHeight;
    bar.style.width = (max > 0 ? Math.min(100, d.scrollTop / max * 100) : 0) + '%';
    totop.classList.toggle('show', d.scrollTop > 600);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  totop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    $('main').focus({ preventScroll: true });
  });

  /* ---------- full-page view: highlight the chapter being read ---------- */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      if (isPaged()) return;
      entries.forEach(function (en) { if (en.isIntersecting) setActive(en.target); });
    }, { rootMargin: '-70px 0px -65% 0px' });
    sections.forEach(function (s) { io.observe(s); });
  }

  /* ---------- start ---------- */
  all('.lang button').forEach(function (b) { b.addEventListener('click', function () { setLang(b.dataset.lang); }); });
  setLang(load('dv-tutorial-lang') === 'en' ? 'en' : 'de');
  route();
  onScroll();

  /* hero video: respect "reduce motion" - stop autoplay and offer controls instead */
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) {
    all('.hero-video video').forEach(function (v) { v.removeAttribute('autoplay'); v.pause(); v.controls = true; });
  }
})();
