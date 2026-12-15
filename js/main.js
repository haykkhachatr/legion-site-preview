/* LEGION — site behaviour (vanilla JS, no dependencies)
 * Loader · header · menu · language switch · reveals · cursor · tilt · marquee · filters · planner · quote form
 * All user-visible strings come from window.LEGION_I18N (built per language by tools/build-site.py).
 */
(() => {
  'use strict';

  /* ── configuration ─────────────────────────────────────────────────────────
   * formEndpoint: URL that accepts a multipart/form-data POST (Formspree, Getform,
   * your own API …). Leave empty to use the built-in "open an email draft" fallback.
   */
  const CONFIG = {
    formEndpoint: '',    // Vercel Function (api/quote.js). Page falls back to the email app while it is unconfigured.
    endpointTotalMB: 4,             // Vercel request-body limit ≈ 4.5 MB, so API-mode attachments are capped in total
    email: 'legionaa.info@mail.ru',
    phone: '+374 55-74-72-79',
    maxFiles: 5,
    maxFileMB: 20,
    allowedExt: ['dwg', 'dxf', 'pdf', 'png', 'jpg', 'jpeg', 'doc', 'docx', 'xls', 'xlsx', 'zip', 'rar', 'step', 'stp'],
  };

  const root = document.documentElement;
  const LANG = root.lang || 'en';
  const DICT = window.LEGION_I18N || {};
  const T = (key, vars) => String(DICT[key] ?? key).replace(/\{(\w+)\}/g, (m, n) => (vars && n in vars ? vars[n] : m));
  const LOCALE = { en: 'en-US', ru: 'ru-RU', hy: 'hy-AM' }[LANG] || 'en-US';
  const plural = new Intl.PluralRules(LANG);

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ── language preference + first-visit detection ───────────────────────── */
  const PREF = 'lg-lang';
  try {
    if (LANG === 'en' && !localStorage.getItem(PREF) && !location.hash && !/[?&]nolang\b/.test(location.search)) {
      const nav = ((navigator.languages && navigator.languages[0]) || navigator.language || '').toLowerCase();
      const to = nav.startsWith('hy') ? 'hy' : nav.startsWith('ru') ? 'ru' : null;
      if (to) { localStorage.setItem(PREF, to); location.replace(`${to}/index.html`); return; }
    }
  } catch (_) { /* storage blocked: stay on the current page */ }

  /* ── intro loader (first visit per session) / hero release ─────────────── */
  const release = () => {
    root.classList.add('loaded');
    $$('.hero .reveal').forEach((el) => setTimeout(() => el.classList.add('in'), 120));
  };
  const loader = $('.loader');
  if (root.classList.contains('intro') && loader) {
    const bar = $('.loader-bar i'), pct = $('.loader-pct b');
    const t0 = performance.now(), MIN = 1500;
    let loaded = document.readyState === 'complete', fonts = !(document.fonts && document.fonts.ready);
    addEventListener('load', () => { loaded = true; });
    if (!fonts) document.fonts.ready.then(() => { fonts = true; });
    const finish = () => {
      loader.classList.add('out');
      root.classList.remove('intro');
      try { sessionStorage.setItem('lg-intro', '1'); } catch (_) { /* ignore */ }
      release();
      setTimeout(() => loader.remove(), 1100);
    };
    const step = (now) => {
      const el = now - t0;
      let p = Math.min(1, el / MIN);
      if (!(loaded && fonts) && el < 5000) p = Math.min(p, 0.92);
      bar.style.transform = `scaleX(${p})`;
      pct.textContent = Math.round(p * 100);
      if (p >= 1) setTimeout(finish, 180); else requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  } else {
    if (loader) loader.remove();
    if (document.fonts && document.fonts.ready) Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 900))]).then(() => requestAnimationFrame(release));
    else release();
  }

  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ── header: glass on scroll, hide on scroll-down, progress bar ── */
  const hdr = $('.hdr');
  const ghosts = $$('.section[data-n]');
  const bar = $('.progress i');
  let lastY = window.scrollY, ticking = false, scrollV = 0, run = 0, userT = -1e9;   // -1e9: no user input yet
  // only scrolling that follows real user input may hide the header (not hash jumps or layout-shift nudges)
  ['wheel', 'touchstart', 'touchmove', 'keydown', 'pointerdown'].forEach((ev) => addEventListener(ev, () => { userT = performance.now(); }, { passive: true }));
  const onScroll = () => {
    const y = window.scrollY, dy = y - lastY;
    hdr.classList.toggle('is-scrolled', y > 10);
    // hide only after a deliberate downward run (not on layout-shift nudges or right after a page/hash jump)
    run = Math.sign(dy) === Math.sign(run) ? run + dy : dy;
    if (y < 240 || run < -8 || root.classList.contains('menu-open')) hdr.classList.remove('is-hidden');
    else if (run > 60 && performance.now() - userT < 1500) hdr.classList.add('is-hidden');
    scrollV = dy;
    lastY = y;
    const max = document.documentElement.scrollHeight - innerHeight;
    if (bar) bar.style.transform = `scaleX(${max > 0 ? clamp(y / max, 0, 1) : 0})`;
    if (!reduceMotion) ghosts.forEach((g) => {
      const r = g.getBoundingClientRect();
      if (r.bottom > -200 && r.top < innerHeight + 200) g.style.setProperty('--gy', ((r.top + r.height / 2 - innerHeight / 2) * -0.14).toFixed(1));
    });
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

  /* ── eased in-page scrolling (duration scales with distance; any user input cancels it) ── */
  let scrollAnim = 0;
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const cancelScroll = () => { if (scrollAnim) { cancelAnimationFrame(scrollAnim); scrollAnim = 0; } };
  ['wheel', 'touchstart', 'keydown'].forEach((ev) => addEventListener(ev, cancelScroll, { passive: true }));
  function smoothTo(y) {
    cancelScroll();
    const y0 = window.scrollY, dist = y - y0;
    if (reduceMotion || Math.abs(dist) < 3) { window.scrollTo(0, y); return; }
    const dur = clamp(450 + Math.abs(dist) * 0.28, 600, 1500), t0 = performance.now();
    userT = t0;                                            // a deliberate scroll: the header may tuck away
    const step = (now) => {
      const k = clamp((now - t0) / dur, 0, 1);
      window.scrollTo(0, y0 + dist * easeInOut(k));
      scrollAnim = k < 1 ? requestAnimationFrame(step) : 0;
    };
    scrollAnim = requestAnimationFrame(step);
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    const id = a.getAttribute('href');
    const el = id.length > 1 ? document.getElementById(id.slice(1)) : null;
    if (!el) return;
    e.preventDefault();
    const pad = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
    smoothTo(Math.max(0, el.getBoundingClientRect().top + window.scrollY - (el.id === 'top' ? 0 : pad)));
    history.replaceState(null, '', id);
  });

  /* ── mobile menu ── */
  const burger = $('.burger'), menu = $('#menu');
  const setMenu = (open) => {
    root.classList.toggle('menu-open', open);
    menu.classList.toggle('open', open);
    menu.setAttribute('aria-hidden', String(!open));
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', T(open ? 'menuClose' : 'menuOpen'));
    if (open) hdr.classList.remove('is-hidden');
    menu.toggleAttribute('inert', !open);
  };
  setMenu(false);
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); burger.focus(); } });
  addEventListener('resize', () => { if (menu.classList.contains('open') && getComputedStyle(burger).display === 'none') setMenu(false); });

  /* ── scroll spy (header nav + side dots) ── */
  const spyMap = { home: 'home', services: 'services', rental: 'rental', why: 'about', about: 'about', projects: 'projects', cta: 'contact', contact: 'contact' };
  const spyLinks = $$('[data-spy]');
  let currentSection = 'home';
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const key = spyMap[en.target.id];
      currentSection = en.target.id;
      spyLinks.forEach((a) => (a.dataset.spy === key ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main > section[id]').forEach((s) => spy.observe(s));

  /* ── language switcher: remember the choice, land on the same section ── */
  $$('.lang a').forEach((a) => a.addEventListener('click', () => {
    try { localStorage.setItem(PREF, a.dataset.lang); } catch (_) { /* ignore */ }
    const base = a.getAttribute('href').split('#')[0];
    a.setAttribute('href', currentSection && currentSection !== 'home' ? `${base}#${currentSection}` : base);
  }));

  /* ── word-by-word headline reveal ── */
  function splitWords(el) {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'), s = document.createElement('span');
            w.className = 'w'; s.textContent = part; s.style.setProperty('--i', i++);
            w.appendChild(s); frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
  }
  $$('.split').forEach(splitWords);

  /* ── reveal on scroll ── */
  $$('.svc-grid .reveal, .pkgs .pkg, .why-list .reveal').forEach((el, i) => { el.style.setProperty('--d', `${(i % 4) * 0.07}s`); });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target;
      el.classList.add('in');
      io.unobserve(el);
      if (el.classList.contains('reveal')) {
        // once shown, drop the reveal transform so hover/tilt transforms can take over
        setTimeout(() => { el.classList.remove('reveal', 'in'); el.style.removeProperty('--d'); }, 1300 + parseFloat(el.style.getPropertyValue('--d') || 0) * 1000);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal, .split').forEach((el) => { if (!el.closest('.hero')) io.observe(el); });

  /* ── image wipes ──
   * The target itself is fully clipped (clip-path) until revealed, and an IntersectionObserver ignores such targets,
   * so we observe the unclipped parent and wipe every [data-wipe] child inside it. */
  const wipeParents = new Map();
  $$('[data-wipe]').forEach((el) => {
    if (reduceMotion) { el.classList.add('wiped'); return; }
    const host = el.parentElement;
    if (!wipeParents.has(host)) wipeParents.set(host, []);
    wipeParents.get(host).push(el);
  });
  const wipeIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      wipeParents.get(en.target).forEach((el, i) => setTimeout(() => el.classList.add('wiped'), 120 + i * 220));
      wipeIO.unobserve(en.target);
    });
  }, { threshold: 0.15 });
  wipeParents.forEach((_, host) => wipeIO.observe(host));

  /* ── counters ── */
  const countIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      countIO.unobserve(en.target);
      const el = en.target, to = +el.dataset.count;
      if (reduceMotion) return;
      const t0 = performance.now(), dur = 1400;
      const step = (now) => {
        const p = clamp((now - t0) / dur, 0, 1);
        el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      el.textContent = '0';
      requestAnimationFrame(step);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach((el) => countIO.observe(el));

  /* ── custom cursor ring with contextual labels (fine pointers only) ── */
  const cursor = $('.cursor');
  if (finePointer && cursor && !reduceMotion) {
    const label = $('.cursor-label', cursor);
    let cx = 0, cy = 0, tx = 0, ty = 0;
    addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; cursor.classList.add('on'); }, { passive: true });
    document.addEventListener('pointerleave', () => cursor.classList.remove('on'));
    const loop = () => {
      cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2;
      cursor.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
      requestAnimationFrame(loop);
    };
    loop();
    document.addEventListener('pointerover', (e) => {
      const interactive = !!e.target.closest('a, button, label, select');
      const withLabel = !interactive && e.target.closest('[data-cursor]');
      cursor.classList.toggle('label', !!withLabel);
      if (withLabel) label.textContent = withLabel.dataset.cursor;
      cursor.classList.toggle('hover', interactive);
    });
  }

  /* ── 3D card tilt + spotlight + magnetic buttons + X-ray lens ── */
  if (finePointer) {
    $$('.svc-media, .extra-media').forEach((m) => m.addEventListener('pointermove', (e) => {
      const r = m.getBoundingClientRect();
      m.style.setProperty('--bx', `${e.clientX - r.left}px`);
      m.style.setProperty('--by', `${e.clientY - r.top}px`);
    }));
    $$('.svc-card, .pkg, .extra').forEach((card) => {
      const tilt = card.classList.contains('svc-card') && !reduceMotion;
      card.addEventListener('pointerenter', () => { if (tilt) card.classList.add('tilting'); });
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
        if (tilt) {
          card.style.setProperty('--ry', `${(x * 7).toFixed(2)}deg`);
          card.style.setProperty('--rx', `${(-y * 6).toFixed(2)}deg`);
          card.style.setProperty('--px', (x * 2).toFixed(2));
          card.style.setProperty('--py', (y * 2).toFixed(2));
        }
      });
      card.addEventListener('pointerleave', () => {
        card.classList.remove('tilting');
        ['--rx', '--ry', '--px', '--py'].forEach((v) => card.style.removeProperty(v));
      });
    });
    if (!reduceMotion) {
      $$('[data-magnetic]').forEach((btn) => {
        btn.addEventListener('pointermove', (e) => {
          const r = btn.getBoundingClientRect();
          const dx = (e.clientX - (r.left + r.width / 2)) / r.width, dy = (e.clientY - (r.top + r.height / 2)) / r.height;
          btn.style.transform = `translate(${(dx * 10).toFixed(1)}px, ${(dy * 8).toFixed(1)}px)`;
        });
        btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
      });
    }
  }

  /* ── footer wordmark: a yellow spotlight follows the pointer ── */
  const ftr = $('.ftr'), wm = $('.ftr-wordmark');
  if (ftr && wm && finePointer && !reduceMotion) {
    ftr.addEventListener('pointermove', (e) => {
      const r = wm.getBoundingClientRect();
      wm.style.setProperty('--mx', `${e.clientX - r.left}px`);
      wm.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  }

  /* ── marquee: runs continuously, speeds up (and follows direction) with scrolling ── */
  const mq = $('[data-marquee]');
  if (mq && !reduceMotion) {
    const track = $('.marquee-track', mq);
    track.style.animation = 'none';
    let x = 0, vis = false, last = performance.now(), v = 1;
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; }, { threshold: 0 }).observe(mq);
    const run = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (vis) {
        const half = track.scrollWidth / 2;
        const want = scrollV === 0 ? 1 : clamp(scrollV * 0.5, -9, 9) + Math.sign(scrollV || 1);
        v += (want - v) * Math.min(1, dt * 4);
        scrollV *= 0.9; if (Math.abs(scrollV) < 0.05) scrollV = 0;
        x -= v * 70 * dt;
        if (x <= -half) x += half;
        if (x > 0) x -= half;
        track.style.transform = `translate3d(${x.toFixed(1)}px,0,0) skewX(${clamp(-v * 1.1 + 1.1, -9, 9).toFixed(2)}deg)`;
      }
      requestAnimationFrame(run);
    };
    requestAnimationFrame(run);
  }

  /* ── service filter: dim what doesn't match (keeps the bento layout stable) ── */
  const chips = $$('.fchip');
  chips.forEach((b) => b.addEventListener('click', () => {
    const f = b.dataset.filter;
    chips.forEach((x) => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', String(on)); });
    $$('.svc-card').forEach((c) => c.classList.toggle('dim', f !== 'all' && c.dataset.cat !== f));
  }));

  /* ── process steps: highlight fallback when the 3D scene isn't running ── */
  const stepEls = $$('#steps li');
  if (stepEls.length) {
    const stepIO = new IntersectionObserver((entries) => {
      const ps = $('#process-stage');
      if (!ps || !ps.classList.contains('no-webgl')) return;
      entries.forEach((en) => { if (en.isIntersecting) stepEls.forEach((li) => li.classList.toggle('on', li === en.target)); });
    }, { rootMargin: '-40% 0px -40% 0px' });
    stepEls.forEach((li) => stepIO.observe(li));
  }

  /* ── mobile CTA visibility ── */
  const mCta = $('.mobile-cta');
  if (mCta) {
    const hideZones = new Set();
    const zio = new IntersectionObserver((entries) => {
      entries.forEach((en) => (en.isIntersecting ? hideZones.add(en.target) : hideZones.delete(en.target)));
      mCta.classList.toggle('hide', hideZones.size > 0);
    }, { threshold: 0.15 });
    ['#home', '#process', '#cta', '#contact'].forEach((s) => { const el = $(s); if (el) zio.observe(el); });
  }

  /* ── anchors to service cards: flash the target ── */
  const flash = (el) => { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1900); };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#svc-"]');
    if (!a || a.hasAttribute('data-pick')) return;
    const t = $(a.getAttribute('href'));
    if (t) {
      // make sure a filtered-out card is visible when it's the destination
      chips.forEach((x) => x.dataset.filter === 'all' && x.click());
      setTimeout(() => flash(t), 650);
    }
  });

  /* ───────────────────────── quote form ───────────────────────── */
  const form = $('#quote');
  const fName = $('#f-name'), fContact = $('#f-contact'), fService = $('#f-service'), fDesc = $('#f-desc');
  const fFiles = $('#f-files'), drop = $('#drop'), fileList = $('#files');
  const statusBox = $('#form-status'), submitBtn = $('#submit');
  const meterEls = $$('.meter i'), meterTxt = $('#meter-txt'), descCount = $('#desc-count');
  let files = [];
  let endpointReady = null, probing = null;                 // null = not probed yet
  const totalBytes = () => files.reduce((a, f) => a + f.size, 0);
  const dropHint = $('small', drop);
  function ensureProbe() {
    if (!CONFIG.formEndpoint) return Promise.resolve(false);
    if (!probing) {
      probing = fetch(CONFIG.formEndpoint, { headers: { Accept: 'application/json' } })
        .then((r) => (r.ok ? r.json() : { configured: false }))
        .then((d) => { endpointReady = !!d.configured; if (endpointReady && dropHint) dropHint.textContent = T('dropHintApi'); return endpointReady; })
        .catch(() => { endpointReady = false; return false; });
    }
    return probing;
  }
  form.addEventListener('focusin', ensureProbe, { once: true });

  const rules = {
    name: { el: fName, err: '#e-name', test: (v) => v.trim().length >= 2, msg: 'errName' },
    contact: {
      el: fContact, err: '#e-contact', msg: 'errContact',
      test: (v) => {
        v = v.trim();
        return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || (/^[+\d][\d\s().-]{6,}$/.test(v) && v.replace(/\D/g, '').length >= 7);
      },
    },
    service: { el: fService, err: '#e-service', test: (v) => !!v, msg: 'errService' },
    desc: { el: fDesc, err: '#e-desc', test: (v) => v.trim().length >= 10, msg: 'errDesc' },
  };
  const showErr = (key, bad) => {
    const r = rules[key], box = $(r.err), wrap = r.el.closest('.field');
    wrap.classList.toggle('invalid', bad);
    r.el.setAttribute('aria-invalid', String(bad));
    box.textContent = bad ? T(r.msg) : '';
  };
  const validOne = (key) => rules[key].test(rules[key].el.value);

  function updateMeter() {
    const ok = Object.keys(rules).filter(validOne).length;
    meterEls.forEach((el, i) => el.classList.toggle('on', i < ok));
    meterTxt.textContent = ok === 4 ? T('meterReady') : T('meterN', { n: ok });
  }
  Object.entries(rules).forEach(([key, r]) => {
    r.el.addEventListener('blur', () => { if (r.el.value !== '') showErr(key, !validOne(key)); });
    r.el.addEventListener('input', () => { if (r.el.closest('.field').classList.contains('invalid') && validOne(key)) showErr(key, false); updateMeter(); });
    r.el.addEventListener('change', () => { if (key === 'service') showErr(key, !validOne(key)); updateMeter(); });
  });
  fDesc.addEventListener('input', () => { descCount.textContent = `${fDesc.value.length} / ${fDesc.maxLength}`; });

  /* files */
  const fmtSize = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
  const extOf = (n) => (n.split('.').pop() || '').toLowerCase();
  const fileErr = $('#e-files');
  function syncInput() {
    try { const dt = new DataTransfer(); files.forEach((f) => dt.items.add(f)); fFiles.files = dt.files; } catch (_) { /* older browsers: we still send from `files` */ }
  }
  function renderFiles() {
    fileList.innerHTML = '';
    files.forEach((f, i) => {
      const li = document.createElement('li');
      li.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-file"/></svg><span class="nm"></span><span class="sz"></span><button type="button"><svg class="ic" aria-hidden="true"><use href="#i-x"/></svg></button>';
      $('.nm', li).textContent = f.name;
      $('.sz', li).textContent = fmtSize(f.size);
      $('button', li).setAttribute('aria-label', T('fileRemove'));
      $('button', li).addEventListener('click', () => { files.splice(i, 1); syncInput(); renderFiles(); fileErr.textContent = ''; drop.closest('.field').classList.remove('invalid'); });
      fileList.appendChild(li);
    });
  }
  function addFiles(list) {
    const problems = [];
    [...list].forEach((f) => {
      if (files.length >= CONFIG.maxFiles) { problems.push(T('fileMax', { n: CONFIG.maxFiles })); return; }
      if (!CONFIG.allowedExt.includes(extOf(f.name))) { problems.push(T('fileType', { name: f.name })); return; }
      if (f.size > CONFIG.maxFileMB * 1048576) { problems.push(T('fileSize', { name: f.name, n: CONFIG.maxFileMB })); return; }
      if (files.some((x) => x.name === f.name && x.size === f.size)) return;
      if (endpointReady && totalBytes() + f.size > CONFIG.endpointTotalMB * 1048576) { problems.push(T('fileTotal', { n: CONFIG.endpointTotalMB, email: CONFIG.email })); return; }
      files.push(f);
    });
    syncInput();
    renderFiles();
    fileErr.textContent = [...new Set(problems)].join(' ');
    drop.closest('.field').classList.toggle('invalid', problems.length > 0);
  }
  fFiles.addEventListener('change', () => addFiles(fFiles.files));
  ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'dragend'].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove('over')));
  drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); if (e.dataTransfer && e.dataTransfer.files.length) addFiles(e.dataTransfer.files); });

  /* pre-fill from service cards, packages and the rental planner */
  const NOTE_MARK = '— ';
  const serviceLabel = () => (fService.selectedOptions[0] ? fService.selectedOptions[0].textContent.trim() : '');
  function prefill({ service, note }) {
    if (service && [...fService.options].some((o) => o.value === service)) { fService.value = service; showErr('service', false); }
    if (note) {
      const existing = fDesc.value.split('\n').filter((l) => !l.startsWith(NOTE_MARK));
      fDesc.value = [NOTE_MARK + note, ...existing].join('\n').trim();
      fDesc.dispatchEvent(new Event('input'));
      showErr('desc', false);
    }
    updateMeter();
    form.classList.remove('flash'); void form.offsetWidth; form.classList.add('flash');
    setTimeout(() => form.classList.remove('flash'), 1700);
    const target = !fName.value ? fName : !fContact.value ? fContact : !fDesc.value.replace(/^— .*\n?/gm, '').trim() ? fDesc : fContact;
    setTimeout(() => target.focus({ preventScroll: true }), 750);
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-pick]');
    if (!a) return;
    prefill({ service: a.dataset.pick, note: a.dataset.note });
  });

  /* rental planner */
  const planner = $('#planner');
  if (planner) {
    const area = $('#pl-area'), term = $('#pl-term');
    const out = $('#planner-out'), areaO = $('#pl-area-o'), termO = $('#pl-term-o');
    const fmtArea = (v) => T('areaFmt', { n: Number(v).toLocaleString(LOCALE) });
    const fmtTerm = (v) => { const k = `term.${plural.select(+v)}`; return T(k in DICT ? k : 'term.other', { n: v }); };
    const fill = (inp) => inp.style.setProperty('--fill', `${((inp.value - inp.min) / (inp.max - inp.min)) * 100}%`);
    const refresh = () => {
      areaO.textContent = fmtArea(area.value);
      termO.textContent = fmtTerm(term.value);
      out.textContent = `${fmtArea(area.value)} · ${fmtTerm(term.value)}`;
      fill(area); fill(term);
    };
    const emit = () => document.dispatchEvent(new CustomEvent('legion:planner', {
      detail: { area: +area.value, term: +term.value, kinds: Object.fromEntries($$('input[type=checkbox]', planner).map((c) => [c.value, c.checked])) },
    }));
    area.addEventListener('input', () => { refresh(); emit(); });
    term.addEventListener('input', () => { refresh(); emit(); });
    $$('input[type=checkbox]', planner).forEach((c) => c.addEventListener('change', emit));
    refresh();
    planner.addEventListener('submit', (e) => {
      e.preventDefault();
      const kinds = $$('input[type=checkbox]:checked', planner).map((c) => c.nextElementSibling.textContent.trim());
      const note = T('plNote', { area: fmtArea(area.value), term: fmtTerm(term.value), kinds: kinds.length ? ` — ${kinds.join(', ')}` : '' });
      prefill({ service: 'formwork', note });
      $('#quote').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });
  }

  /* submit */
  const setStatus = (kind, html, moveFocus = true) => {
    statusBox.className = `form-status show ${kind}`;
    statusBox.innerHTML = html;
    if (!moveFocus) return;
    statusBox.focus({ preventScroll: true });
    statusBox.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
  };
  function burst(el) {
    if (reduceMotion) return;
    const cv = document.createElement('canvas');
    cv.className = 'burst';
    cv.width = innerWidth; cv.height = innerHeight;
    document.body.appendChild(cv);
    const g = cv.getContext('2d'), r = el.getBoundingClientRect();
    const ox = r.left + Math.min(r.width, 360) / 2, oy = r.top + 24;
    const ps = Array.from({ length: 90 }, () => {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, v = 180 + Math.random() * 380;
      return { x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.7 + Math.random() * 0.7, w: 2 + Math.random() * 3, c: Math.random() < 0.7 ? '#ffc700' : '#ffffff' };
    });
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min((now - last) / 1000, 0.04); last = now;
      g.clearRect(0, 0, cv.width, cv.height);
      let alive = 0;
      ps.forEach((q) => {
        q.life -= dt; if (q.life <= 0) return;
        alive++; q.vy += 700 * dt; q.x += q.vx * dt; q.y += q.vy * dt;
        g.globalAlpha = clamp(q.life * 1.6, 0, 1); g.fillStyle = q.c;
        g.fillRect(q.x, q.y, q.w, q.w * 2.2);
      });
      if (alive) requestAnimationFrame(loop); else cv.remove();
    };
    requestAnimationFrame(loop);
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const contactLinks = { phone: `<a href="tel:+37455747279">${CONFIG.phone}</a>`, email: `<a href="mailto:${CONFIG.email}">${CONFIG.email}</a>` };

  function buildMailto(d) {
    const lines = [
      `${T('mailName')}: ${d.name}`, `${T('mailContact')}: ${d.contact}`, `${T('mailService')}: ${d.serviceLabel}`, d.timeline ? `${T('mailTimeline')}: ${d.timeline}` : '',
      '', `${T('mailDesc')}:`, d.description.slice(0, 1400),
      files.length ? `\n${T('mailFiles')}: ${files.map((f) => f.name).join(', ')}` : '',
    ].filter((l, i, arr) => l !== '' || arr[i - 1] !== '');
    return `mailto:${CONFIG.email}?subject=${encodeURIComponent(T('mailSubject', { service: d.serviceLabel }))}&body=${encodeURIComponent(lines.join('\n'))}`;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const keys = Object.keys(rules);
    const bad = keys.filter((k) => !validOne(k));
    keys.forEach((k) => showErr(k, bad.includes(k)));
    if (bad.length) {
      setStatus('bad', `<strong>${esc(T('almostT'))}</strong><p>${esc(T('almostD'))}</p>`, false);
      rules[bad[0]].el.focus();
      return;
    }
    if (form.website && form.website.value) return;            // honeypot

    const checked = form.querySelector('input[name=timeline]:checked');
    const data = {
      name: fName.value.trim(), contact: fContact.value.trim(), service: fService.value, serviceLabel: serviceLabel(),
      timeline: checked ? checked.nextElementSibling.textContent.trim() : '', description: fDesc.value.trim(),
    };

    submitBtn.disabled = true;
    submitBtn.firstElementChild.textContent = T('sending');

    const mailtoFallback = () => {
      // No backend available: hand the request to the visitor's email app instead of pretending it was sent.
      const href = buildMailto(data);
      const attach = files.length ? T('lastAttach', { n: files.length }) : '';
      const body = esc(T('lastD', { attach, open: '\u0001o', phone: '\u0001p' })).replace('\u0001o', `<a href="${href}">${esc(T('lastOpen'))}</a>`).replace('\u0001p', contactLinks.phone);
      setStatus('', `<strong>${esc(T('lastT'))}</strong><p>${body}</p>`);
      window.location.href = href;
    };
    const failure = (key) => {
      const body = esc(T(key, { phone: '\u0001p', email: '\u0001e' })).replace('\u0001p', contactLinks.phone).replace('\u0001e', contactLinks.email);
      setStatus('bad', `<strong>${esc(T('failT'))}</strong><p>${body}</p>`);
    };

    if (await ensureProbe()) {
      if (totalBytes() > CONFIG.endpointTotalMB * 1048576) {
        failure('tooLarge');
      } else {
        try {
          const fd = new FormData();
          fd.append('lang', LANG);
          fd.append('name', data.name); fd.append('contact', data.contact);
          fd.append('service', data.service); fd.append('service_label', data.serviceLabel);
          fd.append('timeline', data.timeline); fd.append('description', data.description);
          fd.append('website', form.website ? form.website.value : '');
          fd.append('t', String(Math.round(performance.now())));      // ms since page load (bot trap)
          files.forEach((f) => fd.append('files', f, f.name));
          const res = await fetch(CONFIG.formEndpoint, { method: 'POST', body: fd, headers: { Accept: 'application/json' } });
          if (res.ok) {
            setStatus('ok', `<strong>${esc(T('sentT'))}</strong><p>${esc(T('sentD'))}</p>`);
            burst(statusBox);
            form.reset(); files = []; syncInput(); renderFiles(); descCount.textContent = `0 / ${fDesc.maxLength}`; updateMeter();
          } else {
            let code = '';
            try { code = (await res.json()).code; } catch (_) { /* not JSON */ }
            if (res.status === 503 && code === 'not_configured') { endpointReady = false; mailtoFallback(); }
            else if (res.status === 413) failure('tooLarge');
            else if (res.status === 422) setStatus('bad', `<strong>${esc(T('almostT'))}</strong><p>${esc(T('almostD'))}</p>`);
            else throw new Error(`HTTP ${res.status}`);
          }
        } catch (err) {
          failure('failD');
        }
      }
    } else {
      mailtoFallback();
    }
    submitBtn.disabled = false;
    submitBtn.firstElementChild.textContent = T('send');
  });

  updateMeter();
})();
