import { exportStandaloneHtml, type EidosDocument } from '@essia/eidos-core';

const CSP =
	"default-src 'none'; img-src data: https:; style-src 'unsafe-inline'; script-src 'unsafe-inline'";

/** Script que corre dentro del lienzo: avisa al editor qué bloque se tocó. */
const SELECT_SCRIPT = `document.addEventListener('click', (event) => {
	const target = event.target instanceof Element ? event.target.closest('[data-eidos-id]') : null;
	event.preventDefault();
	parent.postMessage({ type: 'eidos-select', id: target ? target.getAttribute('data-eidos-id') : null }, '*');
});`;

/**
 * HTML del lienzo: la misma exportación que se descarga, más los ids de
 * los bloques, el resaltado del elegido y el script de selección.
 * Corre en un iframe con sandbox="allow-scripts" (sin mismo origen).
 */
export function buildPreview(doc: EidosDocument, selected: string | null): string {
	const html = exportStandaloneHtml(doc, { editorIds: true });
	const safeSelected = selected && /^[a-z0-9]+$/i.test(selected) ? selected : null;
	const highlight = safeSelected
		? `[data-eidos-id="${safeSelected}"] { outline: 2px solid #9d6bff; outline-offset: 2px; }`
		: '';
	const head = [
		`<meta http-equiv="Content-Security-Policy" content="${CSP}">`,
		`<style>[data-eidos-id] { cursor: pointer; } main.e-root { min-height: 100vh; } ${highlight}</style>`
	].join('\n    ');
	return html
		.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n    ${head}`)
		.replace('</body>', `  <script>${SELECT_SCRIPT}</script>\n  </body>`);
}
