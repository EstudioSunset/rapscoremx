/* Meta Pixel de RapScore MX (dataset «RapScore MX web», 1076410848820344). Un solo archivo para todo el sitio: lo cargan el bloque de medición de
   batalla/fuente/build-sitio.js (Entrena, Batalla, Rima, MC Calavera), noticias/fuente/comun.js (noticias, fichas, estados, historia) y ranking/index.html.
   Manda SOLO PageView, uno por página abierta. Lo demás (eventos de Entrena, API de conversiones) necesita el sí de Adn y cambiar privacidad.html.
   Al cambiarlo, sube su ?v= en esos tres lugares. Si algún día hay Google Tag Manager, se quita de aquí. */
(function (f, b) {
  'use strict';
  var ID = '1076410848820344', ls = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var m = location.search.match(/[?&]rs_internal=([01])/), h = location.hostname;
  // Mismas exclusiones que GA4 y Clarity: visitas del equipo, pruebas locales y robots.
  if (f.RS_INTERNAL || (m ? m[1] === '1' : ls('rs_internal') === '1') || !/(^|\.)rapscoremx\.com$/.test(h)) return;
  if (navigator.webdriver || /HeadlessChrome|Lighthouse|PageSpeed|bot\b|crawler|spider|Prerender/i.test(navigator.userAgent || '')) return;
  // Quien dijo que no (botón en privacidad.html) o lo tiene puesto en su navegador (Global Privacy Control).
  if (ls('rs_sin_meta') === '1' || navigator.globalPrivacyControl) return;
  // El pixel manda la dirección completa y la de la página anterior: estos links llevan calificaciones o datos de la cuenta.
  if (/[?&](voto|verificado|oobCode|apiKey|email)=/i.test(location.search + ' ' + b.referrer)) return;
  if (f.fbq) return;
  var n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
  if (!f._fbq) f._fbq = n;
  n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
  n.disablePushState = true;   // Entrena cambia de pantalla sin cambiar de página: sin esto contaría un PageView por pantalla
  var t = b.createElement('script'), s = b.getElementsByTagName('script')[0];
  t.async = true; t.src = 'https://connect.facebook.net/en_US/fbevents.js'; s.parentNode.insertBefore(t, s);
  f.fbq('set', 'autoConfig', false, ID);   // sin eventos automáticos: no manda textos de botones ni datos de formularios
  f.fbq('init', ID);
  f.fbq('track', 'PageView');
})(window, document);
