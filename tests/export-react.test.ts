import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { describe, it } from 'node:test';
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import {
	addNode,
	createDocument,
	exportReactProject,
	setStyle,
	updateProps,
	type EidosDocument
} from 'essia-eidos-core';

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

void describe('proyecto React exportado', async () => {
	await it('compila con Vite sin tocarlo (prueba de oro)', async () => {
		const root = mkdtempSync(join(resolve('.'), '.tmp-export-'));
		try {
			for (const file of exportReactProject(sample())) {
				const path = join(root, file.path);
				mkdirSync(dirname(path), { recursive: true });
				writeFileSync(path, file.content);
			}
			symlinkSync(resolve('node_modules'), join(root, 'node_modules'), 'dir');
			const output = await build({
				root,
				configFile: false,
				logLevel: 'silent',
				plugins: [react()],
				build: { outDir: join(root, 'dist'), write: false, minify: false }
			});
			const bundles = Array.isArray(output) ? output : [output];
			const chunks = bundles.flatMap((b) => ('output' in b ? b.output : []));
			const names = chunks.map((o) => o.fileName);
			assert.ok(names.includes('index.html'));
			assert.ok(names.some((n) => n.endsWith('.css')));
			const js = chunks
				.filter((o) => o.fileName.endsWith('.js') && 'code' in o)
				.map((o) => ('code' in o ? o.code : ''))
				.join('\n');
			assert.ok(js.includes('Hola {mundo}'));
			assert.ok(js.includes('mailto:hola@example.com'));
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});
});
