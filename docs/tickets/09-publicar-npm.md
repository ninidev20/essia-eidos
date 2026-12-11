# 09 · Publicar el paquete npm

**Estado:** listo · nombre decidido por Ricardo el 2026-12-11: `essia-eidos-core` (sin scope; libre en npm ese día).

## Qué hacer

- Renombrar `@essia/eidos-core` a `essia-eidos-core` en todo el repo. Hacerlo después de fusionar el PR #2 para no chocar; ese PR también trae `@essia/eidos-collab`, que por la misma regla pasaría a `essia-eidos-collab` (propuesta, sin decidir).
- Compilar a JS con `rewriteRelativeImportExtensions`, generar tipos, quitar `private` y publicar con licencia MPL-2.0.
- Se publica con la cuenta de npm de Ricardo (2026-12-11). La organización `essia` de npm ya es de otra persona, por eso va sin scope.
