// Genera una copia de seguridad con el formato de la v1 (10 días variados) para probar la migración.
import { writeFileSync } from 'node:fs';
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const base = new Date(2026, 11, 5);
const days = {};
for (let i = 0; i < 10; i++) {
  const d = new Date(base); d.setDate(base.getDate() + i);
  const k = iso(d), wd = d.getDay();
  days[k] = {
    sleep: { bed: '22:0' + (i % 5), wake: '05:00', hours: 7 - (i % 3) * 0.5, quality: (i % 5) + 1 },
    meals: { breakfast: true, lunch: i % 4 !== 0, snack: i % 3 !== 0, dinner: true },
    water: i % 2 === 0,
    training: { type: ['Descanso','Fuerza A','Rodaje suave Z2','Fuerza B','Movilidad','Fuerza C','Rodaje + aceleraciones'][wd], completed: wd !== 0 && i !== 7, duration: 40 + i,
      exercises: wd === 1 ? [{ name: 'Flexiones', sets: '4', reps: '12, 11, 10, 9', load: '' }, { name: 'Sentadilla con peso corporal o mochila', sets: '4', reps: '15', load: '8' }] : [], notes: i === 3 ? 'Buenas sensaciones' : '' },
    habits: { mobility: i % 2 === 0, sunlight: true, noCaffeine: i !== 5, prep: i % 3 !== 1, supplements: true },
    weight: i % 2 === 0 ? +(66.6 + i * 0.06).toFixed(1) : null, notes: i === 6 ? 'Mucha hambre por la tarde' : '', sick: i === 8
  };
}
const backup = {
  version: 1, days,
  measurements: { '2026-12-07': { waist: 76, chest: 96, arm: 33.5, thigh: 54 }, '2026-12-14': { waist: 76.2, chest: 96.5, arm: 33.8, thigh: 54.3 } },
  overrides: { '2026-12-09': 'Fuerza C', '2026-12-11': 'Fuerza B' },
  settings: { bedTarget: '22:00', wakeTarget: '05:00', week: { 1: 'Fuerza A', 2: 'Rodaje suave Z2', 3: 'Fuerza B', 4: 'Movilidad', 5: 'Fuerza C', 6: 'Rodaje + aceleraciones', 0: 'Descanso' }, reminders: true, supplements: true },
  shopping: { week: '2026-12-14', text: 'PROTEÏNES\n- Pit de pollastre: 600 g', title: 'Compra de la setmana del 14/12' }
};
writeFileSync(new URL('./backup-v1.json', import.meta.url), JSON.stringify(backup, null, 2));
console.log('backup-v1.json:', Object.keys(days).length, 'días');
