import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
	addNode,
	createDocument,
	moveNode,
	removeNode,
	setStyle,
	updateProps,
	canHaveChildren,
	findParent
} from '../src/index.ts';

void describe('documento nuevo', async () => {
	await it('con prefijo de id, dos personas no crean el mismo id', () => {
		const doc = createDocument('x');
		const a = addNode(doc, 'root', 'text', undefined, { idPrefix: 'ana' });
		const b = addNode(doc, 'root', 'text', undefined, { idPrefix: 'beto' });
		assert.equal(a.id, 'nana1');
		assert.equal(b.id, 'nbeto1');
		assert.throws(() => addNode(doc, 'root', 'text', undefined, { idPrefix: 'X"' }), /prefijo/);
	});

	await it('si el id ya existe, busca el siguiente libre', () => {
		let doc = createDocument('x');
		doc = addNode(doc, 'root', 'text').doc;
		const again = addNode({ ...doc, nextId: 1 }, 'root', 'text');
		assert.equal(again.id, 'n2');
		assert.equal(again.doc.nextId, 3);
	});

	await it('empieza con una página raíz vacía y un título', () => {
		const doc = createDocument('Mi página');
		assert.equal(doc.format, 'essia-eidos');
		assert.equal(doc.version, 1);
		assert.equal(doc.title, 'Mi página');
		const root = doc.nodes[doc.root];
		assert.equal(root.type, 'page');
		assert.deepEqual(root.children, []);
	});
});

void describe('operaciones puras', async () => {
	await it('añade un bloque al final del padre y no muta el original', () => {
		const doc = createDocument('x');
		const { doc: next, id } = addNode(doc, doc.root, 'heading');
		assert.deepEqual(doc.nodes[doc.root].children, []);
		assert.deepEqual(next.nodes[next.root].children, [id]);
		assert.equal(next.nodes[id].type, 'heading');
		assert.ok(next.nodes[id].props.text, 'un título nuevo trae texto por defecto');
	});

	await it('genera ids únicos y estables (sin azar)', () => {
		let doc = createDocument('x');
		const ids: string[] = [];
		for (let i = 0; i < 5; i++) {
			const r = addNode(doc, doc.root, 'text');
			doc = r.doc;
			ids.push(r.id);
		}
		assert.equal(new Set(ids).size, 5);
		const again = createDocument('x');
		assert.equal(addNode(again, again.root, 'text').id, ids[0]);
	});

	await it('inserta en una posición concreta', () => {
		let doc = createDocument('x');
		const a = addNode(doc, doc.root, 'text');
		doc = a.doc;
		const b = addNode(doc, doc.root, 'text');
		doc = b.doc;
		const c = addNode(doc, doc.root, 'heading', 0);
		assert.deepEqual(c.doc.nodes[doc.root].children, [c.id, a.id, b.id]);
	});

	await it('no deja meter hijos en un bloque que no es contenedor', () => {
		const doc = createDocument('x');
		const { doc: d1, id } = addNode(doc, doc.root, 'text');
		assert.equal(canHaveChildren(d1.nodes[id].type), false);
		assert.throws(() => addNode(d1, id, 'text'), /no puede contener/);
	});

	await it('actualiza propiedades y estilos por tamaño de pantalla', () => {
		const doc = createDocument('x');
		const added = addNode(doc, doc.root, 'heading');
		const id = added.id;
		let d = updateProps(added.doc, id, { text: 'Hola' });
		d = setStyle(d, id, 'base', 'color', '#ff0000');
		d = setStyle(d, id, 'desktop', 'font-size', '48px');
		assert.equal(d.nodes[id].props.text, 'Hola');
		assert.equal(d.nodes[id].style.base?.color, '#ff0000');
		assert.equal(d.nodes[id].style.desktop?.['font-size'], '48px');
		d = setStyle(d, id, 'base', 'color', '');
		assert.equal(d.nodes[id].style.base?.color, undefined, 'valor vacío borra la propiedad');
	});

	await it('rechaza propiedades CSS fuera de la lista permitida', () => {
		const doc = createDocument('x');
		const { doc: d, id } = addNode(doc, doc.root, 'text');
		assert.throws(() => setStyle(d, id, 'base', 'behavior' as never, 'x'), /no permitida/);
	});

	await it('rechaza valores CSS que puedan romper la hoja de estilos', () => {
		const doc = createDocument('x');
		const { doc: d, id } = addNode(doc, doc.root, 'text');
		assert.throws(
			() => setStyle(d, id, 'base', 'color', 'red; } body { display:none'),
			/no válido/
		);
		assert.throws(() => setStyle(d, id, 'base', 'color', 'url(javascript:x)'), /no válido/);
	});

	await it('borra un bloque con todos sus descendientes', () => {
		const doc = createDocument('x');
		const { doc: withSection, id: section } = addNode(doc, doc.root, 'section');
		const child = addNode(withSection, section, 'text');
		const d = removeNode(child.doc, section);
		assert.equal(d.nodes[section], undefined);
		assert.equal(d.nodes[child.id], undefined);
		assert.deepEqual(d.nodes[d.root].children, []);
		assert.throws(() => removeNode(d, d.root), /raíz/);
	});

	await it('mueve un bloque a otro contenedor, pero nunca dentro de sí mismo', () => {
		const doc = createDocument('x');
		const first = addNode(doc, doc.root, 'section');
		const s1 = first.id;
		const s2 = addNode(first.doc, first.doc.root, 'section');
		let d = s2.doc;
		const t = addNode(d, s1, 'text');
		d = t.doc;
		d = moveNode(d, t.id, s2.id, 0);
		assert.deepEqual(d.nodes[s1].children, []);
		assert.deepEqual(d.nodes[s2.id].children, [t.id]);
		assert.equal(findParent(d, t.id), s2.id);
		const inner = addNode(d, s2.id, 'stack');
		d = inner.doc;
		assert.throws(() => moveNode(d, s2.id, inner.id), /dentro de sí/);
	});

	await it('reordena dentro del mismo padre', () => {
		let doc = createDocument('x');
		const a = addNode(doc, doc.root, 'text');
		doc = a.doc;
		const b = addNode(doc, doc.root, 'text');
		doc = b.doc;
		doc = moveNode(doc, b.id, doc.root, 0);
		assert.deepEqual(doc.nodes[doc.root].children, [b.id, a.id]);
	});
});
