// Desde la raíz del repo:  node mc-calavera/fuente/build.js .
// Escribe mc-calavera/index.html (no editarlo a mano).
// Página «Desafía a MC Calavera · Muy pronto» (19 dic 2026, decisión de Adn en el tablero, Registro):
// solo aviso. Sin fecha, sin mecánica, sin registro y sin botón de desafío activo.
// Lleva noindex hasta que exista el desafío (una página de "muy pronto" no debe competir en Google).
const fs = require('fs'), path = require('path');
const repo = process.argv[2];
if (!repo) { console.error('Falta la ruta del repo'); process.exit(1); }

const medicion = fs.readFileSync(path.join(repo, 'batalla/fuente/build-sitio.js'), 'utf8')
  .split('<!-- ═══ MEDICIÓN')[1].split('<!-- Motor de beats')[0];
const MEDICION = ('<!-- ═══ MEDICIÓN' + medicion).replace(/\\\\/g, '\\')
  .replace("clarity('set', 'section', 'batalla')", "clarity('set', 'section', 'mc_calavera')")
  .replace("window._rsReady((name, params) => logEvent(analytics, name, params));",
    "window._rsReady((name, params) => logEvent(analytics, name, Object.assign({ section: 'mc_calavera' }, params)));");
if (!MEDICION.includes("'mc_calavera'")) { console.error('No se pudo adaptar el bloque de medición de batalla/'); process.exit(1); }

// Desde HUB02 (22 dic 2026) la portada es Entrena y no lleva la barra: la versión se lee del ranking.
const BARRA_V = (fs.readFileSync(path.join(repo, 'ranking', 'index.html'), 'utf8').match(/barra\.js\?v=(\w+)/) || [])[1];
if (!BARRA_V) { console.error('No encontré barra.js?v= en ranking/index.html'); process.exit(1); }

// Ilustración provisional (vector propio, sin derechos de terceros). Se cambia por el arte oficial
// de MC Calavera cuando Adn o ChatGPT Diseño lo pasen: guardar en mc-calavera/img/ y cambiar CALAVERA.
const CALAVERA = `<svg class="mcc-art" viewBox="0 0 240 260" role="img" aria-label="MC Calavera con gorra y micrófono">
  <path d="M52 92c0-44 30-70 68-70s68 26 68 70H52z" fill="#141414" stroke="#f0ede6" stroke-width="5" stroke-linejoin="round"/>
  <path d="M44 92h132c18 0 30 6 34 14H44z" fill="#ff3c00" stroke="#f0ede6" stroke-width="5" stroke-linejoin="round"/>
  <path d="M60 100c-6 18-6 46 6 66 6 10 10 14 10 24v18h88v-18c0-10 4-14 10-24 12-20 12-48 6-66z" fill="#f0ede6"/>
  <ellipse cx="92" cy="140" rx="18" ry="20" fill="#0a0a0a"/>
  <ellipse cx="148" cy="140" rx="18" ry="20" fill="#0a0a0a"/>
  <path d="M120 160l-9 18h18z" fill="#0a0a0a"/>
  <path d="M84 196h72M96 186v20M108 186v20M120 186v20M132 186v20M144 186v20" stroke="#0a0a0a" stroke-width="4" stroke-linecap="round"/>
  <circle cx="92" cy="140" r="5" fill="#ffcc00"/><circle cx="148" cy="140" r="5" fill="#ffcc00"/>
  <rect x="176" y="168" width="22" height="46" rx="8" transform="rotate(-24 187 191)" fill="#2a2a2a" stroke="#f0ede6" stroke-width="4"/>
  <circle cx="200" cy="160" r="15" fill="#3a3a3a" stroke="#f0ede6" stroke-width="4"/>
  <path d="M190 154h20M190 160h20M190 166h20" stroke="#0a0a0a" stroke-width="2"/>
</svg>`;

const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Desafía a MC Calavera · Muy pronto | RapScore MX</title>
<meta name="description" content="MC Calavera, el MC de la casa de RapScore MX, se está preparando. Mientras, practica tus barras en Rima la palabra.">
<meta name="robots" content="noindex, follow">
<meta name="theme-color" content="#0a0a0a">
<link rel="canonical" href="https://www.rapscoremx.com/mc-calavera/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="RapScore MX">
<meta property="og:locale" content="es_MX">
<meta property="og:title" content="Desafía a MC Calavera · Muy pronto">
<meta property="og:description" content="El MC de la casa se está preparando. Mientras, practica en Rima la palabra.">
<meta property="og:url" content="https://www.rapscoremx.com/mc-calavera/">
<meta property="og:image" content="https://www.rapscoremx.com/images/og-rapscore.jpg">
<link rel="icon" type="image/png" href="../images/rs-favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Barlow:wght@400;600;700&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet">
${MEDICION}
<style>
* { box-sizing: border-box; }
html, body { margin: 0; background: #0a0a0a; color: #f0ede6; }
body { font-family: 'Barlow', system-ui, sans-serif; min-height: 100vh; display: flex; flex-direction: column; }
a { color: inherit; }
.mcc-top { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; border-bottom: 1px solid #222; }
.mcc-top img { height: 34px; width: auto; display: block; }
.mcc-top nav a { font-family: 'Space Mono', monospace; font-size: 12px; letter-spacing: 1px; text-transform: uppercase; color: #9a9a9a; text-decoration: none; margin-left: 14px; }
main { flex: 1; width: 100%; max-width: 560px; margin: 0 auto; padding: 20px 18px 110px; text-align: center; }
.mcc-art { width: min(180px, 46vw); height: auto; display: block; margin: 6px auto 4px; }
.mcc-kicker { display: inline-block; font-family: 'Space Mono', monospace; font-size: 12px; font-weight: 700; letter-spacing: 3px; text-transform: uppercase;
  color: #0a0a0a; background: #ffcc00; padding: 6px 12px; margin-top: 6px; }
h1 { font-family: 'Bebas Neue', sans-serif; font-weight: 400; font-size: clamp(48px, 13vw, 76px); line-height: .92; letter-spacing: .5px; margin: 14px 0 10px; }
h1 em { font-style: normal; color: #ff3c00; }
.mcc-txt { font-size: 17px; line-height: 1.55; color: #cfc9bf; margin: 0 auto 22px; max-width: 30em; }
.mcc-mientras { font-family: 'Space Mono', monospace; font-size: 12px; letter-spacing: 2px; text-transform: uppercase; color: #9a9a9a; margin: 8px 0 10px; }
.mcc-btn { display: flex; flex-direction: column; justify-content: center; min-height: 64px; padding: 10px 18px; background: #ff3c00; color: #000;
  text-decoration: none; border: 2px solid #ff3c00; }
.mcc-btn b { font-family: 'Bebas Neue', sans-serif; font-weight: 400; font-size: 28px; line-height: 1; letter-spacing: 1px; }
.mcc-btn span { font-size: 13px; font-weight: 600; }
.mcc-links { display: flex; justify-content: center; gap: 22px; flex-wrap: wrap; margin-top: 18px; }
.mcc-links a { font-size: 15px; color: #ffcc00; min-height: 44px; display: inline-flex; align-items: center; }
footer { text-align: center; font-size: 12px; color: #666; padding: 18px 16px 90px; border-top: 1px solid #1c1c1c; }
footer a { color: #888; }
@media (min-width: 601px) { main { padding-top: 40px; } footer { padding-bottom: 18px; } }
</style>
</head>
<body>
<header class="mcc-top">
  <a href="/" data-track="mcc_logo"><img src="../images/rapscore-logo-transparente.png" alt="RapScore MX" width="120" height="34"></a>
  <nav><a href="/rima/" data-track="mcc_nav_rima">Jugar</a><a href="/" data-track="mcc_nav_ranking">Ranking</a></nav>
</header>
<main>
  ${CALAVERA}
  <span class="mcc-kicker">Muy pronto</span>
  <h1>Desafía a<br><em>MC Calavera</em></h1>
  <p class="mcc-txt">El MC de la casa está calentando la garganta. Muy pronto vas a poder rimarle de frente.</p>
  <p class="mcc-mientras">Mientras, entrena</p>
  <a class="mcc-btn" href="/rima/" data-track="mcc_practicar_rima"><b>Practica en Rima la palabra ›</b><span>Beats de la casa · gratis y sin cuenta</span></a>
  <div class="mcc-links">
    <a href="/batalla/" data-track="mcc_ir_batalla">Batalla de Freestyle</a>
    <a href="https://www.facebook.com/rapscoremx" target="_blank" rel="noopener" data-track="mcc_facebook">Síguenos en Facebook</a>
  </div>
</main>
<footer>RapScore MX · <a href="/">Entrena</a> · <a href="/ranking/">Ranking del rap mexicano</a> · <a href="../privacidad.html">Aviso de privacidad</a></footer>
<script>
document.addEventListener('click', function (e) {
  var el = e.target.closest && e.target.closest('[data-track]');
  if (el && window.rsTrack) window.rsTrack('cta_click', { cta: el.getAttribute('data-track') });
});
if (window.rsTrack) window.rsTrack('mcc_view', {});
</script>
<script src="../barra.js?v=${BARRA_V}" defer></script>
</body>
</html>
`;
fs.mkdirSync(path.join(repo, 'mc-calavera'), { recursive: true });
fs.writeFileSync(path.join(repo, 'mc-calavera', 'index.html'), html);
console.log('mc-calavera/index.html', html.length, 'bytes');
