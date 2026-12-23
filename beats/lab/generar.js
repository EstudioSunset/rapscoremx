// Desde la raíz del repo:  node beats/lab/generar.js <kit> <carpeta con los WAV>     (necesita ffmpeg con libmp3lame)
// Revisa los 9 loops de un kit, los mezcla y los deja listos para el sitio en beats/lab/<kit>/*.mp3. Los WAV no se suben.
// Nombres: bateria-1.wav … bateria-3.wav, bajo-1.wav …, melodia-1.wav …   Todos con el mismo BPM y 4 compases exactos.
// Mezcla: 1) empareja los tres loops de cada fila (promedio de cómo se oyen en audífonos y en una bocina de celular);
//         2) al bajo le suma una copia saturada, solo en medios: una bocina chica no da 40–80 Hz, pero con los armónicos el oído reconoce la nota.
const { spawnSync } = require('child_process'), path = require('path'), fs = require('fs');
const BPM = { base: 90, callejon: 90, boombap: 90, gfunk: 96, trapsoul: 70, lofi: 80 }, [, , kit, de] = process.argv;
if (!BPM[kit] || !de) { console.error('Uso: node beats/lab/generar.js <' + Object.keys(BPM).join('|') + '> <carpeta>'); process.exit(1); }
const META = { bateria: -20.5, melodia: -24.5, bajo: -21, bajoCel: -26 };   // batería y melodía: promedio audífonos/celular. Bajo: cuerpo en audífonos y armónicos en celular, por separado
const dur = 960 / BPM[kit], fuera = path.join(__dirname, kit); fs.mkdirSync(fuera, { recursive: true });
const ff = a => { const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...a], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr.slice(-600)); return r.stderr; };
const CEL = 'highpass=f=380,highpass=f=380,';   // bocina chica
const mide = (f, pre = '') => +ff(['-stream_loop', '1', '-i', f, '-af', pre + 'ebur128', '-f', 'null', '-']).match(/I:\s+(-?[\d.]+) LUFS/g).pop().match(/-?[\d.]+/)[0];
const pico = f => +(/max_volume: (-?[\d.]+)/.exec(ff(['-i', f, '-af', 'volumedetect', '-f', 'null', '-'])) || [])[1];
const largo = f => +spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }).stdout;
const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'lab-')), dB = x => (x > 0 ? '+' : '') + x.toFixed(1);
let mal = 0;
for (const f of ['bateria', 'bajo', 'melodia']) for (const n of [1, 2, 3]) {
  const id = f + '-' + n, wav = path.join(de, id + '.wav'), dst = path.join(fuera, id + '.mp3'), mez = path.join(tmp, id + '.wav');
  if (!fs.existsSync(wav)) { console.log('FALTA  ', id + '.wav'); mal++; continue; }
  const seg = largo(wav), av = []; if (Math.abs(seg - dur) > 0.012) { av.push('dura ' + seg.toFixed(3) + ' s y debe durar ' + dur.toFixed(3)); mal++; }
  if (pico(wav) > -1) av.push('viene muy fuerte (' + pico(wav) + ' dB): puede traer limitador');
  // tres vueltas seguidas y se usa la de en medio: así los filtros no dejan un salto donde el loop se repite
  const tres = ['-stream_loop', '2', '-i', wav], medio = `atrim=${dur}:${2 * dur},asetpts=PTS-STARTPTS`, sale = ['-ar', '44100', '-ac', '2', '-c:a', 'pcm_f32le', '-y', mez];
  if (f === 'bajo') {
    const g = META.bajo - mide(wav), empuja = -3 - pico(wav), sat = `volume=${empuja}dB,lowpass=f=300,aeval='tanh(14*val(0)+0.5)-tanh(0.5)|tanh(14*val(1)+0.5)-tanh(0.5)',highpass=f=320,highpass=f=320,lowpass=f=2200`;
    ff([...tres, '-af', sat + ',' + medio, ...sale]); const gs = META.bajoCel - mide(mez, CEL);
    ff([...tres, '-filter_complex', `[0]asplit[a][b];[a]volume=${g}dB[c];[b]${sat},volume=${gs}dB[d];[c][d]amix=2:normalize=0,${medio}`, ...sale]);
  } else ff([...tres, '-af', `volume=${META[f] - (mide(wav) + mide(wav, CEL)) / 2}dB,${medio}`, ...sale]);
  if (pico(mez) > -1) { av.push('pico alto ya mezclado: ' + pico(mez) + ' dB'); }
  // loop + sus primeros 0.3 s pegados al final: así el punto donde da la vuelta queda lejos de la orilla del MP3 y no truena
  ff(['-stream_loop', '1', '-i', mez, '-t', String(dur + 0.3), '-map_metadata', '-1', '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '112k', '-compression_level', '0', '-write_xing', '0', '-id3v2_version', '0', '-y', dst]);
  console.log(av.length ? 'REVISA ' : 'bien   ', id.padEnd(10), 'audífonos', dB(mide(wav)), '->', dB(mide(mez)), '| celular', dB(mide(wav, CEL)), '->', dB(mide(mez, CEL)), '| pico', pico(mez), av.join('; '));
}
fs.rmSync(tmp, { recursive: true });
if (mal) { console.error(mal + ' problema(s)'); process.exit(1); }
