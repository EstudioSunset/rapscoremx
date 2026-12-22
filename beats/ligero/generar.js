// Desde la raíz del repo:  node beats/ligero/generar.js   (necesita ffmpeg con libmp3lame)
// Versión ligera de los beats de la casa: la que usan Freestyle Lab, Batalla, Rima y Entrena (HOUSE_BEATS en freestyle.js). MP3 porque lo abre cualquier celular (los .m4a de /beats traen audio Opus,
// que muchos iPhone no pueden decodificar en Web Audio). CBR y sin cabecera Xing a propósito: así se puede empezar a tocar con un
// pedazo del archivo (ver `bajarBeat` en entrena/fuente/app.js). Se corta donde termina el loop: lo de después nunca suena.
const { execFileSync } = require('child_process'), path = require('path'), fs = require('fs');
const repo = path.join(__dirname, '../..'), FS = require(path.join(repo, 'freestyle.js'));
// atrim: ffmpeg no quita los 6.5 ms de arranque de Opus y el navegador sí; sin esto el golpe caería tarde.
for (const b of FS.HOUSE_BEATS) {
  const de = path.join(repo, 'beats', path.basename(b.file).replace('.mp3', '.m4a')), a = path.join(__dirname, path.basename(b.file)), seg = (b.loopTo || b.bars) * 240 / b.bpm + 0.3;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', de, '-t', String(seg), '-af', 'atrim=start=0.0065,asetpts=PTS-STARTPTS', '-map_metadata', '-1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '112k', '-compression_level', '0', '-write_xing', '0', '-id3v2_version', '0', a]);
  console.log(path.basename(a), Math.round(fs.statSync(de).size / 1024) + ' KB ->', Math.round(fs.statSync(a).size / 1024) + ' KB');
}
