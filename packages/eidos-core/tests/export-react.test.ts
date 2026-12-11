import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
	addNode,
	createDocument,
	exportCss,
	exportReactComponent,
	exportReactProject,
	setStyle,
	updateProps,
	type EidosDocument
} from '../src/index.ts';

function sample(): EidosDocument {
	let doc = createDocument('Mi página {de} prueba');
	const s = addNode(doc, doc.root, 'section');
	doc = s.doc;
	const h = addNode(doc, s.id, 'heading');
	doc = updateProps(h.doc, h.id, { text: 'Hola {nombre} <b> & "tú"' });
	doc = setStyle(doc, h.id, 'tablet', 'font-size', '40px');
	const b = addNode(doc, s.id, 'button');
	doc = updateProps(b.doc, b.id, { text: 'Ir', href: 'javascript:alert(1)' });
	const img = addNode(doc, s.id, 'image');
	return updateProps(img.doc, img.id, { src: 'foto.webp', alt: 'Una {foto}' });
}

void describe('exportar a React', async () => {
	await it('es determinista', () => {
		assert.equal(exportReactComponent(sample()), exportReactComponent(sample()));
		assert.deepEqual(exportReactProject(sample()), exportReactProject(sample()));
	});

	await it('el texto va como cadena de JavaScript, nunca como JSX', () => {
		const jsx = exportReactComponent(sample());
		assert.ok(jsx.includes(`{${JSON.stringify('Hola {nombre} <b> & "tú"')}}`));
		assert.ok(jsx.includes(`alt={${JSON.stringify('Una {foto}')}}`));
	});

	await it('usa className y no deja pasar enlaces javascript:', () => {
		const jsx = exportReactComponent(sample());
		assert.ok(!/\sclass=/.test(jsx));
		assert.match(jsx, /className="e-/);
		assert.ok(!jsx.includes('javascript:'));
		assert.ok(jsx.includes('href={"#"}'));
	});

	await it('los estilos son los mismos que en la exportación a HTML', () => {
		const css = exportReactProject(sample()).find((f) => f.path === 'src/App.css');
		assert.equal(css?.content, exportCss(sample()));
		assert.match(css?.content ?? '', /@media \(min-width: 768px\)/);
	});

	await it('trae los archivos de un proyecto Vite + React en orden fijo', () => {
		const files = exportReactProject(sample());
		assert.deepEqual(
			files.map((f) => f.path),
			[
				'README.md',
				'index.html',
				'package.json',
				'src/App.css',
				'src/App.jsx',
				'src/main.jsx',
				'vite.config.js'
			]
		);
		const pkg = JSON.parse(files.find((f) => f.path === 'package.json')?.content ?? '{}') as {
			name: string;
			dependencies: Record<string, string>;
		};
		assert.equal(pkg.name, 'mi-pagina-de-prueba');
		assert.ok(pkg.dependencies.react);
	});
});
