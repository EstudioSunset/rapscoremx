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
Object.entries(EPISODIOS).forEach(([id, ep]) => ep.familias.forEach((f, i) => revisa(`ep:${id}#${i + 1}`, f)));
const nf = Object.values(FAMILIAS).reduce((a, f) => a + Object.keys(f).length, 0);
console.log(`${nf} familias, ${total} palabras revisadas, ${errores} problema(s).`);
process.exit(errores ? 1 : 0);
