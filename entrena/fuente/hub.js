/* ── HUB02 ── Explorar, ficha del artista y Mi progreso. La práctica vive aquí; los votos, en /ranking/. */
const HUB = (() => {
  const A = {{ARTISTAS}}, CON = ['inicio', 'explora', 'ficha', 'progreso', 'final'];
  const llano = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
  // Dibujo fijo por nombre. Es adorno: no es audio del artista.
  function onda(txt, n, alto) {
    const r = rng(hash(txt)), f1 = 2 + r() * 3, f2 = 7 + r() * 6, w = 300 / n; let s = '';
    for (let i = 0; i < n; i++) { const t = i / n, h = Math.max(.08, Math.abs(Math.sin(t * Math.PI * f1 + r() * .3)) * .62 + Math.abs(Math.sin(t * Math.PI * f2)) * .24 + r() * .14) * alto; s += '<rect x="' + (i * w + w * .2).toFixed(1) + '" y="' + ((alto - h) / 2).toFixed(1) + '" width="' + (w * .58).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="' + (w * .25).toFixed(1) + '"/>'; }
    return '<svg aria-hidden="true" viewBox="0 0 300 ' + alto + '" preserveAspectRatio="none" fill="currentColor">' + s + '</svg>';
  }
  const lugar = a => [a.c, a.e].filter(Boolean).join(', ') || 'Origen por confirmar';
  const EST = [...new Set(A.map(a => a.e).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
  $('#exEstado').innerHTML = '<option value="">Todos los estados</option>' + EST.map(e => '<option>' + esc(e) + '</option>').join('');
  $('#exLista').innerHTML = A.map(a => '<button type="button" data-s="' + a.s + '"><span class="onda">' + onda(a.s, 11, 180) + '</span><span><b>' + esc(a.n) + '</b><small>' + esc(lugar(a)) + '</small></span>{{DER}}</button>').join('');
  const filas = [...$('#exLista').children], CLAVE = A.map(a => llano(a.n + ' ' + a.c + ' ' + a.e));
  try { history.scrollRestoration = 'manual'; } catch (e) {}
  let scroll = 0, sel = null, previo = null, avisa = 0;
  function filtrar() {
    const q = llano($('#exBusca').value.trim()), e = $('#exEstado').value; let n = 0;
    filas.forEach((f, i) => { const si = (!e || A[i].e === e) && q.split(/\s+/).every(p => CLAVE[i].includes(p)); f.hidden = !si; if (si) n++; });
    $('#exCuenta').textContent = n === 1 ? '1 artista' : n + ' artistas'; $('#exNada').hidden = n > 0;
    clearTimeout(avisa); if (q || e) avisa = setTimeout(() => track('explore_filter', { con_texto: q ? 'yes' : 'no', estado: e || '(todos)', resultados: n }), 900);
  }
  $('#exBusca').addEventListener('input', filtrar); $('#exEstado').addEventListener('change', filtrar); filtrar();
  function abrir(s) {
    sel = A.find(a => a.s === s); if (!sel) return;
    $('#fcOnda').innerHTML = onda(sel.s, 56, 104); $('#fcNom').textContent = sel.n; $('#fcLugar').textContent = lugar(sel) + (sel.t ? ' · ' + sel.t : '');
    $('#fcBio').textContent = sel.b; $('#fcVota').href = 'https://www.rapscoremx.com/ranking/?calificar=' + sel.s + '#votar';
    $('#fcNota').textContent = 'Ejercicio de RapScore MX. No lo hizo ni lo avala ' + sel.n + '.';
    track('view_artist', { artist_name: sel.n, page: 'hub' });
  }
  $('#exLista').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { scroll = scrollY; abrir(b.dataset.s); ir('ficha'); } });
  $('#fcVolver').addEventListener('click', () => ir('explora'));
  $('#fcVa').addEventListener('click', () => {   // la ronda de la ficha no cambia lo que la persona ya tenía elegido
    if (!previo) previo = { modo: S.modo, dur: S.dur, nv: S.nv.rima };
    S.modo = 'rima'; S.dur = 16; S.nv.rima = 1; DE = sel.s; pintar(); track('artist_practice_start', { artist_name: sel.n, modalidad: 'rima', in_app: IN_APP }); empezar();
  });
  function soltar() { if (previo) { S.modo = previo.modo; S.dur = previo.dur; S.nv.rima = previo.nv; previo = null; guardar(); } DE = ''; }
  function progreso() {
    const dias = new Set(store.get('dias', [])), n = store.get('rondas', 0), si = guarda && n > 0, hoy = fecha(), d = new Date(); d.setDate(d.getDate() - (d.getDay() + 6) % 7);
    let k = 0; const sem = ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(l => { const f = fecha(d), va = dias.has(f); d.setDate(d.getDate() + 1); if (va) k++; return '<i class="' + (va ? 'si' : '') + (f === hoy ? ' hoy' : '') + '">' + l + '</i>'; }).join('');
    $('#pgNo').hidden = si; $('#pgSi').hidden = !si; $('#pgVa').textContent = si ? 'Volver a practicar' : 'Ir a Entrena';
    if (!si) { $('#pgOnda').innerHTML = onda('progreso', 56, 96); $('#pgNoT').textContent = guarda ? 'Tu primera ronda te espera' : 'Historial no disponible'; $('#pgNoP').textContent = guarda ? 'Cuando termines una práctica, aquí verás cuánto entrenaste esta semana.' : 'Este navegador no deja guardar tu avance. Puedes practicar igual.'; return; }
    $('#pgDias').textContent = k + (k === 1 ? ' día' : ' días'); $('#pgDiasP').textContent = k >= META ? 'de práctica esta semana. Meta cumplida.' : 'de práctica esta semana. La meta son ' + META + '.';
    $('#pgSem').innerHTML = sem; $('#pgSem').setAttribute('role', 'img'); $('#pgSem').setAttribute('aria-label', k + ' de 7 días esta semana');
    $('#pgDatos').innerHTML = [['Rondas terminadas', n], ['Días seguidos', racha()], ['Ronda más larga', store.get('larga', 0) + ' barras']].map(x => '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>').join('');
    const u = store.get('ultima', null); $('#pgUlt').hidden = !u; if (u) $('#pgUltP').textContent = [u.m, u.n, u.b + ' barras'].filter(Boolean).join(' · ');
  }
  // Dos formas de elegir la modalidad, para compararlas en la vista previa: láminas (como está publicado) o pestañas (HUB02-D v0.1).
  const CORTO = { rima: 'Rima', memoria: 'Memoria', extremo: 'Extremo', reto: 'Reto del día', suelta: 'Sueltas', libre: 'Libre' };
  let pest = store.get('vista', 'pest') === 'pest';
  $('#pests').innerHTML = MODOS.map(m => '<button type="button" data-m="' + m.id + '" style="--t:' + m.c + '">' + (CORTO[m.id] || m.nom) + '</button>').join('');
  const alaVista = b => { const c = $('#pests'); c.scrollTo({ left: b.offsetLeft - (c.clientWidth - b.offsetWidth) / 2, behavior: quieto.matches ? 'instant' : 'smooth' }); };
  $('#pests').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { elegirModo(b.dataset.m, 'pestana'); alaVista(b); } });
  function vista() { document.body.classList.toggle('pest', pest); $$('#cual button').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.v === 'pest') === pest))); }
  $('#cual').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; pest = b.dataset.v === 'pest'; store.set('vista', b.dataset.v); vista(); pintar(); centrar(false); });
  $('#iniExp').addEventListener('click', () => { scroll = 0; ir('explora'); });
  vista();
  $('#pgVa').addEventListener('click', () => ir('inicio'));
  $('#nav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { scroll = 0; track('cta_click', { cta: 'nav_' + b.dataset.v, section: 'entrena' }); ir(b.dataset.v); } });
  return {
    vistas: ['explora', 'ficha', 'progreso'],
    destino: v => ['explora', 'progreso'].includes(v) || (v === 'ficha' && sel) ? v : (v === 'juego' || v === 'final' || v === 'beats') && DE ? 'ficha' : 'inicio',
    alIr(v) {
      document.body.classList.toggle('connav', CON.includes(v));
      const m = v === 'ficha' ? 'explora' : v === 'final' ? 'inicio' : v; $$('#nav button').forEach(b => b.dataset.v === m ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
      if (['inicio', 'explora', 'ficha', 'progreso'].includes(v)) soltar();
      if (v === 'explora' && scroll) scrollTo(0, scroll);
      if (v === 'progreso') progreso();
    },
    get pest() { return pest; },
    pintar() { $$('#pests button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === S.modo))); },
    cierre() {
      const c = $('#fiArt'); c.textContent = ''; const pon = (t, cl, f) => { const b = document.createElement('button'); b.type = 'button'; b.className = cl; b.textContent = t; b.addEventListener('click', f); c.append(b); };
      const a = DE && A.find(x => x.s === DE); if (a) pon('Volver a ' + a.n, 'contorno', () => { track('artist_return', { artist_name: a.n }); ir('ficha'); });
      c.hidden = !a;
    }
  };
})();
