# App TRANSFORMACIÓN — cómo abrirla y usarla en el móvil

> Parte del proyecto TRANSFORMACIÓN. Volver al [contexto general](../00_CONTEXTO.md).

Una sola página (`index.html`) con HTML, CSS y JavaScript, sin dependencias externas. Guarda los datos **en el propio móvil** (`localStorage`). No hay servidor, cuenta ni datos de ejemplo: todo lo que ves sale de lo que registras.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `index.html` | La app completa |
| `manifest.webmanifest` | Permite instalarla como app |
| `sw.js` | Hace que funcione sin conexión |
| `icon-180.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` | Logo de la app para la pantalla de inicio |

Si abres solo `index.html`, la app funciona igual. Los demás archivos solo hacen falta para instalarla y usarla sin conexión.

---

## Instalarla como app definitiva en el iPhone

La app necesita una dirección `https://` propia para instalarse y funcionar sin conexión. La forma más sencilla y gratuita es GitHub Pages, y se puede hacer entera desde el iPhone.

### 1. Saca los archivos
1. Descarga `TRANSFORMACION.zip` y ábrelo en la app **Archivos**: se descomprime solo al tocarlo.
2. Dentro verás la carpeta `app` con `index.html`, `manifest.webmanifest`, `sw.js` y 4 iconos (`icon-180.png`, `icon-192.png`, `icon-512.png` e `icon-maskable-512.png`).

### 2. Súbela a GitHub Pages
1. Entra en github.com en Safari e inicia sesión (o crea una cuenta gratis).
2. Pulsa **+** → **New repository**. Nombre: `transformacion`. Déjalo **Public** y pulsa **Create repository**.
3. Pulsa **uploading an existing file**, elige los 7 archivos de la carpeta `app` y pulsa **Commit changes**.
4. Ve a **Settings** → **Pages**. En **Build and deployment**, elige **Deploy from a branch**, la rama `main` y la carpeta `/ (root)`, y pulsa **Save**.
5. En uno o dos minutos tendrás la app en `https://TU-USUARIO.github.io/transformacion/`.

En el repositorio solo está el código de la app. Tus datos no se suben nunca: se quedan en el iPhone.

### 3. Instálala
1. Abre tu dirección en **Safari**.
2. Pulsa **Compartir** (en iOS 26, primero el botón **···** junto a la barra de direcciones) → **Añadir a pantalla de inicio**.
3. Deja activado **Abrir como app web** y pulsa **Añadir**.
4. Ábrela siempre desde el icono **Transformación**: va a pantalla completa, sin barras de Safari y sin conexión.

### 4. Pasa tus datos
Si ya has apuntado días en el enlace de Claude: allí, **Ajustes → Exportar copia (JSON)**. En la app instalada, **Ajustes → Importar copia (JSON)** → **Combinar**.

### Alternativa desde un ordenador: Netlify Drop
Entra en `app.netlify.com/drop`, arrastra la carpeta `app` y crea una cuenta gratuita para que la dirección no caduque. Después, paso 3.

### Probarla en el ordenador
```bash
cd app
python3 -m http.server 8000
# y abre http://localhost:8000
```

## Recordatorios

En la app **Recordatorios** del iPhone hay tres avisos diarios: 8:00 (sueño y mañana), 17:00 (comida y merienda) y 20:00 (terminar el día). Necesitan que Recordatorios tenga permiso para enviar notificaciones.

## Guardado automático

Cada casilla y cada campo se guardan en cuanto los tocas. La barra inferior lo confirma con la hora. El botón **Guardar** está por si quieres forzarlo.

## Uso diario

### Hoy
- **Sesión planificada:** lo que toca hoy según el plan, con sus ejercicios.
- **Comidas:** marca desayuno, comida, merienda y cena. Debajo de cada una ves el menú del plan para ese día.
- **Hábitos:** agua, movilidad, luz natural, sin cafeína después de las 14:00, preparación del día siguiente y, si la activas, creatina y vitaminas. «Sueño ≥ 7 h» se marca solo.
- **Sueño:** hora de acostarte y de levantarte (o el botón con tu horario objetivo). Las horas se calculan solas, aunque te acuestes antes de medianoche. Calidad del 1 al 5.
- **Entrenamiento:** tipo, duración, **Completada**. Con **Cargar ejercicios del plan** aparecen los ejercicios; apunta las repeticiones de cada serie (por ejemplo `12, 11, 10, 10`) y los kilos de mochila.
- **Peso** (opcional), **notas** y **Día de baja** si estás enfermo.
- **Guardar día:** la app guarda sola cada cambio; el botón lo confirma.
- Con ◀ ▶ puedes rellenar días anteriores.

### Dieta
- Los próximos 8 días en botones: toca uno para ver su menú.
- Total del día en kcal y el reparto de proteína, grasa e hidratos.
- **La noche antes:** qué tienes que preparar la víspera (tápers, tortillas, horno, merienda).
- Cada comida con su hora, ingredientes y gramos, kcal, proteína y cuándo se prepara. El pescado lleva la etiqueta «Pescadería».
- La semana de un vistazo (comida y cena de cada día) y la lista de la compra con el botón de WhatsApp.

### Días futuros
Desde **Hoy** (flecha ▶), **Semana** o **Mes** puedes abrir cualquier día que venga: verás el entreno con sus ejercicios, las comidas con cantidades y lo que debes preparar la noche anterior. Se podrá marcar cuando llegue el día.

### Semana
- Lunes a domingo con lo planificado y el color de cada día.
- **⇄** intercambia la sesión de un día con otro de la misma semana.
- Resumen de comidas, entrenos, sueño y peso.

### Mes
- Calendario con días completados, parciales, fallados y de baja.
- Resumen automático: porcentaje de desayunos, comidas, meriendas y cenas; alimentación global; entrenos completados frente a planificados; sueño medio; noches con menos de 7 h; peso inicial, final, medio, mínimo y máximo; días con todos los hábitos; racha más larga; comparación con el mes anterior.
- **Exportar resumen del mes (CSV):** se abre bien en Excel o Numbers (separador `;`).

### Progreso
- Rachas actual y récord.
- Gráficas de peso, horas de sueño y cumplimiento semanal (solo con tus datos).
- **Ajuste de calorías:** aplica las reglas del plan con las medias semanales de peso (+150 kcal si no se mueve en 2 semanas, −150 kcal si sube más de 0,5 kg en una semana).
- Medidas corporales: cintura, pecho, brazo y muslo.
- Últimos registros.

### Ajustes (botón de arriba a la derecha)
- Hora objetivo de dormir y de despertar.
- Sesión de cada día de la semana (los días pasados conservan lo que tenían).
- Recordatorios visuales y casilla de suplementos.
- Exportar e importar la copia JSON, exportar el CSV de cualquier mes y borrar los datos (hay que escribir BORRAR).

---

## Cómo calcula la app

| Concepto | Regla |
|---|---|
| Casillas del día | 4 comidas + agua + hábitos + sueño ≥ 7 h + entreno (si el día no es de descanso) |
| Día completado | 80 % de las casillas o más |
| Día parcial | Entre el 40 % y el 80 % |
| Día fallado | Menos del 40 %, o un día pasado sin registrar (a partir del primer día registrado) |
| Día de baja | No cuenta en los porcentajes ni rompe la racha |
| Hoy | Entra en los resúmenes cuando llega al 80 % o al día siguiente |
| Entrenos planificados | Sesiones de fuerza y cardio. La movilidad y el descanso no cuentan |

## Copias de seguridad

- **Haz una copia JSON cada semana** (Ajustes → Exportar copia) y guárdala en Archivos, iCloud o Google Drive.
- Si cambias de móvil o de navegador, importa la última copia y elige **Combinar** o **Reemplazar**.
- La app también acepta un JSON solo con días, con el formato del modelo de datos:

```json
{
  "2026-12-10": {
    "sleep": { "bed": "22:00", "wake": "05:00", "hours": 7, "quality": 4 },
    "meals": { "breakfast": true, "lunch": true, "snack": false, "dinner": true },
    "water": true,
    "training": { "type": "Fuerza A", "completed": true, "duration": 45, "exercises": [], "notes": "" },
    "habits": { "mobility": true, "sunlight": true, "noCaffeine": true, "prep": true },
    "weight": 67,
    "notes": ""
  }
}
```

La copia completa añade `measurements` (medidas por fecha), `overrides` (sesiones movidas) y `settings` (ajustes). Cada día puede llevar además `habits.supplements` y `sick` (día de baja).

## Actualizar la app

Si sustituyes `index.html` por una versión nueva, sube también `sw.js` con un número de `CACHE` más alto (por ejemplo, de `transformacion-v4` a `transformacion-v5`) para que el móvil descargue la nueva. Los datos no se pierden.

La lista de la compra de cada jueves llega al enlace de Claude. En tu versión instalada, pégala con **Pegar la lista nueva de Claude**.
