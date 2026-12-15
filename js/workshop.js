/* LEGION — workshop pages: header on scroll, reveal on view, mobile menu, language preference.
   The one-page site's main.js is NOT used here (it assumes the home page structure). */
(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* header glass once the page is scrolled */
  var hdr = $('.hdr');
  var onScroll = function () { if (hdr) hdr.classList.toggle('is-scrolled', window.scrollY > 10); };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* reveal on view (content stays visible if IntersectionObserver is missing) */
  var items = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  /* mobile menu */
  var burger = $('.burger'), menu = $('#menu');
  if (burger && menu) {
    var setMenu = function (open) {
      menu.classList.toggle('open', open);
      menu.setAttribute('aria-hidden', open ? 'false' : 'true');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', burger.getAttribute(open ? 'data-close' : 'data-open'));
      root.classList.toggle('menu-open', open);
    };
    burger.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); burger.focus(); }
    });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    window.addEventListener('resize', function () { if (window.innerWidth > 1100) setMenu(false); });
  }

  /* remember the chosen language (the home page uses the same key for its first-visit redirect) */
  $$('.lang a[data-lang]').forEach(function (a) {
    a.addEventListener('click', function () { try { localStorage.setItem('lg-lang', a.getAttribute('data-lang')); } catch (e) { /* storage blocked */ } });
  });

  /* floating quote button: out of the way while the footer is on screen */
  /* … and while the "how it is made" story plays (its step text needs the bottom strip of a phone screen) */
  var fab = $('.mobile-cta');
  if (fab && 'IntersectionObserver' in window) {
    var zones = [], fio = new IntersectionObserver(function (en) {
      en.forEach(function (e) { var i = zones.indexOf(e.target); if (e.isIntersecting && i < 0) zones.push(e.target); else if (!e.isIntersecting && i >= 0) zones.splice(i, 1); });
      fab.classList.toggle('hide', zones.length > 0);
    }, { threshold: 0.05 });
    [$('.ftr'), $('.ws-story')].forEach(function (z) { if (z) fio.observe(z); });
  }

  var y = $('#year');
  if (y) y.textContent = new Date().getFullYear();
})();
