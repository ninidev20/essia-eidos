# 03 · Colaboración P2P por link

**Estado:** hecho · PR #2 en vivo desde el 2026-12-11. Ricardo lo probó entre su PC y su celular con datos móviles (redes distintas) y los cambios se sincronizan. Señalización: Worker propio ([ADR 0001](../adr/0001-senalizacion-propia.md)).

## Qué hacer

- Botón «Compartir» que crea una sala con clave aleatoria y copia el link (`#sala=…&clave=…`).
- Pasar el documento a `Y.Doc` con un `Y.Map` de bloques; validar con `eidos-core` lo que llega de otros.
- Mostrar quién está conectado y qué bloque tiene elegido cada persona (awareness).
- Deshacer con `Y.UndoManager`.
- Guardar `.eidos` sigue funcionando para cada persona.

## Hecho cuando

Dos navegadores en redes distintas editan la misma página por link, sin cuenta, y ningún servidor guarda el documento.
