import { test, expect } from '@playwright/test';
import { readFileSync, existsSync, cpSync, writeFileSync, mkdtempSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, extname } from 'node:path';
import { tmpdir } from 'node:os';

const ROOT = new URL('..', import.meta.url).pathname;
const fixture = JSON.parse(readFileSync(new URL('./fixtures/backup-v1.json', import.meta.url), 'utf8'));
const HEADER = 'Hola mama! Aquesta és la compra per a la setmana:';

// Abre la app con datos sembrados (por defecto, la copia v1 ya con las novedades vistas) y espera a que se vaya la pantalla de carga.
async function open(page, { at = '2026-12-21T13:05:00', seed = { ...fixture, settings: { ...fixture.settings, seenV2: true } }, path = '/index.html' } = {}) {
  await page.clock.setFixedTime(new Date(at));
  if (seed) await page.addInitScript(s => { if (!localStorage.getItem('transformacion.v1')) localStorage.setItem('transformacion.v1', s); }, JSON.stringify(seed));
  await page.goto(path);
  await page.waitForSelector('#splash', { state: 'detached', timeout: 5000 });
}
const st = page => page.evaluate(() => JSON.parse(JSON.stringify(window.__tf.state)));

test('la pantalla de carga aparece, se va entre 1,2 y 3 s y no vuelve en la misma sesión', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-21T07:00:00'));
  const t0 = Date.now();
  await page.goto('/index.html');
  await expect(page.locator('#splash')).toBeVisible();
  await page.waitForSelector('#splash', { state: 'detached', timeout: 4000 });
  const ms = Date.now() - t0;
  expect(ms).toBeGreaterThan(1200);
  expect(ms).toBeLessThan(3200);
  await page.reload();
  await expect(page.locator('#splash')).toHaveClass(/quick/);
});

test('con movimiento reducido la pantalla de carga no anima', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
  const anim = await page.evaluate(() => { const r = document.querySelector('.sp-ring'); return r ? getComputedStyle(r).animationName : 'none'; });
  expect(anim).toBe('none');
  const t0 = Date.now();
  await page.waitForSelector('#splash', { state: 'detached', timeout: 2000 });
  expect(Date.now() - t0).toBeLessThan(1500);
});

test('sin errores de consola ni peticiones externas en las 6 pantallas', async ({ page }) => {
  const errors = [], external = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', r => { if (!r.url().startsWith('http://localhost:4173')) external.push(r.url()); });
  await open(page);
  for (const t of ['dieta', 'semana', 'mes', 'progreso', 'hoy']) { await page.click(`#tabs [data-tab=${t}]`); await page.waitForTimeout(150); }
  for (const v of ['compra', 'prep', 'congelador', 'menu']) { await page.click('#tabs [data-tab=dieta]'); await page.click(`[data-action=diet-view][data-v=${v}]`); }
  await page.click('button.gear');
  await expect(page.locator('#title')).toHaveText('Ajustes');
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
});

test('la copia de la v1 se migra sin perder nada y muestra las novedades', async ({ page }) => {
  await open(page, { seed: fixture });
  await expect(page.locator('#sheet')).toContainText('Novedades');
  const s = await st(page);
  expect(Object.keys(s.days).sort()).toEqual(Object.keys(fixture.days).sort());
  for (const [d, v] of Object.entries(fixture.days)) {
    expect(s.days[d].meals).toEqual(v.meals);
    expect(s.days[d].weight).toBe(v.weight);
    expect(s.days[d].sick).toBe(v.sick);
    expect(s.days[d].training.exercises.length).toBe(v.training.exercises.length);
    expect(s.days[d].waterMl).toBe(v.water ? 2500 : 0);
    expect(s.days[d].water).toBe(v.water);
  }
  expect(s.measurements).toEqual(fixture.measurements);
  expect(s.overrides).toEqual(fixture.overrides);
  expect(s.version).toBe(2);
  expect(s.freezer).toEqual({ costilla: 0, higado: 0 });
  expect(s.settings.name).toBe('Quim');
  await page.click('[data-action=close]');
  expect((await st(page)).settings.seenV2).toBe(true);
});

test('los totales de la dieta coinciden con el script de verificación', async ({ page }) => {
  await open(page, { at: '2026-12-21T09:00:00' });
  const t = await page.evaluate(() => window.__tf.dayTotals('2026-12-21'));
  expect(t.kcal).toBe(2765);
  expect(t.p).toBe(138);
  await page.click('#tabs [data-tab=dieta]');
  await expect(page.locator('.kcal').first()).toContainText('2.765');
  const menu = await page.locator('.wk').innerText();
  for (const plato of ['Lentejas con ternera', 'Hígado encebollado', 'Costillas de cerdo', 'Garbanzos']) expect(menu).toContain(plato);
  expect(menu.toLowerCase()).not.toMatch(/brócoli|requesón/);
});

test('el mensaje de la compra es correcto y respeta el congelador', async ({ page }) => {
  await open(page, { at: '2026-12-17T19:00:00' });
  let msg = await page.evaluate(() => window.__tf.shoppingMessage());
  expect(msg.startsWith(HEADER)).toBe(true);
  expect(msg).toContain('Per a la peixateria:');
  expect(msg).toContain('Costelles de porc');
  await page.click('#tabs [data-tab=dieta]');
  await page.click('[data-action=diet-view][data-v=congelador]');
  await page.click('[data-action=frz-tray][data-k=costilla]');
  await page.click('[data-action=frz-tray][data-k=higado]');
  msg = await page.evaluate(() => window.__tf.shoppingMessage());
  expect(msg).not.toContain('Costelles de porc');
  expect(msg).not.toContain('fetge');
  expect(msg).toContain('≈ 50 €');
  await page.click('[data-action=diet-view][data-v=compra]');
  await expect(page.locator('.banner.ok')).toContainText('congelador');
});

test('importar semana: acepta una válida y rechaza una inválida', async ({ page }) => {
  await open(page);
  const doc = JSON.parse(readFileSync(new URL('../data/semana.json', import.meta.url), 'utf8'));
  const next = { ...doc.weeks[0], week: '2026-12-28', label: 'Prueba' };
  await page.click('#tabs [data-tab=dieta]');
  await page.click('[data-action=diet-view][data-v=compra]');
  await page.click('[data-action=week-import]');
  await page.fill('#week-text', '{"week":"2026-12-28","plates":{}}');
  await page.click('[data-action=week-import-save]');
  await expect(page.locator('#toast')).toContainText('No encuentro');
  await page.fill('#week-text', JSON.stringify(next));
  await page.click('[data-action=week-import-save]');
  await expect(page.locator('#toast')).toContainText('28/12');
  const weeks = await page.evaluate(() => window.__tf.weeks.map(w => w.week));
  expect(weeks).toContain('2026-12-28');
});

test('funciona sin conexión después de la primera carga', async ({ page, context }) => {
  await open(page);
  await page.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 10_000 }).catch(() => {});
  await page.reload(); await page.waitForSelector('#splash', { state: 'detached' });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 10_000 });
  await context.setOffline(true);
  await page.reload();
  await page.waitForSelector('#splash', { state: 'detached', timeout: 5000 });
  await expect(page.locator('#title')).toHaveText('Hoy');
  await page.click('#tabs [data-tab=dieta]');
  await expect(page.locator('.tl-name').first()).toBeVisible();
  await context.setOffline(false);
});

test('marcar la comida del sábado gasta una ración de costillas y desmarcarla la devuelve', async ({ page }) => {
  await open(page, { at: '2026-12-26T15:00:00' });
  await page.click('#tabs [data-tab=dieta]');
  await page.click('[data-action=diet-view][data-v=congelador]');
  await page.click('[data-action=frz-tray][data-k=costilla]');
  await page.click('#tabs [data-tab=hoy]');
  await page.click('input[data-f="meals.lunch"]');
  expect((await st(page)).freezer.costilla).toBe(2);
  await page.click('input[data-f="meals.lunch"]');
  expect((await st(page)).freezer.costilla).toBe(3);
});

test('agua por vasos: el décimo vaso son 2,5 L y marca la casilla de agua', async ({ page }) => {
  await open(page);
  await page.click('.glass[data-n="10"]');
  const day = (await st(page)).days['2026-12-21'];
  expect(day.waterMl).toBe(2500);
  expect(day.water).toBe(true);
  await page.click('.glass[data-n="10"]');
  expect((await st(page)).days['2026-12-21'].waterMl).toBe(2250);
});

// Servidor de lectura simulado: guarda lo que pide la app y responde con los totales que se le digan.
async function fakeWidgets(page) {
  const srv = { calls: [], dias: {}, status: 200 };
  await page.route('https://*.supabase.co/**', async route => {
    const b = JSON.parse(route.request().postData() || '{}'); srv.calls.push(b);
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' };
    if (b.accion === 'conectar') return route.fulfill(b.codigo === 'BUENO' ? { status: 200, headers, json: { ok: true } } : { status: 403, headers, json: { ok: false } });
    return route.fulfill({ status: srv.status, headers, json: srv.status === 200 ? { ok: true, dias: srv.dias } : { ok: false } });
  });
  return srv;
}
const D = '2026-12-21';
const total = (o = {}) => ({ agua: 0, entreno: 0, sesiones: 0, estudio: 0, comidas: {}, ...o });
async function connect(page) {
  await page.click('button.gear');
  await page.fill('#widgets-code', 'BUENO');
  await page.click('[data-action=widgets-on]');
  await expect(page.locator('#card-widgets')).toContainText('Conectados');
}
const sync = page => page.click('[data-action=widgets-sync]');

test('widgets: un código malo no conecta y uno bueno trae los datos una sola vez', async ({ page }) => {
  const srv = await fakeWidgets(page);
  await open(page, { seed: { version: 2, days: {}, settings: { seenV2: true } } });
  await page.click('button.gear');
  await page.fill('#widgets-code', 'MALO'); await page.click('[data-action=widgets-on]');
  await expect(page.locator('#toast')).toContainText('no es válido');
  await expect(page.locator('#widgets-code')).toBeVisible();
  srv.dias = { [D]: total({ agua: 3, entreno: 52, sesiones: 1, estudio: 50, comidas: { breakfast: true, lunch: false } }) };
  await connect(page);
  await expect.poll(async () => (await st(page)).days[D]?.waterMl).toBe(750);
  await sync(page); await sync(page);
  await expect(page.locator('#toast')).toContainText('al día');
  let day = (await st(page)).days[D];
  expect(day.waterMl).toBe(750);
  expect(day.meals).toEqual({ breakfast: true, lunch: false, snack: false, dinner: false });
  expect(day.training).toMatchObject({ completed: true, duration: 52 });
  expect(day.study).toBe(50);
  // Deshacer en el widget también deshace en la app
  srv.dias = { [D]: total({ agua: 2 }) };
  await sync(page);
  await expect.poll(async () => (await st(page)).days[D].waterMl).toBe(500);
  day = (await st(page)).days[D];
  expect(day.meals.breakfast).toBe(false);
  expect(day.training).toMatchObject({ completed: false, duration: null });
  expect(day.study).toBe(0);
  // Se conserva al recargar y no se repite
  await page.reload(); await page.waitForSelector('#splash', { state: 'detached' });
  await expect.poll(() => srv.calls.filter(c => c.accion === 'datos').length).toBeGreaterThan(4);
  expect((await st(page)).days[D].waterMl).toBe(500);
});

test('widgets: lo apuntado a mano se respeta y nada propio sale del móvil', async ({ page }) => {
  const srv = await fakeWidgets(page);
  await open(page, { seed: { version: 2, days: {}, settings: { seenV2: true } } });
  await page.click('.glass[data-n="4"]');
  await page.fill('input[data-f="training.duration"]', '60');
  await page.fill('input[data-f="notes"], textarea[data-f="notes"]', 'privado');
  srv.dias = { [D]: total({ agua: 2, entreno: 45, sesiones: 1 }) };
  await connect(page);
  await expect.poll(async () => (await st(page)).days[D].waterMl).toBe(1500);
  expect((await st(page)).days[D].training).toMatchObject({ completed: true, duration: 60 });
  for (const c of srv.calls) expect(Object.keys(c).filter(k => !['accion', 'codigo', 'llave'].includes(k))).toEqual([]);
  // La llave no entra en el estado (ni, por tanto, en la copia JSON)
  const llave = srv.calls.find(c => c.accion === 'datos').llave;
  expect(llave).toMatch(/^[0-9a-f]{64}$/);
  expect(JSON.stringify(await st(page))).not.toContain(llave);
});

test('widgets: la comida del congelador gasta una ración y una llave retirada desconecta', async ({ page }) => {
  const srv = await fakeWidgets(page);
  await open(page, { at: '2026-12-26T15:00:00', seed: { version: 2, days: {}, freezer: { costilla: 3 }, settings: { seenV2: true } } });
  srv.dias = { '2026-12-26': total({ comidas: { lunch: true } }) };
  await connect(page);
  await expect.poll(async () => (await st(page)).freezer.costilla).toBe(2);
  srv.status = 401;
  await sync(page);
  await expect(page.locator('#widgets-code')).toBeVisible();
  expect((await st(page)).days['2026-12-26'].meals.lunch).toBe(true);
});

test('widgets: no redibuja mientras se escribe y restaurar una copia vieja no pierde datos', async ({ page }) => {
  const srv = await fakeWidgets(page);
  await open(page, { seed: { version: 2, days: {}, settings: { seenV2: true } } });
  await connect(page);
  await page.click('#tabs [data-tab=hoy]');
  await page.locator('textarea[data-f="notes"]').pressSequentially('hola');
  srv.dias = { [D]: total({ agua: 4 }) };
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect.poll(async () => (await st(page)).days[D].waterMl).toBe(1000);
  await expect(page.locator('textarea[data-f="notes"]')).toBeFocused();
  await expect(page.locator('textarea[data-f="notes"]')).toHaveValue('hola');
  await page.locator('textarea[data-f="notes"]').blur();
  await expect(page.locator('.glass.on')).toHaveCount(4);
  // Copia de antes de los widgets, con 1 vaso a mano: se recupera ese vaso y se vuelven a sumar los 4 del widget
  await page.setInputFiles('#import-file', { name: 'copia.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ version: 2, days: { [D]: { waterMl: 250 } } })) });
  await page.click('[data-action=import-merge]');
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect.poll(async () => (await st(page)).days[D].waterMl).toBe(1250);
});

test('aparece el aviso de versión nueva cuando cambia el service worker', async ({ page }) => {
  const dir = mkdtempSync(join(tmpdir(), 'tf-'));
  cpSync(ROOT, dir, { recursive: true, filter: s => !/node_modules|test-results|playwright-report|\.git\b/.test(s) });
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
  const server = createServer((req, res) => {
    const p = join(dir, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    try { const body = readFileSync(p.endsWith('/') ? p + 'index.html' : p); res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(body); }
    catch { res.writeHead(404); res.end(); }
  });
  await new Promise(r => server.listen(4175, r));
  try {
    await open(page, { path: 'http://localhost:4175/index.html' });
    await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 10_000 }).catch(async () => { await page.reload(); await page.waitForFunction(() => !!navigator.serviceWorker.controller); });
    await page.reload(); await page.waitForSelector('#splash', { state: 'detached' });
    writeFileSync(join(dir, 'sw.js'), readFileSync(join(dir, 'sw.js'), 'utf8').replace(/VERSION = '[^']+'/, "VERSION = '9.9.9'"));
    await page.evaluate(() => window.__checkForUpdate && window.__checkForUpdate());
    await expect(page.locator('#update')).toBeVisible({ timeout: 10_000 });
  } finally { server.close(); }
});

test('todo lo que precarga el service worker y cita el manifest existe', async () => {
  const sw = readFileSync(join(ROOT, 'sw.js'), 'utf8');
  const files = [...sw.split('PRECACHE = [')[1].split('];')[0].matchAll(/'\.\/([^']*)'/g)].map(m => m[1]).filter(Boolean);
  for (const f of files) expect(existsSync(join(ROOT, f)), f).toBe(true);
  const manifest = JSON.parse(readFileSync(join(ROOT, 'manifest.webmanifest'), 'utf8'));
  for (const i of manifest.icons) expect(existsSync(join(ROOT, i.src)), i.src).toBe(true);
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  for (const m of html.matchAll(/href="(splash\/[^"]+)"/g)) expect(existsSync(join(ROOT, m[1])), m[1]).toBe(true);
});
