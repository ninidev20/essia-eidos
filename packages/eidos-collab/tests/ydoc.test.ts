import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import * as Y from 'yjs';
import {
	addNode,
	createDocument,
	parseDocument,
	serializeDocument,
	setStyle,
	updateProps,
	type EidosDocument
} from '@essia/eidos-core';
import { applyDocument, LOCAL_ORIGIN, readDocument, writeDocument } from '../src/index.ts';

function sample(): EidosDocument {
	let doc = createDocument('Mi página');
	doc = addNode(doc, 'root', 'section').doc;
	doc = addNode(doc, 'n1', 'heading').doc;
	doc = addNode(doc, 'n1', 'text').doc;
	doc = setStyle(doc, 'n2', 'tablet', 'font-size', '3rem');
	return doc;
}

/** Conecta dos Y.Doc como si fueran dos navegadores. */
function pair() {
	const a = new Y.Doc();
	const b = new Y.Doc();
	a.on('update', (u: Uint8Array, origin: unknown) => {
		if (origin !== 'remote') Y.applyUpdate(b, u, 'remote');
	});
	b.on('update', (u: Uint8Array, origin: unknown) => {
		if (origin !== 'remote') Y.applyUpdate(a, u, 'remote');
	});
	return { a, b };
}

const valid = (doc: EidosDocument | null) => {
	assert.ok(doc);
	return parseDocument(serializeDocument(doc));
};

void describe('documento compartido (Yjs)', async () => {
	await it('ida y vuelta: lo que se escribe se lee igual', () => {
		const ydoc = new Y.Doc();
		const doc = sample();
		writeDocument(ydoc, doc);
		const read = readDocument(ydoc);
		assert.ok(read);
		assert.deepEqual({ ...read, nextId: 0 }, { ...doc, nextId: 0 });
		valid(read);
	});

	await it('sin raíz todavía devuelve null (esperando a la otra persona)', () => {
		assert.equal(readDocument(new Y.Doc()), null);
	});

	await it('dos personas editan bloques distintos a la vez y no se pisan', () => {
		const { a, b } = pair();
		writeDocument(a, sample());
		const docA = readDocument(a)!;
		const docB = readDocument(b)!;
		applyDocument(a, docA, updateProps(docA, 'n2', { text: 'Título de Ana' }));
		applyDocument(b, docB, updateProps(docB, 'n3', { text: 'Texto de Beto' }));
		const finalA = valid(readDocument(a));
		assert.deepEqual(finalA, valid(readDocument(b)));
		assert.equal(finalA.nodes.n2.props.text, 'Título de Ana');
		assert.equal(finalA.nodes.n3.props.text, 'Texto de Beto');
	});

	await it('dos personas agregan bloques al mismo padre: quedan los dos, con ids distintos', () => {
		const a = new Y.Doc();
		writeDocument(a, sample());
		const b = new Y.Doc();
		Y.applyUpdate(b, Y.encodeStateAsUpdate(a));
		const docA = readDocument(a)!;
		const docB = readDocument(b)!;
		// Sin red entre medio: ambos agregan «a la vez».
		const addA = addNode(docA, 'n1', 'button', undefined, { idPrefix: 'aaaaaa' });
		const addB = addNode(docB, 'n1', 'image', undefined, { idPrefix: 'bbbbbb' });
		applyDocument(a, docA, addA.doc);
		applyDocument(b, docB, addB.doc);
		Y.applyUpdate(a, Y.encodeStateAsUpdate(b));
		Y.applyUpdate(b, Y.encodeStateAsUpdate(a));
		const merged = valid(readDocument(a));
		assert.deepEqual(merged, valid(readDocument(b)));
		assert.notEqual(addA.id, addB.id);
		assert.ok(merged.nodes.n1.children.includes(addA.id));
		assert.ok(merged.nodes.n1.children.includes(addB.id));
	});

	await it('cambiar estilos distintos del mismo bloque a la vez se combina', () => {
		const a = new Y.Doc();
		writeDocument(a, sample());
		const b = new Y.Doc();
		Y.applyUpdate(b, Y.encodeStateAsUpdate(a));
		const docA = readDocument(a)!;
		const docB = readDocument(b)!;
		applyDocument(a, docA, setStyle(docA, 'n2', 'base', 'color', '#ff0000'));
		applyDocument(b, docB, setStyle(docB, 'n2', 'base', 'text-align', 'center'));
		Y.applyUpdate(a, Y.encodeStateAsUpdate(b));
		const merged = valid(readDocument(a));
		assert.equal(merged.nodes.n2.style.base?.color, '#ff0000');
		assert.equal(merged.nodes.n2.style.base?.['text-align'], 'center');
	});

	await it('borrar un bloque se comparte', () => {
		const { a, b } = pair();
		writeDocument(a, sample());
		const docB = readDocument(b)!;
		const nodes = { ...docB.nodes };
		delete nodes.n3;
		nodes.n1 = { ...nodes.n1, children: ['n2'] };
		applyDocument(b, docB, { ...docB, nodes });
		const final = valid(readDocument(a));
		assert.equal(final.nodes.n3, undefined);
		assert.deepEqual(final.nodes.n1.children, ['n2']);
	});

	await it('descarta lo que manda alguien malicioso: ids, tipos, estilos y ciclos', () => {
		const ydoc = new Y.Doc();
		writeDocument(ydoc, sample());
		ydoc.transact(() => {
			const nodes = ydoc.getMap<Y.Map<unknown>>('nodes');
			const evil = new Y.Map<unknown>();
			evil.set('type', 'text');
			evil.set('props', new Y.Map());
			evil.set('style', new Y.Map());
			evil.set('children', new Y.Array());
			nodes.set('x" onclick="alert(1)', evil);
			const iframe = new Y.Map<unknown>();
			iframe.set('type', 'iframe');
			nodes.set('nzz1', iframe);
			const root = nodes.get('root')!;
			(root.get('children') as Y.Array<string>).push([
				'x" onclick="alert(1)',
				'nzz1',
				'root',
				'n1'
			]);
			const section = nodes.get('n1')!;
			(section.get('children') as Y.Array<string>).push(['root', 'n1']);
			const heading = nodes.get('n2')!;
			const tablet = (heading.get('style') as Y.Map<Y.Map<string>>).get('tablet')!;
			tablet.set('color', 'red;}</style><script>');
			tablet.set('position', 'fixed');
			(heading.get('props') as Y.Map<unknown>).set('level', 9);
		});
		const doc = valid(readDocument(ydoc));
		assert.deepEqual(doc.nodes.root.children, ['n1']);
		assert.deepEqual(doc.nodes.n1.children, ['n2', 'n3']);
		assert.deepEqual(doc.nodes.n2.style.tablet, { 'font-size': '3rem' });
		assert.equal(doc.nodes.n2.props.level, undefined);
		assert.equal(Object.keys(doc.nodes).length, 4);
	});

	await it('deshacer solo revierte lo propio (Y.UndoManager)', () => {
		const { a, b } = pair();
		writeDocument(a, sample());
		const undo = new Y.UndoManager([a.getMap('meta'), a.getMap('nodes')], {
			trackedOrigins: new Set([LOCAL_ORIGIN])
		});
		const docA = readDocument(a)!;
		applyDocument(a, docA, updateProps(docA, 'n2', { text: 'Mío' }));
		const docB = readDocument(b)!;
		applyDocument(b, docB, updateProps(docB, 'n3', { text: 'De Beto' }));
		undo.undo();
		const final = valid(readDocument(a));
		assert.notEqual(final.nodes.n2.props.text, 'Mío');
		assert.equal(final.nodes.n3.props.text, 'De Beto');
	});
});
