import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { addNode, createDocument } from '@essia/eidos-core';
import { buildPreview } from '../src/lib/editor/preview.ts';
import { flattenTree, nodeLabel, VIEWPORTS } from '../src/lib/editor/labels.ts';
import { insertionPoint } from '../src/lib/editor/insertion.ts';

function sample() {
	let doc = createDocument('x');
	const s = addNode(doc, doc.root, 'section');
	doc = s.doc;
	const h = addNode(doc, s.id, 'heading');
	doc = h.doc;
	const t = addNode(doc, s.id, 'text');
	return { doc: t.doc, section: s.id, heading: h.id, text: t.id };
}

void describe('vista previa del lienzo', async () => {
	await it('marca cada bloque, resalta el elegido y trae el script de selección', () => {
		const { doc, heading } = sample();
		const html = buildPreview(doc, heading);
		assert.match(html, /data-eidos-id="n2"/);
		assert.match(html, /\[data-eidos-id="n2"\]/);
		assert.match(html, /postMessage/);
	});

	await it('bloquea la red dentro del lienzo con una política de contenido', () => {
		const html = buildPreview(sample().doc, null);
		assert.match(html, /Content-Security-Policy/);
		assert.match(html, /default-src 'none'/);
	});

	await it('ignora un id elegido que no tenga forma de id', () => {
		const html = buildPreview(sample().doc, '"]{}*{display:none}');
		assert.doesNotMatch(html, /display:none/);
	});
});

void describe('árbol de capas', async () => {
	await it('aplana el documento en orden con su profundidad', () => {
		const { doc } = sample();
		assert.deepEqual(
			flattenTree(doc).map((r) => [r.id, r.depth]),
			[
				['root', 0],
				['n1', 1],
				['n2', 2],
				['n3', 2]
			]
		);
	});

	await it('pone nombres en español y muestra el texto del bloque', () => {
		const { doc, heading } = sample();
		assert.equal(nodeLabel(doc.nodes[doc.root]), 'Página');
		assert.match(nodeLabel(doc.nodes[heading]), /^Título · Un título nuevo/);
	});

	await it('ofrece tres tamaños de pantalla', () => {
		assert.deepEqual(
			VIEWPORTS.map((v) => v.width),
			[360, 768, 1280]
		);
	});
});

void describe('dónde se inserta un bloque nuevo', async () => {
	await it('dentro del contenedor elegido, al final', () => {
		const { doc, section } = sample();
		assert.deepEqual(insertionPoint(doc, section), { parent: section, index: undefined });
	});

	await it('justo después de un bloque que no es contenedor', () => {
		const { doc, section, heading } = sample();
		assert.deepEqual(insertionPoint(doc, heading), { parent: section, index: 1 });
	});

	await it('en la página si no hay nada elegido', () => {
		const { doc } = sample();
		assert.deepEqual(insertionPoint(doc, null), { parent: 'root', index: undefined });
	});
});

void describe('nombre de archivo', async () => {
	await it('quita tildes y símbolos', async () => {
		const { fileSlug } = await import('../src/lib/editor/files.ts');
		assert.equal(fileSlug('Página de Señora Ñoño!'), 'pagina-de-senora-nono');
		assert.equal(fileSlug('***'), 'pagina');
	});
});
