# @essia/eidos-core

Núcleo de [ESSIA Eidos](../../README.md): un modelo de página neutral, operaciones puras y exportación determinista a HTML/CSS. Sin dependencias y sin DOM, así que sirve en el navegador, en Node y para agentes.

> Provisional: el nombre del paquete y su scope no están verificados en npm. Aún no se publica.

```ts
import { addNode, createDocument, exportStandaloneHtml, updateProps } from '@essia/eidos-core';

let doc = createDocument('Mi página');
const { doc: withHeading, id } = addNode(doc, doc.root, 'heading');
doc = updateProps(withHeading, id, { text: 'Hola' });
const html = exportStandaloneHtml(doc); // index.html completo
```

- `parseDocument(text)` valida un archivo `.eidos` entero antes de usarlo.
- `setStyle` solo acepta 17 propiedades CSS y valores que no pueden romper la hoja de estilos.

Licencia: [MPL-2.0](LICENSE).
