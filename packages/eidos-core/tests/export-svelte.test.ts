import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
	addNode,
	crc32,
	createDocument,
	createZip,
	exportSvelteComponent,
	exportSvelteProject,
	packageName,
	setStyle,
	updateProps,
	type EidosDocument
} from '../src/index.ts';

function sample(): EidosDocument {
	let doc = createDocument('Mi página {de} prueba');
	const s = addNode(doc, doc.root, 'section');
	doc = s.doc;
	const h = addNode(doc, s.id, 'heading');
	doc = updateProps(h.doc, h.id, { text: 'Hola {nombre} <b>' });
	doc = setStyle(doc, h.id, 'tablet', 'font-size', '40px');
	const b = addNode(doc, s.id, 'button');
	doc = b.doc;
	const img = addNode(doc, s.id, 'image');
	return updateProps(img.doc, img.id, { src: 'foto.webp', alt: 'Una {foto}' });
}

/** Lee un ZIP sin compresión: nombre → texto. */
function readZip(bytes: Uint8Array): Map<string, string> {
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	const decoder = new TextDecoder();
	const end = bytes.length - 22;
	assert.equal(view.getUint32(end, true), 0x06054b50);
	const count = view.getUint16(end + 10, true);
	let at = view.getUint32(end + 16, true);
	const files = new Map<string, string>();
	for (let i = 0; i < count; i++) {
		assert.equal(view.getUint32(at, true), 0x02014b50);
		const crc = view.getUint32(at + 16, true);
		const size = view.getUint32(at + 20, true);
		const nameLength = view.getUint16(at + 28, true);
		const local = view.getUint32(at + 42, true);
		const name = decoder.decode(bytes.subarray(at + 46, at + 46 + nameLength));
		const start = local + 30 + view.getUint16(local + 26, true);
		const data = bytes.subarray(start, start + size);
		assert.equal(crc32(data), crc, `CRC de ${name}`);
		files.set(name, decoder.decode(data));
		at += 46 + nameLength;
	}
	return files;
}

void describe('exportar a Svelte', async () => {
	await it('es determinista', () => {
		assert.equal(exportSvelteComponent(sample()), exportSvelteComponent(sample()));
		assert.deepEqual(exportSvelteProject(sample()), exportSvelteProject(sample()));
	});

	await it('escapa llaves y HTML para que el texto no sea código de Svelte', () => {
		const component = exportSvelteComponent(sample());
		assert.match(component, /Hola &#123;nombre&#125; &lt;b&gt;/);
		assert.match(component, /alt="Una &#123;foto&#125;"/);
		assert.doesNotMatch(component.split('<style>')[0], /\{|\}/);
	});

	await it('pone los estilos globales con :global y los de cada bloque con media queries', () => {
		const component = exportSvelteComponent(sample());
		assert.match(component, /:global\(body\)/);
		assert.match(component, /:global\(a\) \{\n\s*text-decoration: none;/);
		assert.match(component, /@media \(min-width: 768px\)/);
		assert.match(component, /font-size: 40px;/);
	});

	await it('el proyecto trae lo necesario para npm install y npm run dev', () => {
		const files = exportSvelteProject(sample());
		assert.deepEqual(
			files.map((f) => f.path),
			['README.md', 'index.html', 'package.json', 'src/App.svelte', 'src/main.js', 'vite.config.js']
		);
		const pkg = JSON.parse(files.find((f) => f.path === 'package.json')!.content) as {
			name: string;
			scripts: Record<string, string>;
		};
		assert.equal(pkg.name, 'mi-pagina-de-prueba');
		assert.equal(pkg.scripts.build, 'vite build');
		assert.match(
			files.find((f) => f.path === 'index.html')!.content,
			/<title>Mi página \{de\} prueba<\/title>/
		);
	});

	await it('packageName da un nombre npm válido', () => {
		assert.equal(packageName('  Café & Té!  '), 'cafe-te');
		assert.equal(packageName('***'), 'pagina');
		assert.ok(packageName('a'.repeat(100)).length <= 60);
	});
});

void describe('ZIP', async () => {
	await it('guarda los archivos tal cual, con CRC correcto', () => {
		const zip = createZip([
			{ path: 'pagina/README.md', content: 'hola ñandú' },
			{ path: 'pagina/src/App.svelte', content: '<main></main>' }
		]);
		const files = readZip(zip);
		assert.equal(files.get('pagina/README.md'), 'hola ñandú');
		assert.equal(files.get('pagina/src/App.svelte'), '<main></main>');
	});

	await it('es determinista', () => {
		const entries = exportSvelteProject(sample());
		assert.deepEqual(createZip(entries), createZip(entries));
	});

	await it('rechaza rutas que salen de la carpeta', () => {
		for (const path of ['../x', '/etc/x', 'a//b', 'a\\b', 'a/./b', '']) {
			assert.throws(() => createZip([{ path, content: '' }]), /Ruta no válida/);
		}
	});

	await it('crc32 coincide con el valor conocido', () => {
		assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
	});
});
