/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { escapeHtml, exportCss, safeImageSrc, safeUrl } from './export-html.ts';
import { isNodeId, type EidosDocument, type EidosNode } from './model.ts';
import { packageName, type ExportedFile } from './export-svelte.ts';

/** Versiones con las que se probó el proyecto exportado. */
export const REACT_PROJECT_VERSIONS = {
	react: '^19.3.1',
	'react-dom': '^19.3.1',
	vite: '^8.3.8',
	'@vitejs/plugin-react': '^6.3.1'
} as const;

/**
 * Un texto como expresión de JSX: `{"..."}`. Así ningún carácter del texto
 * (llaves, etiquetas, entidades) se interpreta como código.
 */
function jsxString(value: string): string {
	return `{${JSON.stringify(value)}}`;
}

function className(node: EidosNode): string {
	if (!isNodeId(node.id)) throw new Error('Id de bloque no válido.');
	return `e-${node.id}`;
}

function renderNode(doc: EidosDocument, node: EidosNode, depth: number): string {
	const pad = '  '.repeat(depth);
	const cls = `className="${className(node)}"`;
	const text = node.props.text ? jsxString(node.props.text) : '';
	const wrap = (tag: string) => {
		const inner = node.children.map((id) => renderNode(doc, doc.nodes[id], depth + 1)).join('\n');
		return inner ? `${pad}<${tag} ${cls}>\n${inner}\n${pad}</${tag}>` : `${pad}<${tag} ${cls} />`;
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
			return `${pad}<h${level} ${cls}>${text}</h${level}>`;
		}
		case 'text':
			return `${pad}<p ${cls}>${text}</p>`;
		case 'button':
			return `${pad}<a ${cls} href=${jsxString(safeUrl(node.props.href))}>${text}</a>`;
		case 'image':
			return `${pad}<img ${cls} src=${jsxString(safeImageSrc(node.props.src))} alt=${jsxString(node.props.alt ?? '')} />`;
	}
}

/**
 * La página como componente de React (JSX) sin estado. Los estilos van en
 * `App.css`, el mismo CSS que la exportación a HTML. El resultado es determinista.
 */
export function exportReactComponent(doc: EidosDocument): string {
	const body = renderNode(doc, doc.nodes[doc.root], 2);
	return [
		'// Generado con ESSIA Eidos',
		"import './App.css';",
		'',
		'export default function App() {',
		'  return (',
		body,
		'  );',
		'}',
		''
	].join('\n');
}

/**
 * Proyecto mínimo con Vite y React: `npm install` y `npm run dev`.
 * Rutas con barras normales, en orden fijo.
 */
export function exportReactProject(doc: EidosDocument): ExportedFile[] {
	const pkg = {
		name: packageName(doc.title),
		private: true,
		version: '0.0.0',
		type: 'module',
		scripts: { dev: 'vite', build: 'vite build', preview: 'vite preview' },
		dependencies: {
			react: REACT_PROJECT_VERSIONS.react,
			'react-dom': REACT_PROJECT_VERSIONS['react-dom']
		},
		devDependencies: {
			'@vitejs/plugin-react': REACT_PROJECT_VERSIONS['@vitejs/plugin-react'],
			vite: REACT_PROJECT_VERSIONS.vite
		}
	};
	return [
		{
			path: 'README.md',
			content: [
				`# ${doc.title.replace(/[\r\n]+/g, ' ')}`,
				'',
				'Página creada con ESSIA Eidos y exportada como proyecto de React con Vite.',
				'',
				'```sh',
				'npm install',
				'npm run dev     # verla mientras la editas',
				'npm run build   # genera la carpeta dist/ para publicar',
				'```',
				'',
				'La página está en `src/App.jsx` y sus estilos en `src/App.css`.',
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
				'    <div id="root"></div>',
				'    <script type="module" src="/src/main.jsx"></script>',
				'  </body>',
				'</html>',
				''
			].join('\n')
		},
		{ path: 'package.json', content: JSON.stringify(pkg, null, '\t') + '\n' },
		{ path: 'src/App.css', content: exportCss(doc) },
		{ path: 'src/App.jsx', content: exportReactComponent(doc) },
		{
			path: 'src/main.jsx',
			content: [
				"import { StrictMode } from 'react';",
				"import { createRoot } from 'react-dom/client';",
				"import App from './App.jsx';",
				'',
				"createRoot(document.getElementById('root')).render(",
				'  <StrictMode>',
				'    <App />',
				'  </StrictMode>',
				');',
				''
			].join('\n')
		},
		{
			path: 'vite.config.js',
			content: [
				"import { defineConfig } from 'vite';",
				"import react from '@vitejs/plugin-react';",
				'',
				'export default defineConfig({',
				'\tplugins: [react()]',
				'});',
				''
			].join('\n')
		}
	];
}
