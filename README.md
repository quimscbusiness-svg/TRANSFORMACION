# Transformación

App personal (PWA) para llevar cada día la **dieta, el entreno, el sueño y los hábitos**, con la compra y el meal prep de la semana. Funciona sin conexión y se instala en la pantalla de inicio del móvil.

<p>
  <img src="docs/hoy.png" width="250" alt="Pantalla Hoy">
  <img src="docs/dieta.png" width="250" alt="Pantalla Dieta">
  <img src="docs/compra.png" width="250" alt="Lista de la compra">
</p>

## Qué hace
- **Hoy**: tres anillos (comidas, hábitos, entreno y sueño), siguiente comida con cuenta atrás, agua por vasos, tareas de esta noche y registro del día.
- **Dieta**: menú del día con macros frente al objetivo, lista de la compra con casillas y envío por WhatsApp, meal prep con **modo cocina** (temporizadores y pantalla encendida) y **congelador**.
- **Semana, Mes y Progreso**: estados de cada día, resúmenes, rachas, peso con media de 7 días, sueño y medidas.
- **Widgets de Claude**: recibe el agua, las comidas, el entreno y el estudio que marcas en los widgets del iPhone (se conecta en Ajustes con un código).
- **Ajustes**: nombre, tema, copias de seguridad (JSON y CSV) e importación de semanas.

## Instalar
- **iPhone**: abre la dirección de GitHub Pages en Safari → Compartir → «Añadir a pantalla de inicio».
- **Android**: en Chrome, menú ⋮ → «Instalar aplicación».

## Cambiar la semana de dieta
Edita `data/semana.json` (añade la semana nueva y deja la anterior), comprueba con `npm run diet` y sube el cambio. La app la carga sola al abrirse. También se puede pegar el código de la semana en Dieta → Compra → «Importar semana».

## Desarrollo
```bash
npm install
npx playwright install chromium
npm run serve     # http://localhost:4173
npm test          # verifica la dieta y ejecuta las pruebas de Playwright
npm run icons     # regenera iconos e imágenes de arranque de iOS
```
Las reglas del proyecto están en `CLAUDE.md`. Tipografía: Barlow Condensed (SIL Open Font License, ver `fonts/OFL.txt`).
