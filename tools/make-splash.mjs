// Genera las imágenes de arranque de iOS (apple-touch-startup-image) con el PRIMER fotograma de la pantalla de carga
// (pista vacía + T + palabra), para que la animación de la app continúe sin saltos.
// Requiere haber ejecutado antes tools/make-icons.mjs (usa mark-track.svg) y tener fonts/barlow-condensed-700.woff2.
// Uso: node tools/make-splash.mjs  → crea splash/*.png e imprime las etiquetas <link> para pegar en el <head>.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

// [ancho, alto, densidad] en puntos CSS, vertical. Cubre del iPhone SE al 17 Pro Max.
const DEVICES = [[440,956,3],[430,932,3],[420,912,3],[402,874,3],[393,852,3],[428,926,3],[390,844,3],[414,896,3],[375,812,3],[414,896,2],[375,667,2]];
const font = readFileSync('fonts/barlow-condensed-700.woff2').toString('base64');
const mark = readFileSync('mark-track.svg', 'utf8');
const html = `<style>
@font-face{font-family:BC;font-weight:700;src:url(data:font/woff2;base64,${font}) format("woff2")}
html,body{margin:0;height:100%}
body{display:grid;place-items:center;background:radial-gradient(120% 70% at 50% 38%,#18212D 0,#0C1117 55%,#07090C 100%)}
.s{display:flex;flex-direction:column;align-items:center;gap:22px;transform:translateY(-4vh)}
.s svg{width:min(52vw,214px);height:auto}
.w{font:700 30px/1 BC,sans-serif;letter-spacing:.22em;padding-left:.22em;color:#F2F4F7}
</style><div class="s">${mark}<div class="w">TRANSFORMACIÓN</div></div>`;

// Con sharp instalado (devDependency) se reducen a paleta de 256 colores: de ~1,8 MB a ~250 KB por imagen, sin diferencia visible.
let sharp = null;
try { sharp = (await import('sharp')).default; } catch { console.warn('sharp no está instalado: las imágenes saldrán sin comprimir.'); }

mkdirSync('splash', { recursive: true });
const browser = await chromium.launch();
const links = [];
for (const [w, h, r] of DEVICES) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: r });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  const file = `splash/apple-splash-${w * r}x${h * r}.png`;
  const png = await page.screenshot();
  writeFileSync(file, sharp ? await sharp(png).png({ palette: true, colors: 256, dither: 1, effort: 10 }).toBuffer() : png);
  await page.close();
  links.push(`<link rel="apple-touch-startup-image" href="${file}" media="(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: portrait)">`);
}
await browser.close();
const out = links.join('\n');
writeFileSync('splash/links.html', `<!--SPLASH-IOS-INICI-->\n${out}\n<!--SPLASH-IOS-FI-->\n`);
console.log(out);
