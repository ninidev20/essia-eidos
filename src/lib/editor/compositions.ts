import {
	addNode,
	canHaveChildren,
	moveNode,
	removeNode,
	setStyle,
	updateProps,
	type Breakpoint,
	type EidosDocument,
	type NodeProps,
	type NodeType,
	type StyleMap,
	type StyleProperty
} from 'essia-eidos-core';

/**
 * Composiciones: formas de repartir lo que hay dentro de una sección sin
 * saber CSS. Cada una es un conjunto de estilos móvil primero (en móvil todo
 * se apila) más, si hace falta, las columnas que necesita.
 */
export type LayoutKind = 'vertical' | 'horizontal' | 'columns2' | 'columns3' | 'centered' | 'grid';

export const LAYOUTS: { kind: LayoutKind; label: string; hint: string }[] = [
	{ kind: 'vertical', label: 'En vertical', hint: 'Un bloque debajo de otro' },
	{
		kind: 'horizontal',
		label: 'En horizontal',
		hint: 'Uno al lado del otro; en celular se apilan'
	},
	{ kind: 'columns2', label: 'Dos columnas', hint: 'En celular se apilan' },
	{ kind: 'columns3', label: 'Tres columnas', hint: 'En celular se apilan' },
	{ kind: 'centered', label: 'Centrado', hint: 'Todo al centro' },
	{ kind: 'grid', label: 'Cuadrícula', hint: 'Tarjetas en filas' }
];

/** Propiedades que decide una composición; se limpian antes de aplicar otra. */
const LAYOUT_PROPS: StyleProperty[] = [
	'display',
	'flex-direction',
	'grid-template-columns',
	'align-items',
	'justify-content',
	'text-align',
	'gap'
];

type LayoutStyles = Partial<Record<Breakpoint, StyleMap>>;

function layoutStyles(kind: LayoutKind): LayoutStyles {
	switch (kind) {
		case 'vertical':
			return { base: { display: 'flex', 'flex-direction': 'column', gap: '16px' } };
		case 'horizontal':
			return {
				base: { display: 'flex', 'flex-direction': 'column', gap: '16px' },
				tablet: { 'flex-direction': 'row', 'align-items': 'center', gap: '24px' }
			};
		case 'columns2':
		case 'columns3':
			return {
				base: { display: 'grid', 'grid-template-columns': '1fr', gap: '24px' },
				tablet: {
					'grid-template-columns': `repeat(${kind === 'columns2' ? 2 : 3}, 1fr)`,
					'align-items': 'center',
					gap: '40px'
				}
			};
		case 'centered':
			return {
				base: {
					display: 'flex',
					'flex-direction': 'column',
					'align-items': 'center',
					'text-align': 'center',
					gap: '16px'
				}
			};
		case 'grid':
			return {
				base: { display: 'grid', 'grid-template-columns': '1fr', gap: '20px' },
				tablet: { 'grid-template-columns': 'repeat(2, 1fr)' },
				desktop: { 'grid-template-columns': 'repeat(3, 1fr)' }
			};
	}
}

export function columnCount(kind: LayoutKind): number {
	return kind === 'columns2' ? 2 : kind === 'columns3' ? 3 : 0;
}

/** ¿Es una sección partida en columnas (rejilla de columnas)? */
export function isColumnsContainer(doc: EidosDocument, id: string): boolean {
	const node = doc.nodes[id];
	if (!node || !canHaveChildren(node.type) || node.type === 'page') return false;
	return (
		node.style.base?.display === 'grid' &&
		node.children.length > 0 &&
		node.children.every((child) => doc.nodes[child]?.type === 'stack')
	);
}

/** Qué composición tiene ahora un contenedor (para marcarla en el menú). */
export function currentLayout(doc: EidosDocument, id: string): LayoutKind | null {
	const node = doc.nodes[id];
	if (!node) return null;
	const base = node.style.base ?? {};
	const tablet = node.style.tablet ?? {};
	if (base.display === 'grid') {
		if (node.style.desktop?.['grid-template-columns']) return 'grid';
		if (isColumnsContainer(doc, id)) {
			return tablet['grid-template-columns'] === 'repeat(3, 1fr)' ? 'columns3' : 'columns2';
		}
		return 'grid';
	}
	if (base.display === 'flex') {
		if (base['align-items'] === 'center' && base['text-align'] === 'center') return 'centered';
		if (tablet['flex-direction'] === 'row') return 'horizontal';
		return 'vertical';
	}
	return null;
}

interface Options {
	idPrefix?: string;
}

function add(
	doc: EidosDocument,
	parent: string,
	type: Exclude<NodeType, 'page'>,
	options: Options,
	index?: number
) {
	return addNode(doc, parent, type, index, { idPrefix: options.idPrefix });
}

/** Saca el contenido de las columnas y las quita (al dejar de usar columnas). */
function unwrapColumns(doc: EidosDocument, id: string): EidosDocument {
	if (!isColumnsContainer(doc, id)) return doc;
	let next = doc;
	for (const column of [...doc.nodes[id].children]) {
		const at = next.nodes[id].children.indexOf(column);
		const inner = [...next.nodes[column].children];
		inner.forEach((child, offset) => {
			next = moveNode(next, child, id, at + offset);
		});
		next = removeNode(next, column);
	}
	return next;
}

/**
 * Deja el contenedor con `count` columnas. Si no tenía columnas, todo lo que
 * había queda en la primera, en su orden (decisión de Ricardo, 2026-12-13);
 * las demás quedan vacías («Añadir aquí»). Si sobran columnas, su contenido
 * pasa a la última que queda: nunca se pierde nada.
 */
function ensureColumns(
	doc: EidosDocument,
	id: string,
	count: number,
	options: Options
): EidosDocument {
	let next = doc;
	const node = next.nodes[id];
	const allColumns =
		node.children.length > 0 && node.children.every((c) => next.nodes[c]?.type === 'stack');
	if (!allColumns) {
		const first = add(next, id, 'stack', options, 0);
		next = first.doc;
		for (const child of [...next.nodes[id].children]) {
			if (child === first.id) continue;
			next = moveNode(next, child, first.id);
		}
	}
	while (next.nodes[id].children.length < count) {
		next = add(next, id, 'stack', options).doc;
	}
	while (next.nodes[id].children.length > count) {
		const columns = next.nodes[id].children;
		const extra = columns[columns.length - 1];
		const keep = columns[count - 1];
		for (const child of [...next.nodes[extra].children]) next = moveNode(next, child, keep);
		next = removeNode(next, extra);
	}
	return next;
}

/** Aplica una composición a una sección o columna. */
export function applyLayout(
	doc: EidosDocument,
	id: string,
	kind: LayoutKind,
	options: Options = {}
): EidosDocument {
	const node = doc.nodes[id];
	if (!node || !canHaveChildren(node.type) || node.type === 'page') {
		throw new Error('Solo una sección o una columna puede cambiar de composición.');
	}
	const columns = columnCount(kind);
	let next = columns ? ensureColumns(doc, id, columns, options) : unwrapColumns(doc, id);
	for (const bp of ['base', 'tablet', 'desktop'] as const) {
		for (const prop of LAYOUT_PROPS) {
			if (next.nodes[id].style[bp]?.[prop] !== undefined) next = setStyle(next, id, bp, prop, '');
		}
	}
	for (const [bp, map] of Object.entries(layoutStyles(kind)) as [Breakpoint, StyleMap][]) {
		for (const [prop, value] of Object.entries(map) as [StyleProperty, string][]) {
			next = setStyle(next, id, bp, prop, value);
		}
	}
	return next;
}

/** Secciones listas para insertar. Dejan bloques normales que se pueden editar. */
export type TemplateKind = LayoutKind | 'image-text' | 'text-image' | 'cover' | 'call-to-action';

export const TEMPLATES: { kind: TemplateKind; label: string; hint: string }[] = [
	{ kind: 'vertical', label: 'En vertical', hint: 'Una sección vacía' },
	{ kind: 'columns2', label: 'Dos columnas', hint: 'Dos zonas para llenar' },
	{ kind: 'columns3', label: 'Tres columnas', hint: 'Tres zonas para llenar' },
	{ kind: 'image-text', label: 'Imagen con texto', hint: 'Foto a la izquierda' },
	{ kind: 'text-image', label: 'Texto con imagen', hint: 'Foto a la derecha' },
	{ kind: 'centered', label: 'Contenido centrado', hint: 'Título, texto y botón' },
	{ kind: 'grid', label: 'Cuadrícula', hint: 'Tres tarjetas' },
	{ kind: 'cover', label: 'Portada', hint: 'Bienvenida grande' },
	{ kind: 'call-to-action', label: 'Llamada a la acción', hint: 'Invita a dar un paso' }
];

type Child = { type: Exclude<NodeType, 'page' | 'section'>; props?: NodeProps; style?: StyleMap };

function fill(doc: EidosDocument, parent: string, children: Child[], options: Options) {
	let next = doc;
	for (const child of children) {
		const created = add(next, parent, child.type, options);
		next = created.doc;
		if (child.props) next = updateProps(next, created.id, child.props);
		for (const [prop, value] of Object.entries(child.style ?? {}) as [StyleProperty, string][]) {
			next = setStyle(next, created.id, 'base', prop, value);
		}
	}
	return next;
}

const TITLE: Child = { type: 'heading', props: { text: 'Un título que invita', level: 2 } };
const TEXT: Child = {
	type: 'text',
	props: { text: 'Cuenta en pocas palabras lo que hace especial a tu proyecto.' }
};
const BUTTON: Child = { type: 'button', props: { text: 'Saber más', href: '#' } };
const IMAGE: Child = { type: 'image', props: { src: '', alt: '' }, style: { width: '100%' } };

/** Inserta una sección nueva ya compuesta. Devuelve el id de la sección. */
export function insertTemplate(
	doc: EidosDocument,
	parent: string,
	index: number | undefined,
	kind: TemplateKind,
	options: Options = {}
): { doc: EidosDocument; id: string } {
	const section = add(doc, parent, 'section', options, index);
	const id = section.id;
	let next = section.doc;
	const layout: LayoutKind =
		kind === 'image-text' || kind === 'text-image'
			? 'columns2'
			: kind === 'cover' || kind === 'call-to-action'
				? 'centered'
				: kind;
	next = applyLayout(next, id, layout, options);
	const columns = next.nodes[id].children;
	switch (kind) {
		case 'image-text':
		case 'text-image': {
			const [first, second] = columns;
			const imageColumn = kind === 'image-text' ? first : second;
			const textColumn = kind === 'image-text' ? second : first;
			next = fill(next, imageColumn, [IMAGE], options);
			next = fill(next, textColumn, [TITLE, TEXT, BUTTON], options);
			break;
		}
		case 'centered':
			next = fill(next, id, [TITLE, TEXT, BUTTON], options);
			break;
		case 'grid':
			for (const n of [1, 2, 3]) {
				const card = add(next, id, 'stack', options);
				next = card.doc;
				next = setStyle(next, card.id, 'base', 'padding', '24px');
				next = setStyle(next, card.id, 'base', 'border-radius', '16px');
				next = setStyle(next, card.id, 'base', 'background-color', '#f4f0fa');
				next = fill(
					next,
					card.id,
					[
						{ type: 'heading', props: { text: `Tarjeta ${n}`, level: 3 } },
						{ type: 'text', props: { text: 'Una idea corta que se entiende de un vistazo.' } }
					],
					options
				);
			}
			break;
		case 'cover':
			next = setStyle(next, id, 'base', 'padding', '96px 24px');
			next = setStyle(next, id, 'base', 'background-color', '#1d162b');
			next = setStyle(next, id, 'base', 'color', '#faf5ec');
			next = fill(
				next,
				id,
				[
					{
						type: 'heading',
						props: { text: 'Bienvenida a tu proyecto', level: 1 },
						style: { 'font-size': '44px' }
					},
					TEXT,
					{
						type: 'button',
						props: { text: 'Empezar', href: '#' },
						style: { 'background-color': '#f3c476', color: '#1d162b', 'border-radius': '999px' }
					}
				],
				options
			);
			break;
		case 'call-to-action':
			next = setStyle(next, id, 'base', 'background-color', '#efe9fb');
			next = fill(
				next,
				id,
				[
					{ type: 'heading', props: { text: '¿Listo para empezar?', level: 2 } },
					{ type: 'button', props: { text: 'Escríbenos', href: '#' } }
				],
				options
			);
			break;
	}
	return { doc: next, id };
}
