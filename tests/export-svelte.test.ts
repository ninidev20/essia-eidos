import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { describe, it } from 'node:test';
import { compile } from 'svelte/compiler';
import { build } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import {
	addNode,
	createDocument,
	exportSvelteComponent,
	exportSvelteProject,
	setStyle,
	updateProps,
	type EidosDocument
} from '@essia/eidos-core';

/** Página de muestra con todos los tipos de bloque. */
function sample(): EidosDocument {
	let doc = createDocument('Página de muestra {Eidos}');
	const s = addNode(doc, doc.root, 'section');
	doc = setStyle(s.doc, s.id, 'desktop', 'padding', '96px 48px');
	const stack = addNode(doc, s.id, 'stack');
	doc = stack.doc;
	const h = addNode(doc, stack.id, 'heading');
	doc = updateProps(h.doc, h.id, { text: 'Hola {mundo}', level: 2 });
	const t = addNode(doc, stack.id, 'text');
	doc = updateProps(t.doc, t.id, { text: 'Texto con <etiquetas> & "comillas"' });
	const b = addNode(doc, stack.id, 'button');
	doc = b.doc;
	const b2 = addNode(doc, stack.id, 'button');
	doc = updateProps(b2.doc, b2.id, { text: 'Escríbenos', href: 'mailto:hola@example.com' });
	const img = addNode(doc, stack.id, 'image');
	return updateProps(img.doc, img.id, { src: 'foto.webp', alt: 'Una foto' });
}

void describe('proyecto Svelte exportado', async () => {
	await it('el componente compila con Svelte sin errores ni avisos', () => {
		const result = compile(exportSvelteComponent(sample()), { filename: 'App.svelte' });
		assert.deepEqual(
			result.warnings.map((w) => w.code),
			[]
		);
		assert.match(result.css?.code ?? '', /@media \(min-width: 1200px\)/);
	});

	await it('compila con Vite sin tocarlo (prueba de oro)', async () => {
		const root = mkdtempSync(join(resolve('.'), '.tmp-export-'));
		try {
			for (const file of exportSvelteProject(sample())) {
				const path = join(root, file.path);
				mkdirSync(dirname(path), { recursive: true });
				writeFileSync(path, file.content);
			}
			symlinkSync(resolve('node_modules'), join(root, 'node_modules'), 'dir');
			const output = await build({
				root,
				configFile: false,
				logLevel: 'silent',
				plugins: [svelte()],
				build: { outDir: join(root, 'dist'), write: false }
			});
			const bundles = Array.isArray(output) ? output : [output];
			const names = bundles.flatMap((b) => ('output' in b ? b.output.map((o) => o.fileName) : []));
			assert.ok(names.includes('index.html'));
			assert.ok(names.some((n) => n.endsWith('.js')));
			assert.ok(names.some((n) => n.endsWith('.css')));
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});
});
