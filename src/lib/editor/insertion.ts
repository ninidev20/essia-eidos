import { canHaveChildren, findParent, type EidosDocument } from '@essia/eidos-core';

/**
 * Dónde va un bloque nuevo: dentro del contenedor elegido, justo después
 * del bloque elegido si no es contenedor, o al final de la página.
 */
export function insertionPoint(
	doc: EidosDocument,
	selected: string | null
): { parent: string; index: number | undefined } {
	const node = selected ? doc.nodes[selected] : undefined;
	if (!node) return { parent: doc.root, index: undefined };
	if (canHaveChildren(node.type)) return { parent: node.id, index: undefined };
	const parent = findParent(doc, node.id) ?? doc.root;
	return { parent, index: doc.nodes[parent].children.indexOf(node.id) + 1 };
}
