# ESSIA Eidos

Diseña tu página web de forma visual, en tu navegador, y llévate el código.

Eidos es la primera herramienta de [ESSIA](https://github.com/ninidev20/essia-site), una familia de herramientas creativas open source de NiniDev20.

- **Sin cuenta:** abres y trabajas.
- **Tu archivo es tuyo:** guardas el proyecto como archivo `.eidos` en tu equipo.
- **Nada se sube:** las imágenes se procesan en tu navegador.
- **Código limpio:** exporta un `index.html` con su CSS, móvil primero.

> Estado: **v0 en desarrollo**. Todavía no hay colaboración por link ni exportación a Svelte o React. Ver [docs/SPEC.md](docs/SPEC.md) y [docs/tickets](docs/tickets/README.md).

## Desarrollo

```bash
npm ci
npm run dev      # editor en http://localhost:5173
npm run check    # tipos
npm run lint     # Prettier + ESLint
npm test         # núcleo + colaboración + editor
npm run build
```

## Estructura

- `packages/eidos-core/`: el núcleo (`@essia/eidos-core`), sin dependencias. Modelo de documento, operaciones, exportación y validación de archivos.
- `packages/eidos-collab/`: colaboración P2P por link (`@essia/eidos-collab`) con Yjs y WebRTC.
- `src/`: la app SvelteKit del editor.

Para conectar computadoras distintas, define `VITE_EIDOS_SIGNALING_URL` con la dirección `wss://` de un servidor de señalización. Sin ella, «Compartir» solo conecta pestañas del mismo navegador.

## Licencias

- La app (todo fuera de `packages/`) está bajo la [GNU AGPL-3.0 o posterior](LICENSE). Si la ofreces modificada como servicio en red, tienes que ofrecer su código fuente.
- Los paquetes `packages/eidos-core` y `packages/eidos-collab` están bajo la [Mozilla Public License 2.0](packages/eidos-core/LICENSE), para que puedas usarlos en tus proyectos.

El nombre ESSIA, Eidos y sus emblemas son marcas de Ricardo A. Sanjur G. y no están incluidos en esas licencias.
