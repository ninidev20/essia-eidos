# 13 · Lienzo protagonista: rediseño con controles flotantes

**Estado:** en curso (PR) · pedido por Ricardo el 2026-12-14 con la imagen de referencia de Arais y una spec de 12 secciones. Bloqueado por: nada. Fusionar espera el sí de Ricardo.

## Qué hacer

- [x] Lienzo a pantalla completa con fondo de puntos; la página se escala para que quepa (computadora 1280 px, celular 390 px o el ancho real, tableta 768 px).
- [x] Barra de arriba flotante: logo, deshacer, rehacer, Computadora/Celular, Vista previa, Exportar (HTML, Svelte, React, .eidos) y opciones (nombre, nuevo, abrir, guardar, ejemplo Bruma, compartir, capas, tableta, código fuente).
- [x] Elegir con un toque o clic; contorno violeta fino con esquinas; clic afuera o Escape suelta.
- [x] Escribir directo en títulos, textos y botones (doble clic, o tocar otra vez lo elegido, o «Escribir»).
- [x] Barra contextual junto a lo elegido (abajo en el celular): texto (estilo, letra, tamaño, color, negrita, cursiva, alineación), imagen (cambiar, recorte por proporción, esquinas, borde, opacidad, texto alternativo, ancho desde las esquinas), botón (texto, enlace, colores, forma, tamaño, espacio), sección y columna (composición, fondo, alineación, espacios). Duplicar, borrar, subir, bajar y «Más propiedades» en todas.
- [x] Barra de abajo para crear: tocar añade donde tiene sentido; arrastrar suelta en el lugar. «Más» trae título, grupo y secciones listas.
- [x] + bajo lo elegido para añadir justo debajo.
- [x] Composiciones sin perder bloques: vertical, horizontal, dos y tres columnas, centrado, cuadrícula. Secciones listas: imagen con texto, texto con imagen, portada, llamada a la acción.
- [x] Arrastrar con el asa ⋮⋮: línea violeta donde cae y contenedor resaltado; solo destinos ordenados; Escape cancela; el lienzo se desplaza solo cerca de los bordes.
- [x] Soltar fotos desde el escritorio en el lienzo.
- [x] Zonas vacías con «Añadir aquí»; página vacía con cómo empezar.
- [x] Ejemplo Bruma armado con bloques reales y una ilustración propia.
- [x] Vista previa sin controles.
- [x] Núcleo: `duplicateNode`, `convertNode` y 10 propiedades de estilo nuevas (`font-family`, `font-style`, `letter-spacing`, `text-transform`, `opacity`, `aspect-ratio`, `object-fit`, `height`, `min-height`, `grid-template-columns`).

## Falta (para después)

- [ ] Enlaces dentro de un párrafo y negrita de una sola palabra: el modelo guarda el texto plano.
- [ ] Recorte libre de imagen (hoy es por proporción y «cubrir»).
- [ ] Arrastrar desde la barra de abajo en pantallas táctiles funciona deslizando hacia arriba; falta probarlo en un celular real.
- [ ] En iPhone, «Escribir» desde la barra puede no abrir el teclado; tocar otra vez el texto sí.
- [ ] Ver quién tiene qué bloque elegido en una sala (awareness).

## Hecho cuando

Alguien que nunca usó Eidos arma una sección de dos columnas con imagen a la derecha, título y descripción a la izquierda y un botón abajo, cambia colores, reordena, revisa el celular y exporta, sin código ni instrucciones.

**Verificado:** `check`, `lint`, pruebas (núcleo, colaboración y app) y `build` sin errores; el script del lienzo probado con jsdom (elegir, escribir, Enter, Escape, atajos, vista previa). **No verificado:** el editor en un navegador real ni a 320, 360 y 390 px; este entorno no tiene navegador que abra la app local.
