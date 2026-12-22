/* ==========================================================================
   Conexión con los widgets de Claude (agua, comidas, entreno y estudio).
   La app solo LEE totales por día; nunca envía sus registros.
   La llave se crea en este dispositivo y vive en localStorage['transformacion.widgets'],
   fuera del estado, para que no salga en las copias de seguridad.
   ========================================================================== */
export const LECTURA = 'https://ymubvybyqmdxxxucnhwc.supabase.co/functions/v1/lectura';
const LLAVE_KEY = 'transformacion.widgets';
const GLASS_ML = 250, MAX_ML = 6000;
const MEAL_KEYS = ['breakfast', 'lunch', 'snack', 'dinner'];

function leerConexion(){ try{ const c = JSON.parse(localStorage.getItem(LLAVE_KEY) || 'null'); return c && /^[0-9a-f]{64}$/.test(c.llave) ? c : null; }catch(e){ return null; } }
export const conectado = () => !!leerConexion();
export function desconectar(){ try{ localStorage.removeItem(LLAVE_KEY); }catch(e){} }

async function pedir(body){
  const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 8000);
  try{
    const res = await fetch(LECTURA, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body), signal:ctrl.signal});
    return {status:res.status, data: await res.json().catch(() => ({}))};
  } finally { clearTimeout(timer); }
}

export async function conectar(codigo){
  const llave = [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('');
  let r; try{ r = await pedir({accion:'conectar', codigo, llave}); }catch(e){ return {ok:false, msg:'Sin conexión. Vuelve a intentarlo.'}; }
  if (r.status === 403) return {ok:false, msg:'El código no es válido o ya se ha usado.'};
  if (!r.data.ok) return {ok:false, msg:'No se ha podido conectar. Vuelve a intentarlo.'};
  try{ localStorage.setItem(LLAVE_KEY, JSON.stringify({llave})); }catch(e){ return {ok:false, msg:'Este navegador no permite guardar la conexión.'}; }
  return {ok:true, msg:'Widgets conectados'};
}

// Devuelve los totales por día, o null si no hay nada que aplicar (sin conexión, sin red…).
export async function pedirTotales(){
  const c = leerConexion(); if (!c) return null;
  let r; try{ r = await pedir({accion:'datos', llave:c.llave}); }catch(e){ return null; }
  if (r.status === 401){ desconectar(); return {caducada:true}; }
  return r.data && r.data.ok && r.data.dias && typeof r.data.dias === 'object' ? {dias:r.data.dias} : null;
}

const entero = v => Number.isFinite(Number(v)) ? Math.round(Number(v)) : 0;
function limpiar(t){
  t = t && typeof t === 'object' ? t : {};
  const comidas = {}; for (const k of MEAL_KEYS) comidas[k] = !!(t.comidas && t.comidas[k]);
  return {agua:entero(t.agua), entreno:Math.max(0, entero(t.entreno)), sesiones:Math.max(0, entero(t.sesiones)), estudio:Math.max(0, entero(t.estudio)), comidas};
}

// Aplica solo la diferencia con lo último que se vio, así nunca se suma dos veces y lo que se apunta a mano se respeta.
export function aplicarTotales(state, dias, {ensureDay, applyFreezer}){
  const seen = state.widgets.seen; let cambios = false;
  for (const [d, bruto] of Object.entries(dias)){
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) continue;
    const t = limpiar(bruto), v = limpiar(seen[d]);
    if (JSON.stringify(t) === JSON.stringify(v)) continue;
    const day = ensureDay(d); cambios = true;
    if (t.agua !== v.agua){ day.waterMl = Math.max(0, Math.min(MAX_ML, (day.waterMl || 0) + (t.agua - v.agua) * GLASS_ML)); day.water = day.waterMl >= 2500; }
    for (const k of MEAL_KEYS) if (t.comidas[k] !== v.comidas[k] && day.meals[k] !== t.comidas[k]){ day.meals[k] = t.comidas[k]; applyFreezer(d, k, t.comidas[k]); }
    if (t.sesiones > v.sesiones) day.training.completed = true;
    else if (t.sesiones === 0 && v.sesiones > 0) day.training.completed = false;
    // La duración solo se toca si está vacía o la puso un widget: la que se escribe a mano manda.
    if (t.entreno !== v.entreno && (day.training.duration == null || day.training.duration === v.entreno)) day.training.duration = t.entreno || null;
    if (t.estudio !== v.estudio) day.study = Math.max(0, (day.study || 0) + t.estudio - v.estudio);
    seen[d] = t;
  }
  return cambios;
}
