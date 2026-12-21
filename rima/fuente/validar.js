// Revisa que cada familia rime en consonante con su ancla y que no haya palabras repetidas.
// Uso: node rima/fuente/validar.js
const path = require('path');
const Rima = require(path.join(__dirname, '../../batalla/fuente/rima.js'));
const { FAMILIAS, EPISODIOS } = require('./palabras.js');
let errores = 0, total = 0; const vistas = new Map();
const revisa = (etq, lista) => {
  const ancla = lista[0];
  lista.forEach(w => {
    total++;
    const k = w.toLowerCase();
    if (vistas.has(k) && vistas.get(k) !== etq && !etq.startsWith('ep:')) { console.log(`  repetida: ${w} (${vistas.get(k)} y ${etq})`); errores++; }
    if (!etq.startsWith('ep:')) vistas.set(k, etq);
    const c = Rima.classify(ancla, w);
    if (c !== 'c') { console.log(`  ${etq}: "${w}" no rima en consonante con "${ancla}" (${c})`); errores++; }
  });
};
Object.entries(FAMILIAS).forEach(([nv, fams]) => Object.entries(fams).forEach(([id, s]) => {
  const l = s.split(',').map(x => x.trim());
  if (l.length < 8) { console.log(`  ${id}: solo ${l.length} palabras (mínimo 8)`); errores++; }
  revisa(`n${nv}:${id}`, l);
}));
Object.entries(EPISODIOS).forEach(([id, ep]) => {
  if (!ep.libre) return ep.familias.forEach((f, i) => revisa(`ep:${id}#${i + 1}`, f));
  // Episodio de palabras sueltas: 1 palabra por fila, sin repetidas, 8 palabras = 32 compases.
  const pal = ep.familias.map(f => f.length === 1 ? f[0].toLowerCase() : (console.log(`  ep:${id}: cada fila debe tener 1 palabra`), errores++, ''));
  total += pal.length;
  if (new Set(pal).size !== pal.length) { console.log(`  ep:${id}: palabras repetidas`); errores++; }
  if (pal.length * (ep.tiempos || 4) !== 128) { console.log(`  ep:${id}: ${pal.length} palabras × ${ep.tiempos} tiempos no da 32 compases`); errores++; }
});
const nf = Object.values(FAMILIAS).reduce((a, f) => a + Object.keys(f).length, 0);
console.log(`${nf} familias, ${total} palabras revisadas, ${errores} problema(s).`);
process.exit(errores ? 1 : 0);
