// Genera una ficha pública por rapero: artista/<slug>/index.html (+ artista/index.html con todos).
// Uso (desde la raíz del repo):  node artista/fuente/build.js
// Después, si cambió el roster: imágenes para redes con  python artista/fuente/og-servidor.py  (ver LEEME.md).
//
// Toma TODO de ranking/index.html (no hay datos duplicados): RAW_ARTISTS, SPOTIFY_IDS, ARTIST_PHOTOS, categorías y
// las constantes del cálculo. Los números se calculan en el navegador con datos/ranking.json (la copia del
// ranking que actualiza GitHub Actions); los del HTML son de cuando se generó, solo para la primera pintura.
// El botón "Calificar a X" abre el formulario de voto de siempre: /?calificar=<slug> (con los UTM de la visita).
// No editar a mano las páginas generadas.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { RAIZ, slugify, esc, medicion } = require('../../noticias/fuente/comun');

const SITIO = 'https://www.rapscoremx.com';
const html = fs.readFileSync(path.join(RAIZ, 'ranking', 'index.html'), 'utf8');

// ── Leer datos de index.html ────────────────────────────────────
function bloque(inicio, cierre) {
  const i = html.indexOf(inicio);
  if (i < 0) throw new Error('No encontré "' + inicio + '" en index.html');
  const j = html.indexOf(cierre, i);
  return html.slice(i + inicio.length - 1, j + cierre.length - 1);   // desde [ o { hasta ] o }
}
const leer = (inicio, cierre) => vm.runInNewContext('(' + bloque(inicio, cierre) + ')');
const RAW = leer('const RAW_ARTISTS = [', '\n];');
const SPOTIFY = leer('const SPOTIFY_IDS = {', '\n};');
const FOTOS = leer('const ARTIST_PHOTOS = {', '\n};');
const CATS = vm.runInNewContext(bloque('const CATEGORIES = [', '];'));
const LABELS = vm.runInNewContext('(' + bloque('const CAT_LABELS = {', '};') + ')');
const num = (re, def) => { const m = html.match(re); return m ? Number(m[1]) : def; };
const K = num(/const COMMUNITY_WEIGHT_K = (\d+)/, 2);
const BASE = num(/const BASE_SCORE = (\d+)/, 65);
const FIRME = num(/const MIN_VOTES_FIRM = (\d+)/, 5);

const ARTISTAS = RAW.map((a, i) => ({ ...a, order: i, slug: slugify(a.name) }));
// Páginas por estado (dic 2026): solo estados con MIN_EST+ raperos, para no publicar páginas casi vacías.
const MIN_EST = 5;
const POR_ESTADO = {};
ARTISTAS.forEach(a => { if (a.estado) (POR_ESTADO[a.estado] = POR_ESTADO[a.estado] || []).push(a); });
const ESTADO_PAG = new Set(Object.keys(POR_ESTADO).filter(e => POR_ESTADO[e].length >= MIN_EST));
let ranking = { stats: {} };
try { ranking = JSON.parse(fs.readFileSync(path.join(RAIZ, 'datos', 'ranking.json'), 'utf8')); } catch (e) { console.warn('Sin datos/ranking.json: las fichas arrancan sin números.'); }

// ── Mismo cálculo que index.html (blendScores + rankCmp) ────────
const CALC = `
var CATS=${JSON.stringify(CATS)},K=${K},BASE=${BASE},FIRME=${FIRME};
function rsPrior(stats){var s=0,n=0;for(var k in stats){var st=stats[k];if(!st||!st.count)continue;CATS.forEach(function(c){s+=(st.sum&&st.sum[c])||0;});n+=st.count*CATS.length;}return n?s/n:BASE;}
function rsBlend(st,prior){var n=st&&st.count>0?st.count:0,ex={},sc={},cm={};CATS.forEach(function(c){cm[c]=n?((st.sum&&st.sum[c])||0)/n:0;ex[c]=(K*prior+n*cm[c])/(K+n);sc[c]=Math.round(ex[c]);});var mean=CATS.reduce(function(s,c){return s+ex[c];},0)/CATS.length;return{n:n,scores:sc,total:Math.round(mean*10)/10,comm:n?Math.round(CATS.reduce(function(s,c){return s+cm[c];},0)/CATS.length*10)/10:null};}
function rsTier(v){return v>=FIRME?2:v>0?1:0;}
function rsRank(orden,stats){var prior=rsPrior(stats);var l=orden.map(function(slug,i){var b=rsBlend(stats[slug],prior);return{slug:slug,order:i,votes:b.n,total:b.total,b:b};});l.sort(function(a,b){return(rsTier(b.votes)-rsTier(a.votes))||(b.total-a.total)||(b.votes-a.votes)||(a.order-b.order);});return l;}
`;
const calc = vm.runInNewContext(CALC + ';({rsRank:rsRank})');
const ORDEN = ARTISTAS.map(a => a.slug);
const RANK = calc.rsRank(ORDEN, ranking.stats || {});
const POS = Object.fromEntries(RANK.map((x, i) => [x.slug, { pos: i + 1, ...x }]));

// ── Piezas ─────────────────────────────────────────────────────
const fmt = t => (Number(t) / 10).toFixed(1);
const initials = n => n.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
const TIER = { legend: 'Leyenda', emerging: 'Emergente', active: '' };
const LINEA = { legend: '#ffcc00', emerging: '#00e676', active: '#ff3c00' };
function metaTexto(votes) {
  if (!votes) return 'Nadie lo ha calificado todavía: deja la primera calificación.';
  if (votes < FIRME) return `Lleva ${votes} de ${FIRME} calificaciones para salir de provisional.`;
  return `Posición firme · ${votes} calificaciones de la comunidad.`;
}
function lugarDe(a) { return [a.tags && a.tags[0], a.estado].filter(Boolean).filter((v, i, l) => l.indexOf(v) === i).join(' · '); }

// ── SEO (GSC dic 2026): la gente busca "de dónde es X", "raperos de monterrey", "lista de raperos mexicanos",
// "quién es el mejor rapero mexicano". Estas piezas responden eso con los datos del roster (sin inventar nada).
const ALIAS_CIUDAD = { 'Ciudad de México': ['CDMX'], 'Baja California Sur': ['BCS'] };   // abreviaturas que repiten el estado
// Ciudad = primer tag sin la abreviatura del estado ("Guadalupe, NL" → "Guadalupe"); vacía si repite el estado.
function origen(a) {
  const c = String((a.tags && a.tags[0]) || '').replace(/,\s*[A-Za-zÁÉÍÓÚ.]{2,6}$/, '').trim();
  const ciudad = c && c !== a.estado && !(ALIAS_CIUDAD[a.estado] || []).includes(c) ? c : '';
  return { ciudad, estado: a.estado || '', texto: [ciudad, a.estado].filter(Boolean).join(', ') };
}
const esGrupo = a => (a.tags || []).some(t => t === 'Grupo' || t === 'Dúo') || /^(Grupo|Trío|Dúo|Los hermanos)\b/.test(a.bio || '');
const quien = a => esGrupo(a) ? 'grupo de rap' : a.female ? 'rapera' : 'rapero';
const unQuien = a => (a.female && !esGrupo(a) ? 'una ' : 'un ') + quien(a);
const TIPO = { legend: 'Leyenda', emerging: 'Emergente (viene subiendo)', active: 'En activo' };
// Ciudad con la que la gente busca cada estado (GSC: "raperos de monterrey" 114 impresiones, "raperos de guadalajara" 6 con 3 clics).
const CIUDAD_SEO = { 'Nuevo León': 'Monterrey', 'Jalisco': 'Guadalajara' };
const zonaDe = e => CIUDAD_SEO[e] ? `${CIUDAD_SEO[e]} y ${e}` : e;
const primeraFrase = (t, max = 120) => { const f = String(t || '').split(/(?<=\.)\s/)[0]; return f.length > max ? f.slice(0, max).replace(/\s+\S*$/, '') + '…' : f; };
const yLista = l => l.length <= 1 ? (l[0] || '') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1];

const CSS = `
:root{--bg:#0a0a0a;--surface:#111;--border:#2a2a2a;--accent:#ff3c00;--accent2:#ffcc00;--text:#f0ede6;--muted:#9a948a;--body:#d6d0c6}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html{overflow-x:clip}
body{background:var(--bg);color:var(--text);font-family:'Barlow',system-ui,-apple-system,'Segoe UI',sans-serif;font-size:17px;min-height:100vh}
a{color:var(--accent)}
header{display:flex;align-items:center;gap:18px;flex-wrap:wrap;padding:12px 20px;border-bottom:1px solid var(--border);background:rgba(10,10,10,.96);position:sticky;top:0;z-index:10}
.logo-img img{height:34px;width:auto;display:block}
nav{display:flex;gap:16px;flex-wrap:wrap;font-family:'Space Mono',monospace;font-size:11px;letter-spacing:1px;text-transform:uppercase}
nav a{color:var(--muted);text-decoration:none}
nav a.nav-votar{color:var(--accent2)}
main{max-width:880px;margin:0 auto;padding:18px 18px 40px}
.migas{font-family:'Space Mono',monospace;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:var(--muted);margin-bottom:14px}
.migas a{color:var(--muted)}
.top{display:grid;grid-template-columns:120px 1fr;gap:18px;align-items:center}
.av{width:120px;height:120px;background:#161616;position:relative;overflow:hidden;border:1px solid var(--border)}
.av img{width:100%;height:100%;object-fit:cover;display:block}
.av .ini{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:'Bebas Neue',sans-serif;font-size:54px;letter-spacing:1px;color:var(--text)}
.av .linea{position:absolute;left:34%;right:34%;bottom:14px;height:4px}
h1{font-family:'Bebas Neue',sans-serif;font-weight:400;font-size:46px;line-height:.95;letter-spacing:1px}
.badge{display:inline-block;margin-top:8px;font-family:'Space Mono',monospace;font-size:10px;letter-spacing:1px;text-transform:uppercase;padding:2px 8px;border:1px solid currentColor}
.badge.legend{color:#ffcc00}.badge.emerging{color:#00e676}
.lugar{color:var(--muted);font-size:16px;margin-top:6px}
.marcador{display:flex;align-items:flex-end;gap:22px;flex-wrap:wrap;margin:20px 0 6px}
.score{font-family:'Bebas Neue',sans-serif;font-size:72px;line-height:.85;color:var(--accent2)}
.score small{font-size:24px;color:var(--muted)}
.dato{font-family:'Space Mono',monospace;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:var(--muted);line-height:1.7}
.dato b{color:var(--text);font-weight:700}
.meta{font-size:16px;color:#cfc9bf;margin:8px 0 16px;padding-left:10px;border-left:3px solid var(--accent2)}
.meta-bar{height:6px;background:#222;margin:-6px 0 18px;max-width:320px}
.meta-bar i{display:block;height:100%;background:var(--accent2)}
.cta{display:flex;align-items:center;justify-content:center;width:100%;max-width:420px;min-height:56px;background:var(--accent2);color:#0a0a0a;text-decoration:none;font-family:'Space Mono',monospace;font-weight:700;font-size:14px;letter-spacing:1px;text-transform:uppercase}
.cta:hover{filter:brightness(1.08);color:#0a0a0a}
.cta-sub{font-size:14px;color:var(--muted);margin-top:8px}
.compartir{margin-top:12px;background:none;border:1px solid #3a3a3a;color:var(--text);min-height:44px;padding:0 16px;font-family:'Space Mono',monospace;font-size:12px;letter-spacing:1px;text-transform:uppercase;cursor:pointer}
section{margin-top:34px}
h2{font-family:'Bebas Neue',sans-serif;font-weight:400;font-size:28px;letter-spacing:1px;margin-bottom:12px}
.cats{display:grid;grid-template-columns:1fr 1fr;gap:12px 28px}
.cat{display:grid;grid-template-columns:1fr auto;gap:4px 10px;align-items:center;font-family:'Space Mono',monospace;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:var(--muted)}
.cat b{color:var(--text);font-size:14px}
.cat .bar{grid-column:1/-1;height:4px;background:#222}
.cat .bar i{display:block;height:100%;background:var(--accent)}
.nota{font-size:14px;color:var(--muted);margin-top:12px;line-height:1.5}
.bio{font-size:17px;line-height:1.6;color:var(--body)}
.datos{display:grid;grid-template-columns:max-content 1fr;gap:6px 16px;margin:0 0 14px;font-size:16px;color:var(--body)}
.datos dt{font-family:'Space Mono',monospace;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:var(--muted);padding-top:3px}
.datos dd{margin:0}
.credito{font-size:13px;color:var(--muted);margin-top:8px}
.credito a{color:var(--muted)}
.escucha{display:flex;gap:10px;flex-wrap:wrap}
.escucha a,.escucha button{display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border:1px solid #3a3a3a;background:#111;color:var(--text);text-decoration:none;font-family:'Space Mono',monospace;font-size:12px;letter-spacing:1px;cursor:pointer}
.escucha .play{background:#1db954;border-color:#1db954;color:#0a0a0a;font-weight:700}
.sp-player{margin-top:12px}
.mas{display:flex;flex-wrap:wrap;gap:8px}
.mas a{padding:8px 12px;border:1px solid var(--border);color:var(--text);text-decoration:none;font-size:15px}
.mas a:hover{border-color:var(--accent)}
.lista{columns:2;column-gap:28px}
.lista h3{font-family:'Space Mono',monospace;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:var(--accent2);margin:14px 0 6px;break-after:avoid}
.lista a{display:block;color:var(--text);text-decoration:none;padding:3px 0;font-size:16px}
.lista a:hover{color:var(--accent)}
footer{border-top:1px solid var(--border);padding:22px 20px;text-align:center;font-size:13px;color:var(--muted)}
footer a{color:var(--muted)}
@media(max-width:600px){header{padding:10px 14px;gap:10px}nav{gap:10px;font-size:10px}main{padding:14px 16px 32px}.top{grid-template-columns:88px 1fr;gap:14px}.av{width:88px;height:88px}.av .ini{font-size:40px}.av .linea{bottom:10px}h1{font-size:38px}.score{font-size:60px}.cats{grid-template-columns:1fr}.lista{columns:1}}
`;

function head({ titulo, descripcion, canonical, imagen, raiz, ld, seccion = 'artista', ogType = 'profile', css = '' }) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descripcion)}">
<link rel="canonical" href="${canonical}">
<meta name="theme-color" content="#0a0a0a">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="RapScore MX">
<meta property="og:locale" content="es_MX">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descripcion)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${imagen}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(titulo)}">
<meta name="twitter:description" content="${esc(descripcion)}">
<meta name="twitter:image" content="${imagen}">
<link rel="icon" type="image/png" href="${raiz}images/rs-favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Space+Mono:wght@400;700&family=Barlow:wght@400;700&display=swap" rel="stylesheet">
<script type="application/ld+json">
${JSON.stringify(ld).replace(/</g, '\\u003c')}
</script>
<style>${CSS}${css}</style>
${medicion(seccion)}
</head>
<body>
<header>
  <a href="${raiz}" class="logo-img"><img src="${raiz}images/rapscore-logo-transparente.png" alt="RapScore MX, inicio" width="1200" height="337"></a>
  <nav aria-label="Principal">
    <a href="${raiz}">Entrena</a>
    <a href="${raiz}ranking/">Rankings</a>
    <a href="${raiz}ranking/#votar" class="nav-votar">Votar</a>
    <a href="${raiz}ranking/#estados">Por Estado</a>
    <a href="${raiz}batalla/">Batalla</a>
    <a href="${raiz}noticias/">Noticias</a>
  </nav>
</header>
`;
}
const pie = raiz => `<footer>© ${new Date().getFullYear()} RapScore MX · El ranking del rap mexicano lo decide la comunidad · <a href="${raiz}artista/">Todos los raperos</a> · <a href="${raiz}historia/">Historia del rap mexicano</a> · <a href="${raiz}privacidad.html">Aviso de privacidad</a></footer>
<script src="${raiz}barra.js?v=20261222" defer></script>
</body>
</html>
`;

function avatar(a, raiz) {
  const f = FOTOS[a.slug];
  if (f) return `<div class="av"><img src="${raiz}images/artistas/${a.slug}.jpg" alt="Foto de ${esc(a.name)}" width="240" height="240" style="object-position:${esc(f.pos)}"></div>`;
  return `<div class="av" aria-hidden="true"><span class="ini">${esc(initials(a.name))}</span><span class="linea" style="background:${LINEA[a.tier] || LINEA.active}"></span></div>`;
}

function escucha(a) {
  const yt = a.youtube || 'https://www.youtube.com/results?search_query=' + encodeURIComponent(a.name + ' rap');
  const sp = SPOTIFY[a.slug] ? 'https://open.spotify.com/artist/' + SPOTIFY[a.slug] : 'https://open.spotify.com/search/' + encodeURIComponent(a.name);
  return `<div class="escucha">
      <a href="${esc(yt)}" target="_blank" rel="noopener" data-listen="youtube">▶ YouTube</a>
      <a href="${esc(sp)}" target="_blank" rel="noopener" data-listen="spotify">Spotify ↗</a>
      ${SPOTIFY[a.slug] ? `<button type="button" class="play" data-sp="${SPOTIFY[a.slug]}">▶ Escuchar aquí</button>` : ''}
    </div>`;
}

function paginaArtista(a) {
  const raiz = '../../';
  const p = POS[a.slug], votes = p.votes, b = p.b;
  const canonical = `${SITIO}/artista/${a.slug}/`;
  const lugar = lugarDe(a);
  const estilo = (a.tags || []).slice(1).join(', ');
  const o = origen(a);
  // Title con el origen: la gente busca "de dónde es Solo Cadáver", "de dónde es Rapder" (GSC dic 2026).
  const titulo = o.texto ? `${a.name}, ${quien(a)} de ${o.texto} | RapScore MX` : `${a.name}: ${quien(a)} mexicano | RapScore MX`;
  const descripcion = `${a.name} es ${unQuien(a)}${o.texto ? ' de ' + o.texto : ''}. ${primeraFrase(a.bio)} Escucha y califica del 1 al 10 en el ranking que deciden los fans.`;
  const sameAs = [a.youtube, SPOTIFY[a.slug] && 'https://open.spotify.com/artist/' + SPOTIFY[a.slug]].filter(Boolean);
  const ld = {
    '@context': 'https://schema.org', '@type': 'ProfilePage', url: canonical, name: titulo,
    mainEntity: { '@type': 'MusicGroup', name: a.name, description: a.bio, genre: (a.tags || []).slice(1), ...(sameAs.length ? { sameAs } : {}), ...(a.estado ? { foundingLocation: { '@type': 'Place', name: lugar } } : {}) },
    breadcrumb: { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Ranking', item: SITIO + '/' },
      { '@type': 'ListItem', position: 2, name: 'Raperos', item: SITIO + '/artista/' },
      { '@type': 'ListItem', position: 3, name: a.name, item: canonical } ] }
  };
  const vecinos = ARTISTAS.filter(x => x.slug !== a.slug && a.estado && x.estado === a.estado).slice(0, 12);
  const f = FOTOS[a.slug];
  const scoreHtml = votes ? `${fmt(b.total)}<small> / 10</small>` : '—';
  const pct = Math.min(100, Math.round(votes / FIRME * 100));
  return head({ titulo, descripcion, canonical, imagen: `${SITIO}/artista/${a.slug}/og.jpg`, raiz, ld }) + `<main>
  <p class="migas"><a href="${raiz}ranking/">Ranking</a> › <a href="${raiz}artista/">Raperos</a>${a.estado ? ` › ${ESTADO_PAG.has(a.estado) ? `<a href="${raiz}estados/${slugify(a.estado)}/">${esc(a.estado)}</a>` : esc(a.estado)}` : ''}</p>
  <div class="top">
    ${avatar(a, raiz)}
    <div>
      <h1>${esc(a.name)}</h1>
      ${TIER[a.tier] ? `<span class="badge ${a.tier}">${TIER[a.tier]}</span>` : ''}
      ${lugar ? `<p class="lugar">${esc(lugar)}${estilo ? ' · ' + esc(estilo) : ''}</p>` : ''}
    </div>
  </div>
  <div class="marcador">
    <div class="score" id="aScore">${scoreHtml}</div>
    <div class="dato"><span id="aVotos">${votes ? `<b>${votes}</b> ${votes === 1 ? 'calificación' : 'calificaciones'}` : '<b>Sin calificar</b>'}</span><br><span id="aPos">${votes ? `Lugar <b>#${p.pos}</b> de ${ARTISTAS.length}${votes < FIRME ? ' · provisional' : ''}` : `${ARTISTAS.length} raperos en el ranking`}</span></div>
  </div>
  <p class="meta" id="aMeta">${metaTexto(votes)}</p>
  <div class="meta-bar" id="aMetaBar"${votes >= FIRME ? ' hidden' : ''}><i style="width:${pct}%"></i></div>
  <a class="cta" id="aCta" href="${raiz}ranking/?calificar=${a.slug}" data-track="ficha_pagina_calificar">Calificar a ${esc(a.name)}</a>
  <p class="cta-sub">Una nota del 1 al 10 y listo. Si quieres, la afinas por categoría.</p>
  <button type="button" class="compartir" id="aShare">Compartir a ${esc(a.name)}</button>
  <section>
    <h2>Calificación por categoría</h2>
    <div class="cats" id="aCats">${CATS.map(c => `<div class="cat"><span>${esc(LABELS[c])}</span><b>${votes ? fmt(b.scores[c]) : '—'}</b><div class="bar"><i style="width:${votes ? b.scores[c] : 0}%"></i></div></div>`).join('')}</div>
    <p class="nota">Con pocos votos el número se acerca al promedio de todo el sitio, para que una sola persona no lo mande al #1. Con menos de ${FIRME} calificaciones su lugar es provisional. <span id="aFuente"></span></p>
  </section>
  <section>
    <h2>Escúchalo</h2>
    ${escucha(a)}
  </section>
  <section>
    <h2>Quién es y de dónde es</h2>
    <p class="bio" style="margin-bottom:12px">${o.texto ? `<b>¿De dónde es ${esc(a.name)}?</b> Es ${esc(unQuien(a))} de ${esc(o.texto)}.` : `<b>¿De dónde es ${esc(a.name)}?</b> Origen por confirmar.`}</p>
    <dl class="datos">
      <dt>Origen</dt><dd>${o.ciudad ? esc(o.ciudad) + ', ' : ''}${a.estado ? (ESTADO_PAG.has(a.estado) ? `<a href="${raiz}estados/${slugify(a.estado)}/">${esc(a.estado)}</a>` : esc(a.estado)) : 'Por confirmar'}</dd>
      <dt>Tipo</dt><dd>${esc(quien(a).replace(/^./, c => c.toUpperCase()))} · ${esc(TIPO[a.tier] || TIPO.active)}</dd>
      ${estilo ? `<dt>Estilo</dt><dd>${esc(estilo)}</dd>` : ''}
      <dt>En RapScore</dt><dd id="aDatoPos">${votes ? `Lugar #${p.pos} de ${ARTISTAS.length}${votes < FIRME ? ' (provisional)' : ''}` : 'Todavía sin calificaciones'}</dd>
    </dl>
    <p class="bio">${esc(a.bio)}</p>
    ${f ? `<p class="credito">Foto: <a href="${esc(f.page)}" target="_blank" rel="noopener">${esc(f.autor)}</a> · <a href="${esc(f.licUrl)}" target="_blank" rel="noopener">${esc(f.lic)}</a> · Wikimedia Commons</p>` : ''}
  </section>
  ${vecinos.length ? `<section>
    <h2>Más rap de ${esc(a.estado)}</h2>
    <div class="mas">${vecinos.map(x => `<a href="${raiz}artista/${x.slug}/">${esc(x.name)}</a>`).join('')}</div>
    ${ESTADO_PAG.has(a.estado) ? `<p class="nota"><a href="${raiz}estados/${slugify(a.estado)}/">Ranking de los raperos de ${esc(a.estado)} →</a></p>` : ''}
  </section>` : ''}
</main>
<script>
(function(){
${CALC}
var SLUG=${JSON.stringify(a.slug)},NAME=${JSON.stringify(a.name)},ORDEN=${JSON.stringify(ORDEN)},LABELS=${JSON.stringify(LABELS)};
var $=function(id){return document.getElementById(id);};
function fmt(t){return (Number(t)/10).toFixed(1);}
function meta(v){return !v?'Nadie lo ha calificado todavía: deja la primera calificación.':v<FIRME?'Lleva '+v+' de '+FIRME+' calificaciones para salir de provisional.':'Posición firme · '+v+' calificaciones de la comunidad.';}
// Sin UTM en el link interno (GA4 ya guardó la fuente de la visita al llegar a la ficha); el clic se mide con data-track.
window.rsTrack&&rsTrack('view_artist',{artist_slug:SLUG,artist_name:NAME,page:'ficha'});
fetch('../../datos/ranking.json',{cache:'no-cache'}).then(function(r){return r.ok?r.json():null;}).then(function(d){
  if(!d||!d.stats)return;
  var l=rsRank(ORDEN,d.stats),i=-1;l.forEach(function(x,k){if(x.slug===SLUG)i=k;});if(i<0)return;
  var x=l[i],v=x.votes,b=x.b;
  $('aScore').innerHTML=v?fmt(b.total)+'<small> / 10</small>':'—';
  $('aVotos').innerHTML=v?'<b>'+v+'</b> calificaci'+(v===1?'ón':'ones'):'<b>Sin calificar</b>';
  $('aPos').innerHTML=v?'Lugar <b>#'+(i+1)+'</b> de '+ORDEN.length+(v<FIRME?' · provisional':''):ORDEN.length+' raperos en el ranking';
  $('aMeta').textContent=meta(v);
  var dp=$('aDatoPos');if(dp)dp.textContent=v?'Lugar #'+(i+1)+' de '+ORDEN.length+(v<FIRME?' (provisional)':''):'Todavía sin calificaciones';
  var bar=$('aMetaBar');bar.hidden=v>=FIRME;bar.firstChild.style.width=Math.min(100,Math.round(v/FIRME*100))+'%';
  $('aCats').innerHTML=CATS.map(function(c){return '<div class="cat"><span>'+LABELS[c]+'</span><b>'+(v?fmt(b.scores[c]):'—')+'</b><div class="bar"><i style="width:'+(v?b.scores[c]:0)+'%"></i></div></div>';}).join('');
  var m=Math.round((Date.now()-Date.parse(d.revisado))/60000);
  $('aFuente').textContent='Los números se actualizan cada 30 min.';
}).catch(function(){});
document.addEventListener('click',function(e){
  var l=e.target.closest('[data-listen]');if(l&&window.rsTrack)rsTrack('listen_click',{artist_name:NAME,platform:l.getAttribute('data-listen'),page:'ficha'});
  var p=e.target.closest('[data-sp]');
  if(p){var box=document.createElement('div');box.className='sp-player';box.innerHTML='<iframe title="Spotify: '+NAME.replace(/[<>"&]/g,'')+'" src="https://open.spotify.com/embed/artist/'+p.getAttribute('data-sp')+'?theme=0" width="100%" height="152" frameborder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe>';p.closest('.escucha').after(box);p.remove();window.rsTrack&&rsTrack('listen_click',{artist_name:NAME,platform:'spotify_player',page:'ficha'});}
});
$('aShare').addEventListener('click',function(){
  var url='https://www.rapscoremx.com/artista/'+SLUG+'/?utm_source='+(navigator.share?'share_menu':'whatsapp')+'&utm_medium=share&utm_campaign=ficha_artista';
  var txt='¿Cuánto le das a '+NAME+' del 1 al 10? El ranking del rap mexicano lo deciden los fans 👉';
  window.rsTrack&&rsTrack('share',{method:navigator.share?'native':'whatsapp',content_type:'artista',item_id:SLUG});
  if(navigator.share){navigator.share({title:NAME+' · RapScore MX',text:txt,url:url}).catch(function(){});}
  else{window.open('https://wa.me/?text='+encodeURIComponent(txt+' '+url),'_blank','noopener');}
});
})();
</script>
` + pie(raiz);
}

function paginaLista() {
  const raiz = '../';
  const canonical = `${SITIO}/artista/`;
  // GSC dic 2026: "nombres de raperos mexicanos", "lista de raperos mexicanos", "todos los raperos mexicanos" y
  // "top 10" suman ~95 impresiones; esta página tiene el mejor CTR del sitio (12%). Por eso es un directorio de nombres.
  const titulo = `Lista de raperos mexicanos: ${ARTISTAS.length} nombres por estado | RapScore MX`;
  const descripcion = `Nombres de ${ARTISTAS.length} raperos mexicanos por estado y por tipo: leyendas, emergentes, raperas, grupos de rap, trap y freestyle. Entra a su ficha, escúchalos y califícalos del 1 al 10.`;
  const grupos = {};
  ARTISTAS.forEach(a => { const k = a.estado || 'Origen por confirmar'; (grupos[k] = grupos[k] || []).push(a); });
  const claves = Object.keys(grupos).sort((x, y) => (x === 'Origen por confirmar') - (y === 'Origen por confirmar') || x.localeCompare(y, 'es'));
  const az = [...ARTISTAS].sort((x, y) => x.name.localeCompare(y.name, 'es'));
  const tiene = (a, re) => (a.tags || []).slice(1).some(t => re.test(t));
  const tipos = [
    ['Leyendas del rap mexicano', az.filter(a => a.tier === 'legend')],
    ['Raperos emergentes que vienen subiendo', az.filter(a => a.tier === 'emerging')],
    ['Raperas mexicanas', az.filter(a => a.female)],
    ['Grupos de rap mexicano', az.filter(esGrupo)],
    ['Trap mexicano', az.filter(a => tiene(a, /^Trap/))],
    ['Freestyle y batallas', az.filter(a => tiene(a, /Freestyle|Batallas|Red Bull/))],
  ].filter(t => t[1].length);
  const ld = { '@context': 'https://schema.org', '@type': 'CollectionPage', name: titulo, url: canonical, description: descripcion,
    mainEntity: { '@type': 'ItemList', name: 'Raperos mexicanos', numberOfItems: az.length, itemListOrder: 'https://schema.org/ItemListOrderAscending',
      itemListElement: az.map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITIO}/artista/${a.slug}/`, name: a.name })) },
    breadcrumb: { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Ranking', item: SITIO + '/' },
      { '@type': 'ListItem', position: 2, name: 'Raperos', item: canonical } ] } };
  return head({ titulo, descripcion, canonical, imagen: `${SITIO}/images/og-rapscore.jpg`, raiz, ld, ogType: 'website', css: CSS_EST }) + `<main>
  <p class="migas"><a href="${raiz}ranking/">Ranking</a> › Raperos</p>
  <h1>Lista de raperos mexicanos</h1>
  <p class="intro">Los nombres de los ${ARTISTAS.length} raperos y grupos de rap mexicano que están en RapScore MX, de ${claves.filter(k => k !== 'Origen por confirmar').length} estados. Entra a la ficha de cada uno para saber de dónde es, escucharlo y calificarlo. ¿Buscas el top? El <a href="${raiz}ranking/#ranking">ranking de los fans</a> los ordena con los votos de la comunidad.</p>
  ${tipos.map(([t, l]) => `<section style="margin-top:22px">
    <h2>${esc(t)} <small style="font-family:'Space Mono',monospace;font-size:13px;color:var(--muted)">${l.length}</small></h2>
    <div class="mas">${l.map(a => `<a href="${raiz}artista/${a.slug}/">${esc(a.name)}</a>`).join('')}</div>
  </section>`).join('')}
  <section>
  <h2>Raperos mexicanos por estado</h2>
  <div class="lista">${claves.map(k => `<h3>${ESTADO_PAG.has(k) ? `<a href="${raiz}estados/${slugify(k)}/" style="color:inherit;display:inline;padding:0;font-size:inherit">${esc(k)} →</a>` : esc(k)}</h3>${grupos[k].sort((x, y) => x.name.localeCompare(y.name, 'es')).map(a => `<a href="${raiz}artista/${a.slug}/">${esc(a.name)}</a>`).join('')}`).join('')}</div>
  </section>
</main>
` + pie(raiz);
}

// ── Páginas por estado: estados/<slug>/ ────────────────────────
const CSS_EST = `
.intro{font-size:17px;line-height:1.6;color:var(--body);margin:10px 0 18px}
.est-cta{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:8px}
.est-cta a{display:inline-flex;align-items:center;justify-content:center;min-height:52px;padding:0 20px;text-decoration:none;font-family:'Space Mono',monospace;font-weight:700;font-size:13px;letter-spacing:1px;text-transform:uppercase}
.est-cta .duelo{background:var(--accent2);color:#0a0a0a}
.est-cta .ghost{border:1px solid #3a3a3a;color:var(--text)}
.rk{list-style:none;margin-top:6px}
.rk li{display:grid;grid-template-columns:38px 1fr auto;gap:12px;align-items:center;padding:10px 0;border-bottom:1px solid var(--border)}
.rk .n{font-family:'Bebas Neue',sans-serif;font-size:28px;color:var(--accent);text-align:center}
.rk .nm a{font-family:'Bebas Neue',sans-serif;font-size:26px;color:var(--text);text-decoration:none;letter-spacing:.5px}
.rk .nm small{display:block;font-family:'Space Mono',monospace;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:var(--muted)}
.rk .sc{text-align:right;font-family:'Space Mono',monospace;font-size:12px;color:var(--muted);line-height:1.4}
.rk .sc b{display:block;font-family:'Bebas Neue',sans-serif;font-size:28px;color:var(--accent2);font-weight:400}
.rk .sc a{color:var(--accent2);font-weight:700;text-decoration:none}
@media(max-width:600px){.rk .nm a{font-size:22px}.rk .sc b{font-size:24px}}
`;
const limpiaCiudad = t => String(t || '').replace(/,\s*[A-Za-zÁÉÍÓÚ.]{2,6}$/, '').trim();   // "Guadalupe, NL" → "Guadalupe"
const unir = l => l.length <= 1 ? (l[0] || '') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1];
function ciudadesDe(lista) {
  const c = {};
  lista.forEach(a => { const t = limpiaCiudad(a.tags && a.tags[0]); if (t && t !== a.estado) c[t] = (c[t] || 0) + 1; });
  return Object.keys(c).sort((x, y) => c[y] - c[x] || x.localeCompare(y, 'es'));
}
function paginaEstado(estado) {
  const raiz = '../../';
  const lista = POR_ESTADO[estado];
  const sl = slugify(estado);
  const canonical = `${SITIO}/estados/${sl}/`;
  const ciudades = ciudadesDe(lista);
  const leyendas = lista.filter(a => a.tier === 'legend').length, emergentes = lista.filter(a => a.tier === 'emerging');
  const ordenados = RANK.filter(x => lista.some(a => a.slug === x.slug));
  const porSlug = Object.fromEntries(lista.map(a => [a.slug, a]));
  const zona = zonaDe(estado);   // "Monterrey y Nuevo León": así lo busca la gente
  const titulo = `Raperos de ${zona}: el ranking de los fans | RapScore MX`;
  const ciudadTxt = ciudades.slice(0, 4).join(', ');
  const ciudadFrase = ciudades.length > 4 ? ciudades.slice(0, 4).join(', ') + ' y más' : unir(ciudades);
  const tipos = [leyendas ? `${leyendas} ${leyendas === 1 ? 'es leyenda' : 'son leyendas'}` : '', emergentes.length ? `${emergentes.length} ${emergentes.length === 1 ? 'viene' : 'vienen'} subiendo` : ''].filter(Boolean);
  const descripcion = `Los mejores raperos de ${zona}: ${lista.length} en el ranking del rap mexicano${ciudadTxt ? ` (${ciudadTxt})` : ''}, ordenados por los votos de la comunidad. Escúchalos y vota por tu favorito.`;
  const leyendasL = lista.filter(a => a.tier === 'legend').map(a => a.name);
  // Respuesta directa a "¿quién es el mejor rapero de X?": el #1 de los votos, dicho con honestidad (provisional si tiene <5 votos).
  const mejorTxt = x => !x || !x.votes ? `Todavía nadie de ${estado} tiene votos en RapScore MX: la primera calificación decide quién arranca arriba.`
    : `Según los votos de la comunidad, hoy el #1 de ${estado} en RapScore MX es ${porSlug[x.slug].name}, con ${fmt(x.b.total)} de 10 (${x.votes} calificaci${x.votes === 1 ? 'ón' : 'ones'}${x.votes < FIRME ? ', lugar provisional' : ''}). No lo pone nadie de RapScore: cambia con cada voto.`;
  const ld = {
    '@context': 'https://schema.org', '@type': 'CollectionPage', name: titulo, url: canonical, description: descripcion,
    mainEntity: { '@type': 'ItemList', numberOfItems: ordenados.length, itemListElement: ordenados.map((x, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITIO}/artista/${x.slug}/`, name: porSlug[x.slug].name })) },
    breadcrumb: { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Ranking', item: SITIO + '/' },
      { '@type': 'ListItem', position: 2, name: 'Estados', item: SITIO + '/estados/' },
      { '@type': 'ListItem', position: 3, name: estado, item: canonical } ] }
  };
  const fila = (x, i) => {
    const a = porSlug[x.slug], c0 = limpiaCiudad(a.tags && a.tags[0]), lugar = (c0 && c0 !== estado) ? c0 : '';
    const extra = [lugar, TIER[a.tier]].filter(Boolean).join(' · ');
    const sc = x.votes ? `<b>${fmt(x.b.total)}</b>${x.votes} voto${x.votes === 1 ? '' : 's'}${x.votes < FIRME ? ' · prov.' : ''}` : `<a href="${raiz}ranking/?calificar=${x.slug}" data-track="estado_calificar">Califica</a>`;
    return `<li data-slug="${x.slug}"><span class="n">${i + 1}</span><span class="nm"><a href="${raiz}artista/${x.slug}/">${esc(a.name)}</a>${extra ? `<small>${esc(extra)}</small>` : ''}</span><span class="sc">${sc}</span></li>`;
  };
  const otros = [...ESTADO_PAG].filter(e => e !== estado).sort((x, y) => x.localeCompare(y, 'es'));
  const top2 = ordenados.slice(0, 2).map(x => x.slug);
  return head({ titulo, descripcion, canonical, imagen: `${SITIO}/images/og-rapscore.jpg`, raiz, ld, seccion: 'estado', ogType: 'website', css: CSS_EST }) + `<main>
  <p class="migas"><a href="${raiz}ranking/">Ranking</a> › <a href="${raiz}estados/">Estados</a> › ${esc(estado)}</p>
  <h1>Los mejores raperos de ${esc(zona)}</h1>
  <p class="intro">${lista.length} raperos de ${esc(estado)} en RapScore MX${ciudadFrase ? `, de ${esc(ciudadFrase)}` : ''}.${tipos.length ? ` ${esc(unir(tipos)).replace(/^./, c => c.toUpperCase())}.` : ''} El orden no lo pone nadie de RapScore: sale de las calificaciones de la comunidad. Con menos de ${FIRME} votos, el lugar es provisional.</p>
  <div class="est-cta">
    <a class="duelo" id="eDuelo" href="${raiz}ranking/?duelo=${top2.join('__')}#duelo" data-track="estado_duelo">Vota un duelo de ${esc(estado)}</a>
    <a class="ghost" href="${raiz}ranking/#votar" data-track="estado_votar">Califica en el ranking</a>
  </div>
  <section>
    <h2>Ranking de ${esc(estado)}</h2>
    <ol class="rk" id="eRank">${ordenados.map(fila).join('')}</ol>
    <p class="nota">Con pocos votos el número se acerca al promedio de todo el sitio, para que una sola persona no mande a nadie al #1. <span id="eFuente"></span></p>
  </section>
  <section>
    <h2>¿Quién es el mejor rapero de ${esc(zona)}?</h2>
    <p class="bio" id="eMejor">${esc(mejorTxt(ordenados[0]))}</p>
    ${leyendasL.length ? `<p class="bio" style="margin-top:10px">Entre las leyendas de ${esc(estado)} en el ranking ${leyendasL.length === 1 ? 'está' : 'están'} ${esc(yLista(leyendasL))}.${estado === 'Nuevo León' ? ' Monterrey puso al rap mexicano en el mapa en los 90: lo cuenta la <a href="' + raiz + 'historia/">historia del rap mexicano</a>.' : ''}</p>` : ''}
  </section>
  ${emergentes.length ? `<section>
    <h2>Vienen subiendo en ${esc(estado)}</h2>
    <div class="mas">${emergentes.map(a => `<a href="${raiz}artista/${a.slug}/">${esc(a.name)}</a>`).join('')}</div>
  </section>` : ''}
  <section>
    <h2>¿Falta alguien de ${esc(estado)}?</h2>
    <p class="bio">Propón a un rapero de tu estado desde <a href="${raiz}ranking/#votar">Votar → "¿Falta algún rapero?"</a>. Lo revisamos y, si cumple, entra al ranking.</p>
  </section>
  <section>
    <h2>Otros estados</h2>
    <div class="mas">${otros.map(e => `<a href="${raiz}estados/${slugify(e)}/">${esc(e)}</a>`).join('')}<a href="${raiz}artista/">Todos los raperos</a></div>
  </section>
</main>
<script>
(function(){
${CALC}
var ORDEN=${JSON.stringify(ORDEN)},MIOS=${JSON.stringify(lista.map(a => a.slug))},EST=${JSON.stringify(estado)},NOMBRES=${JSON.stringify(Object.fromEntries(lista.map(a => [a.slug, a.name])))};
window.rsTrack&&rsTrack('state_page_view',{estado:EST});
// Duelo: dos raperos del estado al azar, para que el botón no lleve siempre a la misma pareja.
var d=MIOS.slice().sort(function(){return Math.random()-.5;}).slice(0,2);
if(d.length===2)document.getElementById('eDuelo').href='../../ranking/?duelo='+d[0]+'__'+d[1]+'#duelo';
fetch('../../datos/ranking.json',{cache:'no-cache'}).then(function(r){return r.ok?r.json():null;}).then(function(j){
  if(!j||!j.stats)return;
  var l=rsRank(ORDEN,j.stats).filter(function(x){return MIOS.indexOf(x.slug)>=0;});
  var ol=document.getElementById('eRank'),items={};
  [].forEach.call(ol.children,function(li){items[li.getAttribute('data-slug')]=li;});
  l.forEach(function(x,i){var li=items[x.slug];if(!li)return;li.querySelector('.n').textContent=i+1;
    if(x.votes){li.querySelector('.sc').innerHTML='<b>'+(x.b.total/10).toFixed(1)+'</b>'+x.votes+' voto'+(x.votes===1?'':'s')+(x.votes<FIRME?' · prov.':'');}
    ol.appendChild(li);});
  var t=l[0],m=document.getElementById('eMejor');
  if(m&&t&&t.votes)m.textContent='Según los votos de la comunidad, hoy el #1 de '+EST+' en RapScore MX es '+NOMBRES[t.slug]+', con '+(t.b.total/10).toFixed(1)+' de 10 ('+t.votes+' calificaci'+(t.votes===1?'ón':'ones')+(t.votes<FIRME?', lugar provisional':'')+'). No lo pone nadie de RapScore: cambia con cada voto.';
  document.getElementById('eFuente').textContent='Los números se actualizan cada 30 min.';
}).catch(function(){});
})();
</script>
` + pie(raiz);
}
function paginaEstados() {
  const raiz = '../';
  const canonical = `${SITIO}/estados/`;
  const titulo = 'Raperos mexicanos por estado: rankings de los fans | RapScore MX';
  const descripcion = 'Los mejores raperos de cada estado de México según los votos de la comunidad: Nuevo León, Chiapas, CDMX, Jalisco y más.';
  const lista = [...ESTADO_PAG].sort((x, y) => POR_ESTADO[y].length - POR_ESTADO[x].length);
  const ld = { '@context': 'https://schema.org', '@type': 'CollectionPage', name: titulo, url: canonical };
  return head({ titulo, descripcion, canonical, imagen: `${SITIO}/images/og-rapscore.jpg`, raiz, ld, seccion: 'estado', ogType: 'website' }) + `<main>
  <p class="migas"><a href="${raiz}ranking/">Ranking</a> › Estados</p>
  <h1>Rap mexicano por estado</h1>
  <p class="lugar" style="margin-bottom:14px">El ranking de cada estado lo deciden los votos de la comunidad. Aquí están los estados con ${MIN_EST} raperos o más; el resto está en <a href="${raiz}artista/">todos los raperos</a>.</p>
  <div class="mas">${lista.map(e => `<a href="${raiz}estados/${slugify(e)}/">Raperos de ${esc(zonaDe(e))} · ${POR_ESTADO[e].length}</a>`).join('')}</div>
</main>
` + pie(raiz);
}

// ── Historia del rap mexicano: historia/ ────────────────────────
// Texto propio (nada copiado). Cada época lleva sus fuentes. Los nombres del roster enlazan a su ficha.
const HISTORIA = [
  { anio: 'Años 80', titulo: 'Llega la cultura', texto: 'El hip hop entra a México desde Estados Unidos con sus cuatro elementos: grafiti, breakdance, DJ y MC. En el norte llega sobre todo de la mano de la migración de ida y vuelta, que trae casetes de rap underground y chicano; en la capital, por jóvenes que lo conocieron del otro lado y armaron sus propios crews.', artistas: [], fuentes: [
    ['Red Bull: los protagonistas del rap mexicano (2017)', 'https://www.redbull.com/int-es/historia-del-rap-en-mexico-grupos-mc'],
    ['Redalyc: el rap en Monterrey y la migración de retorno', 'https://www.redalyc.org/journal/5519/551957377005/551957377005.pdf'],
    ['Tesis UNAM: el hip hop en la Ciudad de México', 'https://ru.dgb.unam.mx/bitstream/20.500.14330/TES01000775733/3/0775733.pdf'] ] },
  { anio: 'Finales de los 80 – inicio de los 90', titulo: 'Los pioneros', texto: 'Sindicato del Terror (SDT) y 4to del Tren aparecen como los primeros grupos de rap hecho en México. Sin apoyo de las grandes disqueras, se autoeditaban. 4to del Tren hizo rap de protesta, sobre drogas, corrupción y pobreza. Las fuentes no coinciden en las fechas exactas: un estudio académico ubica a los primeros grupos a mediados de los 80 y menciona "Real música rap" (1991) como el primer álbum de SDT.', artistas: [], fuentes: [
    ['Red Bull (2017)', 'https://www.redbull.com/int-es/historia-del-rap-en-mexico-grupos-mc'],
    ['Capítulo académico sobre el rap mexicano (Iberoamericana)', 'https://iberoweb.azurewebsites.net/capitulos/9783968696263_007.pdf'],
    ['Mexicanist: Mexican rap', 'https://mexicanist.com/l/mexican-rap'] ] },
  { anio: '1996 – 2003', titulo: 'Monterrey pone al rap en el mapa', texto: 'En Monterrey se forma Control Machete en 1996: Fermín IV, Pato Machete y Toy Selectah. Su debut, Mucho Barato, vende más de 100 mil copias en México y lleva el rap mexicano a toda Latinoamérica. Fue parte de la Avanzada Regia, el movimiento de bandas regias de los 90 que rompió con la idea de que todo tenía que salir de la capital. En La Laguna, Caballeros del Plan G, con Serko Fu, sacaba un rap del norte distinto al chicano.', artistas: ['control-machete', 'fermin-iv', 'pato-machete', 'serko-fu'], fuentes: [
    ['Wikipedia: Control Machete', 'https://en.wikipedia.org/wiki/Control_Machete'],
    ['Posta: ¿qué fue la Avanzada Regia?', 'https://www.posta.com.mx/nuevoleon/avanzada-regia-que-fue-del-movimiento-de-grupos-como-el-gran-silencio/vl1621270'],
    ['Red Bull (2017)', 'https://www.redbull.com/int-es/historia-del-rap-en-mexico-grupos-mc'] ] },
  { anio: 'Finales de los 90 – 2000s', titulo: 'La escena independiente de la capital', texto: 'En la Ciudad de México crece una escena que se mueve sola: La Vieja Guardia junta a MCs y grupos capitalinos (MC Luka sigue en el crew), y el compilado Emergiendo, publicado desde 1999, se vuelve una vitrina para el rap independiente. De esa época también salen Petate Funky y la velocidad de Big Metra.', artistas: ['mc-luka', 'big-metra'], fuentes: [
    ['Vice: La Vieja Guardia (2016)', 'https://www.vice.com/es/article/vieja-guardia-primero-mi-familia-video-junio-2016/'],
    ['Red Bull (2017)', 'https://www.redbull.com/int-es/historia-del-rap-en-mexico-grupos-mc'] ] },
  { anio: '2003', titulo: 'Cartel de Santa y el rap de barrio', texto: 'Desde Santa Catarina, Nuevo León, Cartel de Santa (formado en 1996 alrededor de Babo) lanza su primer disco en 2003 con una disquera grande. El rap crudo de barrio llega a todo el país y abre camino para una generación entera, incluido Dharius, que fue parte del grupo.', artistas: ['cartel-de-santa', 'babo', 'dharius'], fuentes: [
    ['Wikipedia: Cartel de Santa (álbum)', 'https://en.wikipedia.org/wiki/Cartel_de_Santa_(album)'],
    ['La Jornada (2004)', 'https://www.jornada.com.mx/2004/07/31/17an1esp.php?printver=1'] ] },
  { anio: '2005 – hoy', titulo: 'La era de las batallas', texto: 'Red Bull Batalla de los Gallos arranca en octubre de 2005 y Eric El Niño representa a México en la primera edición. Desde entonces el freestyle mexicano se vuelve potencia: Rapder gana la final internacional de 2020, Aczino se convierte en 2021 en el primer bicampeón internacional y Fat Tony es bicampeón nacional en 2026.', artistas: ['eric-el-nino', 'aczino', 'rapder'], fuentes: [
    ['Wikipedia: Red Bull Batalla de los Gallos', 'https://en.wikipedia.org/wiki/Red_Bull_Batalla_de_los_Gallos'],
    ['Mediotiempo: Aczino, primer bicampeón (2021)', 'https://www.mediotiempo.com/otros-mundos/red-bull-batalla-de-gallos-final-internacional-2021'],
    ['Red Bull: Fat Tony bicampeón nacional (2026)', 'https://www.redbull.com/mx-es/fat-tony-campeon-red-bull-batalla-mexico-2026-2027'] ] },
  { anio: '2010s – hoy', titulo: 'La nueva escuela', texto: 'Una generación que creció oyendo a Control Machete y Cartel de Santa llena conciertos y plataformas: Gera MX desde San Nicolás de los Garza, Alemán desde Baja California Sur, C-Kan desde Guadalajara y Santa Fe Klan desde Guanajuato, que empezó en 2017 y llegó a millones de oyentes al mes. Mezclan rap con cumbia, regional mexicano y trap sin pedir permiso.', artistas: ['gera-mx', 'aleman', 'c-kan', 'santa-fe-klan', 'lefty-sm', 'millonario'], fuentes: [
    ['Rolling Stone en Español: Gera MX', 'https://es.rollingstone.com/promesas-cumplidas-gera-mx/'],
    ['Spotify Newsroom: hip hop mexicano', 'https://newsroom.spotify.com/tag/mexican-hip-hop/'],
    ['Rolling Stone en Español: Santa Fe Klan (2022)', 'https://es.rollingstone.com/pr-santa-fe-klan/'] ] },
];
const CSS_HIS = `
.linea-t{list-style:none;margin-top:22px;border-left:3px solid var(--accent);padding-left:20px}
.linea-t li{position:relative;margin-bottom:34px}
.linea-t li::before{content:'';position:absolute;left:-29px;top:6px;width:15px;height:15px;background:var(--bg);border:3px solid var(--accent2);border-radius:50%}
.anio{font-family:'Space Mono',monospace;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:var(--accent2)}
.linea-t h2{margin:4px 0 8px}
.fuentes{font-size:13px;color:var(--muted);margin-top:10px;line-height:1.6}
.fuentes a{color:var(--muted)}
`;
function paginaHistoria() {
  const raiz = '../';
  const canonical = `${SITIO}/historia/`;
  const titulo = 'Historia del rap mexicano: de los pioneros a la nueva escuela | RapScore MX';
  const descripcion = 'La historia del rap mexicano en 7 etapas: los pioneros, Control Machete y la Avanzada Regia, la Vieja Guardia, Cartel de Santa, la era de las batallas y la nueva escuela. Con fuentes.';
  const nombre = sl => (ARTISTAS.find(a => a.slug === sl) || {}).name;
  const ld = { '@context': 'https://schema.org', '@type': 'Article', headline: 'Historia del rap mexicano', description: descripcion, url: canonical, inLanguage: 'es-MX',
    publisher: { '@type': 'Organization', name: 'RapScore MX', url: SITIO + '/' }, dateModified: new Date().toISOString().slice(0, 10) };
  return head({ titulo, descripcion, canonical, imagen: `${SITIO}/images/og-rapscore.jpg`, raiz, ld, seccion: 'historia', ogType: 'article', css: CSS_EST + CSS_HIS }) + `<main>
  <p class="migas"><a href="${raiz}ranking/">Ranking</a> › Historia</p>
  <h1>Historia del rap mexicano</h1>
  <p class="intro">Una línea de tiempo corta para entender de dónde viene cada nombre del ranking. No pretende contarlo todo: cada etapa trae sus fuentes y, si ves un error o falta alguien, avísanos desde el buzón de sugerencias del sitio.</p>
  <ol class="linea-t">${HISTORIA.map(e => {
    const links = e.artistas.filter(sl => nombre(sl));
    return `<li><span class="anio">${esc(e.anio)}</span><h2>${esc(e.titulo)}</h2><p class="bio">${esc(e.texto)}</p>${links.length ? `<div class="mas" style="margin-top:12px">${links.map(sl => `<a href="${raiz}artista/${sl}/">${esc(nombre(sl))}</a>`).join('')}</div>` : ''}<p class="fuentes">Fuentes: ${e.fuentes.map(f => `<a href="${esc(f[1])}" target="_blank" rel="noopener">${esc(f[0])}</a>`).join(' · ')}</p></li>`;
  }).join('')}</ol>
  <section>
    <h2>¿Quién fue el primer rapero mexicano?</h2>
    <p class="bio">No hay un solo nombre. Las fuentes de esta página señalan a <b>Sindicato del Terror (SDT)</b> y <b>4to del Tren</b> como los primeros grupos de rap hecho en México, entre finales de los 80 y el inicio de los 90, y mencionan "Real música rap" (1991), de SDT, como uno de los primeros discos. Las fechas exactas no coinciden entre fuentes (ver la etapa "Los pioneros"). El rap mexicano llegó a todo el país después, con Control Machete en 1996.</p>
  </section>
  <section>
    <h2>¿Quién sigue en la historia?</h2>
    <p class="bio">El siguiente capítulo lo escriben los votos. Entra a un duelo o califica a tus raperos en el ranking.</p>
    <div class="est-cta" style="margin-top:14px">
      <a class="duelo" href="${raiz}ranking/#duelo" data-track="historia_duelo">Vota un duelo</a>
      <a class="ghost" href="${raiz}estados/" data-track="historia_estados">Rap por estado</a>
    </div>
  </section>
</main>
` + pie(raiz);
}

// ── Bloque de texto en la portada (index.html, entre las marcas SEO-PORTADA) ──
// GSC dic 2026: ~235 impresiones de "mejor rapero mexicano" / "quién es el mejor…" con 2 clics, y la portada no
// tenía ni un nombre en el HTML (el Top 5 lo dibuja JavaScript). Este bloque deja nombres y links reales en el HTML;
// nhRenderSeo() en index.html lo vuelve a pintar con los votos frescos. No editar a mano entre las marcas.
const MARCA_INI = '<!-- SEO-PORTADA:INICIO', MARCA_FIN = '<!-- SEO-PORTADA:FIN -->';
function bloquePortada() {
  const top = RANK.slice(0, 10).map(x => ARTISTAS.find(a => a.slug === x.slug) && { ...x, a: ARTISTAS.find(a => a.slug === x.slug) });
  const t = top[0];
  const best = t && t.votes
    ? `Depende de a quién le preguntes. En RapScore MX no lo decide un jurado: lo deciden los fans con sus votos. Hoy el #1 es <a href="../artista/${t.slug}/">${esc(t.a.name)}</a>${origen(t.a).texto ? `, de ${esc(origen(t.a).texto)}` : ''}, con ${fmt(t.total)} de 10 (${t.votes} calificaci${t.votes === 1 ? 'ón' : 'ones'}${t.votes < FIRME ? ', lugar provisional' : ''}). Si no estás de acuerdo, tu voto lo puede mover.`
    : 'Depende de a quién le preguntes. En RapScore MX no lo decide un jurado: lo deciden los fans con sus votos.';
  const leyendas = ARTISTAS.filter(a => a.tier === 'legend').slice(0, 8);
  const estados = [...ESTADO_PAG].sort((x, y) => POR_ESTADO[y].length - POR_ESTADO[x].length);
  return `${MARCA_INI} (lo genera artista/fuente/build.js; no editar a mano) -->
<section class="nh-seo home-only" aria-labelledby="nhSeoTitle">
  <div class="nh-head"><h2 id="nhSeoTitle">¿Quién es el mejor rapero mexicano?</h2></div>
  <p class="nh-seo-p" id="nhBest">${best}</p>
  <h3>Top 10 de raperos mexicanos según los fans</h3>
  <ol class="nh-seo-top" id="nhTop10">${top.map(x => `<li><a href="../artista/${x.slug}/">${esc(x.a.name)}</a><span>${esc(origen(x.a).texto)}</span></li>`).join('')}</ol>
  <p class="nh-seo-p">Entre las leyendas del rap mexicano en el ranking están ${leyendas.map(a => `<a href="../artista/${a.slug}/">${esc(a.name)}</a>`).join(', ').replace(/, (?=[^,]*$)/, ' y ')}. Para saber de dónde viene cada uno, lee la <a href="../historia/">historia del rap mexicano</a>.</p>
  <h3>Raperos mexicanos por estado</h3>
  <div class="nh-seo-links">${estados.map(e => `<a href="../estados/${slugify(e)}/">Raperos de ${esc(zonaDe(e))}</a>`).join('')}</div>
  <p class="nh-seo-p"><a class="nh-seo-all" href="../artista/" data-track="home_lista_raperos">Lista completa de raperos mexicanos (${ARTISTAS.length}) →</a></p>
</section>
${MARCA_FIN}`;
}

// ── Escribir ────────────────────────────────────────────────────
{
  const i = html.indexOf(MARCA_INI), j = html.indexOf(MARCA_FIN);
  if (i < 0 || j < i) throw new Error('No encontré las marcas SEO-PORTADA en index.html');
  fs.writeFileSync(path.join(RAIZ, 'ranking', 'index.html'), html.slice(0, i) + bloquePortada() + html.slice(j + MARCA_FIN.length));
  console.log('Portada: bloque SEO actualizado en index.html.');
}
const DIR = path.join(RAIZ, 'artista');
const vivos = new Set(ARTISTAS.map(a => a.slug));
// Borra fichas de raperos que ya no están en el roster
fs.readdirSync(DIR, { withFileTypes: true })
  .filter(d => d.isDirectory() && d.name !== 'fuente' && !vivos.has(d.name))
  .forEach(d => { fs.rmSync(path.join(DIR, d.name), { recursive: true }); console.log('Borrada: artista/' + d.name + '/'); });
ARTISTAS.forEach(a => {
  fs.mkdirSync(path.join(DIR, a.slug), { recursive: true });
  fs.writeFileSync(path.join(DIR, a.slug, 'index.html'), paginaArtista(a));
});
fs.writeFileSync(path.join(DIR, 'index.html'), paginaLista());
const DIR_EST = path.join(RAIZ, 'estados');
fs.mkdirSync(DIR_EST, { recursive: true });
const estVivos = new Set([...ESTADO_PAG].map(e => slugify(e)));
fs.readdirSync(DIR_EST, { withFileTypes: true })
  .filter(d => d.isDirectory() && !estVivos.has(d.name))
  .forEach(d => { fs.rmSync(path.join(DIR_EST, d.name), { recursive: true }); console.log('Borrada: estados/' + d.name + '/'); });
[...ESTADO_PAG].forEach(e => {
  fs.mkdirSync(path.join(DIR_EST, slugify(e)), { recursive: true });
  fs.writeFileSync(path.join(DIR_EST, slugify(e), 'index.html'), paginaEstado(e));
});
fs.writeFileSync(path.join(DIR_EST, 'index.html'), paginaEstados());
fs.mkdirSync(path.join(RAIZ, 'historia'), { recursive: true });
fs.writeFileSync(path.join(RAIZ, 'historia', 'index.html'), paginaHistoria());
console.log('Historia: historia/index.html.');
console.log(`Estados: ${ESTADO_PAG.size} páginas (${[...ESTADO_PAG].join(', ')}) + estados/index.html.`);
// Lista para generar las imágenes para redes (og-servidor.py + og.html)
fs.writeFileSync(path.join(__dirname, 'og-datos.json'), JSON.stringify(ARTISTAS.map(a => ({ slug: a.slug, name: a.name, lugar: lugarDe(a), tier: a.tier }))));
const sinOg = ARTISTAS.filter(a => !fs.existsSync(path.join(DIR, a.slug, 'og.jpg'))).length;
console.log(`Fichas: ${ARTISTAS.length} raperos + artista/index.html.${sinOg ? ` Faltan ${sinOg} imágenes para redes: corre python artista/fuente/og-servidor.py` : ''}`);
