import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
	addNode,
	createDocument,
	exportHtml,
	exportStandaloneHtml,
	setStyle,
	updateProps,
	type EidosDocument
} from '../src/index.ts';

function sample(): { doc: EidosDocument; heading: string; link: string; image: string } {
	let doc = createDocument('Página <de> prueba');
	const s = addNode(doc, doc.root, 'section');
	doc = s.doc;
	const h = addNode(doc, s.id, 'heading');
	doc = updateProps(h.doc, h.id, { text: 'Hola <mundo> & "amigos"' });
	doc = setStyle(doc, h.id, 'base', 'color', '#222222');
	doc = setStyle(doc, h.id, 'tablet', 'font-size', '40px');
	doc = setStyle(doc, h.id, 'desktop', 'font-size', '56px');
	const b = addNode(doc, s.id, 'button');
	doc = updateProps(b.doc, b.id, { text: 'Entrar', href: 'javascript:alert(1)' });
	const img = addNode(doc, s.id, 'image');
	doc = updateProps(img.doc, img.id, { src: 'foto.webp', alt: 'Una "foto"' });
	return { doc, heading: h.id, link: b.id, image: img.id };
}

void describe('exportar a HTML y CSS', async () => {
	await it('es determinista: el mismo documento da siempre el mismo código', () => {
		const a = exportHtml(sample().doc);
		const b = exportHtml(sample().doc);
		assert.equal(a.html, b.html);
		assert.equal(a.css, b.css);
	});

	await it('escapa el texto y los atributos', () => {
		const { html } = exportHtml(sample().doc);
		assert.match(html, /Hola &lt;mundo&gt; &amp; &quot;amigos&quot;/);
		assert.match(html, /alt="Una &quot;foto&quot;"/);
		assert.doesNotMatch(html, /<mundo>/);
	});

	await it('neutraliza enlaces javascript:', () => {
		const { html } = exportHtml(sample().doc);
		assert.doesNotMatch(html, /javascript:/i);
		assert.match(html, /href="#"/);
	});

	await it('usa etiquetas semánticas', () => {
		const { html } = exportHtml(sample().doc);
		assert.match(html, /<section class="e-n1">/);
		assert.match(html, /<h1 class="e-n2">/);
		assert.match(html, /<a class="e-n3" href="#">Entrar<\/a>/);
		assert.match(html, /<img class="e-n4" src="foto.webp" alt="Una &quot;foto&quot;">/);
	});

	await it('escribe CSS móvil primero con media queries para tablet y escritorio', () => {
		const { css } = exportHtml(sample().doc);
		const base = css.indexOf('.e-n2 {\n  color: #222222;');
		const tablet = css.indexOf('@media (min-width: 768px)');
		const desktop = css.indexOf('@media (min-width: 1200px)');
		assert.ok(base >= 0 && tablet > base && desktop > tablet, css);
		assert.match(css, /@media \(min-width: 768px\) \{\n {2}\.e-n2 \{\n {4}font-size: 40px;/);
	});

	await it('los botones no salen subrayados como un enlace cualquiera', () => {
		const { css } = exportHtml(sample().doc);
		assert.match(css, /\na \{\n {2}text-decoration: none;\n\}/);
	});

	await it('no añade atributos de editor salvo que se pidan', () => {
		const plain = exportHtml(sample().doc).html;
		assert.doesNotMatch(plain, /data-eidos-id/);
		const editor = exportHtml(sample().doc, { editorIds: true }).html;
		assert.match(editor, /data-eidos-id="n2"/);
	});

	await it('genera un archivo HTML completo que se abre sin nada más', () => {
		const file = exportStandaloneHtml(sample().doc);
		assert.match(file, /^<!doctype html>\n<html lang="es">/);
		assert.match(file, /<title>Página &lt;de&gt; prueba<\/title>/);
		assert.match(file, /<style>[\s\S]*\.e-n2[\s\S]*<\/style>/);
		assert.match(file, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
		assert.match(file, /<meta name="generator" content="ESSIA Eidos">/);
	});

	await it('solo usa niveles de título 1 a 3 aunque el dato venga mal', () => {
		const doc = sample().doc;
		const bad = updateProps(doc, 'n2', { level: 9 as never });
		assert.match(exportHtml(bad).html, /<h1 class="e-n2">/);
	});

	await it('acepta imágenes locales como data URL, pero nunca en enlaces', () => {
		const png = 'data:image/png;base64,iVBORw0KGgo=';
		let doc = updateProps(sample().doc, 'n4', { src: png });
		assert.match(exportHtml(doc).html, /src="data:image\/png;base64,iVBORw0KGgo="/);
		doc = updateProps(doc, 'n4', { src: 'data:text/html;base64,PHNjcmlwdD4=' });
		assert.match(exportHtml(doc).html, /<img class="e-n4" src="#"/);
		doc = updateProps(doc, 'n3', { href: png });
		assert.match(exportHtml(doc).html, /<a class="e-n3" href="#">/);
	});
});
