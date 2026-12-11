# 09 · Publicar el paquete npm

**Estado:** decisión de Ricardo (nombre y scope)

Hoy `@essia/eidos-core` es privado y exporta las fuentes `.ts`. Para publicarlo: verificar el scope, compilar a JS con `rewriteRelativeImportExtensions`, generar tipos, quitar `private` y publicar con licencia MPL-2.0.
