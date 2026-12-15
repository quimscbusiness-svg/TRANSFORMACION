// Genera el icono maestro (SVG) y todos los PNG de la app. Uso: node tools/make-icons.mjs [carpeta_salida]
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const OUT = process.argv[2] || '.';
mkdirSync(OUT, { recursive: true });
const STOPS = [[0, '#FFB23F'], [0.5, '#2DD4A8'], [1, '#4C82FF']];
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const col = t => {
  for (let i = 0; i < STOPS.length - 1; i++) {
    const [t0, c0] = STOPS[i], [t1, c1] = STOPS[i + 1];
    if (t <= t1) { const u = (t - t0) / (t1 - t0), a = hex(c0), b = hex(c1);
      return '#' + a.map((v, k) => Math.round(v + (b[k] - v) * u).toString(16).padStart(2, '0')).join('').toUpperCase(); }
  }
  return STOPS.at(-1)[1];
};
const C = 512, R = 330, SW = 78, SWEEP = 300, N = 90;
const pt = deg => { const a = (deg - 90) * Math.PI / 180; return [C + R * Math.cos(a), C + R * Math.sin(a)]; };
const arc = (stroke) => Array.from({ length: N }, (_, i) => {
  const [x0, y0] = pt(SWEEP * i / N), [x1, y1] = pt(Math.min(SWEEP * (i + 1) / N + 0.6, SWEEP));
  return `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${R} ${R} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="${stroke ?? col(i / (N - 1))}"/>`;
}).join('');
const [sx, sy] = pt(0), [ex, ey] = pt(SWEEP);
const T = `<rect x="296" y="352" width="432" height="90" rx="45"/><path d="M444 412 H580 L560 690 Q557 718 512 718 Q467 718 464 690 Z"/>`;

const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
<defs>
<radialGradient id="bg" cx="50%" cy="42%" r="75%"><stop offset="0" stop-color="#1A2330"/><stop offset=".55" stop-color="#0D1218"/><stop offset="1" stop-color="#06080B"/></radialGradient>
<linearGradient id="ink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#D5DDE6"/></linearGradient>
<radialGradient id="spark"><stop offset="0" stop-color="#BFE0FF" stop-opacity=".95"/><stop offset=".35" stop-color="#4C82FF" stop-opacity=".5"/><stop offset="1" stop-color="#4C82FF" stop-opacity="0"/></radialGradient>
<filter id="halo" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="22"/></filter>
</defs>
<rect width="1024" height="1024" fill="url(#bg)"/>
<g fill="none" stroke-width="${SW}" opacity=".28" filter="url(#halo)">${arc()}</g>
<circle cx="${C}" cy="${C}" r="${R}" fill="none" stroke="#FFFFFF" stroke-opacity=".07" stroke-width="${SW}"/>
<g fill="none" stroke-width="${SW}">${arc()}</g>
<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${SW / 2}" fill="${col(0)}"/>
<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="${SW / 2}" fill="${col(1)}"/>
<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="96" fill="url(#spark)"/>
<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="15" fill="#EEF6FF"/>
<g fill="url(#ink)">${T}</g>
</svg>`;

// Marca sin fondo (para la pantalla de carga, la cabecera y las imágenes de arranque de iOS)
const mark = icon.replace('<rect width="1024" height="1024" fill="url(#bg)"/>', '');

// Solo pista + T: primer fotograma de la pantalla de carga (el arco se dibuja después, en la app)
const markTrack = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
<defs><linearGradient id="ink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#D5DDE6"/></linearGradient></defs>
<circle cx="${C}" cy="${C}" r="${R}" fill="none" stroke="#FFFFFF" stroke-opacity=".07" stroke-width="${SW}"/>
<g fill="url(#ink)">${T}</g>
</svg>`;

// Icono temático de Android 13+: silueta blanca sobre transparente
const mono = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
<g fill="none" stroke-width="${SW}" stroke-linecap="round">${arc('#FFFFFF')}</g>
<g fill="#FFFFFF">${T}</g>
</svg>`;

writeFileSync(join(OUT, 'icon.svg'), icon);
writeFileSync(join(OUT, 'icon-monochrome.svg'), mono);
writeFileSync(join(OUT, 'mark.svg'), mark);
writeFileSync(join(OUT, 'mark-track.svg'), markTrack);

const PNGS = [
  ['icon-180.png', icon, 180], ['icon-192.png', icon, 192], ['icon-512.png', icon, 512],
  ['icon-maskable-512.png', icon, 512], ['icon-monochrome-512.png', mono, 512], ['favicon-32.png', icon, 32],
];
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, svg, size] of PNGS) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  await page.screenshot({ path: join(OUT, name), omitBackground: true });
}
await browser.close();
console.log('Iconos generados en', OUT);
