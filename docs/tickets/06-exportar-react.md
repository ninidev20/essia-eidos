# 06 · Exportar a React

**Estado:** hecho (PR de exportar a React)

Igual que 05, con un componente React (JSX) y su proyecto mínimo con Vite.

## Cómo quedó

- `exportReactComponent(doc)`: la página como componente de React sin estado. Cada texto va como cadena de JavaScript (`{"…"}`), así que llaves, etiquetas o entidades nunca se leen como código. Usa `className` y los mismos filtros de enlaces e imágenes que el HTML.
- Los estilos van en `src/App.css` y son idénticos a los de «Exportar HTML» (móvil primero, mismas media queries).
- `exportReactProject(doc)`: `package.json` (React 19, Vite 8, `@vitejs/plugin-react` 6), `vite.config.js`, `index.html`, `src/main.jsx`, `src/App.jsx`, `src/App.css` y `README.md`.
- Botón «Exportar React» en el editor: descarga `<nombre>-react.zip`.
- Prueba de oro en `tests/export-react.test.ts`: la página de muestra compila con `vite build` sin tocarla.
- No se estudió el UIDL de TeleportHQ ni Mitosis: el modelo de Eidos alcanzó para los dos formatos sin una capa nueva. Queda como referencia si llega un tercer framework.
