/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { escapeHtml, exportBlockCss, exportHtml } from './export-html.ts';
import type { EidosDocument } from './model.ts';

export interface ExportedFile {
	path: string;
	content: string;
}

/** Versiones con las que se probó el proyecto exportado. */
export const SVELTE_PROJECT_VERSIONS = {
	svelte: '^5.57.3',
	vite: '^8.3.8',
	'@sveltejs/vite-plugin-svelte': '^7.3.1'
} as const;

const GLOBAL_CSS = [
	':global(*, *::before, *::after) {\n  box-sizing: border-box;\n}',
	':global(body) {\n  margin: 0;\n  font-family: system-ui, sans-serif;\n}',
	':global(img) {\n  display: block;\n}',
	':global(a) {\n  text-decoration: none;\n}'
];

function indent(text: string, pad: string): string {
	return text
		.split('\n')
		.map((line) => (line ? pad + line : line))
		.join('\n');
}

/**
 * La página como un componente Svelte 5 sin script: marcado y estilos con
 * alcance local. El resultado es determinista.
 */
export function exportSvelteComponent(doc: EidosDocument): string {
	const { html } = exportHtml(doc, { svelte: true });
	const css = [...GLOBAL_CSS, ...exportBlockCss(doc)].join('\n\n');
	return [
		'<!-- Generado con ESSIA Eidos -->',
		html.trimEnd(),
		'',
		'<style>',
		indent(css, '\t'),
		'</style>',
		''
	].join('\n');
}

/** Nombre de paquete npm válido a partir del título. */
export function packageName(title: string): string {
	const slug = title
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 60)
		.replace(/-+$/, '');
	return slug || 'pagina';
}

/**
 * Proyecto mínimo con Vite y Svelte 5: `npm install` y `npm run dev`.
 * Rutas con barras normales, en orden fijo.
 */
export function exportSvelteProject(doc: EidosDocument): ExportedFile[] {
	const name = packageName(doc.title);
	const pkg = {
		name,
		private: true,
		version: '0.0.0',
		type: 'module',
		scripts: { dev: 'vite', build: 'vite build', preview: 'vite preview' },
		devDependencies: {
			'@sveltejs/vite-plugin-svelte': SVELTE_PROJECT_VERSIONS['@sveltejs/vite-plugin-svelte'],
			svelte: SVELTE_PROJECT_VERSIONS.svelte,
			vite: SVELTE_PROJECT_VERSIONS.vite
		}
	};
	return [
		{
			path: 'README.md',
			content: [
				`# ${doc.title.replace(/[\r\n]+/g, ' ')}`,
				'',
				'Página creada con ESSIA Eidos y exportada como proyecto de Svelte 5 con Vite.',
				'',
				'```sh',
				'npm install',
				'npm run dev     # verla mientras la editas',
				'npm run build   # genera la carpeta dist/ para publicar',
				'```',
				'',
				'La página está en `src/App.svelte`.',
				''
			].join('\n')
		},
		{
			path: 'index.html',
			content: [
				'<!doctype html>',
				'<html lang="es">',
				'  <head>',
				'    <meta charset="utf-8">',
				'    <meta name="viewport" content="width=device-width, initial-scale=1">',
				'    <meta name="generator" content="ESSIA Eidos">',
				`    <title>${escapeHtml(doc.title)}</title>`,
				'  </head>',
				'  <body>',
				'    <script type="module" src="/src/main.js"></script>',
				'  </body>',
				'</html>',
				''
			].join('\n')
		},
		{ path: 'package.json', content: JSON.stringify(pkg, null, '\t') + '\n' },
		{ path: 'src/App.svelte', content: exportSvelteComponent(doc) },
		{
			path: 'src/main.js',
			content: [
				"import { mount } from 'svelte';",
				"import App from './App.svelte';",
				'',
				'mount(App, { target: document.body });',
				''
			].join('\n')
		},
		{
			path: 'vite.config.js',
			content: [
				"import { defineConfig } from 'vite';",
				"import { svelte } from '@sveltejs/vite-plugin-svelte';",
				'',
				'export default defineConfig({',
				'\tplugins: [svelte()]',
				'});',
				''
			].join('\n')
		}
	];
}
