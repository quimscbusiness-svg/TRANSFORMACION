/* =====================================================================
   TRANSFORMACIÓN v2 · lógica de la app (módulo ES, sin dependencias)
   Datos del usuario: localStorage['transformacion.v1'] (la clave no cambia nunca).
   Menú, compra y meal prep: data/semana.json (se actualiza cada jueves).
   ===================================================================== */

import { conectado, conectar, desconectar, pedirTotales, aplicarTotales } from './widgets.js';
const APP_VERSION = '2.1.0';
const KEY = 'transformacion.v1';
const WEEKS_KEY = 'transformacion.semana';
const DAY_NAMES = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
const DAY_SHORT = ['D','L','M','X','J','V','S'];
const MONTHS = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const WEEK_ORDER = [1,2,3,4,5,6,0];

/* ======================= Plan de entrenamiento ======================= */
// [ejercicio, series, repeticiones, descanso]
const SESSIONS = {
  'Fuerza A': {kind:'fuerza', duration:45, place:'Casa', title:'Empuje, tirón y pierna', ex:[
    ['Sentadilla con peso corporal o mochila',4,'10–15','2 min'],
    ['Flexiones',4,'8–12','2 min'],
    ['Remo invertido bajo mesa',4,'8–12','2 min'],
    ['Pike push-up',3,'8–10','60–90 s'],
    ['Curl femoral deslizante',3,'10–12','60–90 s'],
    ['Plancha frontal',3,'40–50 s','60–90 s']]},
  'Fuerza B': {kind:'fuerza', duration:45, place:'Parque de calistenia', title:'Dominadas, fondos y unilateral', ex:[
    ['Dominadas o dominadas asistidas',4,'5–10','2 min'],
    ['Fondos en silla o paralelas',4,'8–12','2 min'],
    ['Zancadas alternas',3,'10–12 por pierna','2 min'],
    ['Flexiones diamante',3,'8–10','60–90 s'],
    ['Puente de glúteos a una pierna',3,'12–15 por lado','60–90 s'],
    ['Hollow body hold',3,'20–30 s','60–90 s']]},
  'Fuerza C': {kind:'fuerza', duration:40, place:'Casa', title:'Cuerpo completo y core', ex:[
    ['Sentadilla búlgara',3,'8–10 por pierna','2 min'],
    ['Flexiones con pies elevados',3,'8–12','2 min'],
    ['Remo invertido con pies elevados',3,'8–10','2 min'],
    ['Pike push-up elevado',3,'6–10','60–90 s'],
    ['Elevación de gemelos',3,'15–20','60–90 s'],
    ['Plancha lateral',3,'30–40 s por lado','60–90 s']]},
  'Rodaje suave Z2': {kind:'cardio', duration:30, place:'Exterior', title:'Ritmo en el que puedas hablar', ex:[
    ['Rodaje suave en zona 2',1,'25–30 min','—']]},
  'Rodaje + aceleraciones': {kind:'cardio', duration:40, place:'Exterior', title:'Rodaje suave y 6 aceleraciones de 20 s', ex:[
    ['Rodaje suave',1,'30–35 min','—'],
    ['Aceleraciones',6,'20 s','Caminando hasta recuperar']]},
  'Intervalos': {kind:'cardio', duration:31, place:'Exterior', title:'Solo si la recuperación es buena', ex:[
    ['Calentamiento suave',1,'8 min','—'],
    ['Rápido + suave',6,'1 min + 2 min','—'],
    ['Enfriamiento',1,'5 min','—']]},
  'Cuestas o escaleras': {kind:'cardio', duration:25, place:'Exterior', title:'Solo si la recuperación es buena', ex:[
    ['Subidas',10,'20–30 s','Bajando caminando']]},
  'Movilidad': {kind:'movilidad', duration:15, place:'Casa', title:'Movilidad o descanso', ex:[
    ['Gato-camello',1,'10','—'],
    ['Rotaciones torácicas en cuadrupedia',1,'8 por lado','—'],
    ['Cadera 90/90',1,'1 min por lado','—'],
    ['Sentadilla profunda sostenida',1,'1 min','—'],
    ['Estiramiento de flexor de cadera',1,'45 s por lado','—'],
    ['Dislocaciones de hombro con toalla',1,'10','—'],
    ['Estiramiento de pecho en puerta',1,'45 s por lado','—'],
    ['Respiración lenta tumbado',1,'2 min','—']]},
  'Paseo': {kind:'movilidad', duration:30, place:'Exterior', title:'Alternativa si hay poco sueño o fatiga', ex:[
    ['Paseo',1,'20–40 min','—']]},
  'Descanso': {kind:'descanso', duration:0, place:'—', title:'Descanso completo o paseo', ex:[]}
};
const SESSION_NAMES = Object.keys(SESSIONS);
const DEFAULT_WEEK = {1:'Fuerza A',2:'Rodaje suave Z2',3:'Fuerza B',4:'Movilidad',5:'Fuerza C',6:'Rodaje + aceleraciones',0:'Descanso'};

const MEALS = [['breakfast','Desayuno','6:30'],['lunch','Comida','14:15'],['snack','Merienda','17:45 · recreo'],['dinner','Cena','terminada a las 21:45']];
const HABITS = [
  ['mobility','Movilidad (5 min)','Hombros, cadera y muñecas'],
  ['sunlight','Luz natural','Al aire libre en cuanto amanezca'],
  ['noCaffeine','Sin cafeína después de las 14:00','Café, té, cola, energéticas'],
  ['prep','Preparar el día siguiente','Ropa y comida, a las 21:30'],
  ['supplements','Creatina y vitaminas','Casilla opcional (se quita en Ajustes)']
];
const WA_HEADER = 'Hola mama! Aquesta és la compra per a la setmana:';
const DEFAULT_TARGETS = {kcal:[2750,2850], p:[120,147], g:[75,90], water_l:[2.5,3]};
const FREEZER_DEFAULT = {costilla:{label:'Costillas de cerdo', portion_g:205, per_tray:3}, higado:{label:'Hígado de ternera', portion_g:160, per_tray:3}};
const GLASSES = 12, GLASS_ML = 250;

/* ======================= Iconos ======================= */
const svg = (body, extra='') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${body}</svg>`;
const ICON = {
  l: svg('<path d="M15 5l-7 7 7 7"/>', 'stroke-width="2.4"'),
  r: svg('<path d="M9 5l7 7-7 7"/>', 'stroke-width="2.4"'),
  bolt: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 2L4 13.5h6.5L9.5 22 20 9.5h-6.5z"/></svg>',
  pot: svg('<path d="M4 10h16v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M2 10h20M9 6c0-1 1-1.5 1-2.5M14 6c0-1 1-1.5 1-2.5"/>'),
  snow: svg('<path d="M12 2v20M4.5 6.5l15 11M19.5 6.5l-15 11"/><path d="M9.5 4L12 6l2.5-2M9.5 20l2.5-2 2.5 2"/>'),
  copy: svg('<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
  wa: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.8-1.1-4.6-4-4.8-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.7 1.1 1.4 1.8 1 .9 1.8 1.2 2.1 1.3.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.1.1.6-.1 1.2z"/></svg>',
  glass: '<svg viewBox="0 0 24 36" aria-hidden="true"><path class="fill" d="M5.6 12h12.8l-1.4 19.2a2 2 0 0 1-2 1.8H9a2 2 0 0 1-2-1.8z"/><path d="M3 3h18l-2.2 28.3A3 3 0 0 1 15.8 34H8.2a3 3 0 0 1-3-2.7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'
};
// Categoría de plato → [color, icono]
const CAT = {
  ave:['--amber', svg('<path d="M15.5 3.5a5 5 0 0 1 4.9 6c-.6 3-3.4 4.6-6.4 4.4l-3.3 3.3a1.9 1.9 0 1 1-2.5 2.6 1.9 1.9 0 1 1-1.9-3.3l3.3-3.3c-.3-2.9 1-5.9 3.6-7.3a5 5 0 0 1 2.3-.4z"/>')],
  ternera:['--coral', svg('<path d="M4.5 9.5C6.5 5 13 3.8 17.5 6.5s4 9.5-.5 11.5-7.5.5-9.5-1.5-4.8-3.4-3-7z"/><circle cx="14.5" cy="11" r="2.2"/>')],
  cerdo:['--coral', svg('<path d="M4 14c0-4 3.5-7 8-7s8 3 8 7-3.5 5-8 5-8-1-8-5z"/><path d="M8 11v6M12 10.5v7M16 11v6"/>')],
  viscera:['--coral', svg('<path d="M3.5 10.5C3.5 7 8 5 13 5s7.5 2 7.5 5-3 4.5-6 6.5-5 4-7.5 2.5-3.5-5-3.5-8.5z"/>')],
  pescado:['--blue', svg('<path d="M6 12c2.5-3.5 6-5.5 9-5.5 3 0 5 2 6.5 5.5-1.5 3.5-3.5 5.5-6.5 5.5-3 0-6.5-2-9-5.5z"/><path d="M6 12L2.5 8.5v7z"/><circle cx="17" cy="11" r=".9" fill="currentColor"/>')],
  legumbre:['--teal', svg('<ellipse cx="8.5" cy="9" rx="4" ry="5.5" transform="rotate(-25 8.5 9)"/><ellipse cx="15.5" cy="15" rx="4" ry="5.5" transform="rotate(-25 15.5 15)"/>')],
  huevo:['--amber', svg('<path d="M12 3c3.5 0 6.5 5.5 6.5 10a6.5 6.5 0 0 1-13 0C5.5 8.5 8.5 3 12 3z"/>')],
  desayuno:['--violet', svg('<path d="M3.5 11h17a8.5 8.5 0 0 1-17 0z"/><path d="M8.5 7.5c0-1.5 1-2 1-3.5M12.5 7.5c0-1.5 1-2 1-3.5"/>')],
  lacteo:['--violet', svg('<path d="M6 9h12l-1.4 11H7.4z"/><path d="M5 9h14M8.5 4.5h7L17 9H7z"/>')],
  fruta:['--teal', svg('<path d="M12 7.5c-3-2-8-1-8 5 0 5 3 8.5 6 8.5 1 0 1.5-.5 2-.5s1 .5 2 .5c3 0 6-3.5 6-8.5 0-6-5-7-8-5z"/><path d="M12 7.5c0-2 1-4 3-4.5"/>')],
  libre:['--amber', svg('<path d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.4 6.8 19.2l1-5.9L3.5 9.2l5.9-.8z"/>')],
  otro:['--muted', svg('<circle cx="12" cy="12" r="7"/>')]
};
const catOf = p => p && p.flex ? CAT.libre : (CAT[p && p.cat] || CAT.otro);

/* ======================= Fechas y formato ======================= */
const pad = n => String(n).padStart(2,'0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate()+n); return iso(d); };
const todayISO = () => iso(new Date());
const weekday = s => parse(s).getDay();
const mondayOf = s => addDays(s, -((weekday(s)+6)%7));
const longDate = s => { const d = parse(s); return `${DAY_NAMES[d.getDay()]}, ${d.getDate()} de ${MONTHS[d.getMonth()]}`; };
const shortDate = s => { const d = parse(s); return `${d.getDate()}/${d.getMonth()+1}`; };
const monthStart = (y,m) => iso(new Date(y,m,1));
const monthEnd = (y,m) => iso(new Date(y,m+1,0));
const fmt = (n, dec=1) => n==null || isNaN(n) ? '—' : Number(n).toLocaleString('es-ES',{maximumFractionDigits:dec, minimumFractionDigits:0, useGrouping:'always'});
const pct = (a,b) => b ? Math.round(a/b*100) : null;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num = v => { if (v===''||v==null) return null; const n = parseFloat(String(v).replace(',','.')); return isNaN(n) ? null : n; };
const hm = mins => `${Math.floor(mins/60)}:${pad(mins%60)}`;
const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function weekRange(mon){
  const a = parse(mon), b = parse(addDays(mon,6));
  return a.getMonth() === b.getMonth() ? `${a.getDate()} al ${b.getDate()} de ${MONTHS[b.getMonth()]}` : `${a.getDate()} de ${MONTHS[a.getMonth()]} al ${b.getDate()} de ${MONTHS[b.getMonth()]}`;
}

/* ======================= Estado y guardado ======================= */
function defaultState(){
  return {version:2, days:{}, measurements:{}, overrides:{},
    settings:{bedTarget:'22:00', wakeTarget:'05:00', week:{...DEFAULT_WEEK}, reminders:true, supplements:true,
      name:'Quim', theme:'auto', splash:true, haptics:true, lastBackup:null, seenV2:true},
    shopping:null, freezer:{costilla:0, higado:0}, shopChecks:{}, importedWeeks:[], cookDone:{}, celebrated:null, widgets:{seen:{}}};
}
let storageOK = true;
let memoryOnly = false;
function load(){
  try{
    localStorage.setItem(KEY+'.test','1'); localStorage.removeItem(KEY+'.test');
    const raw = localStorage.getItem(KEY);
    if(!raw) return defaultState();
    return migrate(JSON.parse(raw));
  }catch(e){ storageOK = false; memoryOnly = true; return defaultState(); }
}
// Solo añade campos: nunca borra nada de lo que venga de la v1.
function migrate(s){
  s = s && typeof s === 'object' ? s : {};
  const base = defaultState();
  const fromV1 = !(Number(s.version) >= 2);
  const out = {...base, ...s, settings:{...base.settings, ...(s.settings||{})}};
  out.settings.week = {...DEFAULT_WEEK, ...(out.settings.week||{})};
  if (fromV1 && !(s.settings && 'seenV2' in s.settings)) out.settings.seenV2 = false;
  if (!out.settings.name) out.settings.name = 'Quim';
  out.days = {}; for (const [k,v] of Object.entries(s.days||{})) if (/^\d{4}-\d{2}-\d{2}$/.test(k)) out.days[k] = normalizeDay(v);
  out.measurements = s.measurements || {};
  out.overrides = s.overrides || {};
  out.shopping = s.shopping && s.shopping.text ? s.shopping : null;
  out.freezer = {...base.freezer};
  for (const [k,v] of Object.entries(s.freezer||{})) out.freezer[k] = Math.max(0, Math.round(Number(v)||0));
  out.shopChecks = s.shopChecks && typeof s.shopChecks === 'object' ? s.shopChecks : {};
  out.importedWeeks = Array.isArray(s.importedWeeks) ? s.importedWeeks : [];
  out.cookDone = s.cookDone && typeof s.cookDone === 'object' ? s.cookDone : {};
  out.celebrated = s.celebrated || null;
  // Lo último recibido de los widgets de Claude (v2.1): evita sumar dos veces.
  out.widgets = {seen: s.widgets && s.widgets.seen && typeof s.widgets.seen === 'object' ? {...s.widgets.seen} : {}};
  out.version = 2;
  return out;
}
let state = load();
let persistAsked = false;
let lastSaved = null;
function save(){
  if(memoryOnly){ updateStorageFlag(); return false; }
  try{
    localStorage.setItem(KEY, JSON.stringify(state));
    dirty = false;
    lastSaved = new Date();
    setSaveStatus(`Guardado automáticamente · ${pad(lastSaved.getHours())}:${pad(lastSaved.getMinutes())}`);
    if(!persistAsked && navigator.storage && navigator.storage.persist){ persistAsked = true; navigator.storage.persist().catch(()=>{}); }
    return true;
  }catch(e){ storageOK = false; updateStorageFlag(); toast('No se ha podido guardar. Exporta tus datos.'); return false; }
}
let saveTimer = null, dirty = false;
function saveSoon(){ dirty = true; setSaveStatus('Guardando…'); clearTimeout(saveTimer); saveTimer = setTimeout(save, 300); }
function updateStorageFlag(){ document.getElementById('storage-flag').classList.toggle('hidden', storageOK); }
function setSaveStatus(t){ const el = document.getElementById('save-status'); if (el) el.textContent = t; }

/* ======================= Días ======================= */
function blankDay(){
  return {
    sleep:{bed:'', wake:'', hours:null, quality:null},
    meals:{breakfast:false, lunch:false, snack:false, dinner:false},
    water:false, waterMl:0,
    training:{type:'', completed:false, duration:null, exercises:[], notes:''},
    habits:{mobility:false, sunlight:false, noCaffeine:false, prep:false, supplements:false},
    study:0, weight:null, notes:'', sick:false, frz:{}
  };
}
function normalizeDay(v){
  const b = blankDay(); v = v || {};
  const ml = v.waterMl != null && Number.isFinite(Number(v.waterMl)) ? Math.max(0, Math.min(6000, Math.round(Number(v.waterMl)))) : (v.water ? 2500 : 0);
  return {
    sleep:{...b.sleep, ...(v.sleep||{})},
    meals:{...b.meals, ...(v.meals||{})},
    water: ml >= 2500, waterMl: ml,
    training:{...b.training, ...(v.training||{}), exercises:Array.isArray(v.training?.exercises) ? v.training.exercises.map(e=>({name:e.name||'', sets:e.sets??'', reps:e.reps??'', load:e.load??''})) : []},
    habits:{...b.habits, ...(v.habits||{})},
    study: Math.max(0, Math.round(Number(v.study) || 0)),
    weight: v.weight==null ? null : num(v.weight),
    notes: v.notes || '',
    sick: !!v.sick,
    frz: v.frz && typeof v.frz === 'object' ? {...v.frz} : {}
  };
}
const getDay = d => state.days[d] || null;
function ensureDay(d){
  if(!state.days[d]){ const day = blankDay(); day.training.type = plannedFor(d); state.days[d] = day; }
  return state.days[d];
}
function plannedFor(d){ return state.overrides[d] || state.settings.week[weekday(d)] || 'Descanso'; }
const kindOf = name => (SESSIONS[name] || {}).kind || 'otro';
const isSession = name => ['fuerza','cardio'].includes(kindOf(name));
function trackingStart(){ const keys = Object.keys(state.days).sort(); return keys[0] || null; }

function sleepHours(bed, wake){
  if(!bed || !wake) return null;
  const [bh,bm] = bed.split(':').map(Number), [wh,wm] = wake.split(':').map(Number);
  let a = bh*60+bm, b = wh*60+wm; if (b <= a) b += 1440;
  return Math.round((b-a)/60*100)/100;
}
function dayItems(d, day){
  const items = [];
  MEALS.forEach(([k,l]) => items.push([l, !!day.meals[k]]));
  items.push(['Agua', !!day.water]);
  HABITS.forEach(([k,l]) => { if(k!=='supplements' || state.settings.supplements) items.push([l, !!day.habits[k]]); });
  items.push(['Sueño ≥ 7 h', day.sleep.hours!=null && day.sleep.hours >= 7]);
  if (kindOf(plannedFor(d)) !== 'descanso') items.push(['Entreno', !!day.training.completed]);
  return {done: items.filter(i=>i[1]).length, total: items.length, items};
}
function dayPct(d, day){ const {done,total} = dayItems(d, day); return total ? done/total : 0; }
function dayStatus(d){
  const today = todayISO();
  if (d > today) return 'futuro';
  const day = getDay(d);
  if (day && day.sick) return 'baja';
  if (!day){
    if (d === today) return 'pendiente';
    const start = trackingStart();
    return (!start || d < start) ? 'sindatos' : 'fallado';
  }
  const p = dayPct(d, day);
  if (p >= 0.8) return 'completo';
  if (d === today) return 'encurso';
  return p >= 0.4 ? 'parcial' : 'fallado';
}
const STATUS_LABEL = {completo:'Completado', parcial:'Parcial', fallado:'Fallado', baja:'Día de baja', sindatos:'Sin datos', pendiente:'Por registrar', encurso:'En curso', futuro:'Futuro'};

/* ======================= Resúmenes ======================= */
function summarize(from, to){
  const s = {days:0, sick:0, meals:{breakfast:0,lunch:0,snack:0,dinner:0}, planned:0, done:0, sleepSum:0, sleepN:0, short:0,
    weights:[], allHabits:0, completo:0, parcial:0, fallado:0, longest:0, pctSum:0, water:0, logged:0};
  const start = trackingStart(); if (!start) return s;
  const a = from > start ? from : start;
  const today = todayISO(); const b = to < today ? to : today;
  let run = 0;
  for (let d = a; d <= b; d = addDays(d,1)){
    const st = dayStatus(d);
    if (st === 'baja'){ s.sick++; continue; }
    if (st === 'pendiente' || st === 'encurso' || st === 'sindatos') continue;
    const day = getDay(d) || blankDay();
    s.days++;
    if (getDay(d)) s.logged++;
    s[st]++;
    if (st === 'completo'){ run++; s.longest = Math.max(s.longest, run); } else run = 0;
    for (const k in s.meals) if (day.meals[k]) s.meals[k]++;
    if (day.water) s.water++;
    if (isSession(plannedFor(d))) s.planned++;
    if (day.training.completed && isSession(day.training.type)) s.done++;
    if (day.sleep.hours != null){ s.sleepSum += day.sleep.hours; s.sleepN++; if (day.sleep.hours < 7) s.short++; }
    if (day.weight != null) s.weights.push(day.weight);
    const habitsOK = HABITS.every(([k]) => (k==='supplements' && !state.settings.supplements) || day.habits[k]);
    if (habitsOK && day.water) s.allHabits++;
    s.pctSum += dayPct(d, day);
  }
  s.mealsDone = Object.values(s.meals).reduce((x,y)=>x+y,0);
  s.mealsPct = pct(s.mealsDone, s.days*4);
  s.sleepAvg = s.sleepN ? s.sleepSum/s.sleepN : null;
  s.adherence = s.days ? Math.round(s.pctSum/s.days*100) : null;
  const w = s.weights;
  s.wFirst = w.length ? w[0] : null; s.wLast = w.length ? w[w.length-1] : null;
  s.wMean = w.length ? w.reduce((x,y)=>x+y,0)/w.length : null;
  s.wMin = w.length ? Math.min(...w) : null; s.wMax = w.length ? Math.max(...w) : null;
  return s;
}
function streaks(){
  const start = trackingStart(); if (!start) return {current:0, record:0};
  let run = 0, record = 0;
  for (let d = start; d <= todayISO(); d = addDays(d,1)){
    const st = dayStatus(d);
    if (['baja','pendiente','encurso'].includes(st)) continue;
    if (st === 'completo'){ run++; record = Math.max(record, run); } else run = 0;
  }
  return {current:run, record};
}
function weeklyWeights(n){
  const out = []; let mon = mondayOf(todayISO());
  for (let i=0; i<n; i++){
    const vals = [];
    for (let j=0; j<7; j++){ const day = getDay(addDays(mon,j)); if (day && day.weight!=null) vals.push(day.weight); }
    out.unshift({mon, avg: vals.length ? vals.reduce((a,b)=>a+b,0)/vals.length : null, n: vals.length});
    mon = addDays(mon,-7);
  }
  return out;
}
function calorieAdvice(){
  const w = weeklyWeights(6).filter(x => x.avg != null);
  if (w.length < 3) return {text:'Hacen falta al menos 3 semanas con peso registrado para aplicar la regla de ajuste.', level:'info'};
  const last = w[w.length-1].avg, prev = w[w.length-2].avg, twoAgo = w[w.length-3].avg;
  if (last - prev > 0.5) return {text:`La última semana has subido ${fmt(last-prev,2)} kg (más de 0,5 kg). Regla del plan: quitar 150 kcal al día.`, level:'bad'};
  if (last - twoAgo <= 0.1) return {text:`En 2 semanas la media ha cambiado ${fmt(last-twoAgo,2)} kg: el peso no se mueve. Regla del plan: añadir 150 kcal al día.`, level:'warn'};
  return {text:`Media semanal: ${fmt(prev,1)} → ${fmt(last,1)} kg. Vas dentro del ritmo: mantener calorías.`, level:'ok'};
}

/* ======================= Semanas de dieta (data/semana.json) ======================= */
const EMPTY_WEEK = {week:'2000-01-03', label:'', plates:{}, days:{}, prep:{}, evening:{}, freezer:{}, shopping:null};
let WEEKS = [];
let TARGETS = DEFAULT_TARGETS;
let weeksDoc = null;
let weeksWarning = '';

function validPlate(p){
  if (!p || typeof p !== 'object' || typeof p.name !== 'string' || !Array.isArray(p.items)) return false;
  if (p.flex) return true;
  return ['kcal','p','g','hc'].every(k => Number.isFinite(Number(p[k])));
}
function validWeek(w){
  if (!w || typeof w !== 'object' || !/^\d{4}-\d{2}-\d{2}$/.test(w.week) || weekday(w.week) !== 1) return false;
  if (!w.plates || typeof w.plates !== 'object' || !w.days || typeof w.days !== 'object') return false;
  if (!Object.values(w.plates).every(validPlate)) return false;
  for (const wd of [0,1,2,3,4,5,6]){
    const k = w.days[wd];
    if (!Array.isArray(k) || k.length !== 5) return false;
    if (!k.every(x => x === null || (typeof x === 'string' && w.plates[x]))) return false;
  }
  return true;
}
function rebuildWeeks(){
  const list = []; weeksWarning = '';
  if (weeksDoc && Array.isArray(weeksDoc.weeks)) for (const w of weeksDoc.weeks){ if (validWeek(w)) list.push(w); else weeksWarning = 'Una semana de data/semana.json no tiene el formato correcto y se ha ignorado.'; }
  for (const w of state.importedWeeks || []){
    if (!validWeek(w)) continue;
    const i = list.findIndex(x => x.week === w.week);
    if (i >= 0) list[i] = w; else list.push(w);
  }
  list.sort((a,b) => a.week < b.week ? -1 : a.week > b.week ? 1 : 0);
  WEEKS = list;
  TARGETS = {...DEFAULT_TARGETS, ...((weeksDoc && weeksDoc.targets) || {})};
}
async function loadWeeks(){
  let doc = null;
  try{
    const r = await fetch('./data/semana.json', {cache:'no-cache'});
    if (r.ok) doc = await r.json();
  }catch(e){}
  if (doc && Array.isArray(doc.weeks)){ try{ localStorage.setItem(WEEKS_KEY, JSON.stringify(doc)); }catch(e){} }
  else { try{ doc = JSON.parse(localStorage.getItem(WEEKS_KEY) || 'null'); }catch(e){ doc = null; } }
  weeksDoc = doc;
  rebuildWeeks();
}
function dietFor(d){
  if (!WEEKS.length) return EMPTY_WEEK;
  const mon = mondayOf(d); let best = null;
  for (const x of WEEKS) if (x.week <= mon && (!best || x.week > best.week)) best = x;
  return best || WEEKS[0];
}
const newestWeek = () => WEEKS[WEEKS.length-1] || null;
function plateKeys(d){ return dietFor(d).days[weekday(d)] || []; }
function plateAt(d, i){ const k = plateKeys(d)[i]; return k ? dietFor(d).plates[k] || null : null; }
function menuFor(d){ return [1,2,3,4].map(i => (plateAt(d,i)||{}).name || '—'); }
function dayHasFlex(d){ return [0,1,2,3,4].some(i => (plateAt(d,i)||{}).flex); }
function dayTotals(d){
  const D = dietFor(d);
  return plateKeys(d).filter(Boolean).reduce((t,k) => { const p = D.plates[k] || {}; if (p.flex) return t;
    t.kcal += +p.kcal||0; t.p += +p.p||0; t.g += +p.g||0; t.hc += +p.hc||0; return t; }, {kcal:0, p:0, g:0, hc:0});
}
function prepNote(d, i){ const pr = (dietFor(d).prep || {})[weekday(d)] || []; return i===2 ? pr[0] : i===3 ? pr[1] : i===4 ? pr[2] : 'Al momento'; }
function eveningFor(d){ return ((dietFor(addDays(d,1)).evening || {})[weekday(d)]) || []; }

/* ======================= Congelador ======================= */
function freezerMeta(){ const w = newestWeek(); return {...FREEZER_DEFAULT, ...((w && w.freezer) || {})}; }
function frzKeyFor(d, meal){ const p = plateAt(d, meal === 'lunch' ? 2 : 4); return p && p.freezer || null; }
// Al marcar como hecha una comida que sale del congelador, se gasta una ración (y vuelve si se desmarca).
function applyFreezer(d, meal, checked){
  if (meal !== 'lunch' && meal !== 'dinner') return;
  const day = ensureDay(d); const used = day.frz[meal];
  if (checked && !used){
    const k = frzKeyFor(d, meal);
    if (k && (state.freezer[k]||0) > 0){ state.freezer[k]--; day.frz[meal] = k; }
  } else if (!checked && used){
    state.freezer[used] = (state.freezer[used]||0) + 1; delete day.frz[meal];
  }
}
function weekFreezerNeeds(W){
  const n = {};
  for (const wd of [0,1,2,3,4,5,6]){ const k = W.days[wd] || []; for (const pk of [k[2], k[4]]){ const p = W.plates[pk]; if (p && p.freezer) n[p.freezer] = (n[p.freezer]||0) + 1; } }
  return n;
}
function pendingBefore(mon, key){
  let c = 0;
  for (let d = todayISO(); d < mon; d = addDays(d,1))
    for (const [meal, i] of [['lunch',2],['dinner',4]]){ const p = plateAt(d,i); if (p && p.freezer === key){ const day = getDay(d); if (!(day && day.meals[meal])) c++; } }
  return c;
}
function freezerCovers(W){
  const needs = weekFreezerNeeds(W), out = {};
  for (const k in needs) out[k] = (state.freezer[k]||0) - pendingBefore(W.week, k) >= needs[k];
  return out;
}
function upcomingFreezer(key, days=14){
  const out = [], today = todayISO();
  for (let i=0; i<days; i++){ const d = addDays(today,i);
    for (const [meal, idx, label] of [['lunch',2,'Comida'],['dinner',4,'Cena']]){ const p = plateAt(d, idx);
      if (p && p.freezer === key){ const day = getDay(d); out.push({d, label, done: !!(day && day.meals[meal])}); } } }
  return out;
}

/* ======================= Compra ======================= */
function parseShoppingText(text){
  const groups = []; let cur = null;
  for (const raw of String(text).split('\n')){
    const line = raw.trim(); if (!line) continue;
    if (/^[-•·*]\s*/.test(line)){ if (!cur){ cur = ['LLISTA', []]; groups.push(cur); } cur[1].push({text: line.replace(/^[-•·*]\s*/,'')}); }
    else { cur = [line.replace(/:$/,''), []]; groups.push(cur); }
  }
  return groups.filter(g => g[1].length);
}
function currentShopping(){
  const W = newestWeek(), mine = state.shopping;
  if (mine && (!W || !W.shopping || mine.week > W.week)){
    return {kind:'text', week:mine.week, title: mine.title || `Compra de la setmana del ${shortDate(mine.week)}`, budget: mine.budget || '',
      groups: parseShoppingText(mine.text).map(([g, its]) => [g, its.map(i => ({...i, covered:false}))]), peixateria:'', text: mine.text};
  }
  if (!W || !W.shopping) return null;
  const S = W.shopping, cover = freezerCovers(W);
  const groups = Object.entries(S.groups || {}).map(([g, items]) => [g, items.map(it => { const o = typeof it === 'string' ? {text:it} : {...it}; o.covered = !!(o.freezer && cover[o.freezer]); return o; })]);
  const anyTray = groups.some(([,its]) => its.some(i => i.freezer && !i.covered));
  const hasTray = groups.some(([,its]) => its.some(i => i.freezer));
  const budget = hasTray && !anyTray ? (S.budget_without_trays || S.budget) : S.budget;
  return {kind:'list', week:W.week, title:S.title, budget, groups, peixateria:S.peixateria || '', text:S.text};
}
function shoppingMessage(){
  const c = currentShopping(); if (!c) return WA_HEADER;
  if (c.kind === 'text') return `${WA_HEADER}\n\n${c.text}`;
  const body = c.groups.map(([g, its]) => { const lines = its.filter(i => !i.covered).map(i => '- ' + i.text); return lines.length ? g + '\n' + lines.join('\n') : ''; }).filter(Boolean).join('\n\n');
  return `${WA_HEADER}\n\n${body}${c.peixateria ? `\n\nPer a la peixateria: ${c.peixateria}` : ''}${c.budget ? `\nPressupost aproximat: ${c.budget}` : ''}`;
}
const shopKey = (week, g, t) => `${g}|${t}`;
function shopChecked(week, key){ return !!(state.shopChecks[week] && state.shopChecks[week][key]); }

/* ======================= Interfaz común ======================= */
const view = document.getElementById('view');
let tab = 'hoy';
let selDate = todayISO();
let weekMon = mondayOf(todayISO());
let monthSel = (() => { const d = new Date(); return {y:d.getFullYear(), m:d.getMonth()}; })();
let dietSel = null;
let dietView = 'menu';
let userActed = false;
const TAB_TITLES = {hoy:'Hoy', dieta:'Dieta', semana:'Semana', mes:'Mes', progreso:'Progreso', ajustes:'Ajustes'};

function toast(msg){ const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(()=>t.classList.remove('show'), 2000); }
function haptic(p){ if (state.settings.haptics && navigator.vibrate){ try{ navigator.vibrate(p); }catch(e){} } }
let modalKind = '';
function openModal(html, kind=''){ modalKind = kind; const sh = document.getElementById('sheet'); sh.innerHTML = html; sh.style.transform = ''; sh.scrollTop = 0; document.getElementById('modal').classList.add('open'); }
function closeModal(){
  document.getElementById('modal').classList.remove('open');
  if (modalKind === 'news'){ state.settings.seenV2 = true; save(); }
  modalKind = '';
}
document.getElementById('modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
// Arrastrar la hoja hacia abajo para cerrarla
(() => {
  const sh = document.getElementById('sheet'); let y0 = null, dy = 0;
  sh.addEventListener('touchstart', e => { if (sh.scrollTop <= 0){ y0 = e.touches[0].clientY; dy = 0; sh.classList.add('dragging'); } }, {passive:true});
  sh.addEventListener('touchmove', e => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); sh.style.transform = dy ? `translateY(${dy}px)` : ''; }, {passive:true});
  sh.addEventListener('touchend', () => { if (y0 == null) return; sh.classList.remove('dragging'); sh.style.transition = 'transform .2s'; if (dy > 110) closeModal(); sh.style.transform = ''; setTimeout(()=>{ sh.style.transition = ''; }, 220); y0 = null; });
})();

function greeting(){ const h = new Date().getHours(); return `${h>=5&&h<12?'Buenos días':h>=12&&h<20?'Buenas tardes':'Buenas noches'}, ${state.settings.name || 'Quim'}`; }
function subtitleFor(t){
  if (t === 'hoy') return greeting();
  if (t === 'dieta'){ const D = dietFor(dietSel || todayISO()); return D === EMPTY_WEEK ? 'Sin menú cargado' : `Semana del ${weekRange(D.week)}`; }
  if (t === 'semana') return `Del ${weekRange(weekMon)}`;
  if (t === 'mes') return `${MONTHS[monthSel.m][0].toUpperCase()+MONTHS[monthSel.m].slice(1)} de ${monthSel.y}`;
  if (t === 'progreso') return 'Rachas, peso, sueño y medidas';
  return `Versión ${APP_VERSION}`;
}
function moveTabPill(){
  const pill = document.getElementById('tab-pill'), btn = document.querySelector(`#tabs button[data-tab="${tab}"]`);
  if (!btn){ pill.style.opacity = '0'; return; }
  pill.style.opacity = '1'; pill.style.width = btn.offsetWidth + 'px'; pill.style.transform = `translateX(${btn.offsetLeft}px)`;
}
function setTab(t, opts={}){
  const go = () => {
    tab = t;
    document.getElementById('title').textContent = TAB_TITLES[t];
    document.querySelectorAll('#tabs button').forEach(b => { const on = b.dataset.tab === t; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current'); });
    render(); window.scrollTo(0,0); moveTabPill();
  };
  if (opts.animate !== false && tab !== t && document.startViewTransition && !reduceMotion()) document.startViewTransition(go); else go();
}
function render(){
  ({hoy:renderHoy, dieta:renderDieta, semana:renderSemana, mes:renderMes, progreso:renderProgreso, ajustes:renderAjustes})[tab]();
  document.getElementById('subtitle').textContent = subtitleFor(tab);
  document.getElementById('savebar').classList.toggle('hidden', !(tab === 'hoy' && selDate <= todayISO()));
}
function renderKeepScroll(){ const y = window.scrollY; render(); window.scrollTo(0,y); }
function emptyState(text){ return `<div class="empty">${svg('<circle cx="12" cy="12" r="9"/><path d="M8 12h8M12 8v8"/>')}<p>${esc(text)}</p></div>`; }

/* ======================= Anillos ======================= */
function dayRings(d, day){
  const meals = MEALS.map(([k]) => !!day.meals[k]);
  const habits = [!!day.water].concat(HABITS.filter(([k]) => k!=='supplements' || state.settings.supplements).map(([k]) => !!day.habits[k]));
  const body = [day.sleep.hours!=null && day.sleep.hours>=7];
  if (kindOf(plannedFor(d)) !== 'descanso') body.push(!!day.training.completed);
  const c = a => ({done:a.filter(Boolean).length, total:a.length});
  return [{key:'meals', label:'Comidas', color:'--amber', ...c(meals)},
          {key:'habits', label:'Hábitos', color:'--teal', ...c(habits)},
          {key:'body', label:'Entreno y sueño', short:'Entreno', color:'--blue', ...c(body)}];
}
const RING_R = [99, 79, 59];
function ringSVG(rings){
  return `<svg viewBox="0 0 220 220" role="img" aria-label="Progreso del día"><defs>${rings.map(r=>`<linearGradient id="rg-${r.key}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:color-mix(in srgb,var(${r.color}) 55%,#fff)"/><stop offset="1" style="stop-color:var(${r.color})"/></linearGradient>`).join('')}</defs>${rings.map((r,i)=>{
    const R = RING_R[i], C = 2*Math.PI*R;
    return `<circle cx="110" cy="110" r="${R}" fill="none" stroke="var(${r.color})" stroke-opacity=".14" stroke-width="15"/>
      <circle id="ring-${r.key}" class="prog" cx="110" cy="110" r="${R}" fill="none" stroke="url(#rg-${r.key})" stroke-width="15" stroke-linecap="round" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${C.toFixed(2)}" transform="rotate(-90 110 110)" style="opacity:0"/>`;}).join('')}</svg>`;
}
function miniRing(p, st){
  const R = 15, C = 2*Math.PI*R, col = {completo:'--ok', parcial:'--part', fallado:'--bad', baja:'--sick'}[st] || '--none';
  const off = C*(1-Math.max(0,Math.min(1,p)));
  return `<svg class="mini" viewBox="0 0 38 38" aria-hidden="true"><circle cx="19" cy="19" r="${R}" fill="none" stroke="var(--track)" stroke-width="5"/>${p>0?`<circle cx="19" cy="19" r="${R}" fill="none" stroke="var(${col})" stroke-width="5" stroke-linecap="round" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}" transform="rotate(-90 19 19)"/>`:''}</svg>`;
}
let shownPct = 0;
function countTo(el, to){
  if (!el) return;
  const from = shownPct; shownPct = to;
  if (reduceMotion() || from === to){ el.textContent = to; return; }
  const t0 = performance.now();
  const step = t => { const k = Math.min(1, (t - t0) / 500), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

/* ======================= Pantalla HOY ======================= */
function banners(d, day){
  const out = [];
  if (day && day.sick) out.push(['info','Día de baja: no cuenta como fallo ni rompe la racha. No entrenes con fiebre o malestar; vuelve de forma progresiva y consulta a un médico si no mejoras.']);
  if (day && day.sleep.hours != null && day.sleep.hours < 6) out.push(['bad','Has dormido menos de 6 h. Regla del plan: cambia el entreno de hoy por movilidad o paseo.']);
  if (d !== todayISO() || !state.settings.reminders) return out;
  const now = new Date(), m = now.getHours()*60 + now.getMinutes();
  const t = s => { const [h,mi] = s.split(':').map(Number); return h*60+mi; };
  const bed = t(state.settings.bedTarget);
  if (m < 12*60 && !(day && day.sleep.wake)) out.push(['warn','Apunta cómo has dormido esta noche.']);
  if (m >= 14*60 && m < 15*60) out.push(['warn','Desde las 14:00, sin cafeína.']);
  if (m >= 17*60+30 && m < 18*60+30 && !(day && day.meals.snack)) out.push(['warn','Merienda en el recreo (17:45–18:15).']);
  if (m >= bed-30 && m < bed && !(day && day.habits.prep)) out.push(['warn','Prepara ropa y comida de mañana y deja el móvil.']);
  if (m >= bed-15) out.push(['warn',`A las ${state.settings.bedTarget}, a la cama. Pantallas fuera.`]);
  if (now.getDay() === 4) out.push(['info','Jueves: llega el menú nuevo. Pasa la lista de la compra a tu madre (Dieta → Compra).']);
  return out;
}
function nextMeal(){
  const now = new Date(), m = now.getHours()*60 + now.getMinutes(), today = todayISO();
  const day = getDay(today) || blankDay();
  const order = [[1,'breakfast','Desayuno',6*60+30],[2,'lunch','Comida',14*60+15],[3,'snack','Merienda',17*60+45],[4,'dinner','Cena',21*60]];
  for (const [i,k,label,t] of order){
    if (day.meals[k]) continue;
    if (m <= t + 45) return {d:today, i, label, t, plate:plateAt(today,i), prep:prepNote(today,i), mins:t-m};
  }
  const tm = addDays(today,1);
  return {d:tm, i:1, label:'Desayuno', t:6*60+30, plate:plateAt(tm,1), prep:'Mañana', mins:(24*60 - m) + 6*60+30, tomorrow:true};
}
function nextMealCard(){
  const n = nextMeal(); if (!n.plate) return '';
  const [col, ico] = catOf(n.plate);
  const when = n.tomorrow ? 'Mañana a las 6:30' : n.mins <= 0 ? 'Ahora' : n.mins < 60 ? `En ${n.mins} min` : `En ${Math.floor(n.mins/60)} h ${pad(n.mins%60)} min`;
  return `<section class="card next" style="--c:var(${col})">
    <div class="when"><b>${hm(n.t)}</b><span>${esc(n.label)}</span></div>
    <div class="what"><span class="eyebrow">Siguiente comida · ${esc(when)}</span><b>${esc(n.plate.name)}</b>
      <span class="small muted">${esc(n.prep || 'Al momento')}</span></div>
  </section>`;
}
function eveningTasks(d){
  const items = eveningFor(d).slice();
  const tm = addDays(d,1);
  for (const meal of ['lunch','dinner']){ const k = frzKeyFor(tm, meal); if (k && (state.freezer[k]||0) <= 0) items.unshift(`⚠️ Mañana toca ${freezerMeta()[k]?.label?.toLowerCase() || k} y el congelador marca 0 raciones: compra o cambia el plato.`); }
  return items;
}
function shoppingMini(){
  const c = currentShopping(); if (!c) return '';
  return `<section class="card" style="--c:var(--wa)"><div class="row between"><h2><span class="tag"></span>Compra de la semana</h2>${c.budget?`<span class="pill">${esc(c.budget.split('(')[0].trim())}</span>`:''}</div>
    <p class="small muted">${esc(c.title)}</p>
    <div class="row wrap" style="margin-top:8px"><a class="btn wa grow" href="https://wa.me/?text=${encodeURIComponent(shoppingMessage())}" target="_blank" rel="noopener">${ICON.wa}Enviar a mamá</a>
    <button class="grow" data-action="goto-shop">Ver la lista</button></div></section>`;
}
function waterWidget(day){
  const ml = day.waterMl || 0, n = Math.round(ml / GLASS_ML);
  return `<div class="water" style="--c:var(--teal)"><div class="water-head"><span><b id="water-l">${fmt(ml/1000,2)}<small> L</small></b> <span class="small muted">de 2,5–3 L</span></span><span class="small muted">Vasos de 250 ml</span></div>
    <div class="glasses" role="group" aria-label="Agua: toca el vaso hasta el que has bebido">${Array.from({length:GLASSES},(_,i)=>`<button class="glass ${i<n?'on':''}" data-action="water" data-n="${i+1}" aria-label="${fmt((i+1)*GLASS_ML/1000,2)} litros" aria-pressed="${i<n}">${ICON.glass}</button>`).join('')}</div></div>`;
}
function renderHoy(){
  const d = selDate, day = getDay(d) || blankDay(), today = todayISO();
  if (d > today){ renderPlan(d); return; }
  const plan = plannedFor(d), ses = SESSIONS[plan] || SESSIONS['Descanso'];
  const menu = menuFor(d);
  const tr = day.training;
  const trType = tr.type || plan;
  const rings = dayRings(d, day);
  shownPct = 0;
  view.innerHTML = `
  <section class="card hero">
    <div class="row between">
      <button class="icon" data-action="day-prev" aria-label="Día anterior">${ICON.l}</button>
      <div class="center">${d===today?'':'<div class="small muted">Editando otro día</div>'}<b class="date">${longDate(d)}</b></div>
      <button class="icon" data-action="day-next" aria-label="Día siguiente">${ICON.r}</button>
    </div>
    <div class="ring-wrap">${ringSVG(rings)}
      <div class="ring-center"><span class="big"><span id="ring-pct">0</span><small>%</small></span><span class="small muted" id="ring-sub"></span></div></div>
    <div class="legend3">${rings.map(r=>`<div class="lg" style="--c:var(${r.color})"><span class="lbl"><span class="tag"></span>${r.short||r.label}</span><b id="lg-${r.key}">${r.done}/${r.total}</b></div>`).join('')}</div>
    <div class="center"><span class="chip">${ICON.bolt}<span><b>${esc(plan)}</b>${ses.duration?` · ${ses.duration} min`:''} · ${esc(ses.place)}</span></span></div>
    ${d!==today?'<button class="ghost list-btn center" data-action="day-today">Volver a hoy</button>':''}
    <div id="banners"></div>
  </section>
  ${d===today ? nextMealCard() : ''}
  ${d===today ? (() => { const items = eveningTasks(d); return `<section class="card" style="--c:var(--violet)"><div class="row between"><h2><span class="tag"></span>Esta noche</h2>${items.length?`<button class="ghost small" data-action="cook-night" data-d="${d}">${ICON.pot} Modo cocina</button>`:''}</div>${todoList(items)}</section>`; })() : ''}
  ${(weekday(d)===4||weekday(d)===5) && d===today ? shoppingMini() : ''}

  <div class="card" style="--c:var(--amber)">
    <h2><span class="tag"></span>Comidas</h2>
    ${MEALS.map(([k,l,h],i)=>{ const p = plateAt(d, i+1); const c = p ? catOf(p)[0] : '--amber'; return `<label class="check" style="--c:var(${c})"><input type="checkbox" data-f="meals.${k}" ${day.meals[k]?'checked':''}>
      <span><b>${l}</b> <span class="muted small">${h}</span><span class="sub">${esc(menu[i])}${p&&p.freezer?' · del congelador':''}</span></span></label>`; }).join('')}
  </div>

  <div class="card" style="--c:var(--teal)">
    <h2><span class="tag"></span>Hábitos</h2>
    ${waterWidget(day)}
    ${HABITS.filter(([k])=>k!=='supplements'||state.settings.supplements).map(([k,l,s])=>`<label class="check"><input type="checkbox" data-f="habits.${k}" ${day.habits[k]?'checked':''}>
      <span><b>${l}</b><span class="sub">${s}</span></span></label>`).join('')}
    <label class="check"><input type="checkbox" disabled id="sleep-ok" ${day.sleep.hours!=null&&day.sleep.hours>=7?'checked':''}>
      <span><b>Sueño ≥ 7 h</b><span class="sub">Se marca solo al registrar el sueño</span></span></label>
  </div>

  <div class="card" style="--c:var(--blue)">
    <div class="row between"><h2><span class="tag"></span>Sueño</h2><button class="ghost small" data-action="sleep-target">Usar ${state.settings.bedTarget}–${state.settings.wakeTarget}</button></div>
    <div class="grid2">
      <label class="field"><span>Me acosté</span><input type="time" data-f="sleep.bed" value="${esc(day.sleep.bed)}"></label>
      <label class="field"><span>Me levanté</span><input type="time" data-f="sleep.wake" value="${esc(day.sleep.wake)}"></label>
    </div>
    <p>Horas dormidas: <b id="sleep-hours">${day.sleep.hours!=null?fmt(day.sleep.hours,2)+' h':'—'}</b></p>
    <div class="field"><span>Calidad (1 = muy mala, 5 = muy buena)</span>
      <div class="seg">${[1,2,3,4,5].map(q=>`<button data-action="quality" data-q="${q}" class="${day.sleep.quality===q?'on':''}">${q}</button>`).join('')}</div></div>
  </div>

  <div class="card" style="--c:var(--blue)">
    <h2><span class="tag"></span>Entrenamiento</h2>
    <p class="small muted" style="margin-top:-4px">${esc(ses.title)} · 5:15–6:15</p>
    ${ses.ex.length?`<details><summary class="small muted">Ver ejercicios del plan</summary>
      <table><tr><th>Ejercicio</th><th>Series</th><th>Reps</th><th>Descanso</th></tr>
      ${ses.ex.map(e=>`<tr><td>${esc(e[0])}</td><td>${e[1]}</td><td>${esc(e[2])}</td><td>${esc(e[3])}</td></tr>`).join('')}</table></details>`:''}
    <label class="field"><span>Tipo</span><select data-f="training.type">
      ${SESSION_NAMES.map(n=>`<option ${n===trType?'selected':''}>${esc(n)}</option>`).join('')}</select></label>
    <div class="grid2">
      <label class="field"><span>Duración (min)</span><input inputmode="numeric" data-f="training.duration" data-num value="${tr.duration!=null?tr.duration:''}" placeholder="${(SESSIONS[trType]||{}).duration||''}"></label>
      <label class="check" style="border:0;margin-top:20px;padding:0"><input type="checkbox" data-f="training.completed" ${tr.completed?'checked':''}><b>Completada</b></label>
    </div>
    <div id="ex-list">${tr.exercises.map((e,i)=>exerciseRow(e,i)).join('')}</div>
    <div class="row wrap">
      <button data-action="ex-plan" class="grow">Cargar ejercicios del plan</button>
      <button data-action="ex-add" class="grow">Añadir ejercicio</button>
    </div>
    <label class="field"><span>Sensaciones</span><textarea data-f="training.notes" placeholder="Energía, técnica, molestias…">${esc(tr.notes)}</textarea></label>
  </div>

  <div class="card" style="--c:var(--teal)">
    <h2><span class="tag"></span>Clase y estudio</h2>
    <label class="field"><span>Minutos de clase o estudio</span><input inputmode="numeric" data-f="study" data-num value="${day.study || ''}" placeholder="0"></label></div>

  <div class="card" style="--c:var(--violet)">
    <h2><span class="tag"></span>Peso y notas</h2>
    <label class="field"><span>Peso (kg, opcional: mejor en ayunas)</span><input inputmode="decimal" data-f="weight" data-num value="${day.weight!=null?String(day.weight).replace('.',','):''}" placeholder="—"></label>
    <label class="field"><span>Notas del día</span><textarea data-f="notes" placeholder="Energía, hambre, dolor, estrés…">${esc(day.notes)}</textarea></label>
    <label class="check"><input type="checkbox" data-f="sick" ${day.sick?'checked':''}><span><b>Día de baja (enfermo)</b><span class="sub">No cuenta en los porcentajes ni rompe la racha</span></span></label>
  </div>`;
  requestAnimationFrame(() => requestAnimationFrame(refreshHoyLive));
}
function exerciseRow(e,i){
  return `<div class="ex">
    <div class="row"><input class="grow" data-ex="${i}" data-k="name" value="${esc(e.name)}" placeholder="Ejercicio">
      <button class="icon ghost" data-action="ex-del" data-i="${i}" aria-label="Quitar ejercicio">✕</button></div>
    <div class="grid3" style="margin-top:6px">
      <label class="field"><span>Series</span><input inputmode="numeric" data-ex="${i}" data-k="sets" value="${esc(e.sets)}"></label>
      <label class="field"><span>Reps hechas</span><input data-ex="${i}" data-k="reps" value="${esc(e.reps)}" placeholder="12, 11, 10"></label>
      <label class="field"><span>Kg mochila</span><input inputmode="decimal" data-ex="${i}" data-k="load" value="${esc(e.load)}" placeholder="0"></label>
    </div></div>`;
}
function refreshHoyLive(){
  if (tab !== 'hoy' || selDate > todayISO()) return;
  const day = getDay(selDate) || blankDay();
  const {done,total} = dayItems(selDate, day);
  const p = total ? Math.round(done/total*100) : 0;
  countTo(document.getElementById('ring-pct'), p);
  const sub = document.getElementById('ring-sub'); if (sub) sub.textContent = `${done} de ${total}`;
  dayRings(selDate, day).forEach((r,i) => {
    const el = document.getElementById('ring-'+r.key); if (!el) return;
    const C = 2*Math.PI*RING_R[i], f = r.total ? r.done/r.total : 0;
    el.style.strokeDashoffset = (C*(1-f)).toFixed(2); el.style.opacity = f > 0 ? 1 : 0;
    const lg = document.getElementById('lg-'+r.key); if (lg) lg.textContent = `${r.done}/${r.total}`;
  });
  if (selDate === todayISO() && !lastSaved) setSaveStatus(getDay(selDate) ? 'Guardado automáticamente' : 'Se guarda solo al marcar');
  const sh = document.getElementById('sleep-hours'); if (sh) sh.textContent = day.sleep.hours!=null ? fmt(day.sleep.hours,2)+' h' : '—';
  const so = document.getElementById('sleep-ok'); if (so) so.checked = day.sleep.hours!=null && day.sleep.hours>=7;
  const b = document.getElementById('banners');
  if (b) b.innerHTML = banners(selDate, getDay(selDate)).map(([lv,t])=>`<div class="banner ${lv}">${esc(t)}</div>`).join('');
  if (userActed && selDate === todayISO() && p >= 80 && state.celebrated !== selDate && !day.sick){ state.celebrated = selDate; saveSoon(); celebrate(); }
}
function setPath(obj, path, val){ const ks = path.split('.'); let o = obj; for (let i=0;i<ks.length-1;i++) o = o[ks[i]]; o[ks[ks.length-1]] = val; }
function onHoyField(el){
  const day = ensureDay(selDate);
  userActed = true;
  if (el.dataset.ex !== undefined){
    const ex = day.training.exercises[+el.dataset.ex]; if (!ex) return;
    ex[el.dataset.k] = el.value;
  } else {
    const f = el.dataset.f;
    const v = el.type === 'checkbox' ? el.checked : (el.dataset.num !== undefined ? num(el.value) : el.value);
    setPath(day, f, v);
    if (el.type === 'checkbox') haptic(v ? 12 : 6);
    if (f.startsWith('meals.')) applyFreezer(selDate, f.slice(6), v);
    if (f === 'sleep.bed' || f === 'sleep.wake') day.sleep.hours = sleepHours(day.sleep.bed, day.sleep.wake);
    if (f === 'sick'){ saveSoon(); renderKeepScroll(); return; }
  }
  saveSoon(); refreshHoyLive();
}
function setWater(n){
  const day = ensureDay(selDate); userActed = true;
  const cur = Math.round((day.waterMl||0) / GLASS_ML);
  const next = n === cur ? n - 1 : n;
  day.waterMl = Math.max(0, next) * GLASS_ML; day.water = day.waterMl >= 2500;
  document.querySelectorAll('.glass').forEach((g,i) => { const on = i < next; g.classList.toggle('on', on); g.setAttribute('aria-pressed', on); });
  const l = document.getElementById('water-l'); if (l) l.innerHTML = `${fmt(day.waterMl/1000,2)}<small> L</small>`;
  haptic(8); saveSoon(); refreshHoyLive();
}

/* ======================= Celebración ======================= */
function celebrate(){
  haptic([12,40,12]); toast('Día cerrado 💪');
  if (reduceMotion()) return;
  const c = document.getElementById('confetti'), g = c.getContext('2d'), dpr = window.devicePixelRatio || 1;
  const W = innerWidth, H = innerHeight;
  c.width = W*dpr; c.height = H*dpr; g.setTransform(dpr,0,0,dpr,0,0); c.classList.add('on');
  const cols = ['#FFB23F','#2DD4A8','#4C82FF','#9C8CFF','#FF5C66'];
  const ps = Array.from({length:150}, () => ({x:W/2+(Math.random()-.5)*60, y:H*.34, vx:(Math.random()-.5)*13, vy:-Math.random()*13-4, r:Math.random()*7+4, c:cols[Math.random()*cols.length|0], a:Math.random()*6, va:(Math.random()-.5)*.45}));
  const t0 = performance.now(), DUR = 1400;
  const frame = t => {
    const el = t - t0; g.clearRect(0,0,W,H);
    for (const p of ps){ p.vy += .38; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va;
      g.save(); g.translate(p.x,p.y); g.rotate(p.a); g.globalAlpha = Math.max(0, 1 - el/DUR); g.fillStyle = p.c; g.fillRect(-p.r/2,-p.r/4,p.r,p.r/2); g.restore(); }
    if (el < DUR) requestAnimationFrame(frame); else { g.clearRect(0,0,W,H); c.classList.remove('on'); }
  };
  requestAnimationFrame(frame);
}

/* ======================= Pantalla DIETA ======================= */
const SLOTS = [['pre','Pre-entreno','5:00'],['desayuno','Desayuno','6:30'],['comida','Comida','14:15'],['merienda','Merienda','17:45'],['cena','Cena','21:00']];
function todoList(items){ return items.length ? `<ul class="todo">${items.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>` : '<p class="small muted">Nada especial: todo al momento.</p>'; }
function macroCard(d){
  const t = dayTotals(d), T = TARGETS, flex = dayHasFlex(d);
  const rows = [['Energía', t.kcal, T.kcal, 3300, 'kcal', '--amber'], ['Proteína', t.p, T.p, 180, 'g', '--blue'], ['Grasa', t.g, T.g, 110, 'g', '--violet']];
  return `<div class="macro">
    <div class="row between" style="align-items:flex-end"><div><div class="eyebrow">Total del día</div><div class="kcal">${fmt(t.kcal,0)}<span>kcal</span></div></div>
      <div class="small muted" style="text-align:right">${fmt(t.hc,0)} g de hidratos<br>${flex?'Incluye una comida libre':`Objetivo ${fmt(T.kcal[0],0)}–${fmt(T.kcal[1],0)}`}</div></div>
    <div class="gauge">${rows.map(([l,v,[a,b],max,u,c]) => { const ok = v>=a && v<=b;
      return `<div class="gauge-row" style="--c:var(${c})"><span class="lbl">${l}</span>
        <div class="gtrack" aria-hidden="true"><div class="band" style="left:${(a/max*100).toFixed(1)}%;width:${((b-a)/max*100).toFixed(1)}%"></div><div class="fillbar" style="width:${Math.min(100,v/max*100).toFixed(1)}%"></div></div>
        <span class="val">${fmt(v,0)}<small>${flex?'—':ok?'<span class="ok-ico">✓</span> en rango':`<span class="warn-ico">●</span> ${a}–${b} ${u}`}</small></span></div>`; }).join('')}</div>
  </div>`;
}
function mealsTimeline(d){
  const keys = plateKeys(d), D = dietFor(d);
  if (D === EMPTY_WEEK) return emptyState('No hay menú cargado para esta semana. Importa la semana desde Dieta → Compra.');
  return `<div class="tl">${SLOTS.map(([slot,label,time],i) => {
    const p = keys[i] ? D.plates[keys[i]] : null; if (!p) return '';
    const [col, ico] = catOf(p);
    return `<div class="tl-item" style="--c:var(${col})">
      <div class="tl-time"><span class="cat">${ico}</span><b>${time}</b><span>${label}</span></div>
      <div class="tl-card">
        <div class="row between" style="align-items:flex-start"><b class="tl-name">${esc(p.name)}</b>${p.flex?'<span class="pill flex">Libre</span>':p.fish?'<span class="pill fish">Pescadería</span>':p.freezer?`<span class="pill frz">${ICON.snow.replace('<svg','<svg width="13" height="13"')} Congelador</span>`:''}</div>
        ${p.items.length?`<details${i===2||i===4?' open':''}><summary class="small muted">Ingredientes</summary><ul class="ing">${p.items.map(([n,q])=>`<li><span>${esc(n)}</span><b>${esc(q)}</b></li>`).join('')}</ul></details>`:''}
        <div class="row wrap chips">${p.flex?'':`<span class="pill">${p.kcal} kcal</span><span class="pill">${p.p} g prot.</span>`}<span class="pill prep">${esc(prepNote(d,i) || 'Al momento')}</span></div>
      </div></div>`; }).join('')}</div>`;
}
function segTabs(){
  return `<div class="segtabs" role="tablist" aria-label="Dieta">${[['menu','Menú'],['compra','Compra'],['prep','Meal prep'],['congelador','Congelador']].map(([k,l])=>`<button role="tab" aria-selected="${dietView===k}" class="${dietView===k?'on':''}" data-action="diet-view" data-v="${k}">${l}</button>`).join('')}</div>`;
}
function renderDieta(){
  if (!dietSel) dietSel = todayISO();
  const html = ({menu:dietMenuHTML, compra:dietShopHTML, prep:dietPrepHTML, congelador:dietFreezerHTML})[dietView] || dietMenuHTML;
  view.innerHTML = segTabs() + (weeksWarning ? `<div class="banner bad">${esc(weeksWarning)}</div>` : '') + html();
}
function dietMenuHTML(){
  const today = todayISO(), d = dietSel, wd = weekday(d), prev = addDays(d,-1);
  const plan = plannedFor(d), ses = SESSIONS[plan] || SESSIONS['Descanso'];
  const chips = Array.from({length:8}, (_,i) => addDays(today,i));
  if (!chips.includes(d)) chips.unshift(d);
  const mon = mondayOf(d);
  const night = eveningFor(prev);
  return `
  <div class="daychips">${chips.map(x=>{ const i = daysBetween(today, x); return `<button class="dchip ${x===d?'on':''}" data-action="diet-day" data-d="${x}"><span>${i===0?'Hoy':i===1?'Mañana':DAY_NAMES[weekday(x)].slice(0,3)}</span><b>${parse(x).getDate()}</b></button>`; }).join('')}</div>
  <section class="card">
    <div class="row between"><h2>${DAY_NAMES[wd]} ${parse(d).getDate()}</h2><button class="ghost small" data-action="goto-day" data-d="${d}">Ver el día</button></div>
    ${macroCard(d)}
    <div class="center"><span class="chip">${ICON.bolt}<span><b>${esc(plan)}</b>${ses.duration?` · ${ses.duration} min`:''} · 5:15</span></span></div>
  </section>
  <section class="card" style="--c:var(--violet)"><div class="row between"><h2><span class="tag"></span>La noche antes · ${DAY_NAMES[weekday(prev)].toLowerCase()}</h2>${night.length?`<button class="ghost small" data-action="cook-night" data-d="${prev}">${ICON.pot} Cocinar</button>`:''}</div>${todoList(night)}</section>
  <section class="card"><h2><span class="tag" style="--c:var(--amber)"></span>Comidas del día</h2>${mealsTimeline(d)}</section>
  <section class="card"><h2>La semana de un vistazo</h2>
    <div class="wk"><div class="wk-row wk-h"><span></span><span>Comida</span><span>Cena</span></div>
    ${WEEK_ORDER.map(w => { const x = addDays(mon, (w+6)%7);
      return `<button class="wk-row ${x===d?'on':''}" data-action="diet-day" data-d="${x}"><b>${DAY_NAMES[w].slice(0,3)}</b><span>${esc((plateAt(x,2)||{}).name||'—')}</span><span>${esc((plateAt(x,4)||{}).name||'—')}</span></button>`; }).join('')}</div>
    <p class="small muted">Iguales cada día: pre-entreno, desayuno y merienda.</p></section>`;
}
function dietShopHTML(){
  const c = currentShopping();
  if (!c) return `<section class="card">${emptyState('Todavía no hay lista de la compra.')}${shopImportButtons()}</section>`;
  const all = c.groups.flatMap(([g, its]) => its.filter(i => !i.covered).map(i => shopKey(c.week, g, i.text)));
  const done = all.filter(k => shopChecked(c.week, k)).length;
  const covered = c.groups.flatMap(([,its]) => its.filter(i => i.covered));
  const fm = freezerMeta();
  return `
  <section class="card">
    <div class="eyebrow">${esc(c.title)}</div>
    <div class="shop-total" style="margin-top:8px"><b>${esc((c.budget||'').split('(')[0].trim() || '—')}</b><span class="small muted">${done} de ${all.length} productos</span></div>
    ${c.budget && c.budget.includes('(') ? `<p class="small muted">${esc(c.budget.slice(c.budget.indexOf('(')))}</p>` : ''}
    <div class="progress-line"><div style="width:${all.length?Math.round(done/all.length*100):0}%"></div></div>
    <div class="row wrap" style="margin-top:14px">
      <a class="btn wa grow" href="https://wa.me/?text=${encodeURIComponent(shoppingMessage())}" target="_blank" rel="noopener">${ICON.wa}Enviar a mamá</a>
      <button class="grow" data-action="shop-copy">${ICON.copy.replace('<svg','<svg width="18" height="18"')} Copiar</button>
    </div>
  </section>
  ${covered.length ? `<div class="banner ok">${ICON.snow.replace('<svg','<svg width="15" height="15" style="vertical-align:-2px"')} Ya tienes en el congelador ${[...new Set(covered.map(i => (fm[i.freezer]||{}).label || i.freezer))].join(' y ').toLowerCase()}: esta semana no hace falta comprarlo.</div>` : ''}
  <section class="card" style="--c:var(--teal)">
    ${c.groups.map(([g, its]) => `<h3>${esc(g)}</h3>${its.map(i => { const k = shopKey(c.week, g, i.text), on = i.covered || shopChecked(c.week, k);
      return `<label class="check ${on?'done':''}"><input type="checkbox" data-shop="${esc(k)}" ${on?'checked':''} ${i.covered?'disabled':''}><span class="txt">${esc(i.text)}${i.covered?' <span class="small muted">· en el congelador</span>':''}</span></label>`; }).join('')}`).join('')}
  </section>
  ${c.peixateria ? `<section class="card" style="--c:var(--blue)"><h2><span class="tag"></span>Per a la peixateria</h2><p>${esc(c.peixateria)}</p><p class="small muted">El pescado fresco va aparte: no cuenta en el presupuesto.</p></section>` : ''}
  <section class="card">${shopImportButtons()}</section>`;
}
function shopImportButtons(){
  return `<h2>Semana nueva de Claude</h2>
    <button class="list-btn" data-action="week-import">Importar semana (código de Claude)</button>
    <button class="list-btn" data-action="shop-paste">Pegar solo la lista de la compra</button>
    <p class="small muted">Si la semana nueva ya está en GitHub, aparece sola al abrir la app.</p>`;
}
function dietPrepHTML(){
  const W = dietFor(dietSel || todayISO());
  if (W === EMPTY_WEEK) return `<section class="card">${emptyState('No hay meal prep cargado.')}</section>`;
  const today = todayISO();
  const nights = [0,1,2,3,4,5,6].map(n => ({n, d: n === 0 ? addDays(W.week,-1) : addDays(W.week, n-1), items: (W.evening||{})[n] || []})).filter(x => x.items.length);
  return `<section class="card" style="--c:var(--violet)">
    <div class="eyebrow">Semana del ${esc(weekRange(W.week))}</div>
    <p class="small muted">Lo que hay que preparar cada noche para el día siguiente. Marca lo que vayas haciendo.</p>
    ${nights.map(({n,d,items}) => { const prefix = `${W.week}:${n}`; const doneN = items.filter((_,i) => state.cookDone[`${prefix}:${i}`]).length;
      return `<div class="night"><div class="row between"><h2><span class="tag"></span>${n===0?'Domingo · meal prep':DAY_NAMES[weekday(d)]} ${parse(d).getDate()}${d===today?' <span class="pill on" style="--c:var(--violet)">Esta noche</span>':''}</h2><span class="small muted">${doneN}/${items.length}</span></div>
        ${items.map((t,i) => { const k = `${prefix}:${i}`, on = !!state.cookDone[k]; return `<label class="check ${on?'done':''}"><input type="checkbox" data-cook="${k}" ${on?'checked':''}><span class="txt">${esc(t)}</span></label>`; }).join('')}
        <button class="${n===0?'primary':''} list-btn center" data-action="cook-open" data-week="${W.week}" data-n="${n}">${ICON.pot.replace('<svg','<svg width="18" height="18" style="vertical-align:-3px"')} Modo cocina</button></div>`; }).join('')}
  </section>
  <section class="card"><h2>Reglas de conservación</h2><ul class="todo" style="--c:var(--teal)">
    <li>Enfría lo cocinado en menos de 2 horas antes de meterlo en la nevera.</li>
    <li>Arroz y pasta, como máximo 24 h en la nevera; los tápers de martes a jueves van al congelador.</li>
    <li>Descongela siempre en la nevera, la noche anterior; nunca a temperatura ambiente.</li></ul></section>`;
}
function dietFreezerHTML(){
  const fm = freezerMeta();
  return `<section class="card" style="--c:var(--teal)">
    <h2><span class="tag"></span>Congelador</h2>
    <p class="small muted">Raciones guardadas. Se descuenta una al marcar como hecha la comida o la cena que la usa.</p>
    ${Object.entries(fm).map(([k,m]) => { const n = state.freezer[k]||0; const up = upcomingFreezer(k).filter(x => !x.done);
      return `<div class="fz"><div><b>${esc(m.label)}</b><div class="small muted">Raciones de ${m.portion_g} g · bandeja = ${m.per_tray} raciones</div>
        <div class="small ${up.length > n ? 'warn-ico' : 'muted'}" style="margin-top:4px">${up.length ? `Próximas 2 semanas: ${up.map(x => `${DAY_NAMES[weekday(x.d)].slice(0,3).toLowerCase()} ${parse(x.d).getDate()}`).join(', ')}${up.length > n ? ' · faltan raciones' : ''}` : 'No toca en las próximas 2 semanas'}</div>
        <button class="small" style="margin-top:8px;min-height:38px" data-action="frz-tray" data-k="${k}">+ Bandeja nueva (${m.per_tray})</button></div>
        <div class="count"><button data-action="frz" data-k="${k}" data-d="-1" aria-label="Quitar una ración">−</button><b>${n}</b><button data-action="frz" data-k="${k}" data-d="1" aria-label="Añadir una ración">+</button></div></div>`; }).join('')}
  </section>
  <section class="card"><h2>Cómo se usa</h2><ul class="todo" style="--c:var(--teal)">
    <li>Cuando llegue la compra con costillas o hígado, divide cada bandeja en raciones, etiqueta con la fecha, congela y pulsa «Bandeja nueva».</li>
    <li>La noche anterior, pasa la ración del congelador a la nevera (te lo recuerda «Esta noche»).</li>
    <li>Si el congelador cubre la semana, la lista de la compra no incluye esa bandeja.</li></ul></section>`;
}
function renderPlan(d){
  const today = todayISO(), plan = plannedFor(d), ses = SESSIONS[plan] || SESSIONS['Descanso'];
  const n = daysBetween(today, d), prev = addDays(d,-1);
  view.innerHTML = `
  <section class="card hero">
    <div class="row between">
      <button class="icon" data-action="day-prev" aria-label="Día anterior">${ICON.l}</button>
      <div class="center"><div class="small muted">${n===1?'Mañana':`Dentro de ${n} días`}</div><b class="date">${longDate(d)}</b></div>
      <button class="icon" data-action="day-next" aria-label="Día siguiente">${ICON.r}</button>
    </div>
    ${macroCard(d)}
    <div class="center"><span class="chip">${ICON.bolt}<span><b>${esc(plan)}</b>${ses.duration?` · ${ses.duration} min`:''} · ${esc(ses.place)}</span></span></div>
    <button class="ghost list-btn center" data-action="day-today">Volver a hoy</button>
  </section>
  <section class="card" style="--c:var(--violet)"><h2><span class="tag"></span>${n===1?'Esta noche':'La noche antes'} · ${DAY_NAMES[weekday(prev)].toLowerCase()}</h2>${todoList(eveningFor(prev))}<p class="small muted">Deja también preparada la ropa de entreno.</p></section>
  <section class="card" style="--c:var(--blue)">
    <div class="row between"><h2><span class="tag"></span>${esc(plan)}</h2><span class="pill">${esc(ses.place)}</span></div>
    <p class="small muted">${esc(ses.title)}${ses.duration?` · ${ses.duration} min`:''} · 5:15–6:15</p>
    ${ses.ex.length?`<table><tr><th>Ejercicio</th><th>Series</th><th>Reps</th><th>Descanso</th></tr>${ses.ex.map(e=>`<tr><td>${esc(e[0])}</td><td>${e[1]}</td><td>${esc(e[2])}</td><td>${esc(e[3])}</td></tr>`).join('')}</table>`:'<p>Día de descanso.</p>'}
  </section>
  <section class="card"><h2><span class="tag" style="--c:var(--amber)"></span>Comidas</h2>${mealsTimeline(d)}</section>
  <p class="small muted center">Podrás marcarlo cuando llegue el día.</p>`;
}

/* ======================= Modo cocina ======================= */
let cook = null;
let audioCtx = null;
function beep(times=3){
  try{
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    for (let i=0; i<times; i++){ const o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = audioCtx.currentTime + i*0.45;
      o.type = 'sine'; o.frequency.value = 880; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t+0.02); g.gain.exponentialRampToValueAtTime(0.0001, t+0.3);
      o.connect(g).connect(audioCtx.destination); o.start(t); o.stop(t+0.32); }
  }catch(e){}
}
async function wakeOn(){ try{ if (cook && 'wakeLock' in navigator && document.visibilityState === 'visible') cook.lock = await navigator.wakeLock.request('screen'); }catch(e){} }
function openCook(title, steps, prefix){
  if (!steps.length){ toast('No hay pasos para cocinar'); return; }
  cook = {title, steps, prefix, idx:0, timers:{}, lock:null, tick:null};
  try{ audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume && audioCtx.resume(); }catch(e){}
  const el = document.getElementById('cook');
  el.innerHTML = `<div class="cook-top"><div><div class="eyebrow">Modo cocina</div><b>${esc(title)}</b></div><button class="icon" data-cook-act="close" aria-label="Cerrar modo cocina">✕</button></div>
    <div class="cook-steps" id="cook-steps">${steps.map((t,i) => { const k = `${prefix}:${i}`, mins = [...t.matchAll(/(\d+)\s*min\b/g)].map(m => +m[1]).filter(m => m > 0 && m <= 180);
      return `<article class="cook-step ${state.cookDone[k]?'done':''}" data-i="${i}"><div class="n">${pad(i+1)}</div><p>${esc(t)}</p>
        ${mins.length?`<div class="timer">${mins.map((m,j)=>`<button data-cook-act="timer" data-i="${i}" data-j="${j}" data-m="${m}">▶ ${pad(m)}:00</button>`).join('')}</div>`:''}</article>`; }).join('')}</div>
    <div class="cook-dots" id="cook-dots">${steps.map((_,i)=>`<i class="${i===0?'on':''} ${state.cookDone[`${prefix}:${i}`]?'ok':''}"></i>`).join('')}</div>
    <div class="cook-nav"><button data-cook-act="prev">Anterior</button><button class="primary" data-cook-act="done">Hecho ✓</button><button data-cook-act="next">Siguiente</button></div>`;
  el.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  const sc = document.getElementById('cook-steps');
  sc.addEventListener('scroll', () => { const i = Math.round(sc.scrollLeft / sc.clientWidth); if (cook && i !== cook.idx){ cook.idx = i; updateDots(); } }, {passive:true});
  cook.tick = setInterval(tickTimers, 250);
  wakeOn();
}
function updateDots(){ document.querySelectorAll('#cook-dots i').forEach((d,i) => { d.classList.toggle('on', i === cook.idx); d.classList.toggle('ok', !!state.cookDone[`${cook.prefix}:${i}`]); }); }
function goStep(i){ if (!cook) return; cook.idx = Math.max(0, Math.min(cook.steps.length-1, i)); const sc = document.getElementById('cook-steps'); sc.scrollTo({left: cook.idx * sc.clientWidth, behavior: reduceMotion() ? 'auto' : 'smooth'}); updateDots(); }
function closeCook(){
  if (!cook) return;
  clearInterval(cook.tick); try{ cook.lock && cook.lock.release(); }catch(e){}
  cook = null; document.getElementById('cook').classList.add('hidden'); document.getElementById('cook').innerHTML = ''; document.body.style.overflow = '';
  render();
}
function tickTimers(){
  if (!cook) return;
  const now = Date.now();
  for (const [id, t] of Object.entries(cook.timers)){
    const btn = document.querySelector(`[data-cook-act="timer"][data-i="${t.i}"][data-j="${t.j}"]`); if (!btn) continue;
    if (t.state === 'run'){
      const left = Math.max(0, Math.round((t.end - now) / 1000));
      btn.textContent = `❚❚ ${pad(Math.floor(left/60))}:${pad(left%60)}`;
      if (left <= 0){ t.state = 'ring'; btn.className = 'ring'; btn.textContent = '¡Listo! Toca para parar'; beep(3); haptic([200,100,200,100,200]); t.again = setInterval(() => { beep(2); haptic([200,100,200]); }, 4000); }
    }
  }
}
function timerTap(btn){
  const i = +btn.dataset.i, j = +btn.dataset.j, m = +btn.dataset.m, id = `${i}-${j}`;
  const t = cook.timers[id] || (cook.timers[id] = {i, j, total:m*60, left:m*60, state:'idle'});
  if (t.state === 'idle' || t.state === 'pause'){ t.end = Date.now() + t.left*1000; t.state = 'run'; btn.className = 'run'; haptic(10); }
  else if (t.state === 'run'){ t.left = Math.max(0, Math.round((t.end - Date.now())/1000)); t.state = 'pause'; btn.className = ''; btn.textContent = `▶ ${pad(Math.floor(t.left/60))}:${pad(t.left%60)}`; }
  else if (t.state === 'ring'){ clearInterval(t.again); delete cook.timers[id]; btn.className = ''; btn.textContent = `▶ ${pad(m)}:00`; }
}
document.getElementById('cook').addEventListener('click', e => {
  const b = e.target.closest('[data-cook-act]'); if (!b || !cook) return;
  const a = b.dataset.cookAct;
  if (a === 'close') closeCook();
  else if (a === 'prev') goStep(cook.idx - 1);
  else if (a === 'next') goStep(cook.idx + 1);
  else if (a === 'timer') timerTap(b);
  else if (a === 'done'){
    const k = `${cook.prefix}:${cook.idx}`; state.cookDone[k] = !state.cookDone[k]; if (!state.cookDone[k]) delete state.cookDone[k];
    document.querySelector(`.cook-step[data-i="${cook.idx}"]`)?.classList.toggle('done', !!state.cookDone[k]);
    haptic(12); saveSoon(); updateDots();
    if (state.cookDone[k]){ if (cook.idx < cook.steps.length-1) goStep(cook.idx + 1); else if (cook.steps.every((_,i) => state.cookDone[`${cook.prefix}:${i}`])){ toast('Todo listo 👏'); } }
  }
});
document.addEventListener('visibilitychange', () => { if (cook && document.visibilityState === 'visible') wakeOn(); });
function cookForNight(d){ // noche del día d → pasos para el día siguiente
  const W = dietFor(addDays(d,1)), n = weekday(d);
  return {title: n === 0 ? 'Meal prep del domingo' : `Noche del ${DAY_NAMES[n].toLowerCase()}`, steps: (W.evening||{})[n] || [], prefix: `${W.week}:${n}`};
}

/* ======================= Pantalla SEMANA ======================= */
function renderSemana(){
  const today = todayISO(), sun = addDays(weekMon,6);
  const s = summarize(weekMon, sun);
  const rows = WEEK_ORDER.map((wd,i) => {
    const d = addDays(weekMon,i), plan = plannedFor(d), st = dayStatus(d), day = getDay(d);
    const meals = day ? Object.values(day.meals).filter(Boolean).length : 0;
    const trained = day && day.training.completed;
    const moved = !!state.overrides[d];
    const pDay = day ? (day.sick ? 1 : dayPct(d, day)) : 0;
    return `<div class="week-row ${d===today?'today':''}">
      <div class="when"><b>${DAY_NAMES[wd].slice(0,3)}</b><div class="small muted">${shortDate(d)}</div></div>
      <span title="${STATUS_LABEL[st]}">${miniRing(pDay, st==='encurso'?'parcial':st)}</span>
      <div class="what" data-action="goto-day" data-d="${d}" style="cursor:pointer">
        <b>${esc(plan)}${moved?' <span class="pill">movida</span>':''}</b>
        <span class="small muted">${d>today?`Ver comidas y ejercicios →`:`Comidas ${meals}/4 · ${trained?'Entreno ✓':(isSession(plan)?'Entreno ✗':'Sin sesión')}${day&&day.sleep.hours!=null?' · '+fmt(day.sleep.hours,1)+' h':''}`}</span>
      </div>
      <button class="icon ghost" data-action="move" data-d="${d}" aria-label="Mover sesión">⇄</button>
    </div>`;
  }).join('');
  view.innerHTML = `
  <div class="card">
    <div class="row between">
      <button class="icon" data-action="week-prev" aria-label="Semana anterior">${ICON.l}</button>
      <b class="date">${shortDate(weekMon)} – ${shortDate(sun)}</b>
      <button class="icon" data-action="week-next" aria-label="Semana siguiente">${ICON.r}</button>
    </div>
    ${weekMon!==mondayOf(today)?'<button class="ghost list-btn" data-action="week-today" style="text-align:center">Semana actual</button>':''}
  </div>
  <div class="card">${rows}
    <div class="legend">${['completo','parcial','fallado','baja'].map(k=>`<span><span class="dot st-${k}"></span> ${STATUS_LABEL[k]}</span>`).join('')}</div>
  </div>
  <div class="card">
    <h2>Resumen de la semana</h2>
    ${s.days ? `
    <div class="stat"><span>Comidas cumplidas</span><b>${s.mealsPct} % (${s.mealsDone}/${s.days*4})</b></div>
    <div class="stat"><span>Entrenos hechos / planificados</span><b>${s.done} / ${s.planned}</b></div>
    <div class="stat"><span>Sueño medio</span><b>${s.sleepAvg!=null?fmt(s.sleepAvg,1)+' h':'—'}</b></div>
    <div class="stat"><span>Peso medio</span><b>${s.wMean!=null?fmt(s.wMean,1)+' kg':'—'}</b></div>
    <div class="stat"><span>Cumplimiento medio</span><b>${s.adherence} %</b></div>` : '<p class="muted">Aún no hay días registrados en esta semana.</p>'}
    ${s.sick?`<p class="small muted">${s.sick} día(s) de baja no cuentan.</p>`:''}
    <p class="small muted">Toca un día para verlo o editarlo. Con ⇄ intercambias su sesión con otro día de la semana.</p>
  </div>`;
}
function moveDialog(d){
  const plan = plannedFor(d);
  const opts = WEEK_ORDER.map((wd,i)=>addDays(weekMon,i)).filter(x=>x!==d);
  openModal(`<h2>Mover «${esc(plan)}»</h2>
    <p class="muted small">Del ${longDate(d).toLowerCase()}. Se intercambia con la sesión del día que elijas.</p>
    ${opts.map(x=>`<button class="list-btn" data-action="move-to" data-from="${d}" data-to="${x}">${longDate(x)} · <span class="muted">${esc(plannedFor(x))}</span></button>`).join('')}
    ${state.overrides[d]?`<button class="list-btn" data-action="move-reset" data-d="${d}">Volver a la sesión original (${esc(state.settings.week[weekday(d)])})</button>`:''}
    <button class="list-btn ghost" data-action="close">Cancelar</button>`);
}
function setOverride(d, name){
  if (name === state.settings.week[weekday(d)]) delete state.overrides[d]; else state.overrides[d] = name;
  const day = getDay(d); if (day && !day.training.completed) day.training.type = name;
}

/* ======================= Pantalla MES ======================= */
function monthSummary(y,m){ return summarize(monthStart(y,m), monthEnd(y,m)); }
function renderMes(){
  const {y,m} = monthSel, today = todayISO();
  const first = monthStart(y,m), last = monthEnd(y,m);
  const s = monthSummary(y,m);
  const pm = m===0 ? {y:y-1,m:11} : {y, m:m-1};
  const p = monthSummary(pm.y, pm.m);
  const lead = (weekday(first)+6)%7;
  let cells = DAY_SHORT.slice(1).concat('D').map(h=>`<div class="h">${h}</div>`).join('');
  for (let i=0;i<lead;i++) cells += '<div></div>';
  for (let d=first; d<=last; d=addDays(d,1)){
    const st = dayStatus(d);
    cells += `<button class="c st-${st} ${d===today?'today':''}" data-action="goto-day" data-d="${d}" title="${STATUS_LABEL[st]}">${parse(d).getDate()}</button>`;
  }
  const row = (l,v) => `<div class="stat"><span>${l}</span><b>${v}</b></div>`;
  const diff = (a,b,dec,u) => (a==null||b==null) ? '—' : `${a-b>=0?'+':''}${fmt(a-b,dec)}${u}`;
  view.innerHTML = `
  <div class="card">
    <div class="row between">
      <button class="icon" data-action="month-prev" aria-label="Mes anterior">${ICON.l}</button>
      <b class="date" style="text-transform:capitalize">${MONTHS[m]} ${y}</b>
      <button class="icon" data-action="month-next" aria-label="Mes siguiente">${ICON.r}</button>
    </div>
    <div class="cal" style="margin-top:12px">${cells}</div>
    <div class="legend">${['completo','parcial','fallado','baja','sindatos'].map(k=>`<span><span class="dot st-${k}"></span> ${STATUS_LABEL[k]}</span>`).join('')}</div>
  </div>
  <div class="card">
    <h2>Resumen del mes</h2>
    ${s.days ? `
    ${row('Días contados', `${s.days} (${s.days-s.logged} sin registrar)`)}
    ${s.sick?row('Días de baja (no cuentan)', s.sick):''}
    ${row('Completados · parciales · fallados', `${s.completo} · ${s.parcial} · ${s.fallado}`)}
    <h3>Alimentación</h3>
    ${row('Desayunos', `${pct(s.meals.breakfast,s.days)} %`)}
    ${row('Comidas', `${pct(s.meals.lunch,s.days)} %`)}
    ${row('Meriendas', `${pct(s.meals.snack,s.days)} %`)}
    ${row('Cenas', `${pct(s.meals.dinner,s.days)} %`)}
    ${row('Alimentación global', `${s.mealsPct} %`)}
    <h3>Entrenamiento</h3>
    ${row('Completados / planificados', `${s.done} / ${s.planned}${s.planned?` (${pct(s.done,s.planned)} %)`:''}`)}
    <h3>Sueño</h3>
    ${row('Promedio de horas', s.sleepAvg!=null?fmt(s.sleepAvg,1)+' h':'—')}
    ${row('Noches con menos de 7 h', s.short)}
    <h3>Peso</h3>
    ${row('Inicial → final', s.wFirst!=null?`${fmt(s.wFirst)} → ${fmt(s.wLast)} kg`:'—')}
    ${row('Diferencia', diff(s.wLast,s.wFirst,1,' kg'))}
    ${row('Medio · mínimo · máximo', s.wMean!=null?`${fmt(s.wMean)} · ${fmt(s.wMin)} · ${fmt(s.wMax)} kg`:'—')}
    <h3>Hábitos y constancia</h3>
    ${row('Días con todos los hábitos', s.allHabits)}
    ${row('Racha más larga', `${s.longest} día(s)`)}
    ` : '<p class="muted">No hay días registrados en este mes.</p>'}
  </div>
  ${s.days && p.days ? `<div class="card">
    <h2>Comparación con ${MONTHS[pm.m]}</h2>
    ${row('Alimentación global', diff(s.mealsPct,p.mealsPct,0,' pts'))}
    ${row('Entrenos completados (% del plan)', diff(pct(s.done,s.planned),pct(p.done,p.planned),0,' pts'))}
    ${row('Sueño medio', diff(s.sleepAvg,p.sleepAvg,1,' h'))}
    ${row('Peso medio', diff(s.wMean,p.wMean,1,' kg'))}
    ${row('Cumplimiento medio', diff(s.adherence,p.adherence,0,' pts'))}
  </div>` : ''}
  <div class="card"><button class="primary list-btn" style="text-align:center" data-action="csv" ${s.days?'':'disabled'}>Exportar resumen del mes (CSV)</button>
    <p class="small muted">El día de hoy entra en el resumen cuando lo completas o al día siguiente. Los días de baja no cuentan.</p></div>`;
}

/* ======================= Pantalla PROGRESO ======================= */
function renderProgreso(){
  const st = streaks(), today = todayISO();
  const weights = Object.keys(state.days).sort().filter(d => state.days[d].weight != null).slice(-90).map(d=>({d, v:state.days[d].weight}));
  const sleep = []; for (let i=29;i>=0;i--){ const d = addDays(today,-i), day = getDay(d); sleep.push({d, v: day && day.sleep.hours!=null ? day.sleep.hours : null}); }
  const weeks = []; let mon = mondayOf(today);
  for (let i=0;i<8;i++){ const s = summarize(mon, addDays(mon,6)); weeks.unshift({d:mon, v:s.adherence}); mon = addDays(mon,-7); }
  const adv = calorieAdvice();
  const ww = weeklyWeights(6).filter(x=>x.avg!=null);
  const recent = Object.keys(state.days).sort().reverse().slice(0,7);
  const meas = Object.keys(state.measurements).sort().reverse();
  view.innerHTML = `
  <div class="card"><h2>Rachas</h2>
    <div class="kpis"><div class="kpi"><div class="eyebrow">Racha actual</div><div class="v">${st.current}</div><div class="small muted">días seguidos</div></div>
    <div class="kpi"><div class="eyebrow">Récord</div><div class="v">${st.record}</div><div class="small muted">días seguidos</div></div></div>
    <p class="small muted">Un día cuenta para la racha si llega al 80 % de las casillas.</p></div>
  <div class="card"><h2>Peso</h2>${weights.length?'<canvas class="chart" id="ch-weight"></canvas><p class="small muted">Línea discontinua: media de 7 días. Franja: ritmo objetivo (+0,5 a +1 kg al mes).</p>':emptyState('Sin datos todavía. Apunta tu peso en Hoy.')}</div>
  <div class="card"><h2>Ajuste de calorías</h2>
    <div class="banner ${adv.level}">${esc(adv.text)}</div>
    ${ww.length?`<table><tr><th>Semana</th><th>Media</th><th>Pesajes</th></tr>${ww.slice().reverse().map(w=>`<tr><td>${shortDate(w.mon)}</td><td>${fmt(w.avg,2)} kg</td><td>${w.n}</td></tr>`).join('')}</table>`:''}
    <p class="small muted">Ritmo de referencia: +0,5 a +1 kg al mes.</p></div>
  <div class="card"><h2>Horas de sueño (30 días)</h2>${sleep.some(x=>x.v!=null)?'<canvas class="chart" id="ch-sleep"></canvas><p class="small muted">Línea discontinua: 7 horas.</p>':emptyState('Sin datos todavía.')}</div>
  <div class="card"><h2>Cumplimiento semanal</h2>${weeks.some(x=>x.v!=null)?'<canvas class="chart" id="ch-adh"></canvas>':emptyState('Sin datos todavía.')}</div>
  <div class="card"><h2>Medidas corporales</h2>
    <div class="grid2">
      <label class="field"><span>Fecha</span><input type="date" id="m-date" value="${today}" max="${today}"></label>
      <label class="field"><span>Cintura (cm)</span><input inputmode="decimal" id="m-waist"></label>
      <label class="field"><span>Pecho (cm)</span><input inputmode="decimal" id="m-chest"></label>
      <label class="field"><span>Brazo (cm)</span><input inputmode="decimal" id="m-arm"></label>
      <label class="field"><span>Muslo (cm)</span><input inputmode="decimal" id="m-thigh"></label>
    </div>
    <button class="primary list-btn" style="text-align:center" data-action="meas-save">Guardar medidas</button>
    ${meas.length?`<table><tr><th>Fecha</th><th>Cintura</th><th>Pecho</th><th>Brazo</th><th>Muslo</th><th></th></tr>
      ${meas.map(d=>{const x=state.measurements[d];return `<tr><td>${shortDate(d)}</td><td>${fmt(x.waist)}</td><td>${fmt(x.chest)}</td><td>${fmt(x.arm)}</td><td>${fmt(x.thigh)}</td><td><button class="icon ghost" data-action="meas-del" data-d="${d}" aria-label="Borrar">✕</button></td></tr>`;}).join('')}</table>`:'<p class="small muted">Plan: medir cintura, pecho, brazo y muslo una vez por semana.</p>'}
  </div>
  <div class="card"><h2>Últimos registros</h2>
    ${recent.length?`<table><tr><th>Día</th><th>%</th><th>Sueño</th><th>Entreno</th><th>Peso</th></tr>
    ${recent.map(d=>{const x=state.days[d];return `<tr data-action="goto-day" data-d="${d}" style="cursor:pointer"><td>${DAY_NAMES[weekday(d)].slice(0,3)} ${shortDate(d)}</td><td>${x.sick?'Baja':Math.round(dayPct(d,x)*100)+' %'}</td><td>${x.sleep.hours!=null?fmt(x.sleep.hours,1)+' h':'—'}</td><td>${x.training.completed?esc(x.training.type):'—'}</td><td>${x.weight!=null?fmt(x.weight):'—'}</td></tr>`;}).join('')}</table>`:'<p class="muted">Aún no hay registros.</p>'}
  </div>`;
  requestAnimationFrame(()=>{
    if (weights.length) drawWeight('ch-weight', weights);
    if (sleep.some(x=>x.v!=null)) drawChart('ch-sleep', sleep.map(s=>({l:shortDate(s.d), v:s.v})), {type:'bar', min:0, max:10, ref:7, unit:' h', color:'--teal'});
    if (weeks.some(x=>x.v!=null)) drawChart('ch-adh', weeks.map(w=>({l:shortDate(w.d), v:w.v})), {type:'bar', min:0, max:100, unit:' %'});
  });
}
function chartCtx(id){
  const c = document.getElementById(id); if (!c) return null;
  const dpr = window.devicePixelRatio || 1, W = c.clientWidth, H = c.clientHeight || 190;
  c.width = W*dpr; c.height = H*dpr; const g = c.getContext('2d'); g.setTransform(dpr,0,0,dpr,0,0);
  const css = getComputedStyle(document.documentElement);
  return {c, g, W, H, col: n => css.getPropertyValue(n).trim()};
}
function axes(k, min, max, dec, labels){
  const {g, W, H, col} = k, L = 36, R = 8, T = 12, B = 24, w = W-L-R, h = H-T-B;
  const y = v => T + h - (v-min)/(max-min)*h;
  g.font = '600 12px "Barlow Condensed", system-ui, sans-serif'; g.fillStyle = col('--muted'); g.strokeStyle = col('--line'); g.lineWidth = 1;
  [min, (min+max)/2, max].forEach(v => { g.beginPath(); g.moveTo(L, y(v)); g.lineTo(W-R, y(v)); g.stroke(); g.fillText(fmt(v, dec), 0, y(v)+4); });
  g.fillText(labels[0], L, H-6); const lt = labels[1]; g.fillText(lt, W-R-g.measureText(lt).width, H-6);
  return {L, R, T, B, w, h, y};
}
function drawChart(id, pts, o){
  const k = chartCtx(id); if (!k) return;
  const {g, col} = k, main = col(o.color || '--blue');
  const vals = pts.map(p=>p.v).filter(v=>v!=null);
  let min = o.min ?? Math.min(...vals) - (o.pad||0), max = o.max ?? Math.max(...vals) + (o.pad||0);
  if (max === min){ max += 1; min -= 1; }
  const {L, T, w, h, y} = axes(k, min, max, o.max===100||o.max===10?0:1, [pts[0].l, pts[pts.length-1].l]);
  if (o.ref != null){ g.strokeStyle = col('--amber'); g.lineWidth = 1.5; g.setLineDash([5,5]); g.beginPath(); g.moveTo(L,y(o.ref)); g.lineTo(L+w,y(o.ref)); g.stroke(); g.setLineDash([]); }
  const n = pts.length, step = w/n;
  const grad = g.createLinearGradient(0, T, 0, T+h); grad.addColorStop(0, main); grad.addColorStop(1, main + '66');
  g.fillStyle = grad;
  pts.forEach((p,i) => { if (p.v==null) return; const bw = Math.max(3, step*0.62), x = L+i*step+(step-bw)/2, top = y(p.v), hh = T+h-top;
    g.beginPath(); if (g.roundRect) g.roundRect(x, top, bw, hh, [Math.min(6,bw/2), Math.min(6,bw/2), 2, 2]); else g.rect(x, top, bw, hh); g.fill(); });
}
function drawWeight(id, pts){
  const k = chartCtx(id); if (!k) return;
  const {g, col} = k, main = col('--blue'), d0 = pts[0].d, w0 = pts[0].v;
  const span = Math.max(1, daysBetween(d0, pts[pts.length-1].d));
  const lo = x => w0 + 0.5*x/30, hi = x => w0 + 1*x/30;
  const vals = pts.map(p => p.v).concat([lo(span), hi(span)]);
  const min = Math.min(...vals) - 0.4, max = Math.max(...vals) + 0.4;
  const {L, T, w, h, y} = axes(k, min, max, 1, [shortDate(d0), shortDate(pts[pts.length-1].d)]);
  const X = d => L + (pts.length === 1 ? w/2 : daysBetween(d0, d)/span*w);
  // franja de ritmo objetivo
  g.beginPath(); g.moveTo(L, y(lo(0))); g.lineTo(L+w, y(lo(span))); g.lineTo(L+w, y(hi(span))); g.lineTo(L, y(hi(0))); g.closePath();
  g.fillStyle = col('--teal') + '22'; g.fill();
  // área y línea
  const grad = g.createLinearGradient(0, T, 0, T+h); grad.addColorStop(0, main + '55'); grad.addColorStop(1, main + '00');
  g.beginPath(); pts.forEach((p,i) => i ? g.lineTo(X(p.d),y(p.v)) : g.moveTo(X(p.d),y(p.v)));
  g.lineTo(X(pts[pts.length-1].d), T+h); g.lineTo(X(d0), T+h); g.closePath(); g.fillStyle = grad; g.fill();
  g.strokeStyle = main; g.lineWidth = 2.5; g.lineJoin = 'round'; g.beginPath();
  pts.forEach((p,i) => i ? g.lineTo(X(p.d),y(p.v)) : g.moveTo(X(p.d),y(p.v))); g.stroke();
  // media móvil de 7 días
  if (pts.length >= 3){
    g.strokeStyle = col('--amber'); g.lineWidth = 2; g.setLineDash([6,5]); g.beginPath();
    pts.forEach((p,i) => { const win = pts.filter(q => daysBetween(q.d, p.d) >= 0 && daysBetween(q.d, p.d) < 7); const m = win.reduce((a,b)=>a+b.v,0)/win.length; i ? g.lineTo(X(p.d), y(m)) : g.moveTo(X(p.d), y(m)); });
    g.stroke(); g.setLineDash([]);
  }
  const last = pts[pts.length-1], lx = X(last.d), ly = y(last.v);
  g.fillStyle = col('--card'); g.beginPath(); g.arc(lx,ly,5.5,0,Math.PI*2); g.fill();
  g.fillStyle = main; g.beginPath(); g.arc(lx,ly,3.5,0,Math.PI*2); g.fill();
}

/* ======================= Pantalla AJUSTES ======================= */
function renderAjustes(){
  const nDays = Object.keys(state.days).length;
  const lb = state.settings.lastBackup;
  const stale = nDays && (!lb || daysBetween(lb, todayISO()) > 14);
  view.innerHTML = `
  <div class="card"><h2>Tú</h2>
    <label class="field"><span>Nombre (para el saludo)</span><input data-s="name" value="${esc(state.settings.name)}" autocomplete="given-name"></label>
    <div class="field"><span>Tema</span><div class="seg">${[['auto','Automático'],['light','Claro'],['dark','Oscuro']].map(([k,l])=>`<button data-action="theme" data-t="${k}" class="${state.settings.theme===k?'on':''}">${l}</button>`).join('')}</div></div>
    <label class="check"><input type="checkbox" data-s="splash" ${state.settings.splash?'checked':''}><span><b>Pantalla de carga animada</b><span class="sub">Al abrir la app (una vez por sesión)</span></span></label>
    <label class="check"><input type="checkbox" data-s="haptics" ${state.settings.haptics?'checked':''}><span><b>Vibración al marcar</b><span class="sub">En los móviles que la permiten</span></span></label>
  </div>
  <div class="card"><h2>Horario de sueño</h2>
    <div class="grid2">
      <label class="field"><span>Hora de acostarse</span><input type="time" data-s="bedTarget" value="${state.settings.bedTarget}"></label>
      <label class="field"><span>Hora de despertar</span><input type="time" data-s="wakeTarget" value="${state.settings.wakeTarget}"></label>
    </div></div>
  <div class="card"><h2>Días de entrenamiento</h2>
    ${WEEK_ORDER.map(wd=>`<label class="field"><span>${DAY_NAMES[wd]}</span><select data-week="${wd}">${SESSION_NAMES.map(n=>`<option ${state.settings.week[wd]===n?'selected':''}>${esc(n)}</option>`).join('')}</select></label>`).join('')}
    <button class="list-btn" data-action="week-reset" style="text-align:center">Restablecer la semana del plan</button>
    <p class="small muted">Los cambios se aplican desde hoy. Los días anteriores conservan lo que tenían planificado.</p></div>
  <div class="card"><h2>Preferencias</h2>
    <label class="check"><input type="checkbox" data-s="reminders" ${state.settings.reminders?'checked':''}><span><b>Recordatorios visuales</b><span class="sub">Avisos en Hoy según la hora: sueño, cafeína, merienda, preparación, dormir</span></span></label>
    <label class="check"><input type="checkbox" data-s="supplements" ${state.settings.supplements?'checked':''}><span><b>Casilla de suplementos</b><span class="sub">Creatina y vitaminas en la lista de hábitos</span></span></label></div>
  <div class="card" id="card-widgets"><h2>Widgets de Claude</h2>
    ${conectado() ? `<div class="stat"><span>Estado</span><b>Conectados</b></div>
    <div class="stat"><span>Última sincronización</span><b id="widgets-hora">${ultimaSync || '—'}</b></div>
    <p class="small muted">Lo que marcas en los widgets entra aquí solo, unos segundos después de abrir la app. Lo que apuntas en la app no se envía a ningún sitio.</p>
    <button class="list-btn center" data-action="widgets-sync">Sincronizar ahora</button>
    <button class="list-btn center ghost" data-action="widgets-off">Desconectar</button>` : `<p class="small muted">Recibe el agua, las comidas, el entreno y el estudio que marcas en tus widgets. Escribe el código que te ha dado Claude.</p>
    <label class="field"><span>Código de conexión</span><input id="widgets-code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20"></label>
    <button class="list-btn primary center" data-action="widgets-on">Conectar</button>`}</div>
  <div class="card"><h2>Datos</h2>
    ${stale?`<div class="banner">${lb?`Tu última copia es del ${shortDate(lb)}.`:'Aún no has hecho ninguna copia.'} Haz una ahora y guárdala en Archivos o en la nube.</div>`:''}
    <p class="small muted">${memoryOnly?'⚠️ Este navegador no permite guardar: los datos se perderán al cerrar. Exporta antes de salir.':`Guardado en este dispositivo · ${nDays} día(s) registrados.${lb?` Última copia: ${shortDate(lb)}.`:''}`}</p>
    ${inFrame?'<div class="banner info">Estás usando la versión de prueba dentro de Claude. Los datos se guardan solo en este navegador y se pueden perder. Para el día a día, usa la versión instalada y haz copias JSON.</div>':''}
    <div class="stack">
      <button class="list-btn primary center" data-action="export-json">Exportar copia (JSON)</button>
      <button class="list-btn" data-action="import-json">Importar copia (JSON)</button>
      <button class="list-btn" data-action="week-import">Importar semana de dieta (código de Claude)</button>
      <div class="row"><input type="month" id="csv-month" value="${monthSel.y}-${pad(monthSel.m+1)}" class="grow"><button data-action="csv-pick">Exportar CSV</button></div>
      <button class="list-btn danger" data-action="wipe">Borrar todos los datos</button>
    </div></div>
  <div class="card"><h2>App</h2>
    <div class="stat"><span>Versión</span><b>${APP_VERSION}</b></div>
    <div class="stat"><span>Menú cargado</span><b>${WEEKS.length ? `Hasta el ${shortDate(addDays(newestWeek().week,6))}` : 'Ninguno'}</b></div>
    <button class="list-btn center" data-action="check-update">Buscar actualización</button>
    <button class="list-btn center ghost" data-action="show-news">Ver novedades de la v2</button></div>
  <div class="card"><h2>Instalar en el móvil</h2>
    ${inFrame?'<p class="small">Desde Claude no se puede instalar. Ábrela desde su dirección de GitHub Pages.</p>':'<p class="small"><b>iPhone:</b> abre esta dirección en Safari → Compartir → «Añadir a pantalla de inicio».<br><b>Android:</b> en Chrome, menú ⋮ → «Instalar aplicación».<br>Se abre a pantalla completa y funciona sin conexión.</p>'}</div>`;
}
function freezePastPlan(){
  const start = trackingStart(); if (!start) return;
  for (let d = start; d < todayISO(); d = addDays(d,1)) if (!state.overrides[d]) state.overrides[d] = state.settings.week[weekday(d)];
}
function applyTheme(){
  const t = state.settings.theme;
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme;
}

/* ======================= Widgets de Claude ======================= */
let ultimaSync = '', syncing = false, renderPendiente = false;
const escribiendo = () => { const el = document.activeElement; return !!el && view.contains(el) && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && el.type !== 'checkbox'; };
async function syncWidgets(manual = false){
  if (syncing || memoryOnly || !conectado()) return;
  syncing = true;
  try{
    const r = await pedirTotales();
    if (!r){ if (manual) toast('No se ha podido sincronizar'); return; }
    if (r.caducada){ toast('Los widgets se han desconectado'); if (tab === 'ajustes') render(); return; }
    const n = new Date(); ultimaSync = `${pad(n.getHours())}:${pad(n.getMinutes())}`;
    const h = document.getElementById('widgets-hora'); if (h) h.textContent = ultimaSync;
    if (aplicarTotales(state, r.dias, {ensureDay, applyFreezer})){
      save();
      if (escribiendo()) renderPendiente = true; else renderKeepScroll();
      toast('Actualizado desde tus widgets');
    } else if (manual) toast('Todo está al día');
  } finally { syncing = false; }
}
function initWidgets(){
  syncWidgets();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) syncWidgets(); });
  window.addEventListener('online', () => syncWidgets());
  view.addEventListener('focusout', () => setTimeout(() => { if (renderPendiente && !escribiendo()){ renderPendiente = false; renderKeepScroll(); } }, 0));
  setInterval(() => { if (!document.hidden) syncWidgets(); }, 20000);
}

/* ======================= Novedades ======================= */
function showNews(){
  openModal(`<h2>Novedades · Transformación 2.0</h2>
    <ul class="news">
      <li><b>Dieta nueva</b>: hígado, costillas, lentejas y garbanzos, con los macros comprobados día a día.</li>
      <li><b>Compra con casillas</b> y botón para enviársela a tu madre por WhatsApp.</li>
      <li><b>Meal prep y modo cocina</b>: paso a paso, temporizadores y la pantalla no se apaga.</li>
      <li><b>Congelador</b>: lleva la cuenta de las raciones de costillas e hígado.</li>
      <li><b>Agua por vasos</b> y <b>siguiente comida</b> con cuenta atrás en Hoy.</li>
      <li>Icono, pantalla de carga y diseño nuevos. Tus datos siguen intactos.</li>
    </ul>
    <button class="primary list-btn center" data-action="news-backup">Hacer copia de seguridad ahora</button>
    <button class="ghost list-btn center" data-action="close">Entendido</button>`, 'news');
}

/* ======================= Importar semana ======================= */
function weekImportDialog(){
  openModal(`<h2>Importar semana</h2><p class="small muted">Pega el código que te manda Claude (empieza por <b>{</b>). Se añade a tu menú; si ya tenías esa semana, se sustituye.</p>
    <textarea id="week-text" style="min-height:220px;font-family:ui-monospace,Menlo,monospace;font-size:13px" placeholder='{"week":"2026-12-28", …}'></textarea>
    <button class="primary list-btn center" data-action="week-import-save">Importar</button>
    <button class="ghost list-btn center" data-action="close">Cancelar</button>`);
}
function importWeeks(text){
  let obj; try{ obj = JSON.parse(text); }catch(e){ return {ok:false, msg:'El código no es válido (no es JSON).'}; }
  const list = Array.isArray(obj) ? obj : (obj && Array.isArray(obj.weeks)) ? obj.weeks : [obj];
  const good = list.filter(validWeek);
  if (!good.length) return {ok:false, msg:'No encuentro ninguna semana con el formato correcto.'};
  const keep = (state.importedWeeks || []).filter(w => !good.some(g => g.week === w.week));
  state.importedWeeks = keep.concat(good).sort((a,b) => a.week < b.week ? -1 : 1).slice(-4);
  save(); rebuildWeeks();
  return {ok:true, msg: good.length === 1 ? `Semana del ${shortDate(good[0].week)} importada` : `${good.length} semanas importadas`};
}

/* ======================= Exportar / importar copia ======================= */
// Dentro de Claude la página va en un marco que bloquea las descargas: se usa su capacidad de descargas o se ofrece copiar.
const inFrame = (() => { try { return window.self !== window.top; } catch(e){ return true; } })();
let downloadsNS = null;
if (window.claude && typeof window.claude.use === 'function') window.claude.use('downloads').then(d => { downloadsNS = d; }).catch(()=>{});
function deliver(filename, text, mime){
  if (downloadsNS){
    downloadsNS.save({filename, data:text}).then(() => toast('Archivo guardado')).catch(err => {
      const code = err && err.code;
      if (code === 'declined') return;
      if (code === 'rate_limited'){ toast('Espera un momento y vuelve a intentarlo'); return; }
      showText(filename, text);
    });
    return;
  }
  if (inFrame){ showText(filename, text); return; }
  const blob = new Blob([text], {type:mime});
  const mobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  try{
    const file = new File([blob], filename, {type:mime});
    if (mobile && navigator.canShare && navigator.canShare({files:[file]})){
      navigator.share({files:[file], title:filename}).catch(err => { if (err && err.name !== 'AbortError') fallbackDownload(); });
      return;
    }
  }catch(e){}
  fallbackDownload();
  function fallbackDownload(){
    try{
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href), 4000);
      toast('Archivo exportado');
    }catch(e){ showText(filename, text); }
  }
}
function showText(filename, text){
  openModal(`<h2>${esc(filename)}</h2><p class="small muted">Aquí no se puede descargar directamente. Copia el texto y guárdalo como archivo (por ejemplo, en Notas o Archivos).</p>
    <textarea id="copy-text" style="min-height:240px">${esc(text)}</textarea>
    <button class="primary list-btn" data-action="copy-text" style="text-align:center">Copiar</button>
    <button class="list-btn ghost" data-action="close" style="text-align:center">Cerrar</button>`);
}
function exportJSON(){ state.settings.lastBackup = todayISO(); save(); deliver(`transformacion-copia-${todayISO()}.json`, JSON.stringify(state, null, 2), 'application/json'); }
function copyText(text, label='Lista copiada'){
  const fallback = () => showText('Lista de la compra', text);
  try{ navigator.clipboard.writeText(text).then(() => toast(label), fallback); }catch(e){ fallback(); }
}
function pasteShoppingDialog(){
  openModal(`<h2>Lista nueva</h2><p class="small muted">Pega la lista que te manda Claude el jueves. Se guarda para la semana que viene.</p>
    <textarea id="shop-text" style="min-height:260px" placeholder="PROTEÏNES&#10;- …"></textarea>
    <button class="primary list-btn" style="text-align:center" data-action="shop-save">Guardar lista</button>
    <button class="ghost list-btn" style="text-align:center" data-action="close">Cancelar</button>`);
}
function csvMonth(y, m){
  const s = monthSummary(y,m);
  const c = v => { if (v==null) return ''; if (typeof v === 'number') return String(Math.round(v*100)/100).replace('.',','); const t = String(v); return /[;"\n]/.test(t) ? `"${t.replace(/"/g,'""')}"` : t; };
  const yes = b => b ? 'Sí' : 'No';
  const lines = [];
  lines.push(`Resumen;${MONTHS[m]} ${y}`);
  lines.push(`Días contados;${s.days}`);
  lines.push(`Días sin registrar;${s.days-s.logged}`);
  lines.push(`Días de baja;${s.sick}`);
  lines.push(`Completados;${s.completo}`); lines.push(`Parciales;${s.parcial}`); lines.push(`Fallados;${s.fallado}`);
  lines.push(`Desayunos cumplidos (%);${c(pct(s.meals.breakfast,s.days))}`);
  lines.push(`Comidas cumplidas (%);${c(pct(s.meals.lunch,s.days))}`);
  lines.push(`Meriendas cumplidas (%);${c(pct(s.meals.snack,s.days))}`);
  lines.push(`Cenas cumplidas (%);${c(pct(s.meals.dinner,s.days))}`);
  lines.push(`Alimentación global (%);${c(s.mealsPct)}`);
  lines.push(`Entrenamientos completados;${s.done}`); lines.push(`Entrenamientos planificados;${s.planned}`);
  lines.push(`Promedio de sueño (h);${c(s.sleepAvg)}`); lines.push(`Noches con menos de 7 h;${s.short}`);
  lines.push(`Peso inicial (kg);${c(s.wFirst)}`); lines.push(`Peso final (kg);${c(s.wLast)}`);
  lines.push(`Diferencia de peso (kg);${c(s.wFirst!=null?s.wLast-s.wFirst:null)}`);
  lines.push(`Peso medio (kg);${c(s.wMean)}`); lines.push(`Peso mínimo (kg);${c(s.wMin)}`); lines.push(`Peso máximo (kg);${c(s.wMax)}`);
  lines.push(`Días con todos los hábitos;${s.allHabits}`); lines.push(`Racha más larga (días);${s.longest}`);
  lines.push('');
  lines.push('Fecha;Día;Estado;Cumplimiento (%);Desayuno;Comida;Merienda;Cena;Agua (ml);Movilidad;Luz natural;Sin cafeína;Preparación;Suplementos;Sesión planificada;Sesión hecha;Completada;Duración (min);Acostarse;Levantarse;Horas de sueño;Calidad;Peso (kg);Baja;Notas;Estudio (min)');
  const today = todayISO(), last = monthEnd(y,m);
  for (let d = monthStart(y,m); d <= last && d <= today; d = addDays(d,1)){
    const x = getDay(d), st = dayStatus(d);
    if (!x){ const r = new Array(26).fill(''); r[0] = d; r[1] = DAY_NAMES[weekday(d)]; r[2] = STATUS_LABEL[st]; r[14] = plannedFor(d); lines.push(r.map(c).join(';')); continue; }
    lines.push([d, DAY_NAMES[weekday(d)], STATUS_LABEL[st], x.sick?'':Math.round(dayPct(d,x)*100),
      yes(x.meals.breakfast), yes(x.meals.lunch), yes(x.meals.snack), yes(x.meals.dinner), x.waterMl,
      yes(x.habits.mobility), yes(x.habits.sunlight), yes(x.habits.noCaffeine), yes(x.habits.prep), yes(x.habits.supplements),
      plannedFor(d), x.training.type, yes(x.training.completed), x.training.duration, x.sleep.bed, x.sleep.wake, x.sleep.hours, x.sleep.quality,
      x.weight, yes(x.sick), x.notes, x.study].map(c).join(';'));
  }
  deliver(`transformacion-resumen-${y}-${pad(m+1)}.csv`, '﻿' + lines.join('\r\n'), 'text/csv;charset=utf-8');
}
let pendingImport = null;
function importText(text){
  let obj; try{ obj = JSON.parse(text); }catch(e){ toast('El archivo no es un JSON válido'); return; }
  if (obj && typeof obj === 'object' && obj.weeks && !obj.days){ const r = importWeeks(text); toast(r.msg); render(); return; }
  let incoming;
  if (obj && typeof obj === 'object' && obj.days) incoming = migrate(obj);
  else if (obj && typeof obj === 'object' && Object.keys(obj).length && Object.keys(obj).every(k=>/^\d{4}-\d{2}-\d{2}$/.test(k))) incoming = migrate({days:obj});
  else { toast('No reconozco el formato de esta copia'); return; }
  pendingImport = incoming;
  const n = Object.keys(incoming.days).length;
  openModal(`<h2>Importar copia</h2><p>La copia tiene <b>${n}</b> día(s) registrados.</p>
    <button class="primary list-btn" data-action="import-merge" style="text-align:center">Combinar con mis datos</button>
    <p class="small muted">Si una fecha está en los dos sitios, gana la de la copia.</p>
    <button class="danger list-btn" data-action="import-replace" style="text-align:center">Reemplazar todo por la copia</button>
    <button class="ghost list-btn" data-action="close" style="text-align:center">Cancelar</button>`);
}
document.getElementById('import-file').addEventListener('change', e => {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader(); r.onload = () => importText(String(r.result)); r.readAsText(f); e.target.value = '';
});

/* ======================= Eventos ======================= */
view.addEventListener('input', e => {
  const el = e.target;
  if (tab === 'hoy' && (el.dataset.f !== undefined || el.dataset.ex !== undefined) && el.type !== 'checkbox' && el.tagName !== 'SELECT') onHoyField(el);
});
view.addEventListener('change', e => {
  const el = e.target;
  if (tab === 'hoy' && (el.dataset.f !== undefined || el.dataset.ex !== undefined)) onHoyField(el);
  if (el.dataset.shop !== undefined){
    const c = currentShopping(); if (!c) return;
    const wk = state.shopChecks[c.week] || (state.shopChecks[c.week] = {});
    if (el.checked) wk[el.dataset.shop] = true; else delete wk[el.dataset.shop];
    for (const w of Object.keys(state.shopChecks)) if (w !== c.week && !WEEKS.some(x => x.week === w)) delete state.shopChecks[w];
    el.closest('label').classList.toggle('done', el.checked); haptic(8); saveSoon();
    const all = document.querySelectorAll('[data-shop]:not(:disabled)'), done = [...all].filter(x => x.checked).length;
    const bar = view.querySelector('.progress-line>div'); if (bar) bar.style.width = `${all.length?Math.round(done/all.length*100):0}%`;
    const cnt = view.querySelector('.shop-total .small'); if (cnt) cnt.textContent = `${done} de ${all.length} productos`;
    if (all.length && done === all.length) toast('Compra completa ✓');
  }
  if (el.dataset.cook !== undefined){
    if (el.checked) state.cookDone[el.dataset.cook] = true; else delete state.cookDone[el.dataset.cook];
    el.closest('label').classList.toggle('done', el.checked); haptic(8); saveSoon();
  }
  if (tab === 'ajustes'){
    if (el.dataset.s){ state.settings[el.dataset.s] = el.type === 'checkbox' ? el.checked : el.value.trim(); save(); toast('Ajuste guardado'); if (el.dataset.s === 'name') document.getElementById('subtitle').textContent = subtitleFor(tab); }
    if (el.dataset.week !== undefined){ freezePastPlan(); state.settings.week[el.dataset.week] = el.value; save(); toast('Semana actualizada'); }
  }
});
document.addEventListener('click', e => {
  const tabBtn = e.target.closest('#tabs button'); if (tabBtn){ haptic(6); if (tabBtn.dataset.tab === 'dieta' && tab !== 'dieta') dietSel = todayISO(); setTab(tabBtn.dataset.tab); return; }
  const el = e.target.closest('[data-action]'); if (!el) return;
  const a = el.dataset.action;
  switch (a){
    case 'save-day': { ensureDay(selDate); clearTimeout(saveTimer); if (save()) toast('Día guardado'); refreshHoyLive(); break; }
    case 'day-prev': selDate = addDays(selDate,-1); render(); if (selDate >= todayISO()) window.scrollTo(0,0); break;
    case 'day-next': if (selDate < addDays(todayISO(), 60)){ selDate = addDays(selDate,1); render(); window.scrollTo(0,0); } break;
    case 'day-today': selDate = todayISO(); render(); break;
    case 'goto-day': selDate = el.dataset.d; closeModal(); setTab('hoy'); break;
    case 'quality': { const day = ensureDay(selDate); const q = +el.dataset.q; day.sleep.quality = day.sleep.quality === q ? null : q;
      el.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.q === day.sleep.quality)); saveSoon(); break; }
    case 'sleep-target': { const day = ensureDay(selDate); day.sleep.bed = state.settings.bedTarget; day.sleep.wake = state.settings.wakeTarget;
      day.sleep.hours = sleepHours(day.sleep.bed, day.sleep.wake); userActed = true; saveSoon(); renderKeepScroll(); break; }
    case 'water': setWater(+el.dataset.n); break;
    case 'ex-plan': { const day = ensureDay(selDate); const name = day.training.type || plannedFor(selDate); const ses = SESSIONS[name];
      if (!ses || !ses.ex.length){ toast('Esta sesión no tiene ejercicios en el plan'); break; }
      if (!day.training.type) day.training.type = name;
      if (day.training.duration == null) day.training.duration = ses.duration;
      day.training.exercises = ses.ex.map(x => ({name:x[0], sets:String(x[1]), reps:'', load:''}));
      saveSoon(); renderKeepScroll(); toast(`Cargados ${ses.ex.length} ejercicios`); break; }
    case 'ex-add': { const day = ensureDay(selDate); day.training.exercises.push({name:'', sets:'', reps:'', load:''}); saveSoon(); renderKeepScroll(); break; }
    case 'ex-del': { const day = ensureDay(selDate); day.training.exercises.splice(+el.dataset.i,1); saveSoon(); renderKeepScroll(); break; }
    case 'week-prev': weekMon = addDays(weekMon,-7); render(); break;
    case 'week-next': weekMon = addDays(weekMon,7); render(); break;
    case 'week-today': weekMon = mondayOf(todayISO()); render(); break;
    case 'move': moveDialog(el.dataset.d); break;
    case 'move-to': { const f = el.dataset.from, t = el.dataset.to, pf = plannedFor(f), pt = plannedFor(t);
      setOverride(f, pt); setOverride(t, pf); save(); closeModal(); render(); toast('Sesión movida'); break; }
    case 'move-reset': { setOverride(el.dataset.d, state.settings.week[weekday(el.dataset.d)]); save(); closeModal(); render(); break; }
    case 'month-prev': monthSel = monthSel.m===0 ? {y:monthSel.y-1,m:11} : {y:monthSel.y, m:monthSel.m-1}; render(); break;
    case 'month-next': monthSel = monthSel.m===11 ? {y:monthSel.y+1,m:0} : {y:monthSel.y, m:monthSel.m+1}; render(); break;
    case 'csv': csvMonth(monthSel.y, monthSel.m); break;
    case 'csv-pick': { const v = document.getElementById('csv-month').value; if (!v){ toast('Elige un mes'); break; } const [y,m] = v.split('-').map(Number); csvMonth(y, m-1); break; }
    case 'meas-save': { const d = document.getElementById('m-date').value || todayISO();
      const g = id => num(document.getElementById(id).value);
      const m = {waist:g('m-waist'), chest:g('m-chest'), arm:g('m-arm'), thigh:g('m-thigh')};
      if (Object.values(m).every(v => v == null)){ toast('Escribe al menos una medida'); break; }
      state.measurements[d] = m; save(); render(); toast('Medidas guardadas'); break; }
    case 'meas-del': delete state.measurements[el.dataset.d]; save(); render(); break;
    case 'week-reset': freezePastPlan(); state.settings.week = {...DEFAULT_WEEK}; save(); render(); toast('Semana del plan restablecida'); break;
    case 'export-json': exportJSON(); if (tab === 'ajustes') render(); break;
    case 'import-json': document.getElementById('import-file').click(); break;
    case 'import-merge': if (pendingImport){ Object.assign(state.days, pendingImport.days); Object.assign(state.measurements, pendingImport.measurements || {}); Object.assign(state.overrides, pendingImport.overrides || {});
      for (const d of Object.keys(pendingImport.days)){ const w = pendingImport.widgets.seen[d]; if (w) state.widgets.seen[d] = w; else delete state.widgets.seen[d]; }
      save(); closeModal(); render(); toast('Copia combinada'); } break;
    case 'import-replace': if (pendingImport){ pendingImport.settings.seenV2 = true; state = pendingImport; applyTheme(); save(); rebuildWeeks(); closeModal(); render(); toast('Datos reemplazados'); } break;
    case 'wipe': openModal(`<h2>Borrar todos los datos</h2><p>Se borrarán todos los días, medidas y ajustes de este dispositivo, y se desconectarán los widgets. No se puede deshacer.</p>
      <label class="field"><span>Escribe BORRAR para confirmar</span><input id="wipe-confirm" autocomplete="off"></label>
      <button class="danger list-btn" data-action="wipe-do" style="text-align:center">Borrar definitivamente</button>
      <button class="ghost list-btn" data-action="close" style="text-align:center">Cancelar</button>`); break;
    case 'wipe-do': if ((document.getElementById('wipe-confirm').value||'').trim().toUpperCase() === 'BORRAR'){ desconectar(); state = defaultState(); save(); rebuildWeeks(); applyTheme(); closeModal(); selDate = todayISO(); render(); toast('Datos borrados'); } else toast('Escribe BORRAR para confirmar'); break;
    case 'copy-text': { const t = document.getElementById('copy-text'); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(()=>toast('Copiado'), ()=>{ document.execCommand && document.execCommand('copy'); toast('Copiado'); }); break; }
    case 'close': closeModal(); break;
    case 'shop-copy': copyText(shoppingMessage()); break;
    case 'shop-paste': pasteShoppingDialog(); break;
    case 'shop-save': { const t = (document.getElementById('shop-text').value||'').trim();
      if (t.length < 10){ toast('Pega la lista completa'); break; }
      const today = todayISO(); const wd = weekday(today);
      const week = (wd >= 4 || wd === 0) ? addDays(mondayOf(today), 7) : mondayOf(today);
      state.shopping = {week, text:t, title:`Compra de la setmana del ${shortDate(week)}`}; save(); closeModal(); render(); toast('Lista guardada'); break; }
    case 'goto-settings': setTab('ajustes'); break;
    case 'goto-shop': dietView = 'compra'; dietSel = todayISO(); setTab('dieta'); break;
    case 'diet-day': dietSel = el.dataset.d; render(); window.scrollTo(0,0); break;
    case 'diet-view': dietView = el.dataset.v; render(); window.scrollTo(0,0); break;
    case 'frz': { const k = el.dataset.k; state.freezer[k] = Math.max(0, (state.freezer[k]||0) + (+el.dataset.d)); haptic(8); save(); renderKeepScroll(); break; }
    case 'frz-tray': { const k = el.dataset.k, m = freezerMeta()[k]; state.freezer[k] = (state.freezer[k]||0) + (m ? m.per_tray : 3); haptic([10,30,10]); save(); renderKeepScroll(); toast(`+${m ? m.per_tray : 3} raciones al congelador`); break; }
    case 'cook-open': { const W = WEEKS.find(w => w.week === el.dataset.week) || dietFor(dietSel || todayISO()); const n = +el.dataset.n;
      openCook(n === 0 ? 'Meal prep del domingo' : `Noche del ${DAY_NAMES[n].toLowerCase()}`, (W.evening||{})[n] || [], `${W.week}:${n}`); break; }
    case 'cook-night': { const c = cookForNight(el.dataset.d); openCook(c.title, c.steps, c.prefix); break; }
    case 'week-import': weekImportDialog(); break;
    case 'week-import-save': { const r = importWeeks(document.getElementById('week-text').value || ''); toast(r.msg); if (r.ok){ closeModal(); render(); } break; }
    case 'theme': state.settings.theme = el.dataset.t; applyTheme(); save(); render(); break;
    case 'check-update': if (window.__checkForUpdate){ window.__checkForUpdate(); toast('Buscando actualización…'); } else toast('Las actualizaciones solo funcionan en la app instalada'); break;
    case 'show-news': showNews(); break;
    case 'widgets-on': { const code = (document.getElementById('widgets-code').value || '').trim(); if (!code){ toast('Escribe el código'); break; }
      el.disabled = true; el.textContent = 'Conectando…';
      conectar(code).then(async r => { toast(r.msg); if (r.ok) await syncWidgets(); if (tab === 'ajustes') render(); }); break; }
    case 'widgets-sync': syncWidgets(true); break;
    case 'widgets-off': desconectar(); render(); toast('Widgets desconectados'); break;
    case 'news-backup': exportJSON(); closeModal(); break;
  }
});

/* ======================= Actualizaciones (service worker) ======================= */
function showUpdateToast(text, label, onClick){
  const box = document.getElementById('update');
  document.getElementById('update-text').textContent = text;
  const btn = document.getElementById('update-btn'); btn.textContent = label;
  btn.onclick = () => { btn.disabled = true; btn.textContent = 'Actualizando…'; onClick(); };
  box.classList.remove('hidden');
}
function initUpdates(){
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  // Recargar solo cuando una versión nueva sustituye a otra (no en la primera instalación, que también dispara controllerchange).
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloading){ reloading = true; location.reload(); } });
  navigator.serviceWorker.register('./sw.js').then(reg => {
    const offer = worker => showUpdateToast('Nueva versión disponible', 'Actualizar', () => worker.postMessage('SKIP_WAITING'));
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); });
    });
    const check = () => reg.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    setInterval(check, 60 * 60 * 1000);
    window.__checkForUpdate = check;
  }).catch(() => {});
}

/* ======================= Arranque ======================= */
function splashInfo(){
  const now = new Date(), m = now.getHours()*60 + now.getMinutes(), today = todayISO();
  const ses = d => { const p = plannedFor(d); return `${p}${kindOf(p) !== 'descanso' ? ' · 5:15' : ''}`; };
  let next;
  if (m < 6*60+15) next = `Hoy · ${ses(today)}`;
  else if (now.getHours() >= 20) next = `Mañana · ${ses(addDays(today,1))}`;
  else { const n = nextMeal(); next = n.plate ? `${n.label} · ${hm(n.t)} · ${n.plate.name}` : `Hoy · ${ses(today)}`; }
  const start = trackingStart(), n = start ? daysBetween(start, today) + 1 : 1;
  return {greet: greeting(), next, foot: `DÍA ${n} · RACHA ${streaks().current}`};
}
async function boot(){
  applyTheme();
  updateStorageFlag();
  document.getElementById('frame-flag').classList.toggle('hidden', !inFrame);
  await loadWeeks();
  const params = new URLSearchParams(location.search);
  const v = params.get('vista'); if (['menu','compra','prep','congelador'].includes(v)) dietView = v;
  const t = params.get('tab');
  setTab(TAB_TITLES[t] ? t : 'hoy', {animate:false});
  if (!reduceMotion()){ view.classList.add('enter'); setTimeout(() => view.classList.remove('enter'), 800); }
  const S = window.Splash;
  if (S){
    try{ S.fill(splashInfo()); }catch(e){}
    S.onDone(() => { document.getElementById('title').focus({preventScroll:true}); moveTabPill(); if (!state.settings.seenV2) showNews(); });
    S.ready();
  } else if (!state.settings.seenV2) showNews();
  initUpdates();
  initWidgets();
}
setInterval(() => { if (tab === 'hoy') refreshHoyLive(); }, 60000);
// Guarda lo pendiente al salir y recarga si otra pestaña ha cambiado los datos.
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && dirty) save(); });
window.addEventListener('pagehide', () => { if (dirty) save(); });
window.addEventListener('storage', e => { if (e.key === KEY && !dirty){ state = load(); rebuildWeeks(); applyTheme(); render(); } });
window.addEventListener('resize', moveTabPill);
document.fonts && document.fonts.ready.then(moveTabPill);
boot();

// Para pruebas automáticas
window.__tf = { get state(){ return state; }, get weeks(){ return WEEKS; }, dayTotals, shoppingMessage, currentShopping, migrate, version: APP_VERSION };
