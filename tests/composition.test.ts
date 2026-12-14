import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
	addNode,
	createDocument,
	exportStandaloneHtml,
	isSafeStyleValue,
	parseDocument,
	serializeDocument,
	updateProps
} from 'essia-eidos-core';
import {
	applyLayout,
	currentLayout,
	insertTemplate,
	isColumnsContainer,
	TEMPLATES
} from '../src/lib/editor/compositions.ts';
import { placeNew, resolvedStyle, spotFor } from '../src/lib/editor/placement.ts';
import { canvasDrop, type Layout } from '../src/lib/editor/canvas-drop.ts';
import { brumaDocument } from '../src/lib/editor/demo.ts';
import { FONTS, spotAfter, stepSize } from '../src/lib/editor/presets.ts';

function withImage() {
	// Lienzo vacío: soltar una foto crea una sección vertical con la foto.
	const doc = createDocument('x');
	const placed = placeNew(doc, spotFor(doc, null, 'image'), 'image');
	const section = placed.doc.nodes.root.children[0];
	return { doc: placed.doc, section, image: placed.id };
}

void describe('composiciones', async () => {
	await it('una imagen en el lienzo vacío crea una sección vertical', () => {
		const { doc, section, image } = withImage();
		assert.equal(doc.nodes[section].type, 'section');
		assert.deepEqual(doc.nodes[section].children, [image]);
		assert.equal(currentLayout(doc, section), 'vertical');
	});

	await it('pasar a dos columnas deja todo a la izquierda y la derecha vacía', () => {
		const { doc, section, image } = withImage();
		const two = applyLayout(doc, section, 'columns2');
		const [left, right] = two.nodes[section].children;
		assert.deepEqual(two.nodes[left].children, [image]);
		assert.deepEqual(two.nodes[right].children, []);
		assert.ok(isColumnsContainer(two, section));
		assert.equal(currentLayout(two, section), 'columns2');
		// en celular se apila; desde tablet, dos columnas
		assert.equal(two.nodes[section].style.base?.['grid-template-columns'], '1fr');
		assert.equal(two.nodes[section].style.tablet?.['grid-template-columns'], 'repeat(2, 1fr)');
	});

	await it('de tres a dos columnas no pierde nada y de columnas a vertical las deshace', () => {
		const { doc, section } = withImage();
		let three = applyLayout(doc, section, 'columns3');
		const third = three.nodes[section].children[2];
		three = addNode(three, third, 'text').doc;
		const two = applyLayout(three, section, 'columns2');
		const [, right] = two.nodes[section].children;
		assert.equal(two.nodes[right].children.length, 1);
		const vertical = applyLayout(two, section, 'vertical');
		const kinds = vertical.nodes[section].children.map((c) => vertical.nodes[c].type);
		assert.deepEqual(kinds, ['image', 'text']);
		assert.equal(vertical.nodes[section].style.tablet, undefined);
	});

	await it('cada plantilla deja bloques normales y se exporta', () => {
		for (const template of TEMPLATES) {
			const result = insertTemplate(createDocument('x'), 'root', undefined, template.kind);
			const html = exportStandaloneHtml(result.doc);
			assert.match(html, /<section/, template.kind);
			assert.deepEqual(parseDocument(serializeDocument(result.doc)), result.doc);
		}
		const imageText = insertTemplate(createDocument('x'), 'root', undefined, 'text-image');
		const [left, right] = imageText.doc.nodes[imageText.id].children;
		assert.equal(imageText.doc.nodes[imageText.doc.nodes[right].children[0]].type, 'image');
		assert.equal(imageText.doc.nodes[imageText.doc.nodes[left].children[0]].type, 'heading');
	});
});

void describe('dónde cae un bloque nuevo', async () => {
	await it('en una sección con columnas va a la primera columna vacía', () => {
		const { doc, section } = withImage();
		const two = applyLayout(doc, section, 'columns2');
		const spot = spotFor(two, section, 'heading');
		assert.equal(spot.parent, two.nodes[section].children[1]);
	});

	await it('una sección nueva va después de la sección del bloque elegido', () => {
		const { doc, image } = withImage();
		const other = insertTemplate(doc, 'root', undefined, 'vertical').doc;
		const spot = spotFor(other, image, 'section');
		assert.deepEqual(spot, { parent: 'root', index: 1 });
	});

	await it('el color hereda de móvil a computadora', () => {
		const doc = brumaDocument('');
		const heading = Object.values(doc.nodes).find((n) => n.props.text === 'Café entre nubes.');
		assert.equal(resolvedStyle(heading, 'desktop', 'color'), '#1f3a2a');
		assert.equal(resolvedStyle(heading, 'base', 'font-size'), '52px');
		assert.equal(resolvedStyle(heading, 'desktop', 'font-size'), '96px');
	});
});

void describe('tipos de letra', async () => {
	await it('cada tipo de letra es un valor que se puede guardar y abrir', () => {
		for (const font of FONTS) assert.ok(isSafeStyleValue(font.value), font.label);
	});

	await it('la letra clásica no se queda en Times: prueba antes letras de libro de cada sistema', () => {
		const classic = FONTS.find((f) => f.label === 'Clásica')!.value;
		assert.doesNotMatch(classic, /^Georgia|Times/);
		assert.match(classic, /serif$/);
	});

	await it('Bruma usa la letra clásica del menú, así sale marcada al elegir un título', () => {
		const classic = FONTS.find((f) => f.label === 'Clásica')!.value;
		const doc = brumaDocument('');
		const heading = Object.values(doc.nodes).find((n) => n.props.text === 'Café entre nubes.');
		assert.equal(resolvedStyle(heading, 'base', 'font-family'), classic);
	});
});

void describe('arrastrar en el lienzo', async () => {
	// Dos columnas: izquierda con dos bloques, derecha vacía.
	function scene() {
		let doc = createDocument('x');
		const s = insertTemplate(doc, 'root', undefined, 'columns2');
		doc = s.doc;
		const [left, right] = doc.nodes[s.id].children;
		const a = addNode(doc, left, 'heading');
		doc = a.doc;
		const b = addNode(doc, left, 'text');
		doc = updateProps(b.doc, b.id, { text: 'b' });
		const layout: Layout = {
			root: { x: 0, y: 0, w: 1000, h: 600 },
			[s.id]: { x: 0, y: 0, w: 1000, h: 400 },
			[left]: { x: 20, y: 20, w: 470, h: 360 },
			[right]: { x: 510, y: 20, w: 470, h: 360 },
			[a.id]: { x: 20, y: 20, w: 470, h: 100 },
			[b.id]: { x: 20, y: 140, w: 470, h: 60 }
		};
		return { doc, layout, section: s.id, left, right, a: a.id, b: b.id };
	}

	await it('suelta en la columna vacía', () => {
		const { doc, layout, right, a } = scene();
		const drop = canvasDrop(doc, layout, 700, 200, { id: a, type: 'heading' });
		assert.equal(drop?.parent, right);
		assert.equal(drop?.index, 0);
	});

	await it('reordena dentro de la misma columna según la altura', () => {
		const { doc, layout, left, b } = scene();
		const drop = canvasDrop(doc, layout, 100, 30, { id: b, type: 'text' });
		assert.equal(drop?.parent, left);
		assert.equal(drop?.index, 0);
	});

	await it('no deja soltar una sección dentro de sí misma: va entre secciones', () => {
		const { doc, layout, section } = scene();
		const drop = canvasDrop(doc, layout, 500, 500, { id: section, type: 'section' });
		assert.equal(drop?.parent, 'root');
	});

	await it('debajo de todo, un bloque va a la sección más cercana', () => {
		const { doc, layout, section } = scene();
		const drop = canvasDrop(doc, layout, 700, 590, { id: null, type: 'button' });
		assert.ok(drop);
		assert.notEqual(drop.parent, 'root');
		assert.ok(doc.nodes[section].children.includes(drop.parent));
	});

	await it('en una página vacía, lo que se suelta va a la página (y luego a su sección)', () => {
		const doc = createDocument('x');
		const drop = canvasDrop(doc, { root: { x: 0, y: 0, w: 800, h: 600 } }, 400, 300, {
			id: null,
			type: 'image'
		});
		assert.equal(drop?.parent, 'root');
		const placed = placeNew(doc, { parent: 'root', index: drop?.index }, 'image');
		const section = placed.doc.nodes.root.children[0];
		assert.equal(placed.doc.nodes[section].type, 'section');
		assert.deepEqual(placed.doc.nodes[section].children, [placed.id]);
	});
});

void describe('poner un bloque justo debajo del elegido', async () => {
	await it('debajo de un texto, en su misma columna', () => {
		const doc = brumaDocument('');
		const heading = Object.values(doc.nodes).find((n) => n.props.text === 'Café entre nubes.');
		assert.ok(heading);
		const spot = spotAfter(doc, heading.id, 'button');
		const parent = doc.nodes[spot.parent];
		assert.equal(parent.children[(spot.index ?? 0) - 1], heading.id);
	});

	await it('debajo de una columna, dentro de la columna (no la parte)', () => {
		const { doc } = withImage();
		const columns = applyLayout(doc, doc.nodes.root.children[0], 'columns2');
		const column = columns.nodes[columns.nodes.root.children[0]].children[1];
		assert.deepEqual(spotAfter(columns, column, 'text'), { parent: column });
	});

	await it('una sección nueva va después de la sección', () => {
		const { doc, section } = withImage();
		assert.deepEqual(spotAfter(doc, section, 'section'), { parent: 'root', index: 1 });
	});
});

void describe('ejemplo Bruma', async () => {
	await it('es un proyecto válido con portada en dos columnas y la imagen a la derecha', () => {
		const doc = brumaDocument('data:image/webp;base64,AAAA');
		assert.deepEqual(parseDocument(serializeDocument(doc)), doc);
		const hero = doc.nodes.root.children[1];
		assert.equal(currentLayout(doc, hero), 'columns2');
		const [, right] = doc.nodes[hero].children;
		assert.equal(doc.nodes[doc.nodes[right].children[0]].type, 'image');
		const html = exportStandaloneHtml(doc);
		assert.match(html, /Café entre nubes\./);
		assert.match(html, /data:image\/webp;base64,AAAA/);
	});
});

void describe('tamaños', async () => {
	await it('sube y baja de a poco y nunca baja de 8 px', () => {
		assert.equal(stepSize('20px', 16, 2), '22px');
		assert.equal(stepSize(undefined, 16, -2), '14px');
		assert.equal(stepSize('2rem', 32, 2), '34px');
		assert.equal(stepSize('9px', 16, -4), '8px');
	});
});
