# Cambios

## 2.1.0 · 22-12-2026
- Conexión opcional con los widgets de Claude: agua, comidas, entreno y estudio entran solos al abrir la app. Se activa en Ajustes con un código de un solo uso.
- La app solo lee totales por día; tus registros no se envían a ningún sitio y la llave no sale en las copias.
- Hoy: apartado nuevo «Clase y estudio» (minutos), también en el CSV.
- Pruebas nuevas de la conexión (32 en total).

## 2.0.0 · 15-12-2026
- Dieta v2: hígado de ternera, costillas de cerdo, lentejas y garbanzos; los 7 días dentro de 2.750–2.850 kcal, 120–147 g de proteína y 75–90 g de grasa (`npm run diet`).
- La semana de dieta vive en `data/semana.json` (se actualiza sin tocar el código) y se puede importar pegando el código de Claude.
- Icono nuevo (iPhone, Android adaptable y temático, favicon y SVG) e imágenes de arranque de iOS para 11 tamaños.
- Pantalla de carga animada con saludo, próxima sesión o comida, día y racha; se salta tocando y respeta «reducir movimiento».
- Rediseño completo: Barlow Condensed para cifras y títulos, tokens de diseño en claro y oscuro, anillos con degradado, casillas animadas, barra inferior con indicador deslizante y transiciones entre pestañas.
- Hoy: siguiente comida con cuenta atrás, agua por vasos de 250 ml, «Esta noche» con modo cocina y avisos del congelador, celebración al cerrar el día (80 %).
- Dieta: medidor de macros frente al objetivo, iconos por tipo de plato, compra con casillas y presupuesto, meal prep por noches, modo cocina con temporizadores y pantalla siempre encendida, congelador de raciones.
- Ajustes: nombre, tema, pantalla de carga, vibración, aviso de copia de seguridad antigua, versión y «Buscar actualización». Hoja de novedades la primera vez.
- Service worker v2: arranque instantáneo desde caché, datos de la semana por red primero, aviso «Nueva versión disponible»; al venir de la v1 se activa solo y borra la caché antigua.
- Migración de datos sin pérdidas (`water` → `waterMl`, congelador, casillas de compra y cocina). Pruebas de Playwright (24) y CI en GitHub Actions.
