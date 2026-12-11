# 03 · Colaboración P2P por link

**Estado:** en curso. La base está hecha (ver SPEC §5, «Lo que se implementó»); entre computadoras falta la señalización, que es decisión de Ricardo.

## Qué hacer

- [x] Botón «Compartir» que crea una sala con clave aleatoria y copia el link (`#sala=…`).
- [x] Pasar el documento a `Y.Doc`; limpiar lo que llega de otros antes de usarlo.
- [x] Deshacer con `Y.UndoManager`.
- [x] Guardar `.eidos` sigue funcionando para cada persona.
- [x] Sincronía entre pestañas del mismo navegador.
- [ ] Servidor de señalización (A: Worker + Durable Object) o relés públicos (B), y configurar `VITE_EIDOS_SIGNALING_URL`.
- [ ] Probarlo en navegadores reales, en dos redes distintas.
- [ ] Mostrar qué bloque tiene elegido cada persona (awareness).
- [ ] TURN opcional para redes estrictas.

## Hecho cuando

Dos navegadores en redes distintas editan la misma página por link, sin cuenta, y ningún servidor guarda el documento.
