import { exportHtml, type EidosDocument } from 'essia-eidos-core';

const CSP =
	"default-src 'none'; img-src data: https:; style-src 'unsafe-inline'; script-src 'unsafe-inline'";

/**
 * Script que corre dentro del lienzo. Solo escucha a la ventana del editor:
 * cambia el marcado y los estilos sin recargar, avisa qué bloque se tocó,
 * dónde está cada bloque (para dibujar encima los controles), deja escribir
 * directo en títulos, textos y botones, y pasa las imágenes que se sueltan.
 */
const FRAME_SCRIPT = `(() => {
	const page = document.getElementById('eidos-page');
	const selection = document.getElementById('eidos-selection');
	const content = document.getElementById('eidos-content');
	const TEXT_TAGS = ['H1', 'H2', 'H3', 'P', 'A'];
	let last = null;
	let pending = null;
	let selected = null;
	let preview = false;
	let editing = null;
	let original = '';
	let hover = null;
	let queued = false;

	const send = (data) => parent.postMessage(data, '*');
	const blockOf = (node) => (node instanceof Element ? node.closest('[data-eidos-id]') : null);
	const isText = (el) => el && TEXT_TAGS.includes(el.tagName);

	function report() {
		if (queued) return;
		queued = true;
		requestAnimationFrame(() => {
			queued = false;
			const boxes = {};
			for (const el of document.querySelectorAll('[data-eidos-id]')) {
				const r = el.getBoundingClientRect();
				boxes[el.getAttribute('data-eidos-id')] = {
					x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height
				};
			}
			const main = content.firstElementChild;
			const height = main ? Math.ceil(main.getBoundingClientRect().bottom + scrollY) : 0;
			send({ type: 'eidos-layout', boxes, height });
		});
	}

	function setHtml(html) {
		if (editing) { pending = html; return; }
		if (html !== last) {
			content.innerHTML = html;
			last = html;
			const main = content.firstElementChild;
			if (main && observer) observer.observe(main);
		}
	}

	function startEdit(el, x, y) {
		if (!isText(el) || preview) return;
		if (editing === el) return;
		if (editing) finishEdit(true);
		editing = el;
		original = el.textContent;
		try { el.contentEditable = 'plaintext-only'; } catch { el.contentEditable = 'true'; }
		if (el.contentEditable !== 'plaintext-only') el.contentEditable = 'true';
		el.classList.add('eidos-editing');
		el.focus();
		const sel = getSelection();
		let range = null;
		if (typeof x === 'number' && document.caretRangeFromPoint) range = document.caretRangeFromPoint(x, y);
		if (!range || !el.contains(range.startContainer)) {
			range = document.createRange();
			range.selectNodeContents(el);
			range.collapse(false);
		}
		sel.removeAllRanges();
		sel.addRange(range);
		send({ type: 'eidos-edit-start', id: el.getAttribute('data-eidos-id') });
	}

	function finishEdit(save) {
		const el = editing;
		if (!el) return;
		editing = null;
		const id = el.getAttribute('data-eidos-id');
		const text = el.textContent.replace(/\\s+/g, ' ').trim();
		el.removeAttribute('contenteditable');
		el.classList.remove('eidos-editing');
		const changed = save && text !== original.replace(/\\s+/g, ' ').trim();
		if (!changed) el.textContent = original;
		else send({ type: 'eidos-text', id, text });
		// Lo próximo que llegue del editor reemplaza lo escrito a mano.
		last = null;
		send({ type: 'eidos-edit-end', id });
		if (pending !== null) { const html = pending; pending = null; setHtml(html); }
		report();
	}

	const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(report) : null;

	addEventListener('message', (event) => {
		if (event.source !== parent) return;
		const data = event.data;
		if (!data) return;
		if (data.type === 'eidos-ping') { send({ type: 'eidos-ready' }); return; }
		if (data.type === 'eidos-edit') {
			const el = document.querySelector('[data-eidos-id="' + String(data.id).replace(/[^a-zA-Z0-9]/g, '') + '"]');
			startEdit(el);
			return;
		}
		if (data.type === 'eidos-stop-edit') { finishEdit(true); return; }
		if (data.type !== 'eidos-render') return;
		selected = typeof data.selected === 'string' ? data.selected : null;
		preview = data.preview === true;
		document.documentElement.classList.toggle('eidos-preview', preview);
		if (typeof data.html === 'string') setHtml(data.html);
		if (typeof data.css === 'string') page.textContent = data.css;
		if (typeof data.highlight === 'string') selection.textContent = data.highlight;
		report();
	});

	document.addEventListener('click', (event) => {
		event.preventDefault();
		if (preview) return;
		const target = blockOf(event.target);
		if (editing && target === editing) return;
		if (editing) finishEdit(true);
		const id = target ? target.getAttribute('data-eidos-id') : null;
		// Tocar otra vez un texto ya elegido deja escribir en él.
		if (target && id === selected && isText(target)) { startEdit(target, event.clientX, event.clientY); return; }
		send({ type: 'eidos-select', id });
	});

	document.addEventListener('dblclick', (event) => {
		const target = blockOf(event.target);
		if (isText(target)) startEdit(target, event.clientX, event.clientY);
	});

	document.addEventListener('pointermove', (event) => {
		if (preview || event.pointerType === 'touch') return;
		const target = blockOf(event.target);
		const id = target ? target.getAttribute('data-eidos-id') : null;
		if (id !== hover) { hover = id; send({ type: 'eidos-hover', id }); }
	});
	document.documentElement.addEventListener('pointerleave', () => {
		if (hover !== null) { hover = null; send({ type: 'eidos-hover', id: null }); }
	});

	document.addEventListener('keydown', (event) => {
		if (editing) {
			if (event.key === 'Enter') { event.preventDefault(); finishEdit(true); send({ type: 'eidos-select', id: selected }); }
			else if (event.key === 'Escape') { event.preventDefault(); finishEdit(false); }
			return;
		}
		send({ type: 'eidos-key', key: event.key, ctrl: event.ctrlKey || event.metaKey, shift: event.shiftKey });
		if (['Delete', 'Backspace'].includes(event.key) || ((event.ctrlKey || event.metaKey) && ['z', 'y', 'd'].includes(event.key.toLowerCase()))) event.preventDefault();
	});
	document.addEventListener('focusout', (event) => {
		if (editing && event.target === editing) finishEdit(true);
	});
	document.addEventListener('paste', (event) => {
		if (!editing || editing.contentEditable === 'plaintext-only') return;
		event.preventDefault();
		document.execCommand('insertText', false, event.clipboardData ? event.clipboardData.getData('text/plain') : '');
	});

	const hasFiles = (event) => event.dataTransfer && Array.from(event.dataTransfer.types || []).includes('Files');
	document.addEventListener('dragover', (event) => {
		if (!hasFiles(event) || preview) return;
		event.preventDefault();
		send({ type: 'eidos-file-over', x: event.clientX + scrollX, y: event.clientY + scrollY });
	});
	document.addEventListener('dragleave', (event) => {
		if (event.relatedTarget === null) send({ type: 'eidos-file-over', x: null, y: null });
	});
	document.addEventListener('drop', (event) => {
		if (!hasFiles(event) || preview) return;
		event.preventDefault();
		const file = event.dataTransfer.files[0];
		send({ type: 'eidos-file-over', x: null, y: null });
		if (file) send({ type: 'eidos-file', file, x: event.clientX + scrollX, y: event.clientY + scrollY });
	});

	document.addEventListener('load', report, true);
	addEventListener('resize', report);
	send({ type: 'eidos-ready' });
})();`;

/** Estilos solo del editor: zonas vacías y fotos por elegir. No se exportan. */
const EDITOR_CSS = [
	'html { min-height: 100%; }',
	'html:not(.eidos-preview) [data-eidos-id] { cursor: pointer; }',
	'html:not(.eidos-preview) section[data-eidos-id]:empty, html:not(.eidos-preview) div[data-eidos-id]:empty {',
	'  min-height: 120px; display: grid; place-items: center;',
	'  outline: 1.5px dashed rgba(157, 107, 255, 0.6); outline-offset: -8px; border-radius: 12px;',
	'  background-color: rgba(157, 107, 255, 0.05);',
	'}',
	'html:not(.eidos-preview) section[data-eidos-id]:empty::after, html:not(.eidos-preview) div[data-eidos-id]:empty::after {',
	"  content: '+  Añadir aquí'; font: 600 15px/1.2 system-ui, sans-serif; color: #7a4fe0; letter-spacing: 0.01em;",
	'}',
	'img[data-eidos-id][src="#"] {',
	'  width: 100%; min-height: 200px; aspect-ratio: 4 / 3; object-fit: cover;',
	'  background: #ece6f8 linear-gradient(135deg, rgba(157, 107, 255, 0.16), rgba(243, 196, 118, 0.2));',
	'  outline: 1.5px dashed rgba(157, 107, 255, 0.6); outline-offset: -8px; border-radius: 12px;',
	'}',
	'.eidos-editing { outline: 2px solid #9d6bff !important; outline-offset: 3px; cursor: text !important; caret-color: #9d6bff; }',
	'.eidos-editing:focus { outline: 2px solid #9d6bff !important; }'
].join('\n');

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
	`    <style>${EDITOR_CSS}</style>`,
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
	selected: string | null;
	preview: boolean;
}

/**
 * Marcado con los ids de los bloques y el CSS de la página. El contorno de lo
 * elegido lo dibuja el editor encima del lienzo; aquí solo se marca que un
 * texto elegido se puede tocar otra vez para escribir.
 */
export function previewUpdate(
	doc: EidosDocument,
	selected: string | null,
	preview = false
): PreviewUpdate {
	const { html, css } = exportHtml(doc, { editorIds: true });
	const safeSelected = selected && /^[a-z0-9]+$/i.test(selected) ? selected : null;
	const highlight =
		safeSelected && !preview
			? `[data-eidos-id="${safeSelected}"]:is(h1, h2, h3, p, a) { cursor: text; }`
			: '';
	return { type: 'eidos-render', html, css, highlight, selected: safeSelected, preview };
}
