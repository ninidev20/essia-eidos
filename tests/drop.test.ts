import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { addNode, createDocument, moveNode } from 'essia-eidos-core';
import { dropPosition, dropTarget, indentTarget, outdentTarget } from '../src/lib/editor/drop.ts';

/** root > section(n1) > [heading(n2), stack(n3) > [text(n4)], button(n5)] */
function sample() {
	let doc = createDocument('x');
	const s = addNode(doc, doc.root, 'section');
	const h = addNode(s.doc, s.id, 'heading');
	const st = addNode(h.doc, s.id, 'stack');
	const t = addNode(st.doc, st.id, 'text');
	const b = addNode(t.doc, s.id, 'button');
	doc = b.doc;
	return { doc, section: s.id, heading: h.id, stack: st.id, text: t.id, button: b.id };
}

void describe('arrastrar y soltar en capas', async () => {
	await it('la altura del puntero decide antes, dentro o después', () => {
		assert.equal(dropPosition(2, 40, true), 'before');
		assert.equal(dropPosition(20, 40, true), 'inside');
		assert.equal(dropPosition(38, 40, true), 'after');
		assert.equal(dropPosition(15, 40, false), 'before');
		assert.equal(dropPosition(25, 40, false), 'after');
		assert.equal(dropPosition(2, 40, true, true), 'inside');
	});

	await it('mover hacia abajo en el mismo padre cuenta sin el bloque movido', () => {
		const { doc, section, heading, button } = sample();
		const target = dropTarget(doc, heading, button, 'after');
		assert.deepEqual(target, { parent: section, index: 2 });
		const moved = moveNode(doc, heading, target.parent, target.index);
		assert.deepEqual(moved.nodes[section].children.at(-1), heading);
	});

	await it('soltar dentro de un contenedor lo pone al final', () => {
		const { doc, stack, heading, text } = sample();
		const target = dropTarget(doc, heading, stack, 'inside');
		assert.deepEqual(target, { parent: stack, index: 1 });
		const moved = moveNode(doc, heading, target.parent, target.index);
		assert.deepEqual(moved.nodes[stack].children, [text, heading]);
	});

	await it('no deja mover un bloque dentro de sí mismo ni dentro de un texto', () => {
		const { doc, section, stack, text, heading } = sample();
		assert.equal(dropTarget(doc, section, text, 'before'), null);
		assert.equal(dropTarget(doc, stack, stack, 'inside'), null);
		assert.equal(dropTarget(doc, heading, text, 'inside'), null);
		assert.equal(dropTarget(doc, doc.root, heading, 'before'), null);
		assert.equal(dropTarget(doc, heading, doc.root, 'before'), null);
	});

	await it('con teclado se mete en el contenedor de arriba y se saca después de él', () => {
		const { doc, section, stack, button, heading } = sample();
		assert.deepEqual(indentTarget(doc, button), { parent: stack, index: 1 });
		assert.equal(indentTarget(doc, heading), null);
		const { text } = sample();
		assert.deepEqual(outdentTarget(doc, text), { parent: section, index: 2 });
		assert.equal(outdentTarget(doc, section), null);
	});
});
