import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runInNewContext } from 'node:vm';
import { addNode, createDocument } from 'essia-eidos-core';
import { PREVIEW_SHELL, previewUpdate } from '../src/lib/editor/preview.ts';
import { flattenTree, nodeLabel, VIEWPORTS } from '../src/lib/editor/labels.ts';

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
	await it('marca cada bloque, deja escribir en el texto elegido y trae el script de selección', () => {
		const { doc, heading } = sample();
		const update = previewUpdate(doc, heading);
		assert.match(update.html, /data-eidos-id="n2"/);
		assert.match(update.highlight, /\[data-eidos-id="n2"\]/);
		assert.match(PREVIEW_SHELL, /postMessage/);
		assert.equal(update.selected, 'n2');
	});

	await it('en vista previa no marca nada para editar', () => {
		const { doc, heading } = sample();
		const update = previewUpdate(doc, heading, true);
		assert.equal(update.highlight, '');
		assert.equal(update.preview, true);
	});

	await it('las zonas vacías dicen «Añadir aquí» solo en el editor', () => {
		assert.match(PREVIEW_SHELL, /Añadir aquí/);
		assert.match(PREVIEW_SHELL, /html:not\(\.eidos-preview\)/);
	});

	await it('bloquea la red dentro del lienzo con una política de contenido', () => {
		assert.match(PREVIEW_SHELL, /Content-Security-Policy/);
		assert.match(PREVIEW_SHELL, /default-src 'none'/);
	});

	await it('el lienzo solo acepta cambios de la ventana del editor', () => {
		assert.match(PREVIEW_SHELL, /event\.source !== parent/);
	});

	await it('responde a la app aunque esta empiece a escuchar tarde', () => {
		// La página llega del servidor: el lienzo avisa «listo» antes de que la
		// app escuche. Al preguntarle, debe volver a avisar y luego pintar.
		const script = /<script>([\s\S]*)<\/script>/.exec(PREVIEW_SHELL)?.[1] ?? '';
		const elements: Record<string, { textContent: string; innerHTML: string }> = {};
		const element = (id: string) => (elements[id] ??= { textContent: '', innerHTML: '' });
		const sent: unknown[] = [];
		const listeners: ((event: { source: unknown; data: unknown }) => void)[] = [];
		const parent = { postMessage: (data: unknown) => sent.push(data) };
		const documentElement = { classList: { toggle: () => {} }, addEventListener: () => {} };
		const document = {
			getElementById: element,
			addEventListener: () => {},
			querySelectorAll: () => [],
			documentElement
		};
		const addEventListener = (_type: string, fn: (typeof listeners)[number]) => {
			if (_type === 'message') listeners.push(fn);
		};
		runInNewContext(script, {
			document,
			addEventListener,
			parent,
			Element: class {},
			requestAnimationFrame: () => 0
		});
		sent.length = 0;
		const dispatch = (data: unknown) => {
			for (const fn of listeners) fn({ source: parent, data });
		};
		dispatch({ type: 'eidos-ping' });
		assert.equal(JSON.stringify(sent), JSON.stringify([{ type: 'eidos-ready' }]));
		const { doc } = sample();
		dispatch(previewUpdate(doc, null));
		assert.match(element('eidos-content').innerHTML, /data-eidos-id="n2"/);
	});

	await it('un cambio de selección no cambia el marcado (no recarga)', () => {
		const { doc, heading, text } = sample();
		assert.equal(previewUpdate(doc, heading).html, previewUpdate(doc, text).html);
	});

	await it('ignora un id elegido que no tenga forma de id', () => {
		const update = previewUpdate(sample().doc, '"]{}*{display:none}');
		assert.equal(update.highlight, '');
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

void describe('nombre de archivo', async () => {
	await it('quita tildes y símbolos', async () => {
		const { fileSlug } = await import('../src/lib/editor/files.ts');
		assert.equal(fileSlug('Página de Señora Ñoño!'), 'pagina-de-senora-nono');
		assert.equal(fileSlug('***'), 'pagina');
	});
});
