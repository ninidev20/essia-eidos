import { canHaveChildren, findParent, type EidosDocument } from 'essia-eidos-core';

/** Dónde cae un bloque respecto de la fila sobre la que se suelta. */
export type DropPosition = 'before' | 'after' | 'inside';

export interface DropTarget {
	parent: string;
	/** Índice en la lista de hijos ya sin el bloque que se mueve (lo que espera `moveNode`). */
	index: number;
}

function contains(doc: EidosDocument, ancestor: string, id: string): boolean {
	const stack = [...doc.nodes[ancestor].children];
	while (stack.length) {
		const current = stack.pop() as string;
		if (current === id) return true;
		stack.push(...doc.nodes[current].children);
	}
	return false;
}

/** Posición según la altura del puntero en la fila: arriba, en medio o abajo. */
export function dropPosition(
	offsetY: number,
	height: number,
	container: boolean,
	root = false
): DropPosition {
	if (root) return 'inside';
	const ratio = height > 0 ? offsetY / height : 0.5;
	if (!container) return ratio < 0.5 ? 'before' : 'after';
	if (ratio < 0.25) return 'before';
	if (ratio > 0.75) return 'after';
	return 'inside';
}

/**
 * Traduce «suelto `dragged` antes, después o dentro de `over`» a padre e
 * índice. Devuelve null si el movimiento no se puede hacer (meter un bloque
 * dentro de sí mismo, dentro de un bloque que no admite hijos, junto a la raíz).
 */
export function dropTarget(
	doc: EidosDocument,
	dragged: string,
	over: string,
	position: DropPosition
): DropTarget | null {
	if (!doc.nodes[dragged] || !doc.nodes[over]) return null;
	if (dragged === doc.root || dragged === over) return null;
	if (contains(doc, dragged, over)) return null;

	if (position === 'inside') {
		if (!canHaveChildren(doc.nodes[over].type)) return null;
		const children = doc.nodes[over].children.filter((c) => c !== dragged);
		return { parent: over, index: children.length };
	}

	const parent = findParent(doc, over);
	if (!parent) return null;
	const siblings = doc.nodes[parent].children.filter((c) => c !== dragged);
	const at = siblings.indexOf(over);
	return { parent, index: position === 'before' ? at : at + 1 };
}

/** Meter el bloque en el contenedor que tiene justo arriba (al final). */
export function indentTarget(doc: EidosDocument, id: string): DropTarget | null {
	const parent = findParent(doc, id);
	if (!parent) return null;
	const siblings = doc.nodes[parent].children;
	const previous = siblings[siblings.indexOf(id) - 1];
	if (!previous || !canHaveChildren(doc.nodes[previous].type)) return null;
	return { parent: previous, index: doc.nodes[previous].children.length };
}

/** Sacar el bloque de su contenedor, justo después de él. */
export function outdentTarget(doc: EidosDocument, id: string): DropTarget | null {
	const parent = findParent(doc, id);
	if (!parent) return null;
	const grandparent = findParent(doc, parent);
	if (!grandparent) return null;
	return { parent: grandparent, index: doc.nodes[grandparent].children.indexOf(parent) + 1 };
}
