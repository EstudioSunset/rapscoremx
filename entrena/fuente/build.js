// Desde la raíz del repo:  node entrena/fuente/build.js .
// Escribe index.html (la portada), entrena/index.html (reenvío) y entrena/: app.css, arte/, letras/ y video/ (no editarlos a mano).
// Reutiliza: freestyle.js (motor y beats), palabras.js (palabras y episodios; copia de la de rima/, ver CLAUDE.md) y la medición de batalla/.
// Con --vista-previa <carpeta> escribe además una copia sin medición, con freestyle.js al lado y los beats en beats/*.mp3.
const fs = require('fs'), path = require('path');
const d = __dirname, repo = process.argv[2];
if (!repo) { console.error('Falta la ruta del repo'); process.exit(1); }
const i = process.argv.indexOf('--vista-previa'), vp = i > 0 ? process.argv[i + 1] : null;
const lee = f => fs.readFileSync(path.join(d, f), 'utf8');
// Beat Lab «Arma tu beat» (lab.html, lab.css, lab.js y beats/lab/). Con --sin-beat-lab sale la portada sin él.
const CON_LAB = !process.argv.includes('--sin-beat-lab'), KITS = ['base', 'boombap', 'gfunk', 'trapsoul', 'lofi'];   // los mismos ids que ESTILOS en lab.js
// HUB02 en vista previa: Explorar, ficha y Mi progreso. Solo sale con --hub02; sin eso la portada queda igual que la publicada.
const CON_HUB = process.argv.includes('--hub02');
function artistas() {
  const h = fs.readFileSync(path.join(repo, 'ranking/index.html'), 'utf8'), i = h.indexOf('const RAW_ARTISTS = [') + 20, raw = require('vm').runInNewContext('(' + h.slice(i, h.indexOf('\n];', i) + 2) + ')');
  const slug = require(path.resolve(repo, 'noticias/fuente/comun')).slugify, T = { legend: 'Leyenda', emerging: 'Emergente' };
  return raw.map(a => { const c = String((a.tags || [])[0] || '').replace(/,\s*[A-Za-zÁÉÍÓÚ.]{2,6}$/, '').trim(); return { s: slug(a.name), n: a.name, c: ['CDMX', 'BCS', a.estado].includes(c) ? '' : c, e: a.estado || '', t: T[a.tier] || '', b: a.bio || '' }; }).sort((a, b) => a.n.localeCompare(b.n, 'es'));
}
const V = '20261223e', VFS = '20261222';   // V: súbelo al cambiar css, arte o letras. VFS: la versión de freestyle.js

const svg = (cl, p) => '<svg class="' + cl + '" aria-hidden="true" viewBox="0 0 18 18"><path d="' + p + '" fill="currentColor"/></svg>';
const PIEZAS = {
  '{{PLAY}}': svg('pl', 'M4 1.5v15L16.5 9z') + svg('pa', 'M4 2h3.6v14H4zM10.4 2H14v14h-3.6z'),
  '{{PAUSA}}': svg('', 'M4 2h3.6v14H4zM10.4 2H14v14h-3.6z'),
  '{{FLECHA}}': '<svg aria-hidden="true" viewBox="0 0 22 20"><path d="M10 2L2 10l8 8M2 10h19" stroke="currentColor" stroke-width="2.5" fill="none"/></svg>',
  '{{IZQ}}': '<svg aria-hidden="true" viewBox="0 0 12 20"><path d="M10 2L2 10l8 8" stroke="currentColor" stroke-width="2.5" fill="none"/></svg>',
  '{{DER}}': '<svg aria-hidden="true" viewBox="0 0 12 20"><path d="M2 2l8 8-8 8" stroke="currentColor" stroke-width="2.5" fill="none"/></svg>',
  '{{EQUIS}}': '<svg aria-hidden="true" viewBox="0 0 20 20"><path d="M3 3l14 14M17 3L3 17" stroke="currentColor" stroke-width="2.5" fill="none"/></svg>',
};
const medicion = ('<!-- ═══ MEDICIÓN' + fs.readFileSync(path.join(repo, 'batalla/fuente/build-sitio.js'), 'utf8').split('<!-- ═══ MEDICIÓN')[1].split('<!-- Motor de beats')[0])
  .replace(/\\\\/g, '\\').replace("clarity('set', 'section', 'batalla')", "clarity('set', 'section', 'entrena')")
  .replace("window._rsReady((name, params) => logEvent(analytics, name, params));", "window._rsReady((name, params) => logEvent(analytics, name, Object.assign({ section: 'entrena' }, params)));");
const TITULO = 'Entrena tu freestyle gratis: beats, palabras y retos | RapScore MX';
const DESC = 'Practica freestyle desde el celular: elige tu beat, elige tus palabras y cierra la barra. Beats originales, reto del día y sin registro.';

// La portada vieja (el ranking) vive en /ranking/ desde HUB02. Los links viejos a /#votar, /?duelo=… o /?calificar=… se mandan allá antes de pintar nada.
const VIEJOS = `<script>(function(){var h=location.hash.slice(1),q=location.search;if(/^(ranking|rankings|votar|estados|emergentes|duelo|letras|freestyle|admin)$/.test(h)||/[?&](calificar|duelo|voto|verificado)=/.test(q))location.replace('/ranking/'+q+location.hash);})();</script>`;
const LD = `<script type="application/ld+json">
{"@context":"https://schema.org","@graph":[
 {"@type":"WebSite","@id":"https://www.rapscoremx.com/#sitio","url":"https://www.rapscoremx.com/","name":"RapScore MX","inLanguage":"es-MX","publisher":{"@id":"https://www.rapscoremx.com/#org"}},
 {"@type":"Organization","@id":"https://www.rapscoremx.com/#org","name":"RapScore MX","url":"https://www.rapscoremx.com/","logo":"https://www.rapscoremx.com/images/rapscore-logo-transparente.png","sameAs":["https://www.facebook.com/rapscoremx","https://www.instagram.com/rapscoremx","https://www.tiktok.com/@rapscoremx"]},
 {"@type":"WebApplication","name":"Entrena tu flow","url":"https://www.rapscoremx.com/","applicationCategory":"GameApplication","operatingSystem":"Web","inLanguage":"es-MX","isAccessibleForFree":true,"offers":{"@type":"Offer","price":"0","priceCurrency":"MXN"},"publisher":{"@id":"https://www.rapscoremx.com/#org"}}
]}
</script>`;
function pagina({ root, med, banner, previa }) {
  let cuerpo = lee('app.html').replace('<!--BANNER-->', banner), js = lee('app.js');
  js = js.replace('/*LAB:JS*/\n', () => CON_LAB ? lee('lab.js').replace('{{KIT}}', (previa ? '' : root) + 'beats/lab/') : '');
  if (CON_LAB) cuerpo = cuerpo.replace('<section id="juego"', () => lee('lab.html') + '\n<section id="juego"');
  js = js.replace('/*HUB:JS*/\n', () => CON_HUB ? lee('hub.js').replace('{{ARTISTAS}}', () => JSON.stringify(artistas()).replace(/</g, '\\u003c')) : 'const HUB = null;\n');
  if (CON_HUB) cuerpo = cuerpo.replace('<section id="juego"', () => lee('hub.html') + '\n<section id="juego"').replace('<a class="liga" href="{{ROOT}}ranking/" data-track="hub_ir_ranking">Ranking</a>', '')
    .replace('<section id="inicio" class="vista">', '<section id="inicio" class="vista">\n  <div id="cual" role="group" aria-label="Vista previa: cómo elegir la modalidad"><span>Vista previa</span><button type="button" data-v="pest">Pestañas</button><button type="button" data-v="lam">Láminas</button></div>')
    .replace('<div class="carril"', '<p class="titular"><span class="antet">Gratis y sin cuenta</span><b>Entrena</b></p>\n  <div id="pests" role="group" aria-label="Modalidades"></div>\n  <div class="carril"')
    .replace('<div class="semana" id="iniSemana" hidden></div>', '<div class="semana" id="iniSemana" hidden></div>\n    <button class="fila2" id="iniExp" type="button"><span><b>Explorar artistas</b><small>Encuentra otra forma de practicar</small></span>{{DER}}</button>');
  for (const [k, v] of Object.entries(PIEZAS)) { cuerpo = cuerpo.split(k).join(v); js = js.split(k).join(v); }
  if (previa) { js = js.replace('/*VP*/false', 'true'); cuerpo = cuerpo.replace(/href="\{\{ROOT\}\}/g, 'target="_blank" rel="noopener" href="https://www.rapscoremx.com/'); }
  return `<!doctype html>
<html lang="es-MX">
<head>
<meta charset="utf-8">
${previa ? '' : VIEJOS}
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${TITULO}</title>
<meta name="description" content="${DESC}">
<meta name="theme-color" content="#000000">
<link rel="canonical" href="https://www.rapscoremx.com/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="RapScore MX">
<meta property="og:locale" content="es_MX">
<meta property="og:title" content="Entrena tu flow en RapScore MX">
<meta property="og:description" content="Elige tu beat, elige tus palabras y cierra la barra. Gratis y sin registro.">
<meta property="og:url" content="https://www.rapscoremx.com/">
<meta property="og:image" content="https://www.rapscoremx.com/images/og-entrena.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Entrena tu flow: freestyle con beat, gratis y sin cuenta">
<meta name="twitter:card" content="summary_large_image">
${previa ? '' : LD}
<link rel="icon" type="image/png" href="${root}images/rs-favicon.png">
<link rel="preload" href="letras/barlow-condensed-latin-700-italic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="app.css?v=${V}">
${med}
</head>
<body>
${cuerpo}
<script src="${root}freestyle.js?v=${VFS}"></script>
<script>${fs.readFileSync(path.join(d, 'palabras.js'), 'utf8')}</script>
<script>
${js}</script>
</body>
</html>
`.replace(/\{\{BEATS\}\}/g, previa ? 'beats/' : 'beats/ligero/').replace(/\{\{ROOT\}\}/g, root)
.replace(/(["'(])(arte|video|letras)\//g, (_, c, x) => c + (previa ? '' : 'entrena/') + x + '/').replace('href="app.css', previa ? 'href="app.css' : 'href="entrena/app.css');
}
function copiar(dest) {
  fs.mkdirSync(dest, { recursive: true });
  fs.writeFileSync(path.join(dest, 'app.css'), lee('app.css') + (CON_LAB ? lee('lab.css') : '') + (CON_HUB ? lee('hub.css') : ''));
  for (const c of ['arte', 'letras', 'video']) { fs.mkdirSync(path.join(dest, c), { recursive: true }); fs.readdirSync(path.join(d, c)).forEach(f => fs.copyFileSync(path.join(d, c, f), path.join(dest, c, f))); }
}
// Desde HUB02 esta app es la portada: index.html en la raíz. /entrena/ solo reenvía (links ya compartidos) y guarda css, arte, letras y video.
const sitio = pagina({ root: './', med: medicion, banner: '' });
copiar(path.join(repo, 'entrena')); fs.writeFileSync(path.join(repo, 'index.html'), sitio);
fs.writeFileSync(path.join(repo, 'entrena/index.html'), `<!doctype html>
<html lang="es-MX"><head><meta charset="utf-8"><title>Entrena tu flow | RapScore MX</title>
<script>location.replace('/' + location.search + location.hash);</script>
<link rel="canonical" href="https://www.rapscoremx.com/">
<noscript><meta http-equiv="refresh" content="0;url=/"></noscript>
<meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="background:#000;color:#fff;font:18px sans-serif;padding:24px"><a href="/" style="color:#fff">Entrena tu flow</a></body></html>
`);
console.log('index.html', sitio.length, 'bytes; entrena/index.html reenvía a /');
// /beat-lab/ es la dirección para compartir y anunciar: abre la misma app directo en los pads.
if (CON_LAB) { fs.mkdirSync(path.join(repo, 'beat-lab'), { recursive: true }); fs.writeFileSync(path.join(repo, 'beat-lab/index.html'), `<!doctype html>
<html lang="es-MX"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Arma tu beat gratis | RapScore MX</title>
<script>location.replace('/?lab=1' + location.search.replace('?', '&') + location.hash);</script>
<meta name="description" content="Junta batería, bajo y melodía desde el celular y rima encima. Gratis y sin cuenta.">
<link rel="canonical" href="https://www.rapscoremx.com/">
<meta property="og:type" content="website"><meta property="og:site_name" content="RapScore MX"><meta property="og:locale" content="es_MX">
<meta property="og:title" content="Arma tu beat en RapScore MX"><meta property="og:description" content="Junta batería, bajo y melodía desde el celular y rima encima. Gratis y sin cuenta.">
<meta property="og:url" content="https://www.rapscoremx.com/beat-lab/"><meta property="og:image" content="https://www.rapscoremx.com/images/og-entrena.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<noscript><meta http-equiv="refresh" content="0;url=/?lab=1"></noscript>
<meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="background:#000;color:#fff;font:18px sans-serif;padding:24px"><a href="/?lab=1" style="color:#fff">Arma tu beat</a></body></html>
`); }
if (vp) {
  copiar(vp); fs.mkdirSync(path.join(vp, 'beats'), { recursive: true });
  const med = '<script>window.rsLog=[];window.rsTrack=function(n,p){window.rsLog.push([n,p||{}]);};</script>';
  fs.writeFileSync(path.join(vp, 'index.html'), pagina({ root: '', med, banner: '', previa: true }).replace('freestyle.js?v=' + VFS, 'freestyle.js').replace(/<link rel="icon"[^>]*>\n/, ''));
  fs.writeFileSync(path.join(vp, 'freestyle.js'), fs.readFileSync(path.join(repo, 'freestyle.js')));
  const lig = path.join(repo, 'beats/ligero'); fs.readdirSync(lig).filter(f => f.endsWith('.mp3')).forEach(f => fs.copyFileSync(path.join(lig, f), path.join(vp, 'beats', f)));
  if (CON_LAB) KITS.forEach(k => fs.cpSync(path.join(repo, 'beats/lab', k), path.join(vp, 'beats/lab', k), { recursive: true }));
  console.log('vista previa en', vp);
}
