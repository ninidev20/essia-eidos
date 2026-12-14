/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import {
	isNodeId,
	BREAKPOINTS,
	type Breakpoint,
	type EidosDocument,
	type EidosNode,
	type StyleMap
} from './model.ts';

export interface ExportOptions {
	/** Añade data-eidos-id a cada bloque (solo para la vista del editor). */
	editorIds?: boolean;
	/** Escapa también { y } para que el marcado sirva dentro de un componente Svelte. */
	svelte?: boolean;
}

export function escapeHtml(value: string): string {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&#39;');
}

/** Como escapeHtml, y además { y }, que en Svelte abren una expresión. */
export function escapeSvelte(value: string): string {
	return escapeHtml(value).replaceAll('{', '&#123;').replaceAll('}', '&#125;');
}

/** Solo deja pasar enlaces http(s), mailto, tel, anclas y rutas relativas. */
export function safeUrl(value: string | undefined): string {
	const url = (value ?? '').trim();
	if (!url) return '#';
	if (/^(https?:|mailto:|tel:)/i.test(url)) return url;
	if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return '#';
	return url;
}

const IMAGE_DATA_URL = /^data:image\/(png|jpeg|webp|gif|avif);base64,[a-z0-9+/=]+$/i;

/** Para imágenes: lo mismo que safeUrl, más imágenes locales como data URL. */
export function safeImageSrc(value: string | undefined): string {
	const src = (value ?? '').trim();
	if (IMAGE_DATA_URL.test(src)) return src;
	return safeUrl(src);
}

function className(node: EidosNode): string {
	// El id ya se valida al abrir un archivo; esto es una segunda barrera.
	if (!isNodeId(node.id)) throw new Error('Id de bloque no válido.');
	return `e-${node.id}`;
}

function renderNode(
	doc: EidosDocument,
	node: EidosNode,
	options: ExportOptions,
	depth: number
): string {
	const pad = '  '.repeat(depth);
	const cls = `class="${className(node)}"`;
	const esc = options.svelte ? escapeSvelte : escapeHtml;
	const data = options.editorIds ? ` data-eidos-id="${esc(node.id)}"` : '';
	const text = esc(node.props.text ?? '');
	const children = () =>
		node.children.map((id) => renderNode(doc, doc.nodes[id], options, depth + 1)).join('\n');
	const wrap = (tag: string) => {
		const inner = children();
		return inner
			? `${pad}<${tag} ${cls}${data}>\n${inner}\n${pad}</${tag}>`
			: `${pad}<${tag} ${cls}${data}></${tag}>`;
	};
	switch (node.type) {
		case 'page':
			return wrap('main');
		case 'section':
			return wrap('section');
		case 'stack':
			return wrap('div');
		case 'heading': {
			const level = [1, 2, 3].includes(node.props.level ?? 1) ? (node.props.level ?? 1) : 1;
			return `${pad}<h${level} ${cls}${data}>${text}</h${level}>`;
		}
		case 'text':
			return `${pad}<p ${cls}${data}>${text}</p>`;
		case 'button': {
			const href = safeUrl(node.props.href);
			// Un botón sin enlace todavía apunta a «#»; en Svelte eso es solo un aviso.
			const ignore =
				options.svelte && href === '#'
					? `${pad}<!-- svelte-ignore a11y_invalid_attribute -->\n`
					: '';
			return `${ignore}${pad}<a ${cls}${data} href="${esc(href)}">${text}</a>`;
		}
		case 'image':
			return `${pad}<img ${cls}${data} src="${esc(safeImageSrc(node.props.src))}" alt="${esc(node.props.alt ?? '')}">`;
	}
}

function ordered(doc: EidosDocument): EidosNode[] {
	const out: EidosNode[] = [];
	const visit = (id: string) => {
		const node = doc.nodes[id];
		out.push(node);
		node.children.forEach(visit);
	};
	visit(doc.root);
	return out;
}

function rule(selector: string, style: StyleMap, indent: string): string {
	const body = Object.entries(style)
		.sort(([a], [b]) => a.localeCompare(b))
		.map(([prop, value]) => `${indent}  ${prop}: ${value};`)
		.join('\n');
	return `${indent}${selector} {\n${body}\n${indent}}`;
}

function stylesFor(nodes: EidosNode[], breakpoint: Breakpoint, indent: string): string[] {
	return nodes
		.filter((n) => n.style[breakpoint] && Object.keys(n.style[breakpoint] ?? {}).length)
		.map((n) => rule(`.${className(n)}`, n.style[breakpoint] as StyleMap, indent));
}

/** Reglas de cada bloque, móvil primero, con media queries para tablet y escritorio. */
export function exportBlockCss(doc: EidosDocument): string[] {
	const nodes = ordered(doc);
	const blocks = stylesFor(nodes, 'base', '');
	for (const bp of ['tablet', 'desktop'] as const) {
		const rules = stylesFor(nodes, bp, '  ');
		if (rules.length) {
			blocks.push(`@media (min-width: ${BREAKPOINTS[bp]}px) {\n${rules.join('\n')}\n}`);
		}
	}
	return blocks;
}

export function exportCss(doc: EidosDocument): string {
	const blocks: string[] = [
		'*, *::before, *::after {\n  box-sizing: border-box;\n}',
		'body {\n  margin: 0;\n  font-family: system-ui, sans-serif;\n}',
		'img {\n  display: block;\n}',
		// Los enlaces de Eidos son botones: sin el subrayado que pone el navegador.
		'a {\n  text-decoration: none;\n}',
		...exportBlockCss(doc)
	];
	return blocks.join('\n\n') + '\n';
}

export function exportHtml(
	doc: EidosDocument,
	options: ExportOptions = {}
): { html: string; css: string } {
	return {
		html: renderNode(doc, doc.nodes[doc.root], options, 0) + '\n',
		css: exportCss(doc)
	};
}

/** Un solo archivo index.html con el CSS dentro, listo para abrir o publicar. */
export function exportStandaloneHtml(doc: EidosDocument, options: ExportOptions = {}): string {
	const { html, css } = exportHtml(doc, options);
	const indented = html
		.trimEnd()
		.split('\n')
		.map((l) => '    ' + l)
		.join('\n');
	const styles = css
		.trimEnd()
		.split('\n')
		.map((l) => (l ? '      ' + l : l))
		.join('\n');
	return [
		'<!doctype html>',
		'<html lang="es">',
		'  <head>',
		'    <meta charset="utf-8">',
		'    <meta name="viewport" content="width=device-width, initial-scale=1">',
		'    <meta name="generator" content="ESSIA Eidos">',
		`    <title>${escapeHtml(doc.title)}</title>`,
		'    <style>',
		styles,
		'    </style>',
		'  </head>',
		'  <body>',
		indented,
		'  </body>',
		'</html>',
		''
	].join('\n');
}
