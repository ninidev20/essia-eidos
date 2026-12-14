import {
	addNode,
	canHaveChildren,
	findParent,
	moveNode,
	type Breakpoint,
	type EidosDocument,
	type EidosNode,
	type NodeType,
	type StyleProperty
} from 'essia-eidos-core';
import { applyLayout, isColumnsContainer } from './compositions.ts';

export interface Spot {
	parent: string;
	/** Índice en la lista de hijos del padre; sin índice va al final. */
	index?: number;
}

/** La sección de primer nivel (hija de la página) que contiene al bloque. */
export function topSection(doc: EidosDocument, id: string | null): string | null {
	let current = id && doc.nodes[id] ? id : null;
	while (current) {
		const parent = findParent(doc, current);
		if (parent === doc.root) return current;
		current = parent ?? null;
	}
	return null;
}

/** En una sección con columnas, la primera columna vacía o, si no hay, la última. */
function columnFor(doc: EidosDocument, id: string): string {
	const columns = doc.nodes[id].children;
	return columns.find((c) => doc.nodes[c].children.length === 0) ?? columns[columns.length - 1];
}

/**
 * Dónde cae un bloque nuevo según lo elegido:
 * - una sección va después de la sección elegida (o al final de la página);
 * - otro bloque va dentro del contenedor elegido (en una sección con columnas,
 *   en la primera columna vacía), o justo después del bloque elegido;
 * - sin nada elegido, al final de la última sección.
 */
export function spotFor(
	doc: EidosDocument,
	selected: string | null,
	type: Exclude<NodeType, 'page'>
): Spot {
	const root = doc.nodes[doc.root];
	if (type === 'section') {
		const top = topSection(doc, selected);
		return top ? { parent: doc.root, index: root.children.indexOf(top) + 1 } : { parent: doc.root };
	}
	let node = selected ? doc.nodes[selected] : undefined;
	if (!node || node.id === doc.root) {
		const last = root.children.at(-1);
		node = last && canHaveChildren(doc.nodes[last].type) ? doc.nodes[last] : undefined;
		if (!node) return { parent: doc.root };
	}
	if (canHaveChildren(node.type)) {
		if (isColumnsContainer(doc, node.id)) return { parent: columnFor(doc, node.id) };
		return { parent: node.id };
	}
	const parent = findParent(doc, node.id) ?? doc.root;
	return { parent, index: doc.nodes[parent].children.indexOf(node.id) + 1 };
}

interface Options {
	idPrefix?: string;
}

/**
 * Pone un bloque en un lugar. Si no es una sección y su lugar sería la página
 * misma, primero crea una sección vertical que lo contenga (así no quedan
 * bloques sueltos y se puede pasar a columnas después; decisión de Ricardo,
 * 2026-12-13).
 */
export function placeNew(
	doc: EidosDocument,
	spot: Spot,
	type: Exclude<NodeType, 'page'>,
	options: Options = {}
): { doc: EidosDocument; id: string } {
	if (spot.parent === doc.root && type !== 'section') {
		const section = addNode(doc, doc.root, 'section', spot.index, options);
		const vertical = applyLayout(section.doc, section.id, 'vertical', options);
		return addNode(vertical, section.id, type, undefined, options);
	}
	return addNode(doc, spot.parent, type, spot.index, options);
}

/** Igual que placeNew, para mover un bloque que ya existe. */
export function placeExisting(
	doc: EidosDocument,
	id: string,
	spot: Spot,
	options: Options = {}
): EidosDocument {
	const node = doc.nodes[id];
	if (spot.parent === doc.root && node.type !== 'section') {
		const section = addNode(doc, doc.root, 'section', spot.index, options);
		const vertical = applyLayout(section.doc, section.id, 'vertical', options);
		return moveNode(vertical, id, section.id);
	}
	return moveNode(doc, id, spot.parent, spot.index);
}

const ORDER: Breakpoint[] = ['base', 'tablet', 'desktop'];

/** El valor que se ve en un tamaño de pantalla (móvil primero: hereda de los menores). */
export function resolvedStyle(
	node: EidosNode | undefined,
	breakpoint: Breakpoint,
	property: StyleProperty
): string | undefined {
	if (!node) return undefined;
	let value: string | undefined;
	for (const bp of ORDER) {
		const own = node.style[bp]?.[property];
		if (own !== undefined) value = own;
		if (bp === breakpoint) break;
	}
	return value;
}

/**
 * Propiedades de aspecto: valen para todas las pantallas. Cambiar el color en
 * la vista de computadora también lo cambia en el celular, que es lo que
 * espera alguien que no diseña. Las de tamaño y espacio sí dependen de la vista.
 */
export const LOOK_PROPERTIES: ReadonlySet<StyleProperty> = new Set([
	'color',
	'background-color',
	'font-family',
	'font-weight',
	'font-style',
	'border',
	'border-radius',
	'opacity',
	'aspect-ratio',
	'object-fit',
	'text-transform',
	'letter-spacing',
	'text-align'
]);
