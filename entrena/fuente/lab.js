/* ── Beat Lab ── cada pad es un loop de 4 compases. Uno por fila; el cambio entra al siguiente compás, así nadie tiene que tocar a tiempo.
   La velocidad mueve tempo y tono juntos, como un disco: las tres piezas siguen a tiempo y afinadas entre sí.
   Es un beat más de la lista ('mezcla'): por eso la ronda, la pausa y el cierre funcionan igual que con los de la casa. */
const LAB_PRUEBA = true;   // en prueba (23 dic 2026): solo aparece con su link (/beat-lab/). false = también en el carrusel de la portada y en la lista de beats, para todos
if (ENG && (!LAB_PRUEBA || VP || qs.get('lab') || qs.get('mezcla'))) LAB = (() => {
  const DENTRO = 0.15, X = 0.006;
  // Estilos: cada uno trae sus 9 loops, su tempo y su tonalidad (beats/lab/<id>/). p = nombres de los pads por fila: batería, bajo y melodía.
  const ESTILOS = [
    { id: 'base',     nom: 'Clásico',  bpm: 90, p: [['Limpia', 'Golpe', 'Hi-hats'], ['Simple', 'Movido', 'Pesado'], ['Piano', 'Guitarra', 'Oscura']] },
    { id: 'boombap',  nom: 'Boom bap', bpm: 90, p: [['Seca', 'Sucia', 'Platillo'], ['Simple', 'Camina', 'Duro'], ['Piano', 'Metales', 'Vibráfono']] },
    { id: 'gfunk',    nom: 'G-funk',   bpm: 96, p: [['Aplauso', 'Pandero', 'Cencerro'], ['Simple', 'Funky', 'Resbala'], ['Silbido', 'Teclas', 'Cuerdas']] },
    { id: 'trapsoul', nom: 'Trapsoul', bpm: 70, p: [['Suave', 'Redoble', 'Dedos'], ['808', 'Resbala', 'Rebota'], ['Teclas', 'Coro', 'Guitarra']] },
    { id: 'lofi',     nom: 'Lo-fi',    bpm: 80, p: [['Suave', 'Vinil', 'Aro'], ['Simple', 'Camina', 'Salta'], ['Piano', 'Guitarra', 'Vibráfono']] },
  ], estilo = id => ESTILOS.find(e => e.id === id);
  const FILAS = [
    { id: 'bateria', nom: 'Batería', c: '#E51D32', t: '#fff', o: '#5A0F18' },
    { id: 'bajo',    nom: 'Bajo',    c: '#FFC700', t: '#000', o: '#5C4800' },
    { id: 'melodia', nom: 'Melodía', c: '#19C463', t: '#000', o: '#0A4A26' },
  ];
  // Lámina en el carrusel de la portada, al final (a pedido de Adn)
  MODOS.push({ id: 'lab', nom: 'Arma tu\u00a0beat', d: () => 'Junta batería, bajo y melodía. Luego rimas encima.', c: '#7A2BF0', t: '#fff', h: '#2E1060', pose: 'ofrece', abre: 'lab', boton: 'Armar mi beat', pie: '5 estilos. Todo cae a tiempo solo.' });
  const clave = (f, n, k = M.k) => k + '/' + FILAS[f].id + '-' + n;
  const M = { k: 'base', m: [1, 0, 0], v: 0, vol: {} };   // k = estilo; m = pieza prendida por fila (0 = apagada); v = -2 a 2 semitonos; vol = volumen de cada pad, solo si no es 100
  const VMAX = 150, volDe = k => M.vol[k] === undefined ? 100 : M.vol[k], ponVol = (k, x) => { x = Math.max(0, Math.min(VMAX, Math.round(x / 5) * 5)); if (x === 100) delete M.vol[k]; else M.vol[k] = x; return x; };
  const leer = (a, v, vols, k) => { a = String(a || '').split('-').map(Number); if (a.length !== 3 || !a.every(n => [0, 1, 2, 3].includes(n)) || !a.some(Boolean)) return false; M.k = estilo(k) ? k : 'base'; M.m = a; M.v = [-2, -1, 0, 1, 2].includes(+v) ? +v : 0;
    String(vols || '').split('-').forEach((x, f) => { if (f < 3 && a[f] && /^\d{1,3}$/.test(x)) ponVol(clave(f, a[f]), +x); }); return true; };
  const guardado = store.get('mezcla', null); if (guardado && leer(guardado.m, guardado.v, '', guardado.k)) for (const k in guardado.vol || {}) { const c = k.includes('/') ? k : 'base/' + k; if (/^[a-z]+\/(bateria|bajo|melodia)-[123]$/.test(c) && estilo(c.split('/')[0]) && Number.isFinite(guardado.vol[k])) ponVol(c, guardado.vol[k]); }
  const deLink = leer(qs.get('mezcla'), qs.get('vel'), qs.get('vol'), qs.get('estilo')) || (VP && /^#beat-/.test(location.hash) && leer(location.hash.slice(6, 11), location.hash.slice(12)));
  const guardaM = () => store.set('mezcla', { k: M.k, m: M.m.join('-'), v: M.v, vol: M.vol });
  const tasa = () => Math.pow(2, M.v / 12), bpmDe = k => estilo(k).bpm;

  /* piezas */
  const bufs = {}, pidiendo = {}, falla = {};
  const puestas = () => M.m.map((n, f) => n && clave(f, n)).filter(Boolean);
  const bajar = k => pidiendo[k] || (pidiendo[k] = fetch('{{KIT}}' + k + '.mp3').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch(e => { delete pidiendo[k]; throw e; }));
  async function abrirPieza(k) { if (bufs[k]) return; const b = await decodificarMp3(await bajar(k)); bufs[k] = b; }
  const cargar = () => Promise.all(puestas().map(abrirPieza));

  /* sonido: el motor llama a compas() al principio de cada barra, con el tiempo exacto */
  let son = [null, null, null], tasaVa = 0, estiloVa = '', vivas = [0, 0, 0], golpeN = -1;
  const soltar = (a, t) => { try { a.g.gain.setValueAtTime(1, t); a.g.gain.linearRampToValueAtTime(0, t + X); a.src.stop(t + X + 0.01); } catch (e) {} };
  function poner(f, n, bar, t) {
    const k = clave(f, n, estiloVa), COMPAS = 240 / bpmDe(estiloVa), LARGO = 4 * COMPAS, c = ENG.ctx, src = c.createBufferSource(), g = c.createGain(), v = c.createGain(), en = DESFASE + ((bar % 4) + 4) % 4 * COMPAS;
    src.buffer = bufs[k]; src.loop = true; src.loopStart = DESFASE + DENTRO; src.loopEnd = DESFASE + DENTRO + LARGO; src.playbackRate.value = tasaVa;
    v.gain.value = volDe(k) / 100; g.gain.setValueAtTime(1, t); src.connect(g); g.connect(v); v.connect(ENG.bus); src.start(t, en);
    return { n, src, g, v };
  }
  const mando = { stop() { son.forEach(a => { if (a) try { a.src.stop(); } catch (e) {} }); son = [null, null, null]; tasaVa = 0; estiloVa = ''; } };   // lo que el motor apaga al parar
  function compas(e, bar, s, t) {
    if (s) return;
    ENG.loopSrc = mando;
    const r = tasa(), cambia = estiloVa !== M.k && (!estiloVa || puestas().every(k => bufs[k]));   // el estilo nuevo entra completo; si algo no ha bajado, sigue el que estaba
    if (cambia) { estiloVa = M.k; for (const k in bufs) if (!k.startsWith(M.k + '/')) delete bufs[k]; }   // en memoria, solo el estilo que suena (ya abiertos pesan ~45 MB)
    const otra = cambia || r !== tasaVa; if (otra) { tasaVa = r; e.bpm = bpmDe(estiloVa) * r; }
    if (estiloVa !== M.k && !otra) return;
    M.m.forEach((n, f) => {
      const a = son[f], toca = estiloVa !== M.k ? (a ? a.n : 0) : n && !bufs[clave(f, n)] ? (a ? a.n : 0) : n;   // si la pieza nueva no ha bajado, sigue la que estaba
      if (a && a.n === toca && !otra) return;
      if (a) soltar(a, t);
      son[f] = toca ? poner(f, toca, bar, t) : null;
    });
  }
  const st = { id: 'mezcla', name: 'Tu beat', sub: 'Lo armaste en Beat Lab', get bpm() { return bpmDe(M.k) * tasa(); }, swing: 0, play: compas, cargar };
  BEATS.push(st);

  /* pantalla */
  $('#labPads').innerHTML = FILAS.map((f, i) => '<div class="lfila" role="group" aria-label="' + f.nom + '" style="--f:' + f.c + ';--ft:' + f.t + ';--fo:' + f.o + '"><h2>' + f.nom + '<span></span></h2><div>' + [0, 1, 2].map(k => '<button type="button" class="lpad" aria-describedby="labAyuda" data-f="' + i + '" data-n="' + (k + 1) + '"><i class="nivel" aria-hidden="true"></i><b></b><span><span class="barritas" aria-hidden="true"><i></i><i></i><i></i></span><em style="font-style:normal"></em></span></button>').join('') + '</div></div>').join('');
  $('#labEstilos').innerHTML = ESTILOS.map(e => '<button type="button" data-v="' + e.id + '">' + e.nom + '</button>').join('');
  const PADS = $$('.lpad'), LUCES = [...$('#labLuces').children], tocando = () => oyendo === 'mezcla' && actual === 'lab';
  let aviso = '', ajusta = null, toques = 0;   // ajusta = pad que se está subiendo o bajando con el dedo
  function pintarLab() {
    const va = tocando(), E = estilo(M.k), ya = estiloVa === M.k;
    $$('#labEstilos button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === M.k)));
    PADS.forEach(b => {
      const f = +b.dataset.f, n = +b.dataset.n, si = M.m[f] === n, suena = va && ya && vivas[f] === n, k = clave(f, n);
      b.querySelector('b').textContent = E.p[f][n - 1];
      b.setAttribute('aria-pressed', String(si));
      b.className = 'lpad' + (suena && si || si && !va ? ' suena' : '') + (si && va && !suena ? ' espera' : '') + (suena && !si ? ' sale' : '');
      b.querySelector('em').textContent = falla[k] && si ? 'Sin señal' : si && va && !suena ? (bufs[k] ? 'Ya entra' : 'Cargando') : si ? (va ? 'Suena' : 'Listo') : suena ? 'Ya sale' : '';
      const x = volDe(k), mide = ajusta && ajusta.b === b; b.classList.toggle('mide', !!mide); b.style.setProperty('--n', (x / VMAX).toFixed(3));
      b.setAttribute('aria-label', b.querySelector('b').textContent + ', volumen ' + x + ' %');
      if (si) b.closest('.lfila').querySelector('h2 span').textContent = mide || x !== 100 ? 'Volumen ' + x + ' %' : '';
    });
    $('#lab .labreloj').classList.toggle('sonando', va); $('#labToca').setAttribute('aria-label', va ? 'Parar' : 'Tocar');
    if (!va) LUCES.forEach(l => { l.className = ''; });
    M.m.forEach((n, f) => { if (!n) $$('.lfila')[f].querySelector('h2 span').textContent = ''; });
    const hay = M.m.some(Boolean), b = Math.round(st.bpm);
    $('#labDice').textContent = aviso || (!hay ? 'Prende al menos un pad.' : ajusta ? 'Sube o baja el dedo.' : va ? (toques > 1 && !store.get('labvol', false) ? 'Deja presionado un pad para subirle o bajarle.' : 'Entra en la siguiente barra.') : 'Toca un pad para empezar.');
    $('#labVa').disabled = !hay || cargando; $('#labComparte').disabled = !hay;
    $('#labBpm').textContent = b + ' BPM'; $('#labTono').textContent = M.v ? 'Tono ' + (M.v > 0 ? '+' : '−') + Math.abs(M.v) : 'Tono original';
    $('#labMenos').disabled = M.v === -2; $('#labMas').disabled = M.v === 2; [...$('#labRayas').children].forEach((i, k) => { i.className = k === M.v + 2 ? 'on' : ''; });
  }
  async function tocar() {
    callar(); const yo = ++turno; oyendo = 'mezcla'; vivas = [0, 0, 0]; aviso = ''; pintarLab();
    try {
      const listo = despertar(); await cargar(); await listo; if (yo !== turno) return;
      ENG.style = st; ENG.pendingStyle = null; ENG.setBpm(st.bpm); ENG.setVolume(0.85); ENG.start(false);
      correr(ev => {
        golpe = { t: ev.t, seg: 60 / ENG.bpm }; golpeN = ev.beat; LUCES.forEach((l, i) => { l.className = i === golpeN ? 'on' : ''; });
        if (ev.beat === 0) { vivas = son.map(a => a ? a.n : 0); pintarLab(); }
      }, p => { if (!quieto.matches) $('#labPads').style.setProperty('--p', Math.pow(1 - p, 2).toFixed(2)); cabecear($('#lab .cabecea'), p); });
      resto(M.k);
    } catch (e) { if (yo !== turno) return; callar(); aviso = 'No se pudo cargar. Revisa tu conexión y vuelve a tocar.'; pintarLab(); track('audio_error', { tipo: 'lab', in_app: IN_APP }); }
  }
  function resto(k) {   // con el beat sonando se abren las demás piezas del estilo, una por una
    if (RED.saveData) return;
    (async () => { for (let f = 0; f < 3; f++) for (let n = 1; n < 4; n++) { if (M.k !== k) return; try { await abrirPieza(clave(f, n, k)); } catch (e) {} } })();
  }
  $('#labEstilos').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.dataset.v === M.k) return;
    const k = b.dataset.v; M.k = k; aviso = ''; if (!M.m.some(Boolean)) M.m = [1, 0, 0];
    guardaM(); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); track('lab_estilo', dato());
    if (!tocando()) return tocar();   // elegir un estilo lo pone a sonar
    pintarLab(); puestas().forEach(p => { delete falla[p]; });
    cargar().then(() => { pintarLab(); resto(k); }, () => { if (M.k === k) { puestas().forEach(p => { if (!bufs[p]) falla[p] = true; }); pintarLab(); } });
  });
  const dato = x => Object.assign({ section: 'beat_lab', estilo: M.k, mezcla: M.m.join('-'), velocidad: M.v, in_app: IN_APP }, x || {});
  $('#labPads').addEventListener('click', e => {
    const b = e.target.closest('.lpad'); if (!b) return;
    if (recien) { recien = false; return; }   // venía de ajustar el volumen: ese soltar no es un toque
    toques++;
    const f = +b.dataset.f, n = +b.dataset.n, va = tocando(), prendido = M.m[f] === n; aviso = '';
    M.m[f] = prendido && va ? 0 : n; guardaM();   // parado, tocar un pad ya elegido lo pone a sonar en vez de apagarlo
    track('lab_pad', dato({ fila: FILAS[f].id, pieza: M.m[f] }));
    if (!va) return tocar();
    const k = clave(f, n); delete falla[k]; pintarLab();
    if (M.m[f] && !bufs[k]) abrirPieza(k).then(pintarLab, () => { falla[k] = true; pintarLab(); });
  });
  /* volumen: dejar presionado un pad y deslizar. 1 % por pixel; el pad se llena según el nivel y el número sale arriba, donde no lo tapa el dedo */
  let recien = false, reloj2 = 0, inicio = null;
  function subir(b, x) {
    const f = +b.dataset.f, n = +b.dataset.n, k = clave(f, n), v = ponVol(k, x);
    if (estiloVa === M.k && son[f] && son[f].n === n) son[f].v.gain.setTargetAtTime(v / 100, ENG.ctx.currentTime, 0.015);
    pintarLab(); return v;
  }
  function empezarAjuste() {
    const b = inicio.b, f = +b.dataset.f, n = +b.dataset.n, k = clave(f, n), estaba = M.m[f] === n;
    ajusta = { b, y: inicio.y, x: volDe(k) }; recien = true; M.m[f] = n; aviso = '';
    try { navigator.vibrate && navigator.vibrate(12); } catch (e) {}
    if (!tocando()) tocar(); else if (!estaba && !bufs[k]) abrirPieza(k).then(pintarLab, () => { falla[k] = true; pintarLab(); });
    pintarLab();
  }
  const soltarDedo = () => {
    clearTimeout(reloj2); inicio = null; if (!ajusta) return;
    const b = ajusta.b, k = clave(+b.dataset.f, +b.dataset.n); ajusta = null; store.set('labvol', true); guardaM(); pintarLab(); track('lab_volumen', dato({ pieza: k, volumen: volDe(k) }));
    setTimeout(() => { recien = false; }, 60);
  };
  $('#labPads').addEventListener('pointerdown', e => {
    const b = e.target.closest('.lpad'); recien = false; if (!b || e.button) return;
    clearTimeout(reloj2); inicio = { b, y: e.clientY, X: e.clientX }; reloj2 = setTimeout(empezarAjuste, 320);
  });
  addEventListener('pointermove', e => {
    if (ajusta) return void subir(ajusta.b, ajusta.x + ajusta.y - e.clientY);
    if (inicio && Math.hypot(e.clientY - inicio.y, e.clientX - inicio.X) > 10) { clearTimeout(reloj2); inicio = null; }   // está deslizando la página, no ajustando
  });
  ['pointerup', 'pointercancel', 'blur'].forEach(n => addEventListener(n, soltarDedo));
  $('#labPads').addEventListener('touchmove', e => { if (ajusta && e.cancelable) e.preventDefault(); }, { passive: false });   // mientras se ajusta, la página no se mueve
  $('#labPads').addEventListener('contextmenu', e => e.preventDefault());
  $('#labPads').addEventListener('keydown', e => { const d = { ArrowUp: 10, ArrowDown: -10 }[e.key], b = e.target.closest('.lpad'); if (d && b) { e.preventDefault(); subir(b, volDe(clave(+b.dataset.f, +b.dataset.n)) + d); guardaM(); } });
  const mover = d => { M.v = Math.max(-2, Math.min(2, M.v + d)); guardaM(); pintarLab(); track('lab_velocidad', dato()); };
  $('#labMenos').addEventListener('click', () => mover(-1)); $('#labMas').addEventListener('click', () => mover(1));
  $('#labToca').addEventListener('click', () => tocando() ? callar() : tocar());
  $('#labVa').addEventListener('click', () => {
    if (S.modo === 'lab' || S.modo === 'ep' || S.modo === 'reto') S.modo = 'rima';
    S.beat = 'mezcla'; guardar(); track('lab_improvisa', dato()); entrar();
  });
  const alLink = q => { if (M.k !== 'base') q.set('estilo', M.k); q.set('mezcla', M.m.join('-')); if (M.v) q.set('vel', M.v); if (M.m.some((n, f) => n && volDe(clave(f, n)) !== 100)) q.set('vol', M.m.map((n, f) => n ? volDe(clave(f, n)) : 100).join('-')); };
  $('#labComparte').addEventListener('click', async () => {
    const q = new URLSearchParams(); alLink(q); const con = navigator.share && !VP ? 'native' : 'copiar';
    q.set('utm_source', con); q.set('utm_medium', 'share'); q.set('utm_campaign', 'beat_lab');
    const piezas = FILAS.map((f, i) => M.m[i] ? f.nom.toLowerCase() + ' ' + estilo(M.k).p[i][M.m[i] - 1] : '').filter(Boolean).join(', '), txt = 'Armé este beat' + (M.k === 'base' ? '' : ' de ' + estilo(M.k).nom) + ': ' + piezas + ', a ' + Math.round(st.bpm) + ' BPM. Improvisa encima o cámbialo:', url = 'https://www.rapscoremx.com/beat-lab/?' + q;
    track('lab_comparte', dato({ metodo: con }));
    if (con === 'native') try { return await navigator.share({ title: 'Beat Lab · RapScore MX', text: txt, url }); } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(VP ? txt : txt + ' ' + url); aviso = VP ? 'Texto copiado. El link se agrega al publicar.' : 'Copiado. Pégalo en WhatsApp o Facebook.'; } catch (e) { aviso = VP ? txt : url; }
    pintarLab(); setTimeout(() => { aviso = ''; pintarLab(); }, 5000);
  });
  if (qs.get('beat') === 'mezcla') S.beat = 'mezcla';
  return { pintar: () => { const n = $('#listaBeats [data-v=mezcla] .n'); if (n) n.textContent = Math.round(st.bpm); if (actual === 'lab') pintarLab(); }, alLink,
    abrir() { if (!(VP || qs.get('lab') || (deLink && !conLink))) return; ir('lab', true); puestas().forEach(k => bajar(k).catch(() => {})); track('lab_view', dato({ de_link: !!deLink })); } };
})();
