// Desde la raíz del repo:  node beats/lab/generar.js <kit> <carpeta con los WAV>     (necesita ffmpeg con libmp3lame)
// Revisa los 9 loops de un kit y los deja listos para el sitio en beats/lab/<kit>/*.mp3. Los WAV no se suben.
// Nombres: bateria-1.wav … bateria-3.wav, bajo-1.wav …, melodia-1.wav …   Todos con el mismo BPM y 4 compases exactos.
const { execFileSync: ex, spawnSync } = require('child_process'), path = require('path'), fs = require('fs');
const BPM = { provisional: 90, callejon: 90 }, [, , kit, de] = process.argv;
if (!BPM[kit] || !de) { console.error('Uso: node beats/lab/generar.js <' + Object.keys(BPM).join('|') + '> <carpeta>'); process.exit(1); }
const dur = 960 / BPM[kit], fuera = path.join(__dirname, kit); fs.mkdirSync(fuera, { recursive: true });
let mal = 0;
for (const f of ['bateria', 'bajo', 'melodia']) for (const n of [1, 2, 3]) {
  const wav = path.join(de, f + '-' + n + '.wav'), dst = path.join(fuera, f + '-' + n + '.mp3');
  if (!fs.existsSync(wav)) { console.log('FALTA  ', f + '-' + n + '.wav'); mal++; continue; }
  const seg = +ex('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav]);
  const pico = +(/max_volume: (-?[\d.]+)/.exec(String(spawnSync('ffmpeg', ['-i', wav, '-af', 'volumedetect', '-f', 'null', '-']).stderr)) || [])[1];
  const av = []; if (Math.abs(seg - dur) > 0.012) { av.push('dura ' + seg.toFixed(3) + ' s y debe durar ' + dur.toFixed(3)); mal++; } if (pico > -3) av.push('viene muy fuerte (' + pico + ' dB)');
  // loop + sus primeros 0.3 s pegados al final: así el punto donde da la vuelta queda lejos de la orilla del MP3 y no truena
  ex('ffmpeg', ['-v', 'error', '-y', '-stream_loop', '1', '-i', wav, '-t', String(dur + 0.3), '-map_metadata', '-1', '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '112k', '-compression_level', '0', '-write_xing', '0', '-id3v2_version', '0', dst]);
  console.log(av.length ? 'REVISA ' : 'bien   ', f + '-' + n, seg.toFixed(3) + ' s', pico + ' dB', Math.round(fs.statSync(dst).size / 1024) + ' KB', av.join('; '));
}
if (mal) { console.error(mal + ' problema(s)'); process.exit(1); }
