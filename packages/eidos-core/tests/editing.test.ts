import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
	addNode,
	convertNode,
	createDocument,
	duplicateNode,
	exportCss,
	isStyleProperty,
	parseDocument,
	serializeDocument,
	setStyle,
	updateProps
} from '../src/index.ts';

void describe('duplicar bloques', async () => {
	await it('copia el bloque y sus hijos con ids nuevos, justo después del original', () => {
		let doc = createDocument('x');
		const s = addNode(doc, 'root', 'section');
		doc = s.doc;
		const h = addNode(doc, s.id, 'heading');
		doc = updateProps(h.doc, h.id, { text: 'Hola' });
		doc = setStyle(doc, h.id, 'desktop', 'color', '#112233');
		const after = addNode(doc, 'root', 'text');
		doc = after.doc;

		const copy = duplicateNode(doc, s.id);
		const root = copy.doc.nodes.root.children;
		assert.deepEqual(root, [s.id, copy.id, after.id]);
		const clone = copy.doc.nodes[copy.id];
		assert.equal(clone.type, 'section');
		assert.equal(clone.children.length, 1);
		const childId = clone.children[0];
		assert.notEqual(childId, h.id);
		assert.equal(copy.doc.nodes[childId].props.text, 'Hola');
		assert.equal(copy.doc.nodes[childId].style.desktop?.color, '#112233');
		// el original no cambia y la copia no comparte objetos
		assert.equal(doc.nodes[s.id].children.length, 1);
		assert.notEqual(copy.doc.nodes[childId].style, doc.nodes[h.id].style);
	});

	await it('usa el prefijo de id y no duplica la página raíz', () => {
		const doc = addNode(createDocument('x'), 'root', 'text').doc;
		const copy = duplicateNode(doc, 'n1', { idPrefix: 'ana' });
		assert.equal(copy.id, 'nana2');
		assert.throws(() => duplicateNode(doc, 'root'), /raíz/);
	});
});

void describe('cambiar el tipo de un texto', async () => {
	await it('pasa de párrafo a título y conserva el texto y los estilos', () => {
		let doc = createDocument('x');
		const t = addNode(doc, 'root', 'text');
		doc = setStyle(t.doc, t.id, 'base', 'color', 'red');
		const heading = convertNode(doc, t.id, 'heading', 2);
		assert.equal(heading.nodes[t.id].type, 'heading');
		assert.equal(heading.nodes[t.id].props.level, 2);
		assert.equal(heading.nodes[t.id].props.text, 'Escribe aquí tu texto.');
		assert.equal(heading.nodes[t.id].style.base?.color, 'red');
		const back = convertNode(heading, t.id, 'text');
		assert.equal(back.nodes[t.id].type, 'text');
		assert.equal(back.nodes[t.id].props.level, undefined);
	});

	await it('solo convierte entre título y párrafo', () => {
		const doc = addNode(createDocument('x'), 'root', 'image').doc;
		assert.throws(() => convertNode(doc, 'n1', 'heading'), /no se puede/i);
	});
});

void describe('nuevas propiedades de estilo', async () => {
	await it('acepta columnas, tipografía, opacidad y proporción', () => {
		for (const prop of [
			'grid-template-columns',
			'font-family',
			'font-style',
			'letter-spacing',
			'text-transform',
			'opacity',
			'aspect-ratio',
			'object-fit',
			'height',
			'min-height'
		]) {
			assert.ok(isStyleProperty(prop), prop);
		}
		let doc = addNode(createDocument('x'), 'root', 'section').doc;
		doc = setStyle(doc, 'n1', 'tablet', 'grid-template-columns', 'repeat(2, 1fr)');
		doc = setStyle(doc, 'n1', 'base', 'font-family', 'Georgia, Times New Roman, serif');
		assert.match(exportCss(doc), /grid-template-columns: repeat\(2, 1fr\)/);
		// y un archivo que las usa se puede abrir
		assert.deepEqual(parseDocument(serializeDocument(doc)), doc);
	});
});
