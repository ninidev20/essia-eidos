# Guía para agentes · essia-eidos

## Reglas del proyecto

- **Publicar = fusionar a `main`**: Workers Builds despliega en `eidos.essia.ninidev20.dev`. Comandos: build `bun run build`, deploy `bunx cf deploy --prebuilt --mode production` (sin `--prebuilt` falla por ser workspace). Trabaja en ramas y PR; no fusiones sin el visto bueno de Ricardo.
- **Bun** con workspaces (`packages/*`), versión fijada en `packageManager` (decisión de Ricardo del 2026-12-11). No agregues lockfiles de otros gestores.
- **Licencias:** la app es `AGPL-3.0-or-later`; `packages/eidos-core` y `packages/eidos-collab` son `MPL-2.0` (cada archivo lleva su cabecera MPL). Un paquete npm nuevo va con MPL-2.0.
- **P2P y sin registro (regla de Ricardo, 2026-12-11):** nada de cuentas, login ni guardar documentos en un servidor. Todo corre en el navegador; colaborar es entre navegadores.
- **NiniDev20 no usa nada de R. Sanjur** (RS ID, RS Pay, `rsanjur-dev`).
- **El núcleo es puro:** sin DOM, sin dependencias, determinista. Todo lo que entra de un archivo ajeno se valida en `parseDocument`.
- **Flujo AI Hero:** spec (`docs/SPEC.md`), tickets (`docs/tickets/`), TDD con `node --test`, code review.

## Antes de pedir revisión

```bash
bun install --frozen-lockfile && bun run check && bun run lint && bun run test && bun run build
```

Y prueba el editor en navegador real a 360, 768 y 1280 px. Di qué verificaste y qué no.
