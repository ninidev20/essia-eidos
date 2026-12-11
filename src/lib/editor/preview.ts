import { exportHtml, type EidosDocument } from 'essia-eidos-core';

const CSP =
	"default-src 'none'; img-src data: https:; style-src 'unsafe-inline'; script-src 'unsafe-inline'";

/**
 * Script que corre dentro del lienzo. Solo escucha a la ventana del editor:
 * cambia el marcado y los estilos sin recargar (así no se pierde el scroll) y
 * avisa qué bloque se tocó.
 */
const FRAME_SCRIPT = `(() => {
	const page = document.getElementById('eidos-page');
	const selection = document.getElementById('eidos-selection');
	const content = document.getElementById('eidos-content');
	let last = null;
	addEventListener('message', (event) => {
		if (event.source !== parent) return;
		const data = event.data;
		if (data && data.type === 'eidos-ping') {
			parent.postMessage({ type: 'eidos-ready' }, '*');
			return;
		}
		if (!data || data.type !== 'eidos-render') return;
		if (typeof data.html === 'string' && data.html !== last) {
			content.innerHTML = data.html;
			last = data.html;
		}
		if (typeof data.css === 'string') page.textContent = data.css;
		if (typeof data.highlight === 'string') selection.textContent = data.highlight;
	});
	document.addEventListener('click', (event) => {
		const target = event.target instanceof Element ? event.target.closest('[data-eidos-id]') : null;
		event.preventDefault();
		parent.postMessage({ type: 'eidos-select', id: target ? target.getAttribute('data-eidos-id') : null }, '*');
	});
	parent.postMessage({ type: 'eidos-ready' }, '*');
})();`;

/**
 * Documento fijo del lienzo. Se carga una sola vez; después cada cambio llega
 * por `postMessage` con `previewUpdate`. Corre en un iframe con
 * sandbox="allow-scripts" (sin mismo origen) y sin red.
 */
export const PREVIEW_SHELL = [
	'<!doctype html>',
	'<html lang="es">',
	'  <head>',
	'    <meta charset="utf-8">',
	`    <meta http-equiv="Content-Security-Policy" content="${CSP}">`,
	'    <meta name="viewport" content="width=device-width, initial-scale=1">',
	'    <style>[data-eidos-id] { cursor: pointer; } main.e-root { min-height: 100vh; }</style>',
	'    <style id="eidos-page"></style>',
	'    <style id="eidos-selection"></style>',
	'  </head>',
	'  <body>',
	'    <div id="eidos-content" style="display: contents"></div>',
	`    <script>${FRAME_SCRIPT}</script>`,
	'  </body>',
	'</html>',
	''
].join('\n');

export interface PreviewUpdate {
	type: 'eidos-render';
	html: string;
	css: string;
	highlight: string;
}

/** Marcado con los ids de los bloques, CSS de la página y resaltado del elegido. */
export function previewUpdate(doc: EidosDocument, selected: string | null): PreviewUpdate {
	const { html, css } = exportHtml(doc, { editorIds: true });
	const safeSelected = selected && /^[a-z0-9]+$/i.test(selected) ? selected : null;
	const highlight = safeSelected
		? `[data-eidos-id="${safeSelected}"] { outline: 2px solid #9b6bff; outline-offset: 2px; box-shadow: 0 0 0 4px rgba(243, 196, 118, 0.55); }`
		: '';
	return { type: 'eidos-render', html, css, highlight };
}
