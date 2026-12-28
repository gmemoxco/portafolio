# Portafolio de Guillermo Aguilar Santiago

Página estática en HTML, CSS y JavaScript. No necesita instalar dependencias ni compilar.

## Ver en tu computadora

Abre `index.html` con doble clic. También funciona con la extensión Live Server de VS Code, pero hay que recargar a mano: la política de seguridad bloquea el código que Live Server agrega para recargar solo.

## Publicar en GitHub Pages

1. Sube estos archivos a un repositorio, con `index.html` en la raíz.
2. En el repositorio: Settings > Pages > Deploy from a branch.
3. Elige la rama `main` y la carpeta `/ (root)`, y guarda.

## Archivos

- `index.html`: textos, secciones e ilustraciones SVG
- `css/styles.css`: colores, diseño y animaciones
- `404.html`: página para enlaces que no existen
- `fonts/`: letras Onest y Unbounded, con su licencia libre (OFL)
- `img/`: ícono de la pestaña y del celular, e imagen que sale al compartir el enlace
- `js/tema.js`: modo claro y oscuro
- `js/main.js`: bot, menú flotante, botón de copiar y activación de animaciones
- `js/demos.js`: demos de Servicios (página, sistema y bot), que comparten las mismas citas de ejemplo

## Cambios comunes

- **Colores:** variables al inicio de `css/styles.css`. El primer bloque es el modo claro y el de `data-theme="dark"`, el oscuro.
- **Número de WhatsApp:** busca `2206431086` y `220 643 1086` en `index.html` y `js/main.js`. En los enlaces lleva el 52 al inicio.
- **Después de cambiar estilos o código:** sube el número de `?v=4` en `index.html` y `404.html` para que nadie vea la versión guardada.
- **Preguntas del bot:** arreglo `steps` en `js/main.js`.
- **Agregar algo de otro sitio** (mapa, video, analítica): hay que permitirlo en `Content-Security-Policy`, al inicio de `index.html`.
- **Dominio o nombre del repositorio:** si cambian, actualiza `gmemoxco.github.io/portafolio` en `index.html` y las rutas `/portafolio/` en `404.html`.

