// Prueba lo que se publica en npm: el JavaScript compilado en dist/, cargado
// por el nombre del paquete y sin la condición de desarrollo.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
	addNode,
	createDocument,
	exportStandaloneHtml,
	parseDocument,
	serializeDocument,
	updateProps
} from 'essia-eidos-core';

void test('el paquete compilado crea, exporta y vuelve a leer una página', () => {
	let doc = createDocument('Prueba');
	const { doc: withHeading, id } = addNode(doc, doc.root, 'heading');
	doc = updateProps(withHeading, id, { text: 'Hola desde npm' });
	assert.match(exportStandaloneHtml(doc), /Hola desde npm/);
	assert.deepEqual(parseDocument(serializeDocument(doc)), doc);
});
