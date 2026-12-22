// Desde la raíz del repo:  node rima/fuente/validar.js && node rima/fuente/build.js .
// Escribe rima/index.html y entrena/index.html (no editarlos a mano). Las dos salen de plantilla.html:
// /entrena/ cambia la pantalla de inicio por inicio-hub.html y prende HUB (modalidades y duración).
// Con --vista-previa <carpeta> [--hub] escribe además una copia sin medición, con freestyle.js y los beats al lado (para probarla fuera del sitio).
const fs = require('fs'), path = require('path');
const d = __dirname, repo = process.argv[2];
if (!repo) { console.error('Falta la ruta del repo'); process.exit(1); }
const vpIdx = process.argv.indexOf('--vista-previa'), vp = vpIdx > 0 ? process.argv[vpIdx + 1] : null;
const palabras = fs.readFileSync(path.join(d, 'palabras.js'), 'utf8');
const src = fs.readFileSync(path.join(d, 'plantilla.html'), 'utf8').replace('/*PALABRAS*/', () => palabras);
const cabeza = src.split('<!--CABEZA-->')[1].split('<!--/CABEZA-->')[0].trim();
const cuerpo = src.split('<!--/CABEZA-->')[1].trim();
const V = '20261219';
const inicioHub = fs.readFileSync(path.join(d, 'inicio-hub.html'), 'utf8');
// <!--HUB: … :HUB--> sale solo en /entrena/ y <!--RIMA: … :RIMA--> solo en /rima/.
const solo = (h, si, no) => h.replace(new RegExp('<!--' + si + ':([\\s\\S]*?):' + si + '-->', 'g'), '$1').replace(new RegExp(' *<!--' + no + ':[\\s\\S]*?:' + no + '-->\\n', 'g'), '');
const VH = '20261221';   // súbelo al cambiar hub/ (css, arte o letras)
const copiarHub = dest => ['hub01.css', 'arte/firma.svg', 'arte/trazo.svg', 'arte/mc.png', 'fuentes/BarlowCondensed_700Bold.woff', 'fuentes/BarlowCondensed_700Bold_Italic.woff', 'fuentes/OFL.txt'].forEach(f => {
  fs.mkdirSync(path.dirname(path.join(dest, f)), { recursive: true }); fs.copyFileSync(path.join(d, 'hub', f), path.join(dest, f));
});
const armar = hub => solo(armarBase(hub), hub ? 'HUB' : 'RIMA', hub ? 'RIMA' : 'HUB').replace('{{V}}', VH);
const armarBase = hub => (hub
  ? cuerpo.replace(/<!--INICIO-->[\s\S]*?<!--\/INICIO-->/, () => inicioHub).replace('/*HUB*/false', 'true')
  : cuerpo.replace(/<!--\/?INICIO-->/g, '').replace('/*HUB*/', '')).replace('/*CAMBIAR*/', hub ? 'Cambiar de modo' : 'Cambiar nivel o beat');

const TITULO = 'Rima la palabra: práctica de freestyle gratis | RapScore MX';
const DESC = 'Juego de freestyle en el celular: sale una palabra en cada compás y cierras tu barra con ella. Beats originales, tres dificultades, reto del día y sin registro.';

const medicion = fs.readFileSync(path.join(repo, 'batalla/fuente/build-sitio.js'), 'utf8')
  .split('<!-- ═══ MEDICIÓN')[1].split('<!-- Motor de beats')[0];
const MEDICION = ('<!-- ═══ MEDICIÓN' + medicion).replace(/\\\\/g, '\\').replace("clarity('set', 'section', 'batalla')", "clarity('set', 'section', 'rima')")
  .replace("window._rsReady((name, params) => logEvent(analytics, name, params));", "window._rsReady((name, params) => logEvent(analytics, name, Object.assign({ section: 'rima' }, params)));");

const HUB_TITULO = 'Entrena tu flow: práctica de freestyle gratis | RapScore MX';
const HUB_DESC = 'Practica freestyle desde el celular: elige modalidad, nivel, beat y duración. Rima la palabra, Nivel Imposible y modo libre. Gratis y sin registro.';
function pagina(o) {
  let h = plantilla(o);
  if (!o.hub) return h;
  return h.replace(/<link[^>]*fonts\.g[^>]*>\n?/g, '').split(TITULO).join(HUB_TITULO).split(DESC).join(HUB_DESC)
    .split('https://www.rapscoremx.com/rima/">').join('https://www.rapscoremx.com/entrena/">')
    .replace(/<meta name="claude:search"[^>]*>\n/, '')
    .replace('Rima la palabra: ¿cuántas barras cierras?', 'Entrena tu flow en RapScore MX')
    .replace('Sale una palabra en cada compás. Ciérrala antes de que cambie. Reto del día gratis, sin registro.', 'Elige modalidad, suelta el beat y cierra la barra. Gratis y sin registro.')
    .replace("clarity('set', 'section', 'rima')", "clarity('set', 'section', 'entrena')").replace("{ section: 'rima' }", "{ section: 'entrena' }");
}
function plantilla({ root, med, banner, robots, hub }) {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${TITULO}</title>
<meta name="claude:search" content="Juego de práctica de freestyle para celular. Sale una palabra en cada compás sobre un beat y el jugador cierra su barra con ella. Tiene tres dificultades, tres velocidades, reto del día y racha semanal. Fondo negro con naranja, estilo hip hop.">
<meta name="description" content="${DESC}">
${robots}
<meta name="theme-color" content="#0a0a0a">
<link rel="canonical" href="https://www.rapscoremx.com/rima/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="RapScore MX">
<meta property="og:locale" content="es_MX">
<meta property="og:title" content="Rima la palabra: ¿cuántas barras cierras?">
<meta property="og:description" content="Sale una palabra en cada compás. Ciérrala antes de que cambie. Reto del día gratis, sin registro.">
<meta property="og:url" content="https://www.rapscoremx.com/rima/">
<meta property="og:image" content="https://www.rapscoremx.com/images/og-rapscore.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="${root}images/rs-favicon.png">
${med}
<script src="${root}freestyle.js?v=${V}"></script>
${cabeza.replace(/\{\{ROOT\}\}/g, root)}
</head>
<body>
${armar(hub).replace('<!--BANNER-->', banner).replace(/\{\{ROOT\}\}/g, root)}
</body>
</html>
`;
}
const sitio = pagina({ root: '../', med: MEDICION, banner: '', robots: '' });
fs.mkdirSync(path.join(repo, 'rima'), { recursive: true });
fs.writeFileSync(path.join(repo, 'rima', 'index.html'), sitio);
console.log('rima/index.html', sitio.length, 'bytes');
// noindex mientras sea prueba: se quita cuando Adn decida lanzarlo (y se agrega a PAGINAS_FIJAS del sitemap).
const hub = pagina({ root: '../', med: MEDICION, banner: '', robots: '<meta name="robots" content="noindex">', hub: true });
fs.mkdirSync(path.join(repo, 'entrena'), { recursive: true });
fs.writeFileSync(path.join(repo, 'entrena', 'index.html'), hub);
copiarHub(path.join(repo, 'entrena'));
console.log('entrena/index.html', hub.length, 'bytes');

if (vp) {
  fs.mkdirSync(path.join(vp, 'beats'), { recursive: true });
  const banner = `<div style="background:#ffcc00;color:#111;font:700 12px 'Space Mono',monospace;text-align:center;padding:6px 10px">VISTA PREVIA · no mide visitas</div>
<details id="rpLog" style="position:fixed;right:8px;bottom:${process.argv.includes('--hub') ? 96 : 8}px;z-index:9;max-width:80vw;background:#111;border:1px solid #333;border-radius:10px;font:11px 'Space Mono',monospace;color:#aaa;padding:6px 10px"><summary>Eventos medidos (0)</summary><ol style="margin:6px 0 0;padding-left:18px;max-height:40vh;overflow:auto"></ol></details>`;
  const med = `<script>window.rsTrack=function(n,p){try{var l=document.querySelector('#rpLog ol');var li=document.createElement('li');li.textContent=n+' '+JSON.stringify(p||{});l.prepend(li);document.querySelector('#rpLog summary').textContent='Eventos medidos ('+l.children.length+')';}catch(e){}};</script>`;
  // freestyle.js con los beats en MP3 (el visor no revisa M4A)
  const fsjs = fs.readFileSync(path.join(repo, 'freestyle.js'), 'utf8').replace(/beats\/([A-Za-z-]+)\.m4a/g, 'beats/$1.mp3');
  let html = pagina({ root: '', med, banner, robots: '<meta name="robots" content="noindex">', hub: process.argv.includes('--hub') })
    .replace(`freestyle.js?v=${V}`, 'freestyle.js').replace('/*VP*/false', 'true');
  fs.writeFileSync(path.join(vp, 'index.html'), html);
  fs.writeFileSync(path.join(vp, 'freestyle.js'), fsjs);
  if (process.argv.includes('--hub')) copiarHub(vp);
  console.log('vista previa en', vp);
}
