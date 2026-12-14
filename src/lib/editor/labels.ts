import type {
	Breakpoint,
	EidosDocument,
	EidosNode,
	NodeType,
	StyleProperty
} from 'essia-eidos-core';

export const TYPE_LABELS: Record<NodeType, string> = {
	page: 'Página',
	section: 'Sección',
	stack: 'Columna',
	heading: 'Título',
	text: 'Texto',
	button: 'Botón',
	image: 'Imagen'
};

/** Bloques que se pueden añadir desde la paleta, en orden. */
export const PALETTE: { type: Exclude<NodeType, 'page'>; hint: string }[] = [
	{ type: 'section', hint: 'Una franja de la página' },
	{ type: 'stack', hint: 'Agrupa bloques en columna o fila' },
	{ type: 'heading', hint: 'Un título grande' },
	{ type: 'text', hint: 'Un párrafo' },
	{ type: 'button', hint: 'Un enlace con forma de botón' },
	{ type: 'image', hint: 'Una imagen de tu equipo' }
];

export const STYLE_LABELS: Record<StyleProperty, string> = {
	color: 'Color del texto',
	'background-color': 'Color de fondo',
	'font-size': 'Tamaño de letra',
	'font-weight': 'Grosor de letra',
	'text-align': 'Alineación',
	'line-height': 'Alto de línea',
	padding: 'Relleno',
	margin: 'Margen',
	gap: 'Separación',
	width: 'Ancho',
	'max-width': 'Ancho máximo',
	'border-radius': 'Redondeo',
	border: 'Borde',
	display: 'Disposición',
	'flex-direction': 'Dirección',
	'align-items': 'Alinear (eje cruzado)',
	'justify-content': 'Repartir (eje principal)',
	'grid-template-columns': 'Columnas de la cuadrícula',
	'font-family': 'Tipo de letra',
	'font-style': 'Cursiva',
	'letter-spacing': 'Espacio entre letras',
	'text-transform': 'Mayúsculas',
	opacity: 'Opacidad',
	'aspect-ratio': 'Proporción',
	'object-fit': 'Ajuste de la imagen',
	height: 'Alto',
	'min-height': 'Alto mínimo'
};

/** Opciones cerradas para las propiedades que lo permiten. */
export const STYLE_OPTIONS: Partial<Record<StyleProperty, string[]>> = {
	'text-align': ['left', 'center', 'right'],
	'font-weight': ['300', '400', '500', '600', '700', '800'],
	display: ['block', 'flex', 'grid', 'inline-block', 'none'],
	'flex-direction': ['column', 'row'],
	'align-items': ['stretch', 'flex-start', 'center', 'flex-end'],
	'justify-content': ['flex-start', 'center', 'flex-end', 'space-between'],
	'font-style': ['normal', 'italic'],
	'text-transform': ['none', 'uppercase', 'lowercase', 'capitalize'],
	'object-fit': ['cover', 'contain', 'fill']
};

export const COLOR_PROPERTIES: ReadonlySet<StyleProperty> = new Set(['color', 'background-color']);

export const VIEWPORTS: { breakpoint: Breakpoint; label: string; width: number; help: string }[] = [
	{
		breakpoint: 'base',
		label: 'Móvil',
		width: 360,
		help: 'Lo que pongas aquí vale para todas las pantallas.'
	},
	{ breakpoint: 'tablet', label: 'Tablet', width: 768, help: 'Cambia solo desde 768 px de ancho.' },
	{
		breakpoint: 'desktop',
		label: 'Escritorio',
		width: 1280,
		help: 'Cambia solo desde 1200 px de ancho.'
	}
];

export function nodeLabel(node: EidosNode): string {
	const base = TYPE_LABELS[node.type];
	const text = (node.props.text ?? node.props.alt ?? '').trim();
	if (!text) return base;
	return `${base} · ${text.length > 28 ? text.slice(0, 27) + '…' : text}`;
}

export function flattenTree(doc: EidosDocument): { id: string; depth: number; node: EidosNode }[] {
	const rows: { id: string; depth: number; node: EidosNode }[] = [];
	const visit = (id: string, depth: number) => {
		const node = doc.nodes[id];
		rows.push({ id, depth, node });
		for (const child of node.children) visit(child, depth + 1);
	};
	visit(doc.root, 0);
	return rows;
}
