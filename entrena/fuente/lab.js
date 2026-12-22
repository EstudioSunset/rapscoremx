/* ── Beat Lab ── cada pad es un loop de 4 compases. Uno por fila; el cambio entra al siguiente compás, así nadie tiene que tocar a tiempo.
   La velocidad mueve tempo y tono juntos, como un disco: las tres piezas siguen a tiempo y afinadas entre sí.
   Es un beat más de la lista ('mezcla'): por eso la ronda, la pausa y el cierre funcionan igual que con los de la casa. */
if (ENG) LAB = (() => {
  const BPM = 90, COMPAS = 240 / BPM, LARGO = 4 * COMPAS, DENTRO = 0.15, X = 0.006;
  const FILAS = [
    { id: 'bateria', nom: 'Batería', vol: 0.95, c: '#E51D32', t: '#fff', o: '#5A0F18', p: ['Limpia', 'Golpe', 'Hi-hats'] },
    { id: 'bajo',    nom: 'Bajo',    vol: 0.8,  c: '#FFC700', t: '#000', o: '#5C4800', p: ['Simple', 'Movido', 'Pesado'] },
    { id: 'melodia', nom: 'Melodía', vol: 0.85, c: '#19C463', t: '#000', o: '#0A4A26', p: ['Piano', 'Guitarra', 'Oscura'] },
  ];
  const M = { m: [1, 0, 0], v: 0 };   // m = pieza prendida por fila (0 = apagada); v = -2 a 2 semitonos
  const leer = (a, v) => { a = String(a || '').split('-').map(Number); if (a.length !== 3 || !a.every(n => [0, 1, 2, 3].includes(n)) || !a.some(Boolean)) return false; M.m = a; M.v = [-2, -1, 0, 1, 2].includes(+v) ? +v : 0; return true; };
  const guardado = store.get('mezcla', null); if (guardado) leer(guardado.m, guardado.v);
  const deLink = leer(qs.get('mezcla'), qs.get('vel')) || (VP && /^#beat-/.test(location.hash) && leer(location.hash.slice(6, 11), location.hash.slice(12)));
  const guardaM = () => store.set('mezcla', { m: M.m.join('-'), v: M.v });
  const tasa = () => Math.pow(2, M.v / 12);

  /* piezas */
  const bufs = {}, pidiendo = {}, falla = {};
  const clave = (f, n) => FILAS[f].id + '-' + n, puestas = () => M.m.map((n, f) => n && clave(f, n)).filter(Boolean);
  const bajar = k => pidiendo[k] || (pidiendo[k] = fetch('{{KIT}}' + k + '.mp3').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch(e => { delete pidiendo[k]; throw e; }));
  async function abrirPieza(k) { if (bufs[k]) return; const b = await decodificarMp3(await bajar(k)); bufs[k] = b; }
  const cargar = () => Promise.all(puestas().map(abrirPieza));

  /* sonido: el motor llama a compas() al principio de cada barra, con el tiempo exacto */
  let son = [null, null, null], tasaVa = 0, vivas = [0, 0, 0], golpeN = -1;
  const soltar = (a, t) => { try { a.g.gain.setValueAtTime(1, t); a.g.gain.linearRampToValueAtTime(0, t + X); a.src.stop(t + X + 0.01); } catch (e) {} };
  function poner(f, n, bar, t) {
    const c = ENG.ctx, src = c.createBufferSource(), g = c.createGain(), v = c.createGain(), en = DESFASE + ((bar % 4) + 4) % 4 * COMPAS;
    src.buffer = bufs[clave(f, n)]; src.loop = true; src.loopStart = DESFASE + DENTRO; src.loopEnd = DESFASE + DENTRO + LARGO; src.playbackRate.value = tasaVa;
    v.gain.value = FILAS[f].vol; g.gain.setValueAtTime(1, t); src.connect(g); g.connect(v); v.connect(ENG.bus); src.start(t, en);
    return { n, src, g };
  }
  const mando = { stop() { son.forEach(a => { if (a) try { a.src.stop(); } catch (e) {} }); son = [null, null, null]; tasaVa = 0; } };   // lo que el motor apaga al parar
  function compas(e, bar, s, t) {
    if (s) return;
    ENG.loopSrc = mando;
    const r = tasa(), otra = r !== tasaVa; if (otra) { tasaVa = r; e.bpm = BPM * r; }
    M.m.forEach((n, f) => {
      const a = son[f], toca = n && !bufs[clave(f, n)] ? (a ? a.n : 0) : n;   // si la pieza nueva no ha bajado, sigue la que estaba
      if (a && a.n === toca && !otra) return;
      if (a) soltar(a, t);
      son[f] = toca ? poner(f, toca, bar, t) : null;
    });
  }
  const st = { id: 'mezcla', name: 'Tu beat', sub: 'Lo armaste en Beat Lab', get bpm() { return BPM * tasa(); }, swing: 0, play: compas, cargar };
  BEATS.push(st);

  /* pantalla */
  $('#labPads').innerHTML = FILAS.map((f, i) => '<div class="lfila" role="group" aria-label="' + f.nom + '" style="--f:' + f.c + ';--ft:' + f.t + ';--fo:' + f.o + '"><h2>' + f.nom + '</h2><div>' + f.p.map((p, k) => '<button type="button" class="lpad" data-f="' + i + '" data-n="' + (k + 1) + '"><b>' + p + '</b><span><span class="barritas" aria-hidden="true"><i></i><i></i><i></i></span><em style="font-style:normal"></em></span></button>').join('') + '</div></div>').join('');
  const PADS = $$('.lpad'), LUCES = [...$('#labLuces').children], tocando = () => oyendo === 'mezcla' && actual === 'lab';
  let aviso = '';
  function pintarLab() {
    const va = tocando();
    PADS.forEach(b => {
      const f = +b.dataset.f, n = +b.dataset.n, si = M.m[f] === n, suena = va && vivas[f] === n, k = clave(f, n);
      b.setAttribute('aria-pressed', String(si));
      b.className = 'lpad' + (suena && si || si && !va ? ' suena' : '') + (si && va && !suena ? ' espera' : '') + (suena && !si ? ' sale' : '');
      b.querySelector('em').textContent = falla[k] && si ? 'Sin señal' : si && va && !suena ? (bufs[k] ? 'Ya entra' : 'Cargando') : si ? (va ? 'Suena' : 'Listo') : suena ? 'Ya sale' : '';
    });
    $('#lab .labreloj').classList.toggle('sonando', va); $('#labToca').setAttribute('aria-label', va ? 'Parar' : 'Tocar');
    if (!va) LUCES.forEach(l => { l.className = ''; });
    const hay = M.m.some(Boolean), b = Math.round(st.bpm);
    $('#labDice').textContent = aviso || (!hay ? 'Prende al menos un pad.' : va ? 'Entra en la siguiente barra.' : 'Toca un pad para empezar.');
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
      resto();
    } catch (e) { if (yo !== turno) return; callar(); aviso = 'No se pudo cargar. Revisa tu conexión y vuelve a tocar.'; pintarLab(); track('audio_error', { tipo: 'lab', in_app: IN_APP }); }
  }
  let pidioResto = false;
  function resto() {   // con el beat sonando se abren las demás piezas, una por una
    if (pidioResto || RED.saveData) return; pidioResto = true;
    (async () => { for (let f = 0; f < 3; f++) for (let n = 1; n < 4; n++) try { await abrirPieza(clave(f, n)); } catch (e) {} })();
  }
  const dato = x => Object.assign({ section: 'beat_lab', mezcla: M.m.join('-'), velocidad: M.v, in_app: IN_APP }, x || {});
  $('#labPads').addEventListener('click', e => {
    const b = e.target.closest('.lpad'); if (!b) return;
    const f = +b.dataset.f, n = +b.dataset.n, va = tocando(), prendido = M.m[f] === n; aviso = '';
    M.m[f] = prendido && va ? 0 : n; guardaM();   // parado, tocar un pad ya elegido lo pone a sonar en vez de apagarlo
    track('lab_pad', dato({ fila: FILAS[f].id, pieza: M.m[f] }));
    if (!va) return tocar();
    const k = clave(f, n); delete falla[k]; pintarLab();
    if (M.m[f] && !bufs[k]) abrirPieza(k).then(pintarLab, () => { falla[k] = true; pintarLab(); });
  });
  const mover = d => { M.v = Math.max(-2, Math.min(2, M.v + d)); guardaM(); pintarLab(); track('lab_velocidad', dato()); };
  $('#labMenos').addEventListener('click', () => mover(-1)); $('#labMas').addEventListener('click', () => mover(1));
  $('#labToca').addEventListener('click', () => tocando() ? callar() : tocar());
  $('#labVa').addEventListener('click', () => {
    if (S.modo === 'ep' || S.modo === '4x4' || S.modo === 'reto') S.modo = 'rima';
    S.beat = 'mezcla'; guardar(); track('lab_improvisa', dato()); empezar();
  });
  const alLink = q => { q.set('mezcla', M.m.join('-')); if (M.v) q.set('vel', M.v); };
  $('#labComparte').addEventListener('click', async () => {
    const q = new URLSearchParams({ lab: 1 }); alLink(q); const con = navigator.share && !VP ? 'native' : 'copiar';
    q.set('utm_source', con); q.set('utm_medium', 'share'); q.set('utm_campaign', 'beat_lab');
    const piezas = FILAS.map((f, i) => M.m[i] ? f.nom.toLowerCase() + ' ' + f.p[M.m[i] - 1] : '').filter(Boolean).join(', '), txt = 'Armé este beat: ' + piezas + ', a ' + Math.round(st.bpm) + ' BPM. Improvisa encima o cámbialo:', url = 'https://www.rapscoremx.com/?' + q;
    track('lab_comparte', dato({ metodo: con }));
    if (con === 'native') try { return await navigator.share({ title: 'Beat Lab · RapScore MX', text: txt, url }); } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(VP ? txt : txt + ' ' + url); aviso = VP ? 'Texto copiado. El link se agrega al publicar.' : 'Copiado. Pégalo en WhatsApp o Facebook.'; } catch (e) { aviso = VP ? txt : url; }
    pintarLab(); setTimeout(() => { aviso = ''; pintarLab(); }, 5000);
  });
  if (qs.get('beat') === 'mezcla') S.beat = 'mezcla';
  return { pintar: () => { const n = $('#listaBeats [data-v=mezcla] .n'); if (n) n.textContent = Math.round(st.bpm); if (actual === 'lab') pintarLab(); }, alLink,
    abrir() { if (!(VP || qs.get('lab') || (deLink && !conLink))) return; ir('lab', true); puestas().forEach(k => bajar(k).catch(() => {})); track('lab_view', dato({ de_link: !!deLink })); } };
})();
