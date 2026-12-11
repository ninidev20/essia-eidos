# essia-eidos-core

Núcleo de [ESSIA Eidos](../../README.md): un modelo de página neutral, operaciones puras y exportación determinista a HTML/CSS. Sin dependencias y sin DOM, así que sirve en el navegador, en Node y para agentes.

```sh
npm install essia-eidos-core
```

```ts
import { addNode, createDocument, exportStandaloneHtml, updateProps } from 'essia-eidos-core';

let doc = createDocument('Mi página');
const { doc: withHeading, id } = addNode(doc, doc.root, 'heading');
doc = updateProps(withHeading, id, { text: 'Hola' });
const html = exportStandaloneHtml(doc); // index.html completo
```

- `parseDocument(text)` valida un archivo `.eidos` entero antes de usarlo.
- `exportSvelteProject(doc)` y `exportReactProject(doc)`: el mismo diseño como proyecto de Svelte 5 o de React con Vite; `createZip(files)` los empaca.
- `setStyle` solo acepta 17 propiedades CSS y valores que no pueden romper la hoja de estilos.

## Desarrollo

Dentro del repo, la app y las pruebas leen `src/` directo gracias a la condición `essia-source` (en `vite.config.ts`, `tsconfig.json` y `--conditions` de Node). En npm va el JavaScript compilado de `dist/`.

- `bun run build`: compila `src/` a `dist/` con tipos.
- `bun run test`: pruebas del código fuente. `bun run test:dist`: prueba el paquete compilado.

## Publicar

Con la cuenta de npm de Ricardo, desde esta carpeta: `npm publish`. Antes de subir compila y corre las pruebas, también las del paquete compilado (`prepublishOnly`). Para una versión nueva, sube `version` en `package.json`.

Licencia: [MPL-2.0](LICENSE).
