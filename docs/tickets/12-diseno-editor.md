# 12 · Diseño visual del editor

**Estado:** hecho (falta que Ricardo lo mire en navegador) · decidido por Ricardo el 2026-12-11: sigue el mismo estilo del sitio, Atelier Crepuscular («sería raro que no lo siguiera»). Los colores pueden cambiar, pero el estilo debe ser el mismo.

## Qué hacer

- [x] Usar el estilo del sitio de ESSIA (Atelier Crepuscular): los mismos tokens de color (crepúsculo, cuarzo, tinta, dorado, lavanda, seda violeta), botones en píldora, la curva óptica y el foco dorado de 2 px con 3 px de separación.
- [x] Tipografía del sitio: Plus Jakarta Sans (texto), Cormorant Garamond (nombre «Eidos» y títulos de diálogo) y JetBrains Mono (etiquetas). Van empaquetadas con la app (`@fontsource-variable`, licencia OFL), sin pedir nada a Google: la app sigue sin servicios externos.
- [x] Logo: el emblema compacto de ESSIA en la barra (`EidosMark.svelte`) y el mismo favicon del sitio.
- [x] Dorado para lo seleccionado (capas, botones activos, indicadores al arrastrar) y botón principal con el degradado dorado del sitio.
- [x] Propuesta aplicada: marco calmado alrededor del lienzo (borde dorado tenue y sombra), para que la página de la persona se lea bien. En el lienzo blanco, lo seleccionado lleva contorno violeta y halo dorado, porque el dorado solo no se ve sobre blanco.
- [x] Contraste AA medido: texto tenue 6.4:1 sobre los paneles, etiquetas lavanda 9.9:1, texto del botón principal 12.3:1, contorno de selección 3.5:1 sobre blanco.
- [x] Respeta `prefers-reduced-motion`.

## Hecho cuando

El editor se reconoce como de la familia ESSIA con el estilo completo del sitio.

**Verificado:** `check`, `lint`, pruebas y `build` sin errores. **No verificado:** cómo se ve en un navegador real; el navegador de la nube no abre la vista previa. Hay una vista previa privada para que Ricardo la mire.
