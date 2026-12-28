{
'use strict';
const ROOT = '{{ROOT}}';
const VP = /*VP*/false;   // copia de vista previa: al compartir no manda la URL pública
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const track = (n, p) => { try { window.rsTrack && window.rsTrack(n, p || {}); } catch (e) {} };
const store = {   // mismas llaves rp-* que /rima/: los días y la racha se comparten
  get(k, d) { try { const v = localStorage.getItem('rp-' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('rp-' + k, JSON.stringify(v)); } catch (e) {} }
};
const UA = navigator.userAgent || '';
const IN_APP = /FBAN|FBAV|FB_IAB|FBIOS|Instagram|TikTok|musical_ly|Bytedance|Line\//i.test(UA) ? 'yes' : 'no';
const qs = new URLSearchParams(location.search);
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const GRANDE = matchMedia('(min-width:700px) and (min-height:520px)');   // tablet, computadora o tele: la misma medida que en app.css. En celular nada de esto corre

/* ── fechas, azar y reto del día ── */
const pad = n => String(n).padStart(2, '0');
const fecha = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const RETO_0 = new Date(2026, 11, 21);
const retoN = () => Math.max(1, Math.floor((new Date(new Date().toDateString()) - RETO_0) / 864e5) + 1);
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hash(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const mezclar = (a, r = Math.random) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const mmss = t => Math.floor(Math.round(t) / 60) + ':' + pad(Math.round(t) % 60);
function racha() {
  const set = new Set(store.get('dias', [])), d = new Date(); let n = 0;
  if (!set.has(fecha(d))) d.setDate(d.getDate() - 1);
  while (set.has(fecha(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/* meta de la semana: 3 días distintos, de lunes a domingo, con la fecha del celular. Solo si este navegador sí guarda. */
const META = 3, guarda = (() => { try { localStorage.setItem('rp-x', '1'); localStorage.removeItem('rp-x'); return true; } catch (e) { return false; } })();
function pintarSemana(caja) {
  const set = new Set(store.get('dias', [])), hoy = fecha(), d = new Date(); d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  let n = 0; const dias = ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(l => { const f = fecha(d), si = set.has(f); d.setDate(d.getDate() + 1); if (si) n++; return '<i class="' + (si ? 'si' : '') + (f === hoy ? ' hoy' : '') + '">' + l + '</i>'; }).join('');
  caja.hidden = !guarda || !store.get('rondas', 0);
  caja.innerHTML = '<p>' + (n >= META ? 'Meta cumplida: ' + n + ' días esta semana' : n + ' de ' + META + ' días esta semana') + '</p><div aria-hidden="true">' + dias + '</div>';
}

/* ── paquetes de palabras ──
   Dos tipos, como los dos reels: "riman" = familias de 4 que riman entre sí (tablero calle/valle/falle);
   "sueltas" = cae una sola y la persona le busca rima (¿Aguantas 32 barras?). */
const FS = window.Freestyle || null, FAM = window.RimaPalabras.FAMILIAS;
const partir = o => Object.values(o).map(l => l.split(',').map(w => w.trim()));
const suelto = f => (FS ? FS.BANK : []).filter(x => !/\s/.test(x.w) && x.w.length <= 12 && f(x)).map(x => x.w);
const corta = (l, n) => l.filter(w => w.length <= n), masLargas = l => l.slice().sort((a, b) => b.length - a.length).slice(0, 6);
const esdrujulas = () => { const f = Object.assign({}, FAM[3]); delete f.az; return partir(f); };   // -az no son esdrújulas
// Reto Extremo, de Fácil a Difícil: grupos de 4 palabras del mismo tema; de cada grupo salen 1, 2 o 3 y la última siempre es la cuarta. En Imposible salen familias que riman (EXTREMO_RIMA).
// Los primeros ocho son los del reel (RapScoreMX-Reto-Extremo-01). Palabras de 7 letras o menos y ninguna repetida entre grupos.
const EXTREMO = ['fuego,hielo,humo,ceniza', 'barrio,muro,pinta,asfalto', 'ruido,eco,ritmo,vinilo', 'sombra,luna,lobo,noche', 'golpe,sudor,miedo,coraje', 'tinta,papel,verso,verdad', 'rayo,lluvia,trueno,calma', 'sueño,salto,cielo,gloria',
  'calle,poste,cable,esquina', 'maíz,comal,salsa,limón', 'ring,guante,campana,lona', 'tren,vagón,túnel,destino', 'mar,ola,ancla,puerto', 'reloj,prisa,siglo,minuto', 'rey,trono,reino,corona', 'llave,puerta,candado,casa',
  'piedra,polvo,cerro,cumbre', 'espejo,cara,máscara,mentira', 'carta,beso,adiós,herida', 'dado,premio,apuesta,suerte'].map(l => l.split(','));
const EXTREMO_RIMA = partir(FAM[1]).concat(partir(FAM[2])).map(l => corta(l, 7)).filter(l => l.length >= 4);
const PACKS = [
  { id: 'faciles',    tipo: 'riman',   nom: 'Rimas fáciles',      ej: 'canción, corazón, razón',    fams: partir(FAM[1]) },
  { id: 'colmillo',   tipo: 'riman',   nom: 'Rimas con colmillo', ej: 'memoria, historia, gloria',  fams: partir(FAM[2]) },
  { id: 'cortas',     tipo: 'riman',   nom: 'Rimas cortas',       ej: 'vida, salida, medida',       fams: partir(FAM[1]).map(l => corta(l, 7)) },
  { id: 'largas',     tipo: 'riman',   nom: 'Rimas largas',       ej: 'sombrero, verdadero, llavero', fams: partir(FAM[1]).map(masLargas) },
  { id: 'esdrujulas', tipo: 'riman',   nom: 'Rimas esdrújulas',   ej: 'poético, magnético, genético', fams: esdrujulas() },
  { id: 'todo',       tipo: 'sueltas', nom: 'De todo',            ej: ['casa, fuego, barrio', 'espejo, silencio, frontera', 'paradoja, espejismo, vértigo'], tema: () => true },
  { id: 'mexico',     tipo: 'sueltas', nom: 'Puro México',        ej: ['nopal, cumbia, elote', 'catrina, charro, ofrenda', 'huachicol, chilango, Malinche'], tema: x => x.cat === 'mex' },
  { id: 'barrio',     tipo: 'sueltas', nom: 'Barrio y ciudad',    ej: ['esquina, cancha, azotea', 'volcán, frontera, vecindad', 'rascacielos, inframundo'], tema: x => x.cat === 'lug' },
  { id: 'sentir',     tipo: 'sueltas', nom: 'Sentimientos',       ej: ['amor, rabia, orgullo', 'rencor, nostalgia, ternura', 'empatía, obsesión, vanidad'], tema: x => x.cat === 'emo' },
  { id: 'imposible',  tipo: 'sueltas', nom: 'Puras esdrújulas',   ej: 'poético, magnético, irónico', pal: esdrujulas().flat() },
  { id: 'extremo',    tipo: 'escalera', nom: 'Reto Extremo',      ej: 'fuego, hielo, humo, ceniza', fams: EXTREMO },
  { id: 'libre',      tipo: 'libre',   nom: 'Libre',              ej: 'sin palabras, solo el beat', pal: [] },
];
const DURS = [16, 32, 64], CADAS = [4, 2, 1], NIVELES = ['Fácil', 'Medio', 'Difícil', 'Imposible'];

/* ── modalidades ── una lámina por modalidad en la portada; el color la acompaña en la ronda y el cierre.
   c = color, t = texto encima, h = el mismo color apagado (barras ya hechas). niv = se elige primero la mecánica y luego la dificultad (idea de Adn, 23 dic 2026): d y ayuda cambian con el nivel (1 a 4). pals = [paquete, nombre corto], se elige en Ajustar.
   uno = siempre va una palabra por barra (no se ajusta); previo = barras de beat antes de empezar, además de la cuenta; ayuda = línea que sale la primera vez en esa modalidad. */
//   Rima y Palabra suelta: el nivel cambia las palabras, de cortas a esdrújulas. Memoria: cuántas de cada 4 se esconden. Reto Extremo: cuántas palabras fijas trae cada vuelta de 4 barras.
const cadaDe = c => c === 1 ? 'cada barra' : 'cada ' + c + ' barras';
const MODOS = [
  { id: 'rima',      nom: 'Rima la palabra', niv: true, d: (c, n) => (['Te doy palabras cortas que riman.', 'Te doy palabras más largas que riman.', 'Te doy rimas con colmillo.', 'Te doy puras esdrújulas que riman.'][n - 1]) + ' Cierra ' + cadaDe(c) + ' con una.', c: '#E51D32', t: '#fff', h: '#5A0F18', pose: 'escucha' },
  { id: 'memoria',   nom: 'Modo Memoria',    niv: true, d: (c, n) => (n === 1 ? 'Se esconde 1 de cada 4 palabras. Dila' : n < 4 ? 'Se esconden ' + n + ' de cada 4 palabras. Dilas' : 'Se esconden las 4 palabras. Dilas') + ' de memoria.', c: '#22D3EE', t: '#000', h: '#5C4800', pose: 'marca', uno: true, previo: 1,
    ayuda: n => n < 4 ? 'Donde sale ?, di la palabra que recuerdas.' : 'Las palabras se esconden. Di cada una cuando caiga la pelota.', pals: [['faciles', 'Fáciles'], ['colmillo', 'Con colmillo']] },
  { id: 'extremo',   nom: 'Reto Extremo',    niv: true, d: (c, n) => ['Una palabra cierra cada 4 barras. Atínale.', 'Dos palabras cada 4 barras. Una cierra y la otra cambia de lugar.', 'Tres palabras cada 4 barras. Una cierra y dos cambian de lugar.', 'Cuatro que riman: caen en el 1, luego en el 2, el 3 y el 4.'][n - 1], c: '#C5FF22', t: '#000', h: '#3F5210', pose: 'senala', uno: true, ayuda: () => 'Di cada palabra justo cuando la toque la pelota.' },
  { id: 'reto',      nom: 'Reto del\u00a0día',    d: () => 'Hoy a todos nos tocan las mismas palabras.', c: '#FFC700', t: '#000', h: '#5C4800', pose: 'ofrece' },
  { id: 'suelta',    nom: 'Palabra suelta',  niv: true, d: (c, n) => (n < 4 ? 'Cae una palabra ' : 'Cae una esdrújula ') + cadaDe(c) + '. Tú le buscas las rimas.', c: '#19C463', t: '#000', h: '#0A4A26', pose: 'senala', pals: [['todo', 'De todo'], ['mexico', 'México'], ['barrio', 'Barrio'], ['sentir', 'Emociones']] },
  { id: 'libre',     nom: 'Libre',           d: () => 'Sin palabras. Solo el beat, y yo llevo la cuenta.', c: '#FFFFFF', t: '#000', h: '#4A4A4A', pose: 'escucha' },
];

/* ── ajustes ── nv = último nivel de cada modalidad; cadaR / cadaS: cada cuántas barras cambia la palabra en Rima y en Palabra suelta; pS / pM: palabras de Palabra suelta y de Modo Memoria; durM: duración de Modo Memoria (de inicio 16 barras, como el reel) */
const S = Object.assign({ beat: 'vinyl-battle', modo: 'rima', pS: 'todo', pM: 'faciles', dur: 32, durM: 16, cadaR: 1, cadaS: 4 }, store.get('hub2', {}));
S.nv = Object.assign({ rima: 1, memoria: 1, extremo: 1, suelta: 1 }, S.nv);
if (S.modo === 'imposible') { S.modo = 'suelta'; S.nv.suelta = 4; }   // era modalidad hasta el 23 dic 2026
/* Links. Los de antes de los niveles siguen abriendo lo mismo que ofrecían: ?pack=…, ?modo=imposible, y Memoria o Reto Extremo sin nivel = Imposible, que es como salieron. */
const LK = { modo: qs.get('modo'), pack: qs.get('pack'), nivel: [1, 2, 3, 4].includes(+qs.get('nivel')) ? +qs.get('nivel') : 0 };
if (LK.modo === 'imposible' || LK.pack === 'imposible') { LK.modo = 'suelta'; LK.pack = ''; LK.nivel = 4; }
if (['extremo', 'libre'].includes(LK.pack) && !LK.modo) LK.modo = LK.pack;
if (['faciles', 'colmillo'].includes(LK.pack) && !LK.modo) { LK.modo = 'rima'; LK.nivel = LK.nivel || (LK.pack === 'colmillo' ? 3 : 1); }
if (['mexico', 'barrio', 'sentir', 'todo'].includes(LK.pack)) { LK.modo = 'suelta'; S.pS = LK.pack; LK.nivel = LK.nivel || 1; }
if (!LK.modo && qs.get('reto')) LK.modo = 'reto';
const conLink = MODOS.some(m => m.id === LK.modo);   // llegó con la configuración de alguien: no se le manda a la lección
if (conLink) {
  S.modo = LK.modo; if (LK.modo === 'memoria' && LK.pack) S.pM = LK.pack;
  if (S.nv[LK.modo]) S.nv[LK.modo] = LK.nivel || (['memoria', 'extremo'].includes(LK.modo) ? 4 : S.nv[LK.modo]);
}
if (!['faciles', 'colmillo'].includes(S.pM)) S.pM = 'faciles'; if (!['todo', 'mexico', 'barrio', 'sentir'].includes(S.pS)) S.pS = 'todo';
const modoAct = () => MODOS.find(m => m.id === S.modo) || MODOS[0], nivel = (m = S.modo) => S.nv[m] || 0;   // 0 = esa modalidad no lleva niveles
const packDe = m => PACKS.find(p => p.id === (m === 'suelta' ? nivel(m) === 4 ? 'imposible' : S.pS : m === 'libre' || m === 'extremo' ? m : m === 'memoria' ? S.pM : m === 'reto' ? PACKS[(retoN() - 1) % 2].id : ['cortas', 'largas', 'colmillo', 'esdrujulas'][(nivel(m) || 1) - 1]));
const pack = () => packDe(S.modo), ejDe = m => { const e = packDe(m).ej; return m === 'extremo' ? nivel(m) < 4 ? 'fuego, hielo, humo, ceniza' : 'talento, cemento, viento, aliento' : Array.isArray(e) ? e[nivel(m) - 1] : e; };
const cada = () => modoAct().uno ? 1 : pack().tipo === 'riman' ? S.cadaR : S.cadaS;
const ponCada = v => { if (!modoAct().uno) S[pack().tipo === 'riman' ? 'cadaR' : 'cadaS'] = v; };
const cualDur = () => S.modo === 'memoria' ? 'durM' : 'dur', ponDur = v => { S[cualDur()] = v; };
if (DURS.includes(+qs.get('dur'))) ponDur(+qs.get('dur'));
if (!DURS.includes(S.dur)) S.dur = 32; if (!DURS.includes(S.durM)) S.durM = 16;
if (CADAS.includes(+qs.get('cada'))) ponCada(+qs.get('cada'));
if (!CADAS.includes(S.cadaR)) S.cadaR = 1; if (!CADAS.includes(S.cadaS)) S.cadaS = 4;
const modoLink = S.modo;
const guardar = () => { if (S.modo !== 'ep' && S.modo !== 'lab') store.set('hub2', S); };

/* ── episodio del reel (?ep=) ── */
const EP_PIDE = qs.get('ep') || (VP && location.hash.startsWith('#ep-') ? location.hash.slice(4) : '');
const EP = Object.hasOwn(window.RimaPalabras.EPISODIOS || {}, EP_PIDE) ? window.RimaPalabras.EPISODIOS[EP_PIDE] : null;
const EP_ID = EP ? EP_PIDE : '';
if (EP) { MODOS.unshift({ id: 'ep', nom: EP.nombre, d: () => 'Las mismas palabras del reel.' + (EP.beatReel && S.beat === EP.beat ? ' Con el beat del video.' : ' Beat alternativo: el del video aún no está en la web.'), c: '#E51D32', t: '#fff', h: '#5A0F18', pose: 'escucha' }); S.modo = 'ep'; }
if (!MODOS.some(m => m.id === S.modo)) S.modo = 'rima';
const esEp = () => S.modo === 'ep', fija = () => esEp() || S.modo === 'reto';   // fija = palabras y duración ya vienen puestas
const epCada = () => Math.max(1, (EP.tiempos || 4) / 4);

/* ── audio ── */
const ENG = FS ? new FS.BeatEngine() : null;
// Beats en versión ligera (beats/ligero/generar.js). El MP3 agrega 1105 muestras de silencio al inicio: se descuentan para que el golpe caiga exacto.
const KBPS = 112, DESFASE = 1105 / 44100;
const BEATS = FS ? FS.HOUSE_BEATS.map(b => Object.assign({}, b, { offset: DESFASE, file: ROOT + b.file.replace(/^\.?\//, '').replace('beats/ligero/', '{{BEATS}}') })) : [];
let LAB = null;   // Beat Lab (lab.js): solo existe si el build lo prende y, mientras esté en prueba, si llegaron con su link
/*LAB:JS*/
const RESPALDO = FS ? FS.STYLES_PRACTICE.find(s => s.id === 'boombap') : null;
if (qs.get('beat') && BEATS.some(b => b.id === qs.get('beat'))) S.beat = qs.get('beat');
else if (EP && EP.beat && BEATS.some(b => b.id === EP.beat)) S.beat = EP.beat;
if (S.beat === 'mezcla' && !LAB) S.beat = 'vinyl-battle';   // armó su beat en otra visita y hoy entró sin el Beat Lab
const beatSel = () => BEATS.find(b => b.id === S.beat) || BEATS[0];
const medio = b => b > 115;   // trap: se cuenta a medio tiempo, como en Batalla y /rima/
const segundos = () => { const b = beatSel() ? beatSel().bpm : 90; return barras() * 240 / (medio(b) ? b / 2 : b); };
const barras = () => esEp() ? EP.familias.flat().length * epCada() : S.modo === 'reto' ? 32 : S[cualDur()];
/* Un beat pesa ~1.6 MB. Para no esperar, se baja primero un pedazo (de 240 a 370 KB: hasta 6 barras después de la entrada del loop) y con eso
   ya suena; el resto llega mientras se juega y se cambia sin que se note, en el mismo punto. Escuchar un beat en la lista solo gasta el pedazo. */
const bajados = new Map();   // id → { parte, todo } en MP3
const bytesDe = st => Math.ceil(((st.loopFrom || 0) + 6) * 240 / st.bpm * KBPS * 125) + 4000;
async function pedir(url, desde, hasta) {
  const res = await fetch(url, { headers: { Range: 'bytes=' + desde + '-' + (hasta || '') } });
  if (!res.ok) throw new Error(res.status);
  return { entero: res.status === 200, data: await res.arrayBuffer() };   // 200 = el servidor no parte archivos y lo mandó completo
}
function prebajar(st) {
  if (!st || !st.file) return;
  if (bajados.has(st.id)) return bajados.get(st.id);
  const e = { parte: pedir(st.file, 0, bytesDe(st) - 1), todo: null }; bajados.set(st.id, e);
  e.parte.catch(() => bajados.delete(st.id));   // si falló la red, se puede volver a intentar
  return e;
}
const decodificarMp3 = data => new Promise((ok, bad) => { const p = ENG.ctx.decodeAudioData(data.slice(0), ok, bad); if (p && p.then) p.then(ok, bad); });
async function decodificar(st) {   // deja listo al menos el pedazo
  ENG.buffers = ENG.buffers || {};
  if (st.cargar) return st.cargar();
  if (ENG.buffers[st.id]) return;
  const { entero, data } = await prebajar(st).parte;
  try { ENG.buffers[st.id] = { buf: await decodificarMp3(data), off: 0, parcial: !entero, seg: data.byteLength / (KBPS * 125) }; }
  catch (err) { if (entero) throw err; await completar(st); }
}
async function completar(st) {
  if (!st.file || (ENG.buffers[st.id] && !ENG.buffers[st.id].parcial)) return;
  const e = prebajar(st);
  if (!e.todo) { e.todo = e.parte.then(async a => { if (a.entero) return a.data; const z = await pedir(st.file, a.data.byteLength); if (z.entero) return z.data; const u = new Uint8Array(a.data.byteLength + z.data.byteLength); u.set(new Uint8Array(a.data)); u.set(new Uint8Array(z.data), a.data.byteLength); return u.buffer; }); e.todo.catch(() => { e.todo = null; }); }
  const buf = await decodificarMp3(await e.todo);
  ENG.buffers[st.id] = { buf, off: 0 }; crecer(st.id);
}
let suena = null;   // lo que está sonando: hace falta para cambiar el pedazo por el beat completo en el mismo punto
const puntoEn = t => { const p = suena.off + t - suena.t; return p < suena.fin ? p : suena.ini + (p - suena.ini) % (suena.fin - suena.ini); };
function sonar(st, t, desde, entrada) {
  const b = ENG.buffers[st.id], bar = 240 / st.bpm, src = ENG.ctx.createBufferSource(), g = ENG.ctx.createGain();
  const off = st.offset, ini = off + (st.loopFrom || 0) * bar; let fin = off + (st.loopTo || st.bars) * bar;
  const hay = Math.min(b.buf.duration, b.seg || Infinity) - 0.1;
  if (fin > hay) fin = off + Math.floor((hay - off) / bar) * bar;   // con el pedazo, da la vuelta en barra completa
  src.buffer = b.buf; src.loop = true; src.loopStart = ini; src.loopEnd = fin;
  g.gain.setValueAtTime(entrada ? 0 : 1, t); if (entrada) g.gain.linearRampToValueAtTime(1, t + entrada);
  src.connect(g); g.connect(ENG.bus); src.start(t, desde);
  suena = { id: st.id, st, t, off: desde, ini, fin, g, parcial: !!b.parcial }; ENG.loopSrc = src;
}
function crecer(id) {
  if (!ENG.playing || !ENG.loopSrc || !suena || suena.id !== id || !suena.parcial) return;
  const t = Math.max(ENG.ctx.currentTime + 0.12, suena.t), viejo = ENG.loopSrc, g = suena.g, st = suena.st, X = 0.012;
  const punto = puntoEn(t);
  g.gain.setValueAtTime(1, t); g.gain.linearRampToValueAtTime(0, t + X); viejo.stop(t + X + 0.01);
  sonar(st, t, punto, X);
}
if (ENG) ENG.startLoop = function (st, t) { this.stopLoop(t); if (this.buffers && this.buffers[st.id]) sonar(st, t, st.offset, 0); };
let mudo = false, apagado = 0, turno = 0;
const volumen = () => ENG.setVolume(mudo ? 0 : 0.85);
function despertar() {   // siempre dentro de un toque: así suena en iPhone y en el navegador de Facebook
  clearTimeout(apagado); ENG.init();
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  return ENG.ctx.resume();
}
function apagar(suave) {
  if (!ENG || !ENG.ctx) return;
  clearTimeout(apagado);
  if (suave) { ENG.setVolume(0); apagado = setTimeout(() => ENG.stop(), 700); } else ENG.stop();
}

/* ── un solo reloj para todo: la pelota, los bloques y la cabeza van con el audio, no con temporizadores ── */
let raf = 0, alGolpe = null, alCuadro = null, golpe = { t: 0, seg: 1 };
const oido = () => ENG.now - Math.min(0.3, ENG.ctx.outputLatency || 0);   // compensa audífonos Bluetooth cuando el navegador lo dice
function correr(golpeFn, cuadroFn) {
  cancelAnimationFrame(raf); alGolpe = golpeFn; alCuadro = cuadroFn;
  const f = () => {
    const now = oido();
    while (ENG.events.length && ENG.events[0].t <= now + 0.008) { const ev = ENG.events.shift(); if (alGolpe) alGolpe(ev); if (!alGolpe) return; }
    if (alCuadro) alCuadro(Math.min(1, Math.max(0, (now - golpe.t) / golpe.seg)));
    raf = requestAnimationFrame(f);
  };
  raf = requestAnimationFrame(f);
}
function parar() { cancelAnimationFrame(raf); alGolpe = alCuadro = null; $$('.cabecea').forEach(i => { i.style.translate = ''; }); }
const cabecear = (el, p) => { if (!quieto.matches) el.style.translate = '0 ' + (5 * Math.pow(1 - p, 3)).toFixed(1) + 'px'; };
// Salto de la pelota entre dos celdas (col, fila). Con "reducir movimiento" solo cambia de lugar, sin brincar.
function saltar(el, w, alto, a, b, p) {
  const x = c => w * (c + 0.5), y = f => f * alto, q = quieto.matches ? 0 : p;
  el.style.transform = 'translate(' + (x(a[0]) + (x(b[0]) - x(a[0])) * q).toFixed(1) + 'px,' + (y(a[1]) + (y(b[1]) - y(a[1])) * q - 4 * (GRANDE.matches ? alto * 0.42 : 34) * q * (1 - q)).toFixed(1) + 'px)';
}

/* ── pantallas ── */
const VISTAS = ['inicio', 'intro', 'aprende', 'beats', 'juego', 'final'].concat(LAB ? 'lab' : []);
let actual = 'inicio', viaje = false;   // viaje = primera vez: al terminar la lección entra a la ronda
function ir(v, sinHistoria) {
  if (v !== actual) { callar(); if (actual === 'aprende') cerrarLeccion(); if (actual === 'intro') VID.pause(); }
  actual = v; VISTAS.forEach(x => { $('#' + x).hidden = x !== v; }); $('#pausa').hidden = true;
  window.scrollTo(0, 0);
  if (!sinHistoria) try { history.pushState({ v }, ''); } catch (e) {}
  if (v === 'aprende') abrirLeccion();
  pintar(); if (v === 'inicio') centrar(false);
  const h = v !== 'juego' && v !== 'inicio' && $('#' + v + ' h1'); if (h) h.focus({ preventScroll: true });
}
// Botón "atrás" del celular: en la ronda pausa; en lo demás regresa al inicio.
addEventListener('popstate', () => {
  if (R && R.vivo) { try { history.pushState({ v: 'juego' }, ''); } catch (e) {} pausar(); return; }
  if (actual !== 'inicio') ir('inicio', true);
});

/* ── escuchar un beat antes de elegirlo ── */
let oyendo = '';
function callar() { turno++; if (oyendo) { oyendo = ''; parar(); apagar(false); pintarSonando(); } }
async function oir(id) {
  if (!ENG) return;
  if (oyendo === id) return callar();
  callar(); const yo = ++turno, st = BEATS.find(b => b.id === id);
  oyendo = id; pintarSonando();
  try {
    const listo = despertar(); await decodificar(st); await listo;
    if (yo !== turno) return;
    // arranca donde ya entró el beat, sin la intro
    const de = st.loopFrom || 0, clip = Object.assign({}, st, { offset: (st.offset || 0) + de * 240 / st.bpm, loopFrom: 0, loopTo: (st.loopTo || st.bars) - de });
    ENG.style = clip; ENG.pendingStyle = null; ENG.setBpm(st.bpm); ENG.setVolume(0.85); ENG.start(false);
    correr(ev => { golpe = { t: ev.t, seg: 60 / st.bpm }; }, p => $$('.vista:not([hidden]) .cabecea').forEach(i => cabecear(i, p)));
    track('beat_preview', { beat: st.id, bpm: st.bpm, in_app: IN_APP });
  } catch (e) { if (yo === turno) { oyendo = ''; pintarSonando(); $('#estado').textContent = 'No se pudo cargar el beat. Revisa tu conexión y vuelve a tocar.'; track('audio_error', { tipo: 'preview', beat: id, in_app: IN_APP }); } }
}
function pintarSonando() {
  if (LAB) LAB.pintar();
  $('#iniBeat').classList.toggle('sonando', !!oyendo && oyendo === S.beat);
  $('#btnOir').setAttribute('aria-label', (oyendo === S.beat ? 'Parar ' : 'Escuchar ') + (beatSel() ? beatSel().name : ''));
  $$('#listaBeats .f').forEach(f => { const va = f.dataset.v === oyendo; f.classList.toggle('sonando', va); f.classList.toggle('si', f.dataset.v === S.beat); f.firstChild.setAttribute('aria-label', (va ? 'Parar ' : 'Escuchar ') + BEATS.find(b => b.id === f.dataset.v).name); });
}

/* ── saludo de MC Calavera ── sale una vez, al tocar Empezar (así suena: ningún celular deja sonar un video solo). Si la red va lenta, no estorba. */
const VID = $('#intro video'), RED = navigator.connection || {};
let alSalir = null, espera = 0, introT0 = 0;
function verIntro(luego, via) {
  ir('intro'); alSalir = luego; introT0 = Date.now(); VID.currentTime = 0; VID.muted = false;
  $('#btnSaltarIntro').textContent = via === 'menu' ? 'Cerrar' : 'Ir a la ronda'; $('#introVa').style.transform = 'scaleX(0)';
  track('intro_view', { via, in_app: IN_APP });
  clearTimeout(espera); espera = setTimeout(() => salirIntro('lento'), 2500);
  const p = VID.play(); if (p && p.catch) p.catch(e => { if (e.name !== 'AbortError') salirIntro('error'); });
}
function salirIntro(como) {
  if (actual !== 'intro' || !alSalir) return;
  clearTimeout(espera); const f = alSalir; alSalir = null;
  if (como === 'fin' || como === 'saltar') store.set('intro', true); if (como === 'saltar') store.set('leccion', true);
  track('intro_end', { como, segundos: Math.round((Date.now() - introT0) / 1000), in_app: IN_APP }); f(como);
}
VID.addEventListener('playing', () => clearTimeout(espera));
VID.addEventListener('waiting', () => { clearTimeout(espera); espera = setTimeout(() => salirIntro('lento'), 2500); });
VID.addEventListener('timeupdate', () => { $('#introVa').style.transform = 'scaleX(' + (VID.duration ? VID.currentTime / VID.duration : 0) + ')'; });
VID.addEventListener('ended', () => salirIntro('fin'));
$('#btnSaltarIntro').addEventListener('click', () => salirIntro('saltar'));
$('#btnIntro').addEventListener('click', () => verIntro(() => ir('inicio'), 'menu'));

/* ── lección ── tres pasos por modalidad, con su propio tablero moviéndose al beat (idea de Adn, 23 dic 2026: con varias modalidades, una sola explicación no basta).
   Cada paso: t = título, p = explicación (máximo unos 100 caracteres), v = lo que dice la persona en cada cuadro, pal = { cuadro: palabra que cae }.
   lista = palabras de Memoria (o = las que se esconden; sin o, todas); en = palabras de Reto Extremo por tiempo; las dos se pintan con sus mismas reglas; cuenta = la pelota solo cuenta, sin avanzar. */
const VERSO = ['A mí nadie', 'me regaló', 'este', '', 'yo lo saqué', 'de entre', 'puro', '', 'sigo la', 'pelota,', 'no pierdo', '', 'cierro la', 'barra y te', 'dejo sin', ''];
const VERSO_EX = ['', 'es lo que', 'traigo', 'adentro', 'soy de', '', 'cuando', 'me concentro', 'me hago', 'puro', '', 'si te encuentro', 'y dejo', 'tu rima', 'hecha', ''];
const VERSO_ISA = ['Subo', 'al micro', 'y no', 'traigo prisa', 'si me', 'tiran', 'me da', 'pura risa', 'llego', 'suave', 'como', 'la brisa', 'y de tu', 'verso', 'dejo', ''];
const VERSO_4 = ['', 'es lo que', 'traigo', 'adentro', 'soy de', '', 'cuando', 'me concentro', 'corro', 'como', '', 'si te encuentro', 'y te', 'dejo', 'sin', ''];
const cuartos = l => ({ 3: l[0], 7: l[1], 11: l[2], 15: l[3] }), ENTO = cuartos(['talento', 'cemento', 'momento', 'aliento']), CUENTA = [0, 1, 2, 3].flatMap(() => ['1', '2', '3', '4']);
const cadaTxt = c => c === 1 ? 'en cada barra' : 'cada ' + c + ' barras';
const suelta = (l, uno, dos, c) => [
  { t: uno[0], p: uno[1], pal: { 15: l[3] } },
  { t: dos[0], p: dos[1], v: ['', '', '', l[0], '', '', '', l[1], '', '', '', l[2]], pal: { 15: l[3] } },
  { t: 'Cierra con ella.', p: 'Dila cuando la pelota la toque. Te cae una nueva ' + cadaTxt(c) + (c === 1 ? ', así que piensa rápido.' : '.'), v: ['', '', '', l[0], '', '', '', l[1], '', '', '', l[2]], pal: { 15: l[3] } },
];
const SUELTAS = { mexico: ['plata', 'corbata', 'serenata', 'piñata'], barrio: ['cocina', 'gasolina', 'adrenalina', 'esquina'], sentir: ['labia', 'sabia', 'Arabia', 'rabia'] };
const LEC_MEM = ['mente', 'gente', 'puente', 'serpiente', 'dinero', 'acero', 'cuero', 'sombrero'], LEC_OCULTAS = { 1: [2, 5], 2: [1, 3, 4, 6], 3: [0, 1, 3, 4, 5, 7] };   // lugares que se esconden en la lección
const LEC_EXT = { 2: { 5: 'hielo', 15: 'ceniza' }, 3: { 5: 'hielo', 10: 'humo', 15: 'ceniza' }, 4: { 0: 'talento', 5: 'cemento', 10: 'viento', 15: 'aliento' } };   // en qué tiempo de la vuelta cae cada palabra
const LECCIONES = {
  rima: (c, n) => [
    { t: 'Una barra son cuatro tiempos.', p: 'La pelota marca cada golpe del beat. Síguela con la cabeza.', v: CUENTA },
    { t: 'Los primeros tres son tuyos.', p: 'Di lo que se te ocurra. No tiene que ser perfecto, tiene que caer a tiempo.', v: VERSO },
    { t: 'En el cuarto cae la palabra.', p: 'Dila justo cuando la pelota la toca. ' + (n === 4 ? 'Todas son esdrújulas: suenan fuerte antes, como mag-NÉ-ti-co.' : c === 1 ? 'Todas riman entre sí.' : 'Te toca una ' + cadaTxt(c) + '.'), v: n === 4 ? [] : VERSO, pal: n === 4 ? cuartos(['poético', 'frenético', 'atlético', 'magnético']) : ENTO },
  ],
  memoria: (c, n) => n < 4 ? [
    { t: n === 1 ? 'Grábate la azul.' : 'Grábate las azules.', p: 'Ves las cuatro mientras cuento. ' + (n === 1 ? 'La azul se va a esconder.' : 'Las azules se van a esconder.'), lista: LEC_MEM.slice(0, 4), o: LEC_OCULTAS[n], cuenta: true },
    { t: n === 1 ? 'Ciérrala de memoria.' : 'Ciérralas de memoria.', p: 'Donde sale ?, di la que recuerdas cuando caiga la pelota. Las demás se quedan a la vista.', lista: LEC_MEM.slice(0, 4), o: LEC_OCULTAS[n] },
    { t: 'Luego salen otras.', p: 'Cuando dices una, ahí sale la de la otra vuelta. Si es azul, grábatela: dura una barra.', lista: LEC_MEM, o: LEC_OCULTAS[n] },
  ] : [
    { t: 'Grábate las cuatro.', p: 'Las ves mientras cuento. Fíjate en el orden, porque se van a esconder.', lista: LEC_MEM.slice(0, 4), cuenta: true },
    { t: 'Ciérralas de memoria.', p: 'Rapea tres tiempos y di la palabra en el cuarto. Ahí se destapa y ves si le atinaste.', lista: LEC_MEM.slice(0, 4) },
    { t: 'Grábate también la azul.', p: 'Es la que toca en la siguiente vuelta. Dura una barra y se esconde.', lista: LEC_MEM },
  ],
  extremo: (c, n) => n === 1 ? [
    { t: 'Una palabra cada 4 barras.', p: 'Cae hasta el final: en el último tiempo de la cuarta barra.', en: { 15: 'ceniza' } },
    { t: 'Rima con ella.', p: 'La ves desde que empieza la vuelta. Cierra las otras barras con algo que rime.', en: { 15: 'ceniza' }, v: VERSO_ISA },
    { t: 'Dila justo a tiempo.', p: 'Cuando la pelota la toque. En la otra vuelta te cae una nueva.', en: { 15: 'ceniza', 31: 'esquina' } },
  ] : n < 4 ? [
    { t: 'En cada vuelta caen ' + (n === 2 ? 'dos.' : 'tres.'), p: 'Una siempre cierra la cuarta barra. ' + (n === 2 ? 'La otra cambia de lugar.' : 'Las otras dos cambian de lugar.'), en: LEC_EXT[n] },
    { t: 'Mételas en tu verso.', p: 'Rapea antes y después, pero di cada una justo cuando la pelota la toque.', en: LEC_EXT[n], v: VERSO_EX.map((x, i) => x || { 0: 'Fuego', 5: 'hielo', 10: 'humo' }[i]) },
    { t: 'Fíjate dónde cae la otra.', p: 'Arriba te enseño la que sigue, con su barra y su tiempo.', en: Object.assign({}, LEC_EXT[n], n === 2 ? { 18: 'barrio', 31: 'asfalto' } : { 18: 'barrio', 23: 'muro', 31: 'asfalto' }) },
  ] : [
    { t: 'La palabra cambia de lugar.', p: 'Cae en el 1, en la otra barra en el 2, luego en el 3 y luego en el 4.', en: LEC_EXT[4] },
    { t: 'Las cuatro riman.', p: 'Rapea antes y después, pero di cada una justo cuando la pelota la toque.', en: LEC_EXT[4], v: VERSO_4 },
    { t: 'Ojo: del 4 brinca al 1.', p: 'La que sigue cae pegadita. Te la enseño arriba dos tiempos antes.', en: Object.assign({}, LEC_EXT[4], { 16: 'vida', 21: 'salida', 26: 'herida', 31: 'partida' }) },
  ],
  reto: () => [
    { t: 'Hoy todos traen las mismas.', p: 'Las palabras del reto son iguales para todos y cambian cada día.', pal: ENTO },
    { t: 'Cierra cada barra.', p: 'Tres tiempos son tuyos y en el cuarto dices la palabra, cuando la pelota la toca.', v: VERSO, pal: ENTO },
    { t: 'Son 32 barras.', p: 'Al terminar, compártelo y reta a tus compas: les tocan las mismas palabras.', v: VERSO, pal: ENTO },
  ],
  suelta: (c, n) => n < 4 ? suelta(SUELTAS[S.pS] || SUELTAS.mexico, ['Cae una sola palabra.', 'La ves en grande desde que sale. Con esa vas a rimar.'], ['Tú le buscas las rimas.', 'Cierra las otras barras con palabras que rimen con ella.'], c)
    : suelta(['poético', 'frenético', 'atlético', 'magnético'], ['Cae una esdrújula.', 'Son las que suenan fuerte antes, como mag-NÉ-ti-co. Cuestan más.'], ['Rímala completa.', 'Busca otras que terminen igual: poético, frenético, atlético.'], c),
  libre: () => [
    { t: 'Aquí no hay palabras.', p: 'Solo el beat. Una barra son cuatro tiempos y la pelota los marca.', v: CUENTA },
    { t: 'Di lo que salga.', p: 'Llena los cuatro tiempos con lo tuyo. Si te trabas, sigue: lo importante es no parar.', v: VERSO.map((x, i) => x || ENTO[i]) },
    { t: 'Yo llevo la cuenta.', p: 'Arriba ves en qué barra vas. Cada cuatro, cierra tu idea y empieza otra.', v: VERSO.map((x, i) => i === 15 ? '' : x || ENTO[i]), pal: { 15: 'cierra' } },
  ],
};
// Memoria y Reto Extremo se juegan distinto a todo lo demás: su lección sale sola la primera vez que alguien los abre, aunque ya haya jugado otras.
const lecPropia = () => ['memoria', 'extremo'].includes(S.modo) && !store.get('lec-' + S.modo, false) && !store.get('vio-' + S.modo, false);
let paso = 0, pasos = [], lecModo = '', apG = 0, apDe = 0;
function pintarLeccion() {
  $('#apT').textContent = pasos[paso].t; $('#apP').textContent = pasos[paso].p;
  [...$('#apPasos').children].forEach((i, k) => { i.className = k <= paso ? 'si' : ''; });
  const b = $('#btnSig'); b.textContent = paso < 2 ? 'Siguiente' : viaje ? 'Empezar' : 'Ya entendí'; $('#btnSaltar').textContent = viaje ? 'Ir a la ronda' : 'Cerrar'; b.classList.toggle('clara', paso < 2);
  apG = 0; apCel().forEach(c => { c.textContent = ''; }); pintarDemo(-1);
}
const apCel = () => [...$('#apBarra').children].slice(0, 16);
function pintarDemo(g) {   // g = tiempo dentro de la demostración; -1 = todavía no suena
  const q = pasos[paso], cel = apCel(), n = g % 16, fila = Math.floor(n / 4), col = n % 4, ext = lecModo === 'extremo';
  let pal = q.pal || {};
  const de = Math.max(0, Math.floor(g / 16)) * 16;
  if (ext) { pal = {}; for (let k = 0; k < 16; k++) if (q.en[de + k]) pal[k] = q.en[de + k]; }
  cel.forEach((c, k) => {
    c.className = g < 0 || q.cuenta ? '' : k < fila * 4 ? 'hecha' : k <= n ? (k === n && pal[k] ? 'cierra' : 'on') : '';
    if (pal[k]) { escribir(c, pal[k]); if (!c.className) c.className = 'meta'; }
    else if (lecModo !== 'memoria' || k % 4 !== 3) { const t = (q.v || [])[k] || ''; if (c.textContent !== t) { c.textContent = ''; c.style.fontSize = ''; if (t) c.appendChild(document.createElement('small')).textContent = t; } }
  });
  if (ext && fila === 3 && col >= 2) asoma(cel, k => q.en[de + 16 + k]);
  if (lecModo === 'memoria') pintarMemoria(q.cuenta ? -1 : Math.max(0, g), cel, q.lista.map((w, i) => ({ w, o: !q.o || q.o.includes(i) })), q.lista.length);
}
function abrirLeccion() {
  lecModo = LECCIONES[S.modo] ? S.modo : esEp() && EP.libre ? 'suelta' : 'rima'; paso = 0; apDe = 0;
  pasos = LECCIONES[lecModo](esEp() ? epCada() : cada(), nivel());
  $('#aprende').dataset.m = lecModo; $('#apM').textContent = modoAct().nom + (nivel() ? ' · ' + NIVELES[nivel() - 1] : '');
  $('#apBarra').innerHTML = '<div></div>'.repeat(16) + '<span class="pelota"></span>';
  pintarLeccion(); track('tutorial_start', { modalidad: S.modo, nivel: nivel(), in_app: IN_APP });
  if (!ENG) return;
  const bola = $('#apBarra .pelota'); let bar = 0;
  try {
    despertar();
    ENG.style = RESPALDO; ENG.pendingStyle = null; ENG.setBpm(80); ENG.setVolume(0.6); ENG.start(false);   // beat sintetizado: no hay nada que bajar
    const largo = () => { const q = pasos[paso]; return q.lista ? q.lista.length * 4 : q.en && q.en[31] ? 32 : 16; };
    correr(ev => {
      golpe = { t: ev.t, seg: 60 / 80 }; bar = ev.bar; if (apDe < 0) apDe = bar;   // al cambiar de paso, la demostración vuelve a la primera barra sin perder el beat
      apG = ((bar - apDe) * 4 + ev.beat) % largo(); pintarDemo(apG);
    }, p => {
      const q = pasos[paso], w = $('#apBarra').clientWidth / 4, alto = apCel()[0].offsetHeight + 2, c = apG % 4, f = q.cuenta ? 0 : Math.floor(apG / 4) % 4;
      saltar(bola, w, alto, [c, f], c < 3 ? [c + 1, f] : [0, q.cuenta ? 0 : (f + 1) % 4], p); cabecear($('#aprende .cabecea'), p);
    });
  } catch (e) {}
}
function cerrarLeccion() { parar(); apagar(false); store.set('leccion', true); store.set('lec-' + lecModo, true); }
function entrar() { if (!lecPropia()) return empezar(); viaje = true; ir('aprende'); }   // a jugar, pasando por la lección si esa modalidad la pide
$('#btnSig').addEventListener('click', () => {
  if (paso < 2) { paso++; apDe = -1; pintarLeccion(); return; }
  track('tutorial_complete', { modalidad: S.modo, nivel: nivel(), in_app: IN_APP }); if (viaje) empezar(); else ir('inicio');
});
$('#btnSaltar').addEventListener('click', () => { track('tutorial_skip', { modalidad: S.modo, nivel: nivel(), paso: paso + 1, in_app: IN_APP }); if (viaje) empezar(); else ir('inicio'); });

/* ── armar la ronda ── lista = una palabra por bloque de `c` barras; fam = a qué familia pertenece */
function armar(p, c, dur, nv = 0, r = Math.random) {
  const n = dur / c;
  if (p.tipo === 'libre') return [];
  if (p.tipo === 'sueltas') {   // si el tema se queda corto en ese nivel, completa con los otros niveles antes de repetir
    const l = p.pal ? mezclar(p.pal, r) : mezclar(suelto(x => p.tema(x) && x.lvl === nv && (nv > 1 || x.w.length <= 8)), r).concat(mezclar(suelto(x => p.tema(x) && x.lvl !== nv), r));
    return Array.from({ length: n }, (_, i) => ({ w: l[i % l.length], f: i }));
  }
  if (p.tipo === 'escalera') return armarExtremo(dur / 4, nv, r);
  const orden = mezclar(p.fams.map((_, i) => i), r), usadas = {}, out = [];
  for (let k = 0; out.length < n; k++) {
    const f = orden[k % orden.length], l = p.fams[f];
    if (!usadas[f]) usadas[f] = [l[0]].concat(mezclar(l.slice(1), r));   // la primera es el ancla
    const v = Math.floor(k / orden.length) * 4;
    for (let i = 0; i < 4 && out.length < n; i++) out.push({ w: usadas[f][(v + i) % l.length], f: k });
  }
  return out;
}
/* Reto Extremo: g = tiempo de la ronda en que cae cada palabra. Imposible = la diagonal del reel con cuatro que riman; en los otros niveles la última siempre cierra
   la cuarta barra y las demás cambian de lugar en cada vuelta, con al menos un tiempo libre entre una y otra (también del cierre a la vuelta que sigue). */
function armarExtremo(vueltas, nv, r) {
  const gs = mezclar(nv === 4 ? EXTREMO_RIMA : EXTREMO, r), out = [];
  for (let b = 0; b < vueltas; b++) {
    const l = gs[b % gs.length], w = nv === 4 ? mezclar(l, r).slice(0, 4) : mezclar([0, 1, 2], r).slice(0, nv - 1).sort().map(i => l[i]).concat(l[3]);
    let en = [0, 5, 10, 15];
    if (nv < 4) do { en = Array.from({ length: nv - 1 }, () => 1 + Math.floor(r() * 13)).sort((x, y) => x - y).concat(15); } while (en.some((x, i) => i && x - en[i - 1] < 2));
    en.forEach((g, i) => out.push({ w: w[i], f: b, g: b * 16 + g }));
  }
  return out;
}
/* Modo Memoria: o = se esconde. En cada vuelta de 4 se esconden tantas como el nivel, en lugares que cambian. */
function esconder(lista, nv) {
  for (let i = 0; i < lista.length; i += 4) { const q = mezclar([0, 1, 2, 3]).slice(0, nv); for (let k = 0; k < 4; k++) lista[i + k].o = q.includes(k); }
  return lista;
}
const RETO_PACK = () => packDe('reto');   // un día fáciles y otro con colmillo; 32 barras, una palabra por barra
const armarReto = () => armar(RETO_PACK(), 1, 32, 0, rng(hash('hub|' + fecha())));

/* ── ronda ── */
let R = null, nRonda = 0, vela = null;
async function prenderVela(si) {   // que no se apague la pantalla: en la ronda nadie la toca
  try {
    if (si && !vela && navigator.wakeLock) { vela = await navigator.wakeLock.request('screen'); vela.addEventListener('release', () => { vela = null; }); if (!R || !R.vivo) prenderVela(false); }
    if (!si && vela) { const v = vela; vela = null; await v.release(); }
  } catch (e) { vela = null; }
}
function datos(x) {
  return Object.assign({ modo: R.modo, ep: R.ep || '(ninguno)', modalidad: R.m.id, paquete: R.modo === 'episodio' ? 'reel' : R.pack.id, nivel: R.nv ? NIVELES[R.nv - 1] : '(ninguno)', cadencia: R.tipo === 'extremo' ? 16 / R.nv : R.cada * 4, duracion: R.barras, palabras: R.lista.length,
    beat: R.beat, bpm: R.bpm, reto: retoN(), dias_jugados: store.get('dias', []).length, ronda_n: nRonda, in_app: IN_APP, version: 'v6' }, x || {});
}
let cargando = false;
async function empezar() {
  if (cargando || modoAct().abre) return;
  callar(); if (actual === 'aprende') cerrarLeccion();
  const st = beatSel(), modo = esEp() ? 'episodio' : S.modo === 'reto' ? 'diario' : 'libre';
  cargando = true; $$('#btnGo,#btnGo2,#fiOtra,#fiSube,#btnSig').forEach(b => { b.disabled = true; });
  $('#estado').textContent = 'Cargando el beat…';
  let usado = st;
  const fin = () => { cargando = false; $$('#btnGo,#btnGo2,#fiOtra,#fiSube,#btnSig').forEach(b => { b.disabled = false; }); $('#estado').textContent = ''; };
  try {
    if (!ENG) throw new Error('sin motor');
    const listo = despertar();
    try { await decodificar(st); } catch (e) { usado = RESPALDO; track('audio_error', { tipo: 'beat', beat: st.id, in_app: IN_APP }); }
    await listo;
  } catch (e) {
    fin(); track('audio_error', { tipo: 'motor', in_app: IN_APP }); if (actual !== 'inicio') ir('inicio', true);
    $('#estado').textContent = 'Este navegador no deja sonar el beat. Ábrelo en Chrome o Safari.'; return;
  }
  fin();
  const c = modo === 'diario' ? 1 : modo === 'episodio' ? epCada() : cada(), pk = modo === 'diario' ? RETO_PACK() : pack();
  const lista = modo === 'diario' ? armarReto() : modo === 'episodio' ? EP.familias.flatMap((f, i) => f.map(w => ({ w, f: i }))) : armar(pk, c, barras(), nivel());
  if (S.modo === 'memoria') esconder(lista, nivel());
  nRonda++;
  R = { vivo: true, modo, m: modoAct(), nv: nivel(), ep: modo === 'episodio' ? EP_ID : '', pack: pk, cada: c, lista, barras: modo === 'diario' ? 32 : modo === 'episodio' ? lista.length * c : barras(),
    riman: modo === 'episodio' ? !EP.libre : pk.tipo === 'riman', bpm: usado.bpm, beat: usado.id, nomBeat: usado.name, medio: medio(usado.bpm), g: -4, t0: Date.now() };
  R.tipo = R.m.id === 'memoria' || R.m.id === 'extremo' ? R.m.id : ''; R.previo = (R.m.previo || 0) * 4;
  R.en = {}; if (R.tipo === 'extremo') lista.forEach((x, i) => { R.en[x.g] = i; });
  R.ayuda = R.m.ayuda ? !store.get('vio-' + R.m.id + '-' + R.nv, false) : !store.get('rondas', 0); $('#jAyuda').hidden = !R.ayuda; $('#jAyuda').textContent = (R.m.ayuda && R.m.ayuda(R.nv)) || (lista.length ? 'Cierra cuando la pelota toque la palabra.' : 'Improvisa. La pelota marca cada tiempo.');
  R.total = R.barras * 4; R.seg = 60 / usado.bpm * (R.medio ? 2 : 1);
  ENG.style = usado; ENG.pendingStyle = null; ENG.setBpm(usado.bpm); volumen();
  if (actual === 'juego') { $('#pausa').hidden = true; } else ir('juego');
  montarTablero(); prenderVela(true);
  ENG.start(true); completar(usado).catch(() => {});
  Object.keys(ENG.buffers).forEach(k => { if (k !== usado.id && !ENG.buffers[k].parcial) delete ENG.buffers[k]; });   // un beat completo ya abierto ocupa ~40 MB de memoria
  golpe = { t: ENG.now + 0.12, seg: 60 / usado.bpm };
  correr(alTiempo, alPintar);
  track('challenge_start', datos());
}
const celdas = [];
function montarTablero() {
  const t = $('#tablero'); t.innerHTML = '<div></div>'.repeat(16) + '<span class="pelota"></span>';
  celdas.length = 0; celdas.push(...[...t.children].slice(0, 16));
  $('#prog').innerHTML = '<i></i>'.repeat(R.barras / 4);
  $('#jMc').src = 'arte/mc-senala.webp';
  $('#jBarra').textContent = R.barras + ' barras'; $('#jDato').textContent = R.nomBeat;
  $('#juego').dataset.m = R.tipo; R.tab = -1; ponTablero(0);
  if (R.tipo === 'memoria') { pintarMemoria(-1); letrero('Memoriza'); $('#jDato').textContent = R.nv === 1 ? 'La azul se esconde' : R.nv < 4 ? 'Las azules se esconden' : 'Se van a esconder'; }
  else { letrero('Prepárate'); if (R.tipo === 'extremo') { R.lista.forEach(x => { if (x.g < 16) celdas[x.g].className = 'meta'; }); $('#jDato').textContent = (R.nv === 1 ? 'Cierra con ' : 'Abre con ') + R.lista[0].w; } }
}
function escribir(c, w) {
  if (c.textContent === w) return;
  c.textContent = w; c.style.fontSize = w ? Math.max(14, Math.min(GRANDE.matches ? Math.min(76, c.offsetHeight * 0.5) : 28, Math.floor((c.clientWidth - 8) / (w.length * 0.46)))) + 'px' : '';
}
/* Modo Memoria (mecánica de Adn, 22 dic 2026): el primer grupo se ve en la cuenta y se esconde al empezar. La palabra se revela cuando la pelota toca su cuadro
   (tiempo 4); en la barra siguiente ese cuadro enseña la de la próxima vuelta y al terminar esa barra se esconde. Ninguna palabra se dice dos veces.
   Debajo de Imposible, las que no se esconden (o = false) se quedan a la vista en blanco; las que se van a esconder salen llenas de color. */
function pintarMemoria(g, cels = celdas, lista = R.lista, barras = R.barras) {   // la lección usa el mismo dibujo con sus propias palabras
  const bar = Math.floor(g / 4), fila = bar % 4, col = g % 4, base = bar - fila;
  for (let f = 0; f < 4; f++) {
    const c = cels[f * 4 + 3], b = base + f, viene = b >= bar ? b : b + 4, x = lista[viene]; let w = '?', cl = 'tapada';   // viene = la próxima palabra de ese cuadro
    if (b === bar && col === 3 && g >= 0) { w = lista[b].w; cl = 'cierra'; }
    else if (viene >= barras) { w = lista[b].w; cl = 'hecha'; }   // última vuelta: ya no hay nuevas, se quedan a la vista
    else if (!x.o) { w = x.w; cl = 'queda'; }
    else if (g < 0 || (bar > 0 && viene === bar + 3)) { w = x.w; cl = 'graba'; }
    escribir(c, w); c.className = cl;
  }
}
/* Reto Extremo (mecánica del reel de ChatGPT, 22 dic 2026). La que sigue siempre se anuncia arriba; si abre la otra vuelta, asoma en su cuadro dos tiempos antes. */
function asoma(cels, pal) { for (let k = 0; k < 4; k++) if (pal(k)) { escribir(cels[k], pal(k)); cels[k].className = 'meta'; } }
function pintarExtremo(g) {
  const de = g - g % 16, bar = Math.floor(g / 4);
  for (let k = g % 16 + 1; k < 16; k++) if (R.en[de + k] !== undefined) celdas[k].className = 'meta';
  if (g % 16 >= 14) asoma(celdas, k => (R.lista[R.en[de + 16 + k]] || {}).w);
  if (R.en[g] !== undefined) { letrero(R.lista[R.en[g]].w); $('#jDato').textContent = '¡Ahora!'; return; }
  const x = R.lista.find(q => q.g > g); if (!x) return;
  const b = Math.floor(x.g / 4), t = x.g % 4 + 1;
  if ($('#grande').textContent !== x.w) letrero(x.w);
  $('#jDato').textContent = b === bar ? 'Cae en el ' + t : x.g < de + 16 ? 'Barra ' + (b % 4 + 1) + ', en el ' + t : 'En la otra vuelta';
}
function ponTablero(n) {   // n = tablero de 4 barras que se ve; la palabra va en el tiempo 4 de la barra que cierra
  if (R.tab === n) return; R.tab = n;
  if (R.tipo === 'extremo') celdas.forEach((c, k) => { c.textContent = ''; const i = R.en[n * 16 + k]; if (i !== undefined) escribir(c, R.lista[i].w); });
  else if (R.tipo !== 'memoria') for (let f = 0; f < 4; f++) {   // en Memoria las palabras las pone pintarMemoria
    const bar = n * 4 + f, cierra = (bar + 1) % R.cada === 0, it = cierra ? R.lista[(bar + 1) / R.cada - 1] : null;
    escribir(celdas[f * 4 + 3], it ? it.w : '');
  }
  [...$('#prog').children].forEach((i, k) => { i.className = k < n ? 'ya' : k === n ? 'va' : ''; });
}
const regla = document.createRange();
function letrero(w) {   // la palabra más grande que quepa: se mide el texto, no la caja (centrado se sale por los dos lados)
  const e = $('#grande'), caja = e.clientWidth, s = Math.min(GRANDE.matches ? 360 : 150, Math.max(40, e.clientHeight * 0.86));
  e.textContent = w; e.style.fontSize = s + 'px'; regla.selectNodeContents(e);
  const mide = regla.getBoundingClientRect().width * 1.06;   // 1.06: lo que se inclina la cursiva
  if (mide > caja) e.style.fontSize = Math.floor(s * caja / mide) + 'px';
}
// Pantalla grande: al entrar a pantalla completa, girar la tablet o achicar la ventana a media ronda, las palabras se vuelven a medir.
// También al pasar a tamaño de celular: si no, se quedan con la letra grande y se cortan. Un celular que nunca fue grande no entra aquí.
let huboGrande = GRANDE.matches;
function remedir() {
  huboGrande = huboGrande || GRANDE.matches;
  if (actual !== 'juego' || !huboGrande) return;
  celdas.forEach(c => { const w = c.textContent; if (w) { c.textContent = ''; escribir(c, w); } }); letrero($('#grande').textContent);
}
addEventListener('resize', remedir);
function alTiempo(ev) {
  const i = ev.bar * 4 + ev.beat;
  if (i < 0) { golpe = { t: ev.t, seg: 60 / R.bpm }; R.cuenta = 4 + i; if (i > -4 && !R.previo) letrero(String(-i)); return; }
  if (R.medio && i % 2) return;
  const g = (R.medio ? i / 2 : i) - R.previo;
  if (g < 0) { golpe = { t: ev.t, seg: R.seg }; R.cuenta = (g + R.previo) % 4; letrero(['Listo', '3', '2', '1'][R.cuenta]); return; }   // barra previa, ya con beat
  if (g >= R.total) return terminar();
  golpe = { t: ev.t, seg: R.seg }; R.g = g;
  const bar = Math.floor(g / 4), fila = bar % 4, col = g % 4;
  if (g === 0) $('#jMc').src = 'arte/mc-marca.webp';
  ponTablero(Math.floor(bar / 4));
  const cae = R.tipo === 'extremo' ? R.en[g] !== undefined : col === 3 && (bar + 1) % R.cada === 0 && R.lista.length;
  celdas.forEach((c, k) => { const n = fila * 4 + col; c.className = k < fila * 4 ? 'hecha' : k <= n ? (k === n && cae ? 'cierra' : 'on') : ''; });
  if (R.tipo === 'memoria') pintarMemoria(g); else if (R.tipo === 'extremo') pintarExtremo(g);
  if (g === 16) $('#jAyuda').hidden = true;
  if (col === 0) {
    $('#jBarra').textContent = 'Barra ' + (bar + 1) + ' de ' + R.barras;
    if (R.tipo === 'memoria') { const x = R.lista[bar], sig = bar && R.lista[bar + 3]; letrero(x.o ? '?' : x.w);
      $('#jDato').textContent = sig && sig.o ? 'Grábate la azul' : bar + 4 >= R.barras ? 'Última vuelta' : x.o ? '¿Cuál seguía?' : 'Cierra con'; }
    else if (R.tipo) { /* lo pone pintarExtremo */ }
    else if (!R.lista.length) { letrero(String(bar + 1)); $('#jDato').textContent = fila === 3 ? 'Cierra la cuarta' : R.nomBeat; }
    else {
      const j = Math.floor(bar / R.cada), faltan = R.cada - bar % R.cada;
      if (bar % R.cada === 0) letrero(R.lista[j].w);
      const term = R.riman && ['faciles', 'cortas', 'largas'].includes(R.pack.id) && R.modo !== 'episodio' ? window.RimaPalabras.terminacion(R.lista[j].w) : '';
      $('#jDato').textContent = R.cada > 1 ? (faltan === 1 ? 'Cierra en esta barra' : 'Cierra en ' + faltan + ' barras') : term ? 'Rima en ' + term : 'Cierra con';
    }
  }
  if (R.tipo === 'memoria' && col === 3) letrero(R.lista[bar].w);
}
function alPintar(p) {
  if (R.tipo === 'extremo' && R.en[R.g] !== undefined && R.en[R.g + 1] !== undefined && p >= 0.5 && R.avisada !== R.g) {   // cuando caen dos seguidas (del 4 al 1) no hay tiempo de aire: la que sigue sale a medio golpe
    R.avisada = R.g; letrero(R.lista[R.en[R.g + 1]].w); $('#jDato').textContent = 'Sigue en el ' + ((R.g + 1) % 4 + 1);
  }
  const t = $('#tablero'), w = t.clientWidth / 4, alto = celdas[0].offsetHeight + 2, bola = t.lastElementChild;
  let a, b;
  if (R.g < 0) { const c = R.cuenta || 0; a = [c, 0]; b = [(c + 1) % 4, 0]; }
  else { const f = Math.floor(R.g / 4) % 4, c = R.g % 4; a = [c, f]; b = c < 3 ? [c + 1, f] : [0, (f + 1) % 4]; }
  saltar(bola, w, alto, a, b, p); cabecear($('#jMc'), p);
}
function terminar() {
  R.vivo = false; parar(); apagar(true); prenderVela(false);
  const hoy = fecha(), dias = store.get('dias', []);
  if (!dias.includes(hoy)) { dias.push(hoy); store.set('dias', dias.slice(-60)); }
  if (R.modo === 'diario') store.set('diario2', hoy);
  const antes = store.get('rondas', 0), larga = store.get('larga', 0);   // rondas también cuenta las de /rima/: a quien ya jugó ahí no se le dice que es su primera
  R.logro = !antes ? 'Tu primera ronda. Ya rompiste el hielo.' : R.modo === 'diario' ? 'Reto de hoy completado. Mañana salen otras palabras.'
    : larga && R.barras > larga ? 'Tu ronda más larga: pasaste de ' + larga + ' a ' + R.barras + ' barras.' : racha() > 1 ? 'Llevas ' + racha() + ' días seguidos.' : '';
  if (R.m.ayuda) { store.set('vio-' + R.m.id, true); store.set('vio-' + R.m.id + '-' + R.nv, true); }
  store.set('rondas', antes + 1); store.set('larga', Math.max(larga, R.barras)); store.set('leccion', true); store.set('intro', true);   // ya jugó: no se le manda a la bienvenida
  track('challenge_complete', datos({ segundos: Math.round((Date.now() - R.t0) / 1000) }));
  viaje = false; pintarFinal(); ir('final');
}
function abandonar() {
  if (R && R.vivo) { R.vivo = false; track('challenge_abandon', datos({ tiempo_alcanzado: Math.max(0, R.g), de: R.total })); }
  parar(); apagar(false); prenderVela(false); $('#pausa').hidden = true;
}

/* ── pausa ── se congela el reloj del audio: beat, pelota y palabra se detienen juntos */
let regreso = 0;
function pausar() {
  if (!R || !R.vivo || !$('#pausa').hidden) return;
  clearInterval(regreso); regreso = 0; R.pausa = R.pausa || Date.now(); ENG.ctx.suspend(); prenderVela(false);
  $('#paTxt').textContent = R.g < 0 ? 'Todavía no empieza la ronda.' : 'Vas en la barra ' + (Math.floor(R.g / 4) + 1) + ' de ' + R.barras + '. Al seguir, cuento tres y entra el beat.';
  $('#paMudo').textContent = mudo ? 'Prender el beat' : 'Silenciar el beat';
  $('#pausa').hidden = false; $('#paT').focus({ preventScroll: true });
}
function seguir() {
  $('#pausa').hidden = true; prenderVela(true); $('#btnPausa').focus({ preventScroll: true });
  let n = 3; const palabra = $('#grande').textContent; letrero('3');
  regreso = setInterval(() => {
    if (--n > 0) return letrero(String(n));
    clearInterval(regreso); regreso = 0; letrero(palabra);
    R.t0 += Date.now() - R.pausa; R.pausa = 0; ENG.ctx.resume();
  }, R.seg * 1000);
}
$('#btnPausa').addEventListener('click', () => { if (regreso) { clearInterval(regreso); regreso = 0; } pausar(); });
$('#paSeguir').addEventListener('click', seguir);
$('#paNuevo').addEventListener('click', () => { abandonar(); empezar(); });
$('#paBeat').addEventListener('click', () => { abandonar(); ir('beats'); });
$('#paSalir').addEventListener('click', () => { abandonar(); ir('inicio'); });
$('#paMudo').addEventListener('click', () => { mudo = !mudo; volumen(); $('#paMudo').textContent = mudo ? 'Prender el beat' : 'Silenciar el beat'; });
document.addEventListener('visibilitychange', () => { if (!document.hidden) return; if (R && R.vivo) { if (regreso) { clearInterval(regreso); regreso = 0; } pausar(); } else { callar(); if (actual === 'intro') { clearTimeout(espera); alSalir = null; } if (actual === 'aprende' || actual === 'intro') ir('inicio', true); } });

/* ── cierre ── solo datos reales: barras, tiempo, palabras y días seguidos. Sin puntajes. */
function siguienteReto() {   // primero el siguiente nivel, luego más barras y al final otra modalidad
  const m = R.m.id, a = id => ({ t: MODOS.find(x => x.id === id).nom, hacer: () => { S.modo = id; } });
  if (R.modo !== 'libre') return { t: 'Palabras nuevas', hacer: () => { S.modo = 'rima'; } };
  if (!R.nv) return { t: 'Ponle palabras', hacer: () => { S.modo = 'rima'; } };
  if (R.nv < 4) return { t: 'Nivel ' + NIVELES[R.nv], hacer: () => { S.modo = m; S.nv[m] = R.nv + 1; } };
  if (R.barras < 64) return { t: R.barras * 2 + ' barras', hacer: () => { S.modo = m; ponDur(R.barras * 2); } };
  return a({ rima: 'memoria', memoria: 'extremo', extremo: 'memoria', suelta: 'memoria' }[m]);
}
function pintarFinal() {
  $('#fiT').textContent = R.barras + ' barras';
  const n = R.lista.length, oc = R.lista.filter(x => x.o).length;
  $('#fiP').textContent = (R.nv ? 'Nivel ' + NIVELES[R.nv - 1] + ': ' : '') + mmss(R.barras * 4 * R.seg) + ' sobre ' + (R.beat === 'mezcla' ? 'tu beat' : R.nomBeat) + (n ? ', con ' + n + ' palabras' + (oc && oc < n ? ', ' + oc + ' escondidas.' : '.') : '.') + (R.tipo === 'memoria' ? ' ¿Cuántas recordaste?' : R.tipo ? ' ¿Cuántas clavaste?' : '');
  $('#fiPreg').textContent = n ? '¿Qué tal las palabras?' : '¿Qué tal la ronda?';
  $('#copiado').textContent = ''; estrellas(0); if (LAB) $('#fiCambia').textContent = R.beat === 'mezcla' ? 'Cambiar mi beat' : 'Ajustar'; $('#fiLogro').textContent = R.logro; pintarSemana($('#fiSemana'));
  $('#fiOtra').textContent = R.modo === 'libre' ? 'Otra ronda' : 'Otra vez'; $('#fiSube').firstChild.textContent = R.modo === 'libre' && R.lista.length ? 'Súbele' : 'Sigue con';
  const s = siguienteReto(); $('#fiSube').hidden = !s; if (s) $('#fiSubeTxt').textContent = s.t;
}
$('#estrellas').innerHTML = [1, 2, 3, 4, 5].map(k => '<button type="button" data-v="' + k + '" aria-label="' + k + (k > 1 ? ' estrellas' : ' estrella') + '"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.7l-6.1 3.4 1.4-6.8L2.2 9.6l6.9-.8z"/></svg></button>').join('');
function estrellas(n) { [...$('#estrellas').children].forEach((b, i) => { b.className = i < n ? 'on2' : ''; b.setAttribute('aria-pressed', String(i + 1 === n)); }); }
$('#estrellas').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const n = +b.dataset.v, hay = R.lista.length; estrellas(n);
  $('#fiPreg').textContent = hay ? n >= 4 ? '¡Gracias! Van más así.' : '¡Gracias! Las mejoramos.' : '¡Gracias!';
  if (!R.calificada) { R.calificada = true; track('challenge_rating', datos({ estrellas: n })); }
});
$('#fiOtra').addEventListener('click', () => { track('challenge_replay', datos({ tipo: 'nueva' })); empezar(); });
$('#fiSube').addEventListener('click', () => { const s = siguienteReto(); track('challenge_replay', datos({ tipo: 'sube' })); s.hacer(); guardar(); entrar(); });
$('#fiCambia').addEventListener('click', () => ir(LAB && R.beat === 'mezcla' ? 'lab' : 'beats'));
$('#fiCerrar').addEventListener('click', () => ir('inicio'));
// El link lleva la misma configuración (o el mismo episodio). share_tap = tocó; challenge_share = compartió o copió; share_cancel = cerró el menú.
$('#fiComparte').addEventListener('click', async () => {
  const ep = R.modo === 'episodio', q = new URLSearchParams(ep ? { ep: R.ep } : R.modo === 'diario' ? { reto: 1 } : { modo: R.m.id, dur: R.barras });
  if (R.modo === 'libre' && R.nv) { q.set('nivel', R.nv); if (!R.m.uno) q.set('cada', R.cada); if (R.m.pals && R.pack.id !== 'imposible') q.set('pack', R.pack.id); }
  if (BEATS.some(b => b.id === R.beat)) q.set('beat', R.beat);
  if (LAB && R.beat === 'mezcla') LAB.alLink(q);
  const con = navigator.share && !VP ? 'native' : 'copiar';
  q.set('utm_source', con); q.set('utm_medium', 'share'); q.set('utm_campaign', 'hub_' + (R.modo === 'libre' ? R.m.id : R.modo));
  const txt = ep ? 'Me aventé las palabras del reel «' + EP.nombre + '». Te reto:' : R.modo === 'diario' ? 'Me aventé el Reto del día #' + retoN() + '. Hoy a todos nos tocan las mismas palabras, ¿aguantas?'
    : R.tipo === 'memoria' ? 'Me aventé el Modo Memoria en ' + NIVELES[R.nv - 1] + ': ' + R.lista.filter(x => x.o).length + ' palabras escondidas con el beat corriendo. ¿Cuántas recuerdas tú?'
    : R.tipo ? 'Me aventé el Reto Extremo en ' + NIVELES[R.nv - 1] + ': ' + R.lista.length + ' palabras a tiempo. ¿Cuántas clavas tú?'
    : 'Me aventé ' + R.barras + ' barras' + (R.lista.length ? ' de «' + R.m.nom + '» en ' + NIVELES[R.nv - 1] : ' de freestyle libre') + '. Juega con mi configuración, ¿aguantas?';
  const url = 'https://www.rapscoremx.com/?' + q;
  track('share_tap', datos({ metodo: con }));
  if (con === 'native') {
    try { await navigator.share({ title: 'Entrena tu flow · RapScore MX', text: txt, url }); track('challenge_share', datos({ metodo: 'native' })); return; }
    catch (e) { if (e && e.name === 'AbortError') { track('share_cancel', datos({ metodo: 'native' })); return; } }
  }
  try { await navigator.clipboard.writeText(VP ? txt : txt + ' ' + url); track('challenge_share', datos({ metodo: 'copiar' })); $('#copiado').textContent = VP ? 'Texto copiado. El link se agrega cuando se publique.' : 'Copiado. Pégalo en WhatsApp o Facebook.'; }
  catch (e) { $('#copiado').textContent = VP ? txt : txt + ' ' + url; }
});

/* ── portada: una pestaña por modalidad (27 dic 2026, decisión de Adn: más fácil que las láminas deslizables). El panel también se pasa de lado con el dedo. */
const PL = '{{PLAY}}', PAN = $('#panel'), PES = $('#pests'), CORTO = { rima: 'Rima', memoria: 'Memoria', extremo: 'Extremo', reto: 'Reto del día', suelta: 'Sueltas', libre: 'Libre', ep: 'Del reel', lab: 'Tu beat' };
PAN.innerHTML = MODOS.map((m, i) => '<article class="lam" data-m="' + m.id + '" aria-label="' + m.nom + '"><h2' + (m.nom.length > 18 ? ' class="largo"' : '') + '>' + m.nom + '</h2><p></p><img src="arte/mc-' + m.pose + '.webp" alt=""' + (i ? ' loading="lazy"' : '') + '>'
  + (m.niv ? '<div class="ops"><p class="ej"></p><div class="trio" role="group" aria-label="Dificultad">' + NIVELES.map((o, k) => '<button type="button" data-v="' + (k + 1) + '">' + o + '</button>').join('') + '</div></div>' : '') + '</article>').join('');
PES.innerHTML = MODOS.map(m => '<button type="button" data-m="' + m.id + '" style="--t:' + m.c + '">' + (CORTO[m.id] || m.nom) + '</button>').join('');
const LAMS = $$('.lam'), lugar = () => MODOS.findIndex(m => m.id === S.modo);
let reloj = 0;
function centrar(suave) { const b = PES.children[lugar()]; if (b) PES.scrollTo({ left: b.offsetLeft - (PES.clientWidth - b.offsetWidth) / 2, behavior: suave && !quieto.matches ? 'smooth' : 'instant' }); }   // la pestaña elegida siempre queda a la vista
function elegirModo(id, via) {
  if (id === S.modo) return;
  S.modo = id; guardar(); pintar(); centrar(true); $('#avisoModo').textContent = modoAct().nom + '. ' + dicho(modoAct());
  clearTimeout(reloj); reloj = setTimeout(() => track('mode_select', { modalidad: S.modo, via, in_app: IN_APP }), 700);
}
addEventListener('resize', () => { if (actual === 'inicio') centrar(false); });
PES.addEventListener('click', e => { const b = e.target.closest('button'); if (b) elegirModo(b.dataset.m, 'pestana'); });
PES.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key], b = d && PES.children[lugar() + d]; if (b) { e.preventDefault(); elegirModo(b.dataset.m, 'pestana'); b.focus({ preventScroll: true }); } });
{ let x0 = 0, y0 = 0;
  PAN.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  PAN.addEventListener('touchend', e => { const x = e.changedTouches[0].clientX - x0, y = e.changedTouches[0].clientY - y0, m = Math.abs(x) > 50 && Math.abs(x) > 1.5 * Math.abs(y) && MODOS[lugar() + (x < 0 ? 1 : -1)]; if (m) { e.preventDefault(); elegirModo(m.id, 'deslizar'); } }); }
PAN.addEventListener('click', e => {
  const b = e.target.closest('.trio button'); if (!b) return; const m = b.closest('.lam').dataset.m;
  S.nv[m] = +b.dataset.v; guardar(); pintar(); track('level_select', { modalidad: m, nivel: NIVELES[b.dataset.v - 1], in_app: IN_APP });
});
/* ── pantalla grande: teclado y pantalla completa ── */
const pcBot = $$('[data-pc]'), pcSi = () => !!document.fullscreenElement;
function pantallaCompleta() { try { const r = pcSi() ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' }); if (r && r.catch) r.catch(() => {}); if (!pcSi()) track('fullscreen', { pantalla: actual }); } catch (e) {} }
if (document.fullscreenEnabled) {
  pcBot.forEach(b => { b.hidden = false; b.addEventListener('click', pantallaCompleta); });
  document.addEventListener('fullscreenchange', () => pcBot.forEach(b => { b.textContent = pcSi() ? 'Salir de pantalla completa' : 'Pantalla completa'; }));
}
let tragar = false;
addEventListener('keyup', e => { if (tragar && e.key === ' ') { e.preventDefault(); tragar = false; } });
addEventListener('keydown', e => {
  if (!GRANDE.matches || e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const en = document.activeElement, boton = en && /^(BUTTON|A|INPUT|TEXTAREA|SELECT|VIDEO)$/.test(en.tagName), k = e.key;
  const hacer = f => { e.preventDefault(); f(); };
  if ((k === 'f' || k === 'F') && document.fullscreenEnabled) return hacer(pantallaCompleta);
  if (actual === 'juego') { if (k === ' ' && !boton) { tragar = true; hacer(() => $('#pausa').hidden ? $('#btnPausa').click() : seguir()); } return; }
  if (k === 'Enter' && !boton) { const b = { inicio: '#btnGo', aprende: '#btnSig', beats: '#btnGo2', final: '#fiOtra' }[actual]; if (b) hacer(() => $(b).click()); return; }
  if (actual !== 'inicio' || scrollY > 40) return;
  const lado = { ArrowLeft: -1, ArrowRight: 1 }[k], sube = { ArrowUp: -1, ArrowDown: 1 }[k];
  if (lado) { const m = MODOS[lugar() + lado]; hacer(() => { if (m) elegirModo(m.id, 'teclado'); }); }
  else if (sube && modoAct().niv) { const b = PAN.querySelector('.lam:not([hidden]) .trio button:nth-child(' + (nivel() + sube) + ')'); hacer(() => { if (b) b.click(); }); }
});
/* el beat también se pasa de lado, y suena al cambiar */
function ponBeat(id) { const otro = id !== S.beat; S.beat = id; guardar(); pintar(); oir(id); if (otro) track('beat_select', { beat: id, bpm: beatSel().bpm, in_app: IN_APP }); }
const pasarBeat = d => { const i = BEATS.findIndex(b => b.id === S.beat); ponBeat(BEATS[(i + d + BEATS.length) % BEATS.length].id); };
$('#beatAntes').addEventListener('click', () => pasarBeat(-1)); $('#beatSig').addEventListener('click', () => pasarBeat(1));
{ let x0 = null; const f = $('#iniBeat');
  f.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  f.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 45) { e.preventDefault(); pasarBeat(d < 0 ? 1 : -1); } }); }

const subDe = b => b.sub + (medio(b.bpm) ? ', cuenta a ' + b.bpm / 2 : '');
$('#listaBeats').innerHTML = BEATS.map(b => '<div class="f" data-v="' + b.id + '"><button type="button" class="oir" aria-label="Escuchar ' + b.name + '"><span class="redondo">' + PL + '</span></button><button type="button" class="sel" data-v="' + b.id + '"><span class="q"><b>' + b.name + '</b><small>' + subDe(b) + '</small></span><span class="n">' + Math.round(b.bpm) + '</span></button></div>').join('');
const dicho = m => m.d(m.id === 'suelta' ? S.cadaS : S.cadaR, nivel(m.id));
let palsDe = '';
function pintar() {
  const st = beatSel(), p = pack(), m = modoAct(), marca = (sel, v) => $$(sel.endsWith('.sel') ? sel : sel + ' button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === String(v)))), raiz = document.documentElement.style;
  raiz.setProperty('--c', m.c); raiz.setProperty('--ct', m.t); raiz.setProperty('--hecho', m.h);
  if (st) { $('#iniNom').textContent = st.name; $('#iniSub').textContent = subDe(st); }
  LAMS.forEach((l, i) => { l.children[1].textContent = dicho(MODOS[i]); const e = l.querySelector('.ej'); if (e) e.textContent = ejDe(MODOS[i].id); const n = nivel(MODOS[i].id); l.querySelectorAll('.trio button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.v === n))); });
  LAMS.forEach(l => { l.hidden = l.dataset.m !== S.modo; });
  $$('#pests button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === S.modo)));
  const pals = m.pals && p.id !== 'imposible' ? m.pals : null; $('#campoPal').hidden = !pals;
  if (pals && palsDe !== m.id) { palsDe = m.id; $('#pals').innerHTML = pals.map(o => '<button type="button" data-v="' + o[0] + '">' + o[1] + '</button>').join(''); }
  marca('#pals', p.id); marca('#listaBeats .sel', S.beat); marca('#durs', S[cualDur()]); marca('#cadas', cada());
  const d = mmss(segundos()), c = esEp() ? epCada() : S.modo === 'reto' ? 1 : cada();
  $('#iniDur').textContent = m.abre ? '' : d; $('#goTxt').textContent = m.abre ? m.boton : 'Empezar'; $$('[data-dur]').forEach(e => { e.textContent = d; });
  $('#resumen').textContent = m.abre ? m.pie : S.modo === 'reto' && store.get('diario2', '') === fecha() ? 'Hecho. Mañana sale el #' + (retoN() + 1) + '.' : (S.modo === 'reto' ? 'Siempre ' : '') + barras() + ' barras' + (p.tipo === 'libre' ? ' seguidas' : ' y ' + (S.modo === 'extremo' ? barras() / 4 * nivel() : barras() / c) + ' palabras');
  $('#btnAjusta').hidden = !!m.abre; pintarSemana($('#iniSemana'));
  $('#campoDur').hidden = fija(); $('#campoCada').hidden = fija() || !!m.uno || p.tipo === 'libre';
  pintarSonando();
}
$('#listaBeats').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const id = b.closest('.f').dataset.v; if (b.classList.contains('oir')) return oir(id); if (id !== S.beat) track('beat_select', { beat: id, bpm: BEATS.find(x => x.id === id).bpm, in_app: IN_APP }); S.beat = id; guardar(); pintar(); });   // escuchar no cambia el elegido
const alElegir = (sel, f) => $(sel).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; f(b.dataset.v); guardar(); pintar(); });
alElegir('#durs', v => ponDur(+v)); alElegir('#cadas', v => ponCada(+v));
alElegir('#pals', v => { S[S.modo === 'memoria' ? 'pM' : 'pS'] = v; track('pack_select', { paquete: v, modalidad: S.modo, in_app: IN_APP }); });
$('#btnOir').addEventListener('click', () => oir(S.beat));
$('#btnGo').addEventListener('click', () => {
  if (modoAct().abre) return ir(modoAct().abre);
  if (esEp() || (conLink && S.modo === modoLink)) return empezar();   // viene de un reel o del link de un compa: directo a jugar
  if (conLink || store.get('rondas', 0)) return entrar();   // ya jugó alguna vez
  const sigue = como => { if (como === 'saltar') return empezar(); if (store.get('leccion', false)) return entrar(); viaje = true; ir('aprende'); };   // lección: solo la primera vez, y un solo toque la brinca con todo y saludo
  if (!store.get('intro', false) && !RED.saveData) return verIntro(sigue, 'empezar');
  sigue();
});
$('#btnGo2').addEventListener('click', entrar);
$$('[data-ir]').forEach(b => b.addEventListener('click', () => { viaje = false; ir(b.dataset.ir); }));
$$('[data-volver]').forEach(b => b.addEventListener('click', () => ir('inicio')));
document.addEventListener('click', e => { const a = e.target.closest('[data-track]'); if (a) track('cta_click', { cta: a.dataset.track, section: 'entrena' }); });

pintar(); centrar(false);
if (LAB) LAB.abrir();
if (EP_PIDE && !EP) $('#estado').textContent = 'Ese episodio no está disponible. Elige otra modalidad.';
// Con la página ya pintada se adelanta lo que sigue, en orden: el saludo (si le toca), el pedazo del beat y las otras poses. Con ahorro de datos, nada.
const bajarYa = () => prebajar(beatSel());
function adelantar() {
  if (RED.saveData) return;
  const resto = () => { bajarYa(); ['senala', 'marca', 'ofrece'].forEach(n => { new Image().src = 'arte/mc-' + n + '.webp'; }); };
  if (store.get('intro', false) || store.get('rondas', 0) || esEp() || conLink) return resto();
  VID.addEventListener('canplaythrough', resto, { once: true }); setTimeout(resto, 5000);
  VID.preload = 'auto'; VID.load();
}
if (esEp() || conLink) bajarYa();   // va a jugar de una vez: el beat primero
else addEventListener('pointerdown', () => { if (!RED.saveData) bajarYa(); }, { once: true, capture: true });
if (document.readyState === 'complete') adelantar(); else addEventListener('load', adelantar, { once: true });
track('challenge_view', { modo: esEp() ? 'episodio' : S.modo === 'reto' ? 'diario' : 'libre', ep: EP_ID || '(ninguno)', modalidad: S.modo, in_app: IN_APP, dias_jugados: store.get('dias', []).length, utm_campaign: qs.get('utm_campaign') || '(ninguna)', version: 'v6' });
}
