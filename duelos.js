// duelos.js — Duelos de 1 toque, sin cuenta (dic 2026)
//
// Por qué existe: en GA4 (sep–dic 2026) 19 de 21 personas que intentaron votar chocaron con
// "crea tu cuenta y confirma tu correo" y solo 4 lograron calificar. El duelo deja votar con un toque.
//
// Cómo funciona:
// - Usa una app de Firebase APARTE ("duelos") con sesión anónima, para no tocar el login normal del sitio.
//   La sesión anónima se crea solo cuando la persona toca un rapero (no por visitar).
// - Cada voto escribe en una transacción: duelVotes/{uid}_{a}__{b} (a < b, uno por pareja y por persona),
//   duelStats/{slug} de los dos (wins / apps / lastVote) y duelLimits/{uid} (1 voto cada 2 s).
//   firestore.rules valida que las cuatro escrituras vayan juntas y que los contadores suban de 1 en 1.
// - "Pulso de la calle" = ranking aparte por % de duelos ganados (con suavizado). NO cambia el ranking oficial.
// - Después de 5 duelos invita a crear cuenta para calificar en el ranking oficial.
//
// Depende de globales del script principal de index.html: ARTISTS, artistAvatar, esc, rsTrack, openAuthModal.

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getAuth, signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {
  getFirestore, doc, collection, getDocs, query, orderBy, limit, runTransaction, serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const CONFIG = {
  apiKey: "AIzaSyBhw4QNmzVnto-0nJ4Hm9C2dNy6l_IdtBI",
  authDomain: "rapscoremx.firebaseapp.com",
  projectId: "rapscoremx",
  storageBucket: "rapscoremx.firebasestorage.app",
  messagingSenderId: "971301585434",
  appId: "1:971301585434:web:db4e6b2c2f651087ac87a3"
};

const CRITS = [
  ['flow', '¿Quién tiene mejor flow?'],
  ['lirica', '¿Quién escribe mejores letras?'],
  ['contenido', '¿Quién dice más en sus canciones?'],
  ['versatilidad', '¿Quién es más versátil?'],
  ['hooks', '¿Quién hace mejores coros?'],
  ['impacto', '¿Quién ha pesado más en la escena?']
];
const SIGNUP_EVERY = 5;        // invitación a crear cuenta cada 5 duelos
const MIN_GAP_MS = 2300;       // las reglas exigen 2 s entre votos de la misma sesión
const PULSE_MIN_APPS = 3;      // duelos mínimos para salir en el Pulso
const SEEN_KEY = 'rs_duel_seen', COUNT_KEY = 'rs_duel_count';

const app = initializeApp(CONFIG, 'duelos');
const auth = getAuth(app);
const db = getFirestore(app);

const $ = id => document.getElementById(id);
const track = (n, p) => { try { window.rsTrack && window.rsTrack(n, p || {}); } catch (e) {} };
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

let pool = [], pair = null, crit = null, busy = false, lastVoteAt = 0, viewed = false;
let sessionVotes = 0;
let linkPair = null;        // ?duelo=a__b → esa pareja sale primero (links de redes)
let nextTimer = null;
const SITE = 'https://www.rapscoremx.com/ranking/';

function pairKey(a, b) { return a < b ? a + '__' + b : b + '__' + a; }
function rand(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function shuffle(arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }

function buildPool() {
  if (typeof ARTISTS === 'undefined') return [];
  return ARTISTS.map(a => ({ slug: a.slug, name: a.name, tier: a.tier, estado: a.estado || '', city: (a.tags && a.tags[0]) || '', ref: a }));
}

// La mitad de las veces la pareja es del mismo estado (orgullo local); si no, al azar.
function pickPair() {
  const seen = new Set(store.get(SEEN_KEY, []));
  const byState = {};
  pool.forEach(a => { if (a.estado) (byState[a.estado] = byState[a.estado] || []).push(a); });
  const states = Object.keys(byState).filter(s => byState[s].length >= 2);
  for (let tries = 0; tries < 60; tries++) {
    let a, b;
    if (states.length && Math.random() < 0.5) {
      const list = shuffle(byState[rand(states)].slice());
      [a, b] = list;
    } else {
      a = rand(pool); b = rand(pool);
    }
    if (!a || !b || a.slug === b.slug || seen.has(pairKey(a.slug, b.slug))) continue;
    return Math.random() < 0.5 ? [a, b] : [b, a];
  }
  return null;
}

function optHTML(a) {
  const where = [a.city, a.estado].filter(Boolean).filter((v, i, arr) => arr.indexOf(v) === i).join(' · ');
  const av = typeof artistAvatar === 'function' ? artistAvatar(a.ref) : '';
  const e = typeof esc === 'function' ? esc : (s => String(s));
  return `<span class="duel-av">${av}</span><span class="duel-name">${e(a.name)}</span><span class="duel-where">${e(where || 'Origen por confirmar')}</span>`;
}

function showMsg(html) { const m = $('duelMsg'); if (!m) return; m.innerHTML = html; m.hidden = false; }
function hideMsg() { const m = $('duelMsg'); if (m) { m.hidden = true; m.innerHTML = ''; } }
function setButtons(enabled) { ['duelA', 'duelB', 'duelSkip'].forEach(id => { const b = $(id); if (b) b.disabled = !enabled; }); }

function updateCount() {
  const n = store.get(COUNT_KEY, 0), el = $('duelCount');
  if (el) el.textContent = n ? `Llevas ${n} ${n === 1 ? 'duelo' : 'duelos'}` : 'Sin cuenta · un toque';
}

function render() {
  hideMsg();
  if (linkPair) { pair = linkPair; linkPair = null; }
  else pair = pickPair();
  const card = $('duelCard');
  if (!pair) {
    if (card) card.classList.add('duel-done');
    showMsg('Ya votaste todos los duelos que tenemos por ahora. ¡Gracias! Mira el <a href="#" onclick="scrollToRanking();return false">ranking</a> o vuelve mañana.');
    setButtons(false);
    return;
  }
  if (card) card.classList.remove('duel-done', 'duel-voted');
  crit = rand(CRITS);
  $('duelQ').textContent = crit[1];
  const [a, b] = pair;
  const A = $('duelA'), B = $('duelB');
  A.innerHTML = optHTML(a); B.innerHTML = optHTML(b);
  A.className = 'duel-opt'; B.className = 'duel-opt';
  A.setAttribute('aria-label', `Votar por ${a.name}`); B.setAttribute('aria-label', `Votar por ${b.name}`);
  const wait = Math.max(0, MIN_GAP_MS - (Date.now() - lastVoteAt));
  setButtons(false);
  setTimeout(() => setButtons(true), wait);
}

async function ensureAnon() {
  if (auth.currentUser) return auth.currentUser;
  const cred = await signInAnonymously(auth);
  return cred.user;
}

function markSeen(a, b) {
  const seen = store.get(SEEN_KEY, []);
  seen.push(pairKey(a, b));
  store.set(SEEN_KEY, seen.slice(-800));
}

function pct(w, n) { return n ? Math.round(100 * w / n) : 0; }

async function vote(side) {
  if (busy || !pair) return;
  busy = true; setButtons(false);
  const winner = pair[side], loser = pair[1 - side];
  const [x, y] = [pair[0].slug, pair[1].slug];
  const a = x < y ? x : y, b = x < y ? y : x;
  const btnW = $(side === 0 ? 'duelA' : 'duelB'), btnL = $(side === 0 ? 'duelB' : 'duelA');
  btnW.classList.add('duel-win'); btnL.classList.add('duel-lose');
  $('duelCard').classList.add('duel-voted');
  try {
    const user = await ensureAnon();
    const uid = user.uid, vid = `${uid}_${a}__${b}`;
    const vRef = doc(db, 'duelVotes', vid), aRef = doc(db, 'duelStats', a), bRef = doc(db, 'duelStats', b), lRef = doc(db, 'duelLimits', uid);
    const after = await runTransaction(db, async tx => {
      const [vS, aS, bS, lS] = await Promise.all([tx.get(vRef), tx.get(aRef), tx.get(bRef), tx.get(lRef)]);
      if (vS.exists()) { const err = new Error('ya votado'); err.code = 'already'; throw err; }
      const a0 = aS.exists() ? aS.data() : { wins: 0, apps: 0 }, b0 = bS.exists() ? bS.data() : { wins: 0, apps: 0 };
      const a1 = { wins: a0.wins + (winner.slug === a ? 1 : 0), apps: a0.apps + 1, lastVote: vid };
      const b1 = { wins: b0.wins + (winner.slug === b ? 1 : 0), apps: b0.apps + 1, lastVote: vid };
      tx.set(vRef, { uid, a, b, winner: winner.slug, crit: crit[0], at: serverTimestamp() });
      tx.set(aRef, a1);
      tx.set(bRef, b1);
      tx.set(lRef, { at: serverTimestamp(), n: (lS.exists() ? lS.data().n : 0) + 1 });
      return { [a]: a1, [b]: b1 };
    });
    lastVoteAt = Date.now();
    markSeen(a, b);
    const total = store.get(COUNT_KEY, 0) + 1; store.set(COUNT_KEY, total); sessionVotes++;
    updateCount();
    track('duel_vote', { criterio: crit[0], ganador: winner.slug, rival: loser.slug, duelo_n: total, mismo_estado: winner.estado && winner.estado === loser.estado ? 'yes' : 'no' });
    const e = typeof esc === 'function' ? esc : (s => String(s));
    // Revelado (dic 2026): los dos con su % de duelos ganados en total, como en las encuestas de fans.
    // No es el resultado de ESTA pareja (eso pediría leer duelVotes): es cómo le va a cada uno en todos sus duelos.
    const bar = (p, isWin) => { const st = after[p.slug], v = pct(st.wins, st.apps);
      return `<div class="duel-bar${isWin ? ' win' : ''}"><span class="db-n">${e(p.name)}</span><span class="db-t"><span class="db-f" data-w="${v}"></span></span><span class="db-p">${v}%</span></div>`; };
    const nA = after[pair[0].slug].apps, nB = after[pair[1].slug].apps;
    showMsg(`<b>+1 para ${e(winner.name)}.</b>
      <div class="duel-bars">${bar(pair[0], pair[0] === winner)}${bar(pair[1], pair[1] === winner)}</div>
      <p class="duel-bars-note">% de duelos que gana cada uno en total (${nA} y ${nB} duelos${Math.min(nA, nB) < PULSE_MIN_APPS ? ' · en arranque' : ''}).</p>
      <div class="duel-cta-row"><button type="button" class="duel-cta" id="duelShare">¿Y tus compas? Compártelo</button><button type="button" class="duel-cta ghost" id="duelNext">Siguiente duelo →</button></div>`);
    const sharedPair = { a: pair[0], b: pair[1], crit: crit[0] };
    // En celular el resultado queda bajo el pliegue (y bajo la barra de abajo): lo acercamos sin brincar la página
    try { const m = $('duelMsg').getBoundingClientRect(); if (m.bottom > innerHeight - 70) window.scrollBy({ top: Math.min(m.bottom - innerHeight + 80, m.top - 70), behavior: 'smooth' }); } catch (e) {}
    requestAnimationFrame(() => requestAnimationFrame(() => document.querySelectorAll('#duelMsg .db-f').forEach(f => { f.style.width = f.dataset.w + '%'; })));
    $('duelShare').onclick = () => { clearTimeout(nextTimer); shareDuel(sharedPair); };
    $('duelNext').onclick = () => { clearTimeout(nextTimer); goNext(total); };
    nextTimer = setTimeout(() => goNext(total), 5500);
    if (sessionVotes % SIGNUP_EVERY === 0) loadPulse(true);
  } catch (err) {
    const code = err && (err.code || err.message) || 'desconocido';
    if (code === 'already') {
      markSeen(a, b);
      showMsg('Ya habías votado este duelo. Va otro.');
      setTimeout(() => { busy = false; render(); }, 1500);
      return;
    }
    track('duel_error', { code: String(code).slice(0, 60) });
    btnW.classList.remove('duel-win'); btnL.classList.remove('duel-lose');
    $('duelCard').classList.remove('duel-voted');
    const blocked = /permission|admin-restricted|operation-not-allowed/.test(String(code));
    showMsg(blocked
      ? 'Los duelos se están activando. Intenta otra vez en un rato.'
      : 'No se pudo guardar tu voto (¿sin conexión?). Toca otra vez en unos segundos.');
    busy = false;
    setTimeout(() => setButtons(true), MIN_GAP_MS);
  }
}

function goNext(total) {
  if (total % SIGNUP_EVERY === 0) signupPrompt(total);
  else { busy = false; render(); }
}

// Link a ESTA pareja (rapscoremx.com/?duelo=a__b): quien lo abre ve el mismo duelo primero.
function duelURL(a, b, source) {
  return `${SITE}?duelo=${encodeURIComponent(a.slug + '__' + b.slug)}&utm_source=${source}&utm_medium=share&utm_campaign=duelo#duelo`;
}
async function shareDuel(p) {
  const q = (CRITS.find(c => c[0] === p.crit) || CRITS[0])[1];
  const text = `${q} ${p.a.name} o ${p.b.name}. Vota con un toque, sin cuenta:`;
  let via = 'whatsapp';
  try {
    if (navigator.share) {
      await navigator.share({ title: 'Duelo rápido · RapScore MX', text, url: duelURL(p.a, p.b, 'nativo') });
      via = 'nativo';
    } else {
      window.open('https://wa.me/?text=' + encodeURIComponent(text + ' ' + duelURL(p.a, p.b, 'whatsapp')), '_blank', 'noopener');
    }
    track('share', { content_type: 'duelo', method: via, item_id: p.a.slug + '__' + p.b.slug });
  } catch (err) { /* la persona cerró el menú de compartir */ }
}

function signupPrompt(total) {
  const loggedIn = !!window.RS_LOGGED_IN;
  track('duel_signup_prompt', { duelo_n: total, logged_in: loggedIn ? 'yes' : 'no' });
  const action = loggedIn
    ? `<button type="button" class="duel-cta" data-track="duel_ir_calificar" onclick="goTo('votar')">Califica en el ranking oficial</button>`
    : `<button type="button" class="duel-cta" data-track="duel_crear_cuenta" onclick="openAuthModal('register')">Crear cuenta</button>`;
  showMsg(`<b>Llevas ${total} duelos.</b> Los duelos alimentan el <em>Pulso de la calle</em>. Para que tu opinión cuente en el <b>ranking oficial</b>, califica con tu cuenta (es gratis).
    <div class="duel-cta-row">${action}<button type="button" class="duel-cta ghost" id="duelKeep">Seguir con duelos</button></div>`);
  const k = $('duelKeep');
  if (k) k.onclick = () => { busy = false; render(); };
}

let pulseLoaded = 0;
async function loadPulse(force) {
  const box = $('duelPulse');
  if (!box) return;
  if (!force && pulseLoaded && Date.now() - pulseLoaded < 60000) return;
  pulseLoaded = Date.now();
  try {
    // Lectura acotada (40 docs) para cuidar la cuota gratuita de Firestore.
    const snap = await getDocs(query(collection(db, 'duelStats'), orderBy('apps', 'desc'), limit(40)));
    const rows = [];
    snap.forEach(d => {
      const s = d.data(), a = pool.find(p => p.slug === d.id);
      if (!a || !(s.apps >= PULSE_MIN_APPS)) return;
      rows.push({ a, wins: s.wins, apps: s.apps, score: (s.wins + 1) / (s.apps + 2) });
    });
    rows.sort((p, q) => q.score - p.score || q.apps - p.apps);
    const e = typeof esc === 'function' ? esc : (s => String(s));
    $('duelPulseWrap').hidden = false;
    box.innerHTML = rows.length
      ? rows.slice(0, 10).map((r, i) => `<li><span class="dp-pos">${i + 1}</span><span class="dp-name">${e(r.a.name)}</span><span class="dp-pct">${pct(r.wins, r.apps)}%</span><span class="dp-n">${r.apps} duelos</span></li>`).join('')
      : `<li class="dp-empty">Todavía no hay suficientes duelos. Cada rapero necesita ${PULSE_MIN_APPS} para aparecer: tus votos arrancan el Pulso.</li>`;
  } catch (err) {
    // Si las reglas todavía no se publican, la lectura falla: escondemos el bloque sin hacer ruido.
    $('duelPulseWrap').hidden = true;
  }
}

function init() {
  const sec = $('duelo');
  if (!sec) return;
  pool = buildPool();
  if (pool.length < 2) { sec.hidden = true; return; }
  $('duelA').onclick = () => vote(0);
  $('duelB').onclick = () => vote(1);
  $('duelSkip').onclick = () => {
    if (busy || !pair) return;
    track('duel_skip', { a: pair[0].slug, b: pair[1].slug });
    markSeen(pair[0].slug, pair[1].slug);
    render();
  };
  try {
    const want = new URLSearchParams(location.search).get('duelo');
    if (want && want.includes('__')) {
      const [x, y] = want.split('__');
      const A = pool.find(p => p.slug === x), B = pool.find(p => p.slug === y);
      if (A && B && A.slug !== B.slug) {
        linkPair = [A, B];
        track('duel_link_open', { a: A.slug, b: B.slug });
        setTimeout(() => sec.scrollIntoView({ behavior: 'smooth', block: 'start' }), 600);
      }
    }
  } catch (e) {}
  updateCount();
  render();
  setButtons(true);
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(ents => {
    if (ents.some(x => x.isIntersecting)) {
      if (!viewed) { viewed = true; track('duel_view', { duelos_previos: store.get(COUNT_KEY, 0) }); }
      loadPulse(false);
    }
  }, { threshold: 0.35 }) : null;
  if (io) io.observe(sec); else loadPulse(false);
}

onAuthStateChanged(auth, () => {});
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
window.rsDuelos = { render, loadPulse };
