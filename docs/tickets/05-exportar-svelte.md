# 05 · Exportar a Svelte

**Estado:** hecho (PR de exportar a Svelte)

Generador determinista en `eidos-core` que convierte el documento en un componente `.svelte` (y un proyecto mínimo con Vite). Prueba de oro: la página de muestra compila con Vite sin tocarla. Estudiar el UIDL de TeleportHQ y Mitosis (MIT) como referencia del modelo neutral.

## Cómo quedó

- `exportSvelteComponent(doc)`: la página como componente Svelte 5 sin script, con estilos de alcance local y `:global` solo para la base (`body`, `img`, `box-sizing`). Escapa `{` y `}` además del HTML.
- `exportSvelteProject(doc)`: `package.json`, `vite.config.js`, `index.html`, `src/main.js`, `src/App.svelte` y `README.md`.
- `createZip(files)`: ZIP sin compresión y sin dependencias, con fecha fija para que sea determinista.
- Botón «Exportar Svelte» en el editor: descarga `<nombre>-svelte.zip`.
- Prueba de oro en `tests/export-svelte.test.ts`: la página de muestra compila con el compilador de Svelte sin avisos y con `vite build` sin tocarla.
- Pendiente: estudiar el UIDL de TeleportHQ y Mitosis antes de React (ticket 06).
