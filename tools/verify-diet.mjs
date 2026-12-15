// Comprueba los macros de cada día de data/semana.json contra los objetivos.
// Uso: node tools/verify-diet.mjs [ruta]  → sale con código 1 si algún día queda fuera de rango.
import { readFileSync } from 'node:fs';

const file = process.argv[2] || new URL('../data/semana.json', import.meta.url);
const doc = JSON.parse(readFileSync(file, 'utf8'));
const { targets: T, nutrients_per_100g: N, edible_fraction: EDIBLE = {}, unit_g: UNIT = {} } = doc;
const DAY = { 1: 'Lun', 2: 'Mar', 3: 'Mié', 4: 'Jue', 5: 'Vie', 6: 'Sáb', 0: 'Dom' };
let fail = false;

const platesTotals = (plate) => {
  const t = { kcal: 0, p: 0, g: 0, hc: 0 };
  for (const [, , key, q] of plate.items) {
    const n = N[key];
    if (!n) throw new Error(`Ingrediente sin valores nutricionales: ${key}`);
    const grams = key === 'aceite' ? q : q * (UNIT[key] ?? 1) * (EDIBLE[key] ?? 1); // aceite: ml
    for (const m of ['kcal', 'p', 'g', 'hc']) t[m] += n[m] * grams / 100;
  }
  return t;
};

for (const w of doc.weeks) {
  console.log(`\nSemana ${w.week} · ${w.label ?? ''}`);
  for (const [k, plate] of Object.entries(w.plates)) {
    if (plate.flex) continue; // comidas libres (Navidad, cumpleaños…) no se calculan
    const t = platesTotals(plate);
    for (const m of ['kcal', 'p', 'g', 'hc']) {
      const diff = Math.abs(Math.round(t[m]) - plate[m]);
      if (diff > (m === 'kcal' ? 10 : 2)) { fail = true; console.log(`  ✗ ${k}: ${m} guardado ${plate[m]} ≠ calculado ${Math.round(t[m])}`); }
    }
  }
  for (const d of [1, 2, 3, 4, 5, 6, 0]) {
    const keys = (w.days[d] || []).filter(Boolean);
    if (keys.some(k => w.plates[k]?.flex)) { console.log(`  ${DAY[d]}  día con comida libre: no se valida`); continue; }
    const s = keys.reduce((a, k) => { const p = w.plates[k]; if (!p) throw new Error(`Plato inexistente: ${k}`);
      return { kcal: a.kcal + p.kcal, p: a.p + p.p, g: a.g + p.g, hc: a.hc + p.hc }; }, { kcal: 0, p: 0, g: 0, hc: 0 });
    const bad = ['kcal', 'p', 'g'].filter(m => s[m] < T[m][0] || s[m] > T[m][1]);
    if (bad.length) fail = true;
    console.log(`  ${bad.length ? '✗' : '✓'} ${DAY[d]}  ${s.kcal} kcal · ${s.p} g prot · ${s.g} g grasa · ${s.hc} g HC${bad.length ? '  ← fuera de rango: ' + bad.join(', ') : ''}`);
  }
}
if (fail) { console.error('\nHay días o platos fuera de rango.'); process.exit(1); }
console.log('\nTodo dentro de objetivos.');
