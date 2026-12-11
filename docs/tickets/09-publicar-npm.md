# 09 · Publicar el paquete npm

**Estado:** listo para publicar · nombre decidido por Ricardo el 2026-12-11: `essia-eidos-core` (sin scope; seguía libre en npm el 2026-12-11).

## Hecho

- [x] Renombrado `@essia/eidos-core` a `essia-eidos-core` en todo el repo. `@essia/eidos-collab` sigue privado y con su nombre (no se publica todavía).
- [x] Compila a `dist/` con `rewriteRelativeImportExtensions` y tipos `.d.ts`; sin `private`; versión `0.1.0`; licencia MPL-2.0.
- [x] La app y las pruebas siguen usando `src/` con la condición `essia-source`, así que no hace falta compilar para desarrollar.
- [x] Prueba del paquete compilado (`bun run test:dist`) y `npm pack` revisado: 19 archivos, solo `dist/`, `LICENSE`, `README.md` y `package.json`.

## Falta (lo hace Ricardo)

- [ ] Publicar con su cuenta de npm: `cd packages/eidos-core && npm publish`. Es el único paso que no puede hacer el agente: necesita su sesión de npm.
- Propuesta (sin decidir): después del primer `npm publish`, activar «trusted publishing» en npm para que un workflow de GitHub publique las versiones siguientes sin token.
