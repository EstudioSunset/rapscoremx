// barra.js — Barra de navegación inferior para celular (dic 2026)
//
// Por qué: en celular el menú vivía en la hamburguesa de arriba (zona difícil para el pulgar)
// y lo único fijo abajo era la barra "¿Nuevo aquí?". NN/g: la navegación escondida se descubre
// mucho menos. 6 destinos visibles en la zona del pulgar, solo en pantallas ≤ 600 px.
//
// Se usa en ranking/index.html (antes era la portada) y en las páginas generadas (fichas, estados, historia, noticias).
// En ranking/ no recarga: llama a goTo() / scrollToRanking() del sitio.
// Mide con data-track (cta_click): tab_entrena, tab_duelos, tab_ranking, tab_votar, tab_estados, tab_batalla.
(function () {
  'use strict';
  if (window.RS_TABBAR) return;
  window.RS_TABBAR = true;

  var ICONS = {
    entrena: '<path d="M4 13a8 8 0 0 1 16 0M4 13v5h3v-6H4M20 13v5h-3v-6h3"/>',
    duelos: '<path d="M5 19 L15 9 M15 9 l-1-4 4 1 M19 19 L9 9 M9 9 l1-4 -4 1 M4 20 l2-2 M20 20 l-2-2"/>',
    ranking: '<path d="M4 20V13h4v7M10 20V5h4v15M16 20V9h4v11"/>',
    votar: '<path d="M12 3 l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    estados: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    batalla: '<path d="M9 3h6v9a3 3 0 0 1-6 0zM6 11a6 6 0 0 0 12 0M12 17v4M8 21h8"/>'
  };
  var TABS = [
    { id: 'entrena', label: 'Entrena', href: '/' },
    { id: 'duelos', label: 'Duelos', href: '/ranking/#duelo' },
    { id: 'ranking', label: 'Ranking', href: '/ranking/#ranking' },
    { id: 'votar', label: 'Votar', href: '/ranking/#votar' },
    { id: 'estados', label: 'Estados', href: '/ranking/#estados' },
    { id: 'batalla', label: 'Batalla', href: '/batalla/' }
  ];

  var CSS = '' +
    '.rs-tabbar{display:none}' +
    '@media (max-width:600px){' +
      'body.rs-has-tabbar{padding-bottom:calc(62px + env(safe-area-inset-bottom,0px))}' +
      '.rs-tabbar{display:grid;grid-template-columns:repeat(6,1fr);position:fixed;left:0;right:0;bottom:0;z-index:260;' +
        'background:rgba(12,12,12,.97);border-top:1px solid #2a2a2a;padding:4px 2px calc(4px + env(safe-area-inset-bottom,0px));' +
        '-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);transition:transform .2s}' +
      '.rs-tabbar a{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:54px;' +
        'color:#8f8a82;text-decoration:none;font-family:"Space Mono",monospace;font-size:10px;letter-spacing:0;text-transform:uppercase;' +
        '-webkit-tap-highlight-color:transparent}' +
      '.rs-tabbar svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}' +
      '.rs-tabbar a.on{color:#ff3c00}' +
      '.rs-tabbar a.tab-votar{color:#ffcc00}' +
      '.rs-tabbar a.tab-votar.on{color:#ffcc00;background:rgba(255,204,0,.08)}' +
      '.rs-tabbar a:active{background:rgba(255,255,255,.05)}' +
      'body.rs-typing .rs-tabbar{transform:translateY(110%)}' +
      /* lo que antes iba pegado abajo sube por encima de la barra */
      'body.rs-has-tabbar .toast{bottom:calc(80px + env(safe-area-inset-bottom,0px))}' +
      'body.rs-has-tabbar .sug-box{bottom:calc(74px + env(safe-area-inset-bottom,0px))}' +
      'body.rs-has-tabbar .sug-tab{bottom:150px}' +
      'body.rs-has-tabbar .nudge-bar{display:none !important}' +
    '}';

  function onIndex() { return typeof window.goTo === 'function' && document.getElementById('section-rankings'); }

  function setActive(id) {
    var links = document.querySelectorAll('.rs-tabbar a');
    for (var i = 0; i < links.length; i++) {
      var on = links[i].getAttribute('data-tab') === id;
      links[i].classList.toggle('on', on);
      if (on) links[i].setAttribute('aria-current', 'page'); else links[i].removeAttribute('aria-current');
    }
  }

  function initialTab() {
    var p = location.pathname, h = location.hash;
    if (/\/batalla\//.test(p)) return 'batalla';
    if (/\/estados\//.test(p)) return 'estados';
    if (onIndex()) {
      if (h === '#votar') return 'votar';
      if (h === '#estados') return 'estados';
      if (h === '#ranking' || h === '#emergentes') return 'ranking';
      return 'duelos';
    }
    return '';
  }

  function go(tab, ev) {
    if (!onIndex()) return;                       // otras páginas: el link normal hace el trabajo
    if (ev) ev.preventDefault();
    setActive(tab);
    if (tab === 'votar') { window.goTo('votar'); return; }
    if (tab === 'estados') { window.goTo('estados'); return; }
    if (tab === 'batalla' || tab === 'entrena') { location.href = tab === 'entrena' ? '/' : '/batalla/'; return; }
    var homeVisible = document.getElementById('section-rankings').style.display !== 'none';
    if (!homeVisible) window.goTo('rankings');
    setTimeout(function () {
      if (tab === 'ranking' && typeof window.scrollToRanking === 'function') window.scrollToRanking();
      if (tab === 'duelos') {
        var d = document.getElementById('duelo');
        if (d) d.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, homeVisible ? 0 : 350);
  }

  function build() {
    if (document.querySelector('.rs-tabbar')) return;
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);
    var bar = document.createElement('div');
    bar.className = 'rs-tabbar';
    bar.setAttribute('role', 'navigation');
    bar.setAttribute('aria-label', 'Navegación principal');
    bar.innerHTML = TABS.map(function (t) {
      return '<a href="' + t.href + '" data-tab="' + t.id + '" data-track="tab_' + t.id + '" class="tab-' + t.id + '">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[t.id] + '</svg>' + t.label + '</a>';
    }).join('');
    document.body.appendChild(bar);
    document.body.classList.add('rs-has-tabbar');
    bar.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[data-tab]');
      if (a) go(a.getAttribute('data-tab'), e);
    });
    setActive(initialTab());

    // En la portada, la pestaña activa sigue lo que ves: duelo o ranking
    if (onIndex() && 'IntersectionObserver' in window) {
      var duel = document.getElementById('duelo'), rk = document.querySelector('.rk-block');
      var io = new IntersectionObserver(function (ents) {
        if (document.getElementById('section-rankings').style.display === 'none') return;
        ents.forEach(function (en) {
          if (!en.isIntersecting) return;
          setActive(en.target === duel ? 'duelos' : 'ranking');
        });
      }, { rootMargin: '-45% 0px -45% 0px' });
      if (duel) io.observe(duel);
      if (rk) io.observe(rk);
    }

    // Con el teclado abierto la barra estorba: se esconde mientras escribes
    document.addEventListener('focusin', function (e) {
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) document.body.classList.add('rs-typing');
    });
    document.addEventListener('focusout', function () { document.body.classList.remove('rs-typing'); });
  }

  window.rsTabbarSet = setActive;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
