(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var isMobile = window.matchMedia('(max-width: 767px)').matches;

  /* Abertura: vídeo certo para cada tela */
  var hero = document.querySelector('.hero__video');
  if (hero) {
    if (isMobile) hero.poster = hero.dataset.posterMobile;
    hero.src = isMobile ? hero.dataset.mobile : hero.dataset.desktop;
    if (reduce) { hero.removeAttribute('autoplay'); hero.pause(); }
    else { var p = hero.play(); if (p && p.catch) p.catch(function () {}); }
  }

  /* Timecode correndo a 24 quadros */
  var tc = document.querySelector('[data-timecode]');
  if (tc && !reduce) {
    var start = performance.now();
    var pad = function (n) { return n < 10 ? '0' + n : '' + n; };
    (function tick(now) {
      var f = Math.floor((now - start) / (1000 / 24));
      var ff = f % 24, s = Math.floor(f / 24);
      tc.textContent = pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60) + ':' + pad(ff);
      requestAnimationFrame(tick);
    })(start);
  }

  /* Header sólido depois da abertura */
  var header = document.querySelector('.header');
  var onScroll = function () { header.classList.toggle('is-solid', window.scrollY > 40); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* Prévia sem som ao passar o mouse */
  function loadSrc(v) { if (!v.src && v.dataset.src) v.src = v.dataset.src; }
  if (finePointer) {
    document.querySelectorAll('[data-open]').forEach(function (el) {
      var v = el.querySelector('video'); if (!v) return;
      el.addEventListener('mouseenter', function () { loadSrc(v); v.muted = true; var p = v.play(); if (p && p.catch) p.catch(function () {}); });
      el.addEventListener('mouseleave', function () { v.pause(); v.removeAttribute('src'); v.load(); }); // volta para o pôster
    });
  }

  /* Player em tela cheia, com som */
  var lb = document.querySelector('[data-lightbox]');
  var lbv = lb.querySelector('video');
  var lastFocus = null;
  function openLb(src) {
    lastFocus = document.activeElement;
    lbv.src = src; lb.hidden = false; document.body.style.overflow = 'hidden';
    lb.querySelector('[data-close]').focus();
    var p = lbv.play(); if (p && p.catch) p.catch(function () {});
  }
  function closeLb() {
    lbv.pause(); lbv.removeAttribute('src'); lbv.load();
    lb.hidden = true; document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  document.querySelectorAll('[data-open]').forEach(function (el) {
    el.addEventListener('click', function () {
      var v = el.querySelector('video'); if (v) { v.pause(); v.removeAttribute('src'); v.load(); }
      openLb(el.dataset.open);
    });
  });
  lb.querySelector('[data-close]').addEventListener('click', closeLb);
  lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !lb.hidden) closeLb(); });

  /* Filtro do arquivo */
  var tiles = Array.prototype.slice.call(document.querySelectorAll('.tile'));

  /* Grade justificada: cada linha com a mesma altura, preenchendo a largura */
  var grid = document.querySelector('[data-grid]');
  function layoutGrid() {
    if (!grid) return;
    var W = grid.clientWidth, gap = parseFloat(getComputedStyle(grid).columnGap) || 12;
    var target = W < 520 ? 200 : W < 1000 ? 260 : 320;
    var items = tiles.filter(function (t) { return !t.hidden; });
    var R = function (t) { return parseFloat(t.style.getPropertyValue('--r')); };
    var rows = [], row = [], sum = 0;
    items.forEach(function (t) {
      row.push(t); sum += R(t);
      if (sum * target + gap * (row.length - 1) >= W) { rows.push(row); row = []; sum = 0; }
    });
    if (row.length) {
      // linha final curta demais: junta com a anterior para não sobrar vídeo sozinho
      if (rows.length && sum * target < W * 0.6) rows[rows.length - 1] = rows[rows.length - 1].concat(row);
      else rows.push(row);
    }
    var maxH = W < 520 ? 420 : 560;
    rows.forEach(function (r, i) {
      var s = r.reduce(function (a, t) { return a + R(t); }, 0);
      var h = (W - gap * (r.length - 1)) / s;
      if (h > maxH) h = maxH; // poucos vídeos: crescem até preencher, sem estourar a tela
      r.forEach(function (t) { t.style.flex = '0 0 auto'; t.style.width = Math.floor(R(t) * h) + 'px'; });
    });
    var cnt = document.querySelector('[data-count]');
    if (cnt) cnt.textContent = (items.length < 10 ? '0' : '') + items.length + (items.length === 1 ? ' trabalho' : ' trabalhos');
  }
  layoutGrid();
  var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(layoutGrid, 120); });
  document.querySelectorAll('[data-filter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = btn.dataset.filter;
      document.querySelectorAll('[data-filter]').forEach(function (b) {
        var on = b === btn; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on);
      });
      var shown = [];
      tiles.forEach(function (t) {
        var show = f === 'todos' || t.dataset.cat === f;
        t.hidden = !show; if (show) shown.push(t);
      });
      layoutGrid();
      if (window.gsap && !reduce) gsap.fromTo(shown, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .4, ease: 'power2.out', stagger: .04, overwrite: true });
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    });
  });

  /* Sobre: palavras acendem conforme a rolagem */
  var words = document.querySelector('[data-words]');
  if (words) {
    words.innerHTML = words.textContent.trim().split(/\s+/).map(function (w) { return '<span class="w">' + w + '</span>'; }).join(' ');
  }

  /* ===== Motion (GSAP) ===== */
  if (!window.gsap || reduce) {
    document.querySelectorAll('.about__statement .w').forEach(function (w) { w.style.opacity = 1; });
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  var ease = 'power3.out';

  // Abertura: uma ação por vez — título linha a linha, depois o rodapé
  var tl = gsap.timeline({ defaults: { ease: ease } });
  tl.from('.hero .slate', { opacity: 0, duration: .5 })
    .from('.hero__title .mask > span', { yPercent: 105, duration: .6, stagger: .12 }, '-=.2')
    .from('[data-hero-foot]', { opacity: 0, y: 16, duration: .5 }, '-=.1')
    .from('.header__inner', { opacity: 0, duration: .5 }, '<');

  // Títulos de seção revelados por máscara
  document.querySelectorAll('.section-title, .contact__title').forEach(function (t) {
    gsap.from(t.querySelectorAll('.mask > span'), {
      yPercent: 105, duration: .6, stagger: .1, ease: ease,
      scrollTrigger: { trigger: t, start: 'top 85%' }
    });
  });

  // Fade + subida curta
  document.querySelectorAll('[data-reveal]').forEach(function (el) {
    gsap.from(el, { opacity: 0, y: 16, duration: .5, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
  });

  // Estudos de caso: texto entra, depois a mídia
  document.querySelectorAll('.case').forEach(function (c) {
    var t = gsap.timeline({ scrollTrigger: { trigger: c, start: 'top 75%' }, defaults: { ease: ease } });
    t.from(c.querySelector('.case__title'), { opacity: 0, y: 20, duration: .5 })
     .from(c.querySelectorAll('.case__line, .case__meta'), { opacity: 0, y: 12, duration: .4, stagger: .06 }, '-=.25')
     .from(c.querySelectorAll('.phone, .screen'), { opacity: 0, y: 24, duration: .6, stagger: .12 }, '-=.35');
  });

  // Grade do arquivo
  gsap.from('.tile', { opacity: 0, y: 16, duration: .45, ease: 'power2.out', stagger: .04, scrollTrigger: { trigger: '.grid', start: 'top 85%' } });

  // Sobre: foto com zoom lento + palavras acendendo
  var img = document.querySelector('[data-about-img]');
  if (img) gsap.fromTo(img, { scale: 1 }, { scale: 1.06, ease: 'none', scrollTrigger: { trigger: '.about', start: 'top bottom', end: 'bottom top', scrub: true } });
  var ws = document.querySelectorAll('.about__statement .w');
  if (ws.length) gsap.to(ws, { opacity: 1, stagger: .5, ease: 'none', scrollTrigger: { trigger: '.about__statement', start: 'top 78%', end: 'bottom 45%', scrub: true } });
})();
