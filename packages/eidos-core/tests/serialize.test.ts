import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { addNode, createDocument, parseDocument, serializeDocument } from '../src/index.ts';

/** Documento como JSON suelto, para romperlo a propósito en las pruebas. */
type LooseJson = {
	nodes: Record<string, Record<string, unknown> & { props: Record<string, unknown> }>;
};
const loose = (text: string) => JSON.parse(text) as LooseJson;

void describe('guardar y abrir archivos .eidos', async () => {
	await it('ida y vuelta sin perder nada', () => {
		const doc = addNode(createDocument('x'), 'root', 'heading').doc;
		const text = serializeDocument(doc);
		assert.deepEqual(parseDocument(text), doc);
	});

	await it('rechaza JSON que no es un documento de Eidos', () => {
		assert.throws(() => parseDocument('{"hola":1}'), /no es un archivo de Eidos/);
		assert.throws(() => parseDocument('no json'), /no es un archivo de Eidos/);
	});

	await it('rechaza ids que podrían inyectar HTML o CSS', () => {
		const doc = createDocument('x');
		const evil = 'x" onmouseover="alert(1)';
		const json = {
			...doc,
			nodes: {
				...doc.nodes,
				root: { ...doc.nodes.root, children: [evil] },
				[evil]: { id: evil, type: 'text', props: { text: 'hola' }, style: {}, children: [] }
			}
		};
		assert.throws(() => parseDocument(JSON.stringify(json)), /id no válido/);
	});

	await it('rechaza versiones futuras que no sabe leer', () => {
		const doc = createDocument('x');
		const text = JSON.stringify({ ...doc, version: 99 });
		assert.throws(() => parseDocument(text), /versión 99/);
	});

	await it('rechaza documentos rotos (hijos que no existen o tipos desconocidos)', () => {
		const doc = createDocument('x');
		const broken = {
			...doc,
			nodes: { ...doc.nodes, root: { ...doc.nodes.root, children: ['fantasma'] } }
		};
		assert.throws(() => parseDocument(JSON.stringify(broken)), /fantasma/);
		const weird = addNode(doc, 'root', 'text').doc;
		const json = loose(serializeDocument(weird));
		json.nodes.n1.type = 'iframe';
		assert.throws(() => parseDocument(JSON.stringify(json)), /tipo desconocido/);
	});

	await it('rechaza estilos peligrosos al abrir un archivo ajeno', () => {
		const weird = addNode(createDocument('x'), 'root', 'text').doc;
		const json = loose(serializeDocument(weird));
		json.nodes.n1.style = { base: { color: 'red;}*{display:none' } };
		assert.throws(() => parseDocument(JSON.stringify(json)), /no válido/);
	});

	await it('rechaza propiedades con tipos raros que podrían inyectar HTML', () => {
		const weird = addNode(createDocument('x'), 'root', 'heading').doc;
		const json = loose(serializeDocument(weird));
		json.nodes.n1.props.level = '1 onclick=alert(1)';
		assert.throws(() => parseDocument(JSON.stringify(json)), /nivel/);
		json.nodes.n1.props = { text: 5 };
		assert.throws(() => parseDocument(JSON.stringify(json)), /texto/);
	});
});
