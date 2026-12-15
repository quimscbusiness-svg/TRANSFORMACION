# Transformación · reglas del proyecto

PWA personal de Quim (20 años, 1,79 m, ~67 kg, calistenia + carrera): dieta, entreno, sueño y hábitos. Sin backend: todo vive en el navegador del móvil.
Se publica en GitHub Pages desde este repositorio y se instala en la pantalla de inicio.

## Estructura
- `index.html` · cascarón, pantalla de carga (CSS crítico inline) y etiquetas de arranque de iOS entre `<!--SPLASH-IOS-INICI-->` y `<!--SPLASH-IOS-FI-->`.
- `css/app.css` · sistema de diseño (tokens en `:root`, tema claro y oscuro).
- `js/app.js` · toda la lógica (módulo ES, sin dependencias ni build).
- `data/semana.json` · menú, platos, meal prep, congelador y compra por semanas. **Es lo único que cambia cada jueves.**
- `sw.js` · service worker. `tools/` · scripts (iconos, arranque iOS, verificación de la dieta). `tests/` · Playwright (`npm test`).
- `window.__tf` expone el estado y algunas funciones solo para los tests.

## Reglas que no se rompen
1. Los datos del usuario están en `localStorage['transformacion.v1']`. Nunca cambies la clave ni borres campos: solo se añaden, con migración en `migrate()` y test.
2. App en castellano. Lista de la compra y mensaje a su madre en catalán; el mensaje empieza exactamente por «Hola mama! Aquesta és la compra per a la setmana:».
3. Nada de requesón (mató) ni brócoli (bròquil). Hígado como máximo 1 vez por semana.
4. Macros siempre calculados con `nutrients_per_100g` y comprobados con `node tools/verify-diet.mjs` (objetivos: 2.750–2.850 kcal, proteína 120–147 g, grasa 75–90 g).
5. Rutas relativas (`./`) en todo: la app vive en `https://<usuario>.github.io/<repo>/`.
6. Sin CDN ni peticiones externas en tiempo de ejecución (fuentes en `/fonts`). Funciona sin conexión tras la primera carga.
7. Toda animación respeta `prefers-reduced-motion`.

## Actualización semanal (jueves)
1. Añade la semana nueva al principio de `weeks` en `data/semana.json` (deja también la anterior; borra las de hace más de 2 semanas).
2. `node tools/verify-diet.mjs` en verde.
3. Commit «Dieta setmana DD-MM-AAAA» y push a `main`. No hace falta subir la versión del service worker: los datos van por red primero.
4. Alternativa sin GitHub: la app acepta el objeto de la semana pegado en Dieta → Compra → «Importar semana».

## Publicar código nuevo
Sube `VERSION` en `sw.js`, añade a `PRECACHE` cualquier archivo nuevo, `npm test` en verde, commit y push. La app muestra «Nueva versión disponible» y se actualiza al tocar.
