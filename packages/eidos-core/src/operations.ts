/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { defaultProps, defaultStyle } from './defaults.ts';
import {
	canHaveChildren,
	CURRENT_VERSION,
	isSafeStyleValue,
	isStyleProperty,
	type Breakpoint,
	type EidosDocument,
	type EidosNode,
	type NodeProps,
	type NodeType,
	type StyleProperty
} from './model.ts';

export const ROOT_ID = 'root';

export function createDocument(title: string): EidosDocument {
	return {
		format: 'essia-eidos',
		version: CURRENT_VERSION,
		title,
		root: ROOT_ID,
		nextId: 1,
		nodes: {
			[ROOT_ID]: { id: ROOT_ID, type: 'page', props: {}, style: {}, children: [] }
		}
	};
}

function getNode(doc: EidosDocument, id: string): EidosNode {
	const node = doc.nodes[id];
	if (!node) throw new Error(`No existe el bloque «${id}».`);
	return node;
}

export function findParent(doc: EidosDocument, id: string): string | undefined {
	for (const node of Object.values(doc.nodes)) {
		if (node.children.includes(id)) return node.id;
	}
	return undefined;
}

function isDescendant(doc: EidosDocument, ancestor: string, id: string): boolean {
	const stack = [...getNode(doc, ancestor).children];
	while (stack.length) {
		const current = stack.pop() as string;
		if (current === id) return true;
		stack.push(...getNode(doc, current).children);
	}
	return false;
}

function insertAt(list: string[], id: string, index?: number): string[] {
	const next = [...list];
	const at = index === undefined ? next.length : Math.max(0, Math.min(index, next.length));
	next.splice(at, 0, id);
	return next;
}

export interface AddNodeOptions {
	/**
	 * Letras que se ponen en el id para que dos personas editando a la vez
	 * no creen bloques con el mismo id (ej. «kq» da n kq 1 → «nkq1»).
	 */
	idPrefix?: string;
}

export function addNode(
	doc: EidosDocument,
	parentId: string,
	type: NodeType,
	index?: number,
	options: AddNodeOptions = {}
): { doc: EidosDocument; id: string } {
	const parent = getNode(doc, parentId);
	if (!canHaveChildren(parent.type)) {
		throw new Error(`El bloque «${parent.type}» no puede contener otros bloques.`);
	}
	if (type === 'page') throw new Error('Solo puede haber una página raíz.');
	const prefix = options.idPrefix ?? '';
	if (!/^[a-z]{0,8}$/.test(prefix))
		throw new Error('El prefijo de id solo admite letras minúsculas.');
	let counter = doc.nextId;
	let id = `n${prefix}${counter}`;
	while (Object.hasOwn(doc.nodes, id)) id = `n${prefix}${++counter}`;
	const style = defaultStyle(type);
	const node: EidosNode = {
		id,
		type,
		props: defaultProps(type),
		style: Object.keys(style).length ? { base: style } : {},
		children: []
	};
	return {
		id,
		doc: {
			...doc,
			nextId: counter + 1,
			nodes: {
				...doc.nodes,
				[id]: node,
				[parentId]: { ...parent, children: insertAt(parent.children, id, index) }
			}
		}
	};
}

export function updateProps(
	doc: EidosDocument,
	id: string,
	props: Partial<NodeProps>
): EidosDocument {
	const node = getNode(doc, id);
	return { ...doc, nodes: { ...doc.nodes, [id]: { ...node, props: { ...node.props, ...props } } } };
}

export function setStyle(
	doc: EidosDocument,
	id: string,
	breakpoint: Breakpoint,
	property: StyleProperty,
	value: string
): EidosDocument {
	if (!isStyleProperty(property))
		throw new Error(`Propiedad CSS no permitida: ${String(property)}.`);
	const trimmed = value.trim();
	if (trimmed && !isSafeStyleValue(trimmed)) {
		throw new Error(`Valor CSS no válido para ${property}: «${value}».`);
	}
	const node = getNode(doc, id);
	const current = { ...(node.style[breakpoint] ?? {}) };
	if (trimmed) current[property] = trimmed;
	else delete current[property];
	const style = { ...node.style };
	if (Object.keys(current).length) style[breakpoint] = current;
	else delete style[breakpoint];
	return { ...doc, nodes: { ...doc.nodes, [id]: { ...node, style } } };
}

export function removeNode(doc: EidosDocument, id: string): EidosDocument {
	if (id === doc.root) throw new Error('No se puede borrar la página raíz.');
	getNode(doc, id);
	const nodes = { ...doc.nodes };
	const stack = [id];
	while (stack.length) {
		const current = stack.pop() as string;
		stack.push(...nodes[current].children);
		delete nodes[current];
	}
	const parentId = findParent(doc, id);
	if (parentId) {
		const parent = nodes[parentId];
		nodes[parentId] = { ...parent, children: parent.children.filter((c) => c !== id) };
	}
	return { ...doc, nodes };
}

export function moveNode(
	doc: EidosDocument,
	id: string,
	newParentId: string,
	index?: number
): EidosDocument {
	if (id === doc.root) throw new Error('No se puede mover la página raíz.');
	const target = getNode(doc, newParentId);
	if (!canHaveChildren(target.type)) {
		throw new Error(`El bloque «${target.type}» no puede contener otros bloques.`);
	}
	if (id === newParentId || isDescendant(doc, id, newParentId)) {
		throw new Error('No se puede mover un bloque dentro de sí mismo.');
	}
	const oldParentId = findParent(doc, id);
	const nodes = { ...doc.nodes };
	if (oldParentId) {
		const oldParent = nodes[oldParentId];
		nodes[oldParentId] = { ...oldParent, children: oldParent.children.filter((c) => c !== id) };
	}
	const newParent = nodes[newParentId];
	nodes[newParentId] = { ...newParent, children: insertAt(newParent.children, id, index) };
	return { ...doc, nodes };
}

/**
 * Copia un bloque con todos sus hijos (ids nuevos) y la pone justo después
 * del original. Devuelve el id de la copia.
 */
export function duplicateNode(
	doc: EidosDocument,
	id: string,
	options: AddNodeOptions = {}
): { doc: EidosDocument; id: string } {
	if (id === doc.root) throw new Error('No se puede duplicar la página raíz.');
	getNode(doc, id);
	const parentId = findParent(doc, id);
	if (!parentId) throw new Error(`El bloque «${id}» no está en la página.`);
	const prefix = options.idPrefix ?? '';
	if (!/^[a-z]{0,8}$/.test(prefix))
		throw new Error('El prefijo de id solo admite letras minúsculas.');
	const nodes = { ...doc.nodes };
	let counter = doc.nextId;
	const nextId = () => {
		let candidate = `n${prefix}${counter++}`;
		while (Object.hasOwn(nodes, candidate)) candidate = `n${prefix}${counter++}`;
		return candidate;
	};
	const copy = (sourceId: string): string => {
		const source = doc.nodes[sourceId];
		const newId = nextId();
		// Se reserva el id antes de copiar los hijos para que no lo reutilicen.
		nodes[newId] = { ...source, id: newId, children: [] };
		const children = source.children.map(copy);
		const style: EidosNode['style'] = {};
		for (const [bp, map] of Object.entries(source.style)) {
			style[bp as Breakpoint] = { ...map };
		}
		nodes[newId] = { id: newId, type: source.type, props: { ...source.props }, style, children };
		return newId;
	};
	const cloneId = copy(id);
	const parent = nodes[parentId];
	const at = parent.children.indexOf(id) + 1;
	nodes[parentId] = { ...parent, children: insertAt(parent.children, cloneId, at) };
	return { id: cloneId, doc: { ...doc, nextId: counter, nodes } };
}

const TEXT_TYPES: ReadonlySet<NodeType> = new Set(['heading', 'text']);

/** Cambia un párrafo a título (o al revés) sin perder el texto ni los estilos. */
export function convertNode(
	doc: EidosDocument,
	id: string,
	type: 'heading' | 'text',
	level: 1 | 2 | 3 = 1
): EidosDocument {
	const node = getNode(doc, id);
	if (!TEXT_TYPES.has(node.type) || !TEXT_TYPES.has(type)) {
		throw new Error(`No se puede convertir «${node.type}» en «${type}».`);
	}
	const props: NodeProps = { ...node.props };
	if (type === 'heading') props.level = level;
	else delete props.level;
	return { ...doc, nodes: { ...doc.nodes, [id]: { ...node, type, props } } };
}
