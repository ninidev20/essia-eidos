# ESSIA Eidos

Editor visual de páginas web que corre entero en el navegador, pensado para gente que no sabe programar. Este glosario fija las palabras que usamos al hablar de él.

## Documento

**Proyecto**:
Lo que la persona arma en Eidos: una página web en construcción, con todos sus bloques y estilos. Es lo que se guarda y se comparte (decidido por Ricardo el 2026-12-11).
_Avoid_: documento, diseño, archivo, «página» (página es un bloque)

**Archivo .eidos**:
La copia de un proyecto guardada en el equipo de la persona. Es la fuente de verdad: lo que no está en un archivo .eidos o en el respaldo del navegador no existe.
_Avoid_: export, guardado

**Bloque**:
Cada pieza de un proyecto: página, sección, columna, título, texto, botón o imagen. Un bloque puede contener otros. La **página** es el bloque de más afuera, que contiene a todos los demás.
_Avoid_: nodo, elemento, componente

**Tamaño de pantalla**:
Una de las tres vistas en que se ajusta el estilo de un bloque: móvil (la base), tablet y escritorio.
_Avoid_: breakpoint, dispositivo

**Lienzo**:
La página tal como se verá, a pantalla completa en el editor. Ahí se elige, se escribe y se arrastra. Los controles flotan encima: la barra de arriba, la barra de abajo para añadir y la barra contextual junto a lo elegido.
_Avoid_: canvas, preview

**Composición**:
Cómo se reparten los bloques dentro de una sección: en vertical, en horizontal, en dos o tres columnas, centrado o en cuadrícula. Cambiar de composición nunca borra bloques.
_Avoid_: layout, grid

**Sección lista**:
Una sección que ya trae bloques normales para editar: portada, imagen con texto, texto con imagen, llamada a la acción, cuadrícula.
_Avoid_: plantilla de página, template

**Exportar**:
Convertir un proyecto en código que la persona se lleva (HTML y CSS, o un componente de un framework). Exportar no cambia el proyecto.
_Avoid_: compilar, publicar

## Colaboración

**Sala**:
El espacio donde varias personas editan el mismo proyecto a la vez. Existe solo mientras alguien la tiene abierta.
_Avoid_: sesión, room, canal

**Link para compartir**:
La dirección que invita a una sala. Lleva el nombre de la sala y su clave, y quien lo tiene puede entrar y editar.
_Avoid_: invitación, URL de sala

**Clave de sala**:
El secreto que va en el link para compartir y cifra todo lo que pasa entre los navegadores de la sala. Nunca sale del link.
_Avoid_: contraseña, token

**Señalización**:
El punto de encuentro donde los navegadores de una sala se presentan antes de hablar directo. No ve el proyecto ni lo guarda.
_Avoid_: servidor, relay, backend
