# 07 · Lienzo sin parpadeo

**Estado:** hecho (PR de lienzo sin parpadeo)

Antes cada cambio recargaba el iframe entero (parpadeaba y perdía el scroll).

## Cómo quedó

- El lienzo carga una sola vez un documento fijo (`PREVIEW_SHELL`) con la misma política de contenido que antes: sin red y en un iframe con `sandbox="allow-scripts"`.
- Cada cambio viaja por `postMessage` (`previewUpdate`): el marcado, el CSS y el resaltado del bloque elegido. Dentro, el script cambia solo lo que cambió; elegir otro bloque ya no toca el marcado.
- El script del lienzo solo acepta mensajes de la ventana del editor (`event.source === parent`).
