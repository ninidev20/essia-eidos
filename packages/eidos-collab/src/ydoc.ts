/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Traducción entre el documento de Eidos (objetos inmutables) y un Y.Doc de
 * Yjs, que es lo que viaja entre navegadores.
 *
 * Forma del Y.Doc:
 *   meta  (Y.Map): title, root
 *   nodes (Y.Map): id → Y.Map { type, props: Y.Map, style: Y.Map<bp, Y.Map>, children: Y.Array<string> }
 *
 * Así dos personas pueden cambiar bloques distintos, o propiedades distintas
 * del mismo bloque, a la vez sin pisarse.
 *
 * Todo lo que llega de otro navegador se trata como no confiable: readDocument
 * vuelve a validar cada id, tipo, texto y valor CSS.
 */

import * as Y from 'yjs';
import {
	BREAKPOINTS,
	canHaveChildren,
	CURRENT_VERSION,
	isNodeId,
	isNodeType,
	isSafeStyleValue,
	isStyleProperty,
	type Breakpoint,
	type EidosDocument,
	type EidosNode,
	type NodeProps,
	type StyleMap
} from '@essia/eidos-core';

/** Origen de los cambios hechos por la persona en este navegador. */
export const LOCAL_ORIGIN = Symbol('eidos-local');

const TEXT_PROPS = ['text', 'href', 'alt'] as const;
const MAX_TEXT = 10_000;
/** Las imágenes viajan como data: URL; se limita su tamaño (unos 6 MB). */
const MAX_SRC = 8_000_000;
const MAX_TITLE = 200;
const MAX_NODES = 5_000;

type YNode = Y.Map<unknown>;

function metaOf(ydoc: Y.Doc) {
	return ydoc.getMap<unknown>('meta');
}

function nodesOf(ydoc: Y.Doc) {
	return ydoc.getMap<YNode>('nodes');
}

function createYNode(node: EidosNode): YNode {
	const ynode = new Y.Map<unknown>();
	ynode.set('type', node.type);
	const props = new Y.Map<unknown>();
	for (const [key, value] of Object.entries(node.props)) {
		if (value !== undefined) props.set(key, value);
	}
	ynode.set('props', props);
	// Se crea un mapa por cada tamaño de pantalla aunque esté vacío: si dos
	// personas lo crearan a la vez, una de las dos versiones se perdería.
	const style = new Y.Map<Y.Map<string>>();
	for (const bp of Object.keys(BREAKPOINTS) as Breakpoint[]) {
		const ymap = new Y.Map<string>();
		for (const [prop, value] of Object.entries(node.style[bp] ?? {})) ymap.set(prop, value);
		style.set(bp, ymap);
	}
	ynode.set('style', style);
	const children = new Y.Array<string>();
	children.push(node.children);
	ynode.set('children', children);
	return ynode;
}

/** Copia un documento entero a un Y.Doc vacío (al empezar a compartir). */
export function writeDocument(ydoc: Y.Doc, doc: EidosDocument, origin: unknown = LOCAL_ORIGIN) {
	ydoc.transact(() => {
		const meta = metaOf(ydoc);
		meta.set('title', doc.title);
		meta.set('root', doc.root);
		const nodes = nodesOf(ydoc);
		for (const node of Object.values(doc.nodes)) nodes.set(node.id, createYNode(node));
	}, origin);
}

function syncMap(ymap: Y.Map<unknown>, wanted: Record<string, unknown>) {
	for (const key of [...ymap.keys()]) {
		if (wanted[key] === undefined) ymap.delete(key);
	}
	for (const [key, value] of Object.entries(wanted)) {
		if (value !== undefined && ymap.get(key) !== value) ymap.set(key, value);
	}
}

/** Cambia el Y.Array con el menor número de borrados e inserciones posible. */
function syncArray(yarray: Y.Array<string>, wanted: readonly string[]) {
	const current = yarray.toArray();
	let start = 0;
	while (start < current.length && start < wanted.length && current[start] === wanted[start]) {
		start++;
	}
	let endCurrent = current.length;
	let endWanted = wanted.length;
	while (
		endCurrent > start &&
		endWanted > start &&
		current[endCurrent - 1] === wanted[endWanted - 1]
	) {
		endCurrent--;
		endWanted--;
	}
	if (endCurrent > start) yarray.delete(start, endCurrent - start);
	if (endWanted > start) yarray.insert(start, wanted.slice(start, endWanted));
}

function syncNode(ynode: YNode, node: EidosNode) {
	const props = ynode.get('props');
	if (props instanceof Y.Map) syncMap(props, { ...node.props });
	else ynode.set('props', createYNode(node).get('props'));

	const style = ynode.get('style');
	if (style instanceof Y.Map) {
		for (const bp of Object.keys(BREAKPOINTS) as Breakpoint[]) {
			const ymap: unknown = style.get(bp);
			const wanted = { ...node.style[bp] };
			if (ymap instanceof Y.Map) syncMap(ymap, wanted);
			else {
				const fresh = new Y.Map<string>();
				for (const [prop, value] of Object.entries(wanted)) fresh.set(prop, value);
				style.set(bp, fresh);
			}
		}
	} else ynode.set('style', createYNode(node).get('style'));

	const children = ynode.get('children');
	if (children instanceof Y.Array) syncArray(children as Y.Array<string>, node.children);
	else ynode.set('children', createYNode(node).get('children'));
}

/**
 * Lleva al Y.Doc el cambio local que convirtió `before` en `after`.
 * Solo toca los bloques que cambiaron, para no pisar lo que otros editan.
 */
export function applyDocument(
	ydoc: Y.Doc,
	before: EidosDocument,
	after: EidosDocument,
	origin: unknown = LOCAL_ORIGIN
) {
	if (before === after) return;
	ydoc.transact(() => {
		const meta = metaOf(ydoc);
		if (meta.get('title') !== after.title) meta.set('title', after.title);
		if (meta.get('root') !== after.root) meta.set('root', after.root);
		const nodes = nodesOf(ydoc);
		for (const id of Object.keys(before.nodes)) {
			if (!Object.hasOwn(after.nodes, id)) nodes.delete(id);
		}
		for (const [id, node] of Object.entries(after.nodes)) {
			const previous = before.nodes[id];
			const ynode = nodes.get(id);
			if (!(ynode instanceof Y.Map) || !previous || previous.type !== node.type) {
				nodes.set(id, createYNode(node));
			} else if (previous !== node) {
				syncNode(ynode, node);
			}
		}
	}, origin);
}

function readProps(type: EidosNode['type'], raw: unknown): NodeProps {
	const props: NodeProps = {};
	if (!(raw instanceof Y.Map)) return props;
	for (const key of TEXT_PROPS) {
		const value: unknown = raw.get(key);
		if (typeof value === 'string' && value.length <= MAX_TEXT) props[key] = value;
	}
	const src: unknown = raw.get('src');
	if (typeof src === 'string' && src.length <= MAX_SRC) props.src = src;
	const level: unknown = raw.get('level');
	if (type === 'heading' && (level === 1 || level === 2 || level === 3)) props.level = level;
	return props;
}

function readStyle(raw: unknown): EidosNode['style'] {
	const style: EidosNode['style'] = {};
	if (!(raw instanceof Y.Map)) return style;
	for (const bp of Object.keys(BREAKPOINTS) as Breakpoint[]) {
		const map: unknown = raw.get(bp);
		if (!(map instanceof Y.Map)) continue;
		const clean: StyleMap = {};
		for (const [prop, value] of map.entries() as IterableIterator<[string, unknown]>) {
			if (isStyleProperty(prop) && typeof value === 'string' && isSafeStyleValue(value)) {
				clean[prop] = value;
			}
		}
		if (Object.keys(clean).length) style[bp] = clean;
	}
	return style;
}

/**
 * Lee el Y.Doc como documento de Eidos, descartando lo que no sea válido.
 * Devuelve null si todavía no llegó la página raíz (por ejemplo, al entrar
 * a una sala y esperar a la otra persona).
 */
export function readDocument(ydoc: Y.Doc): EidosDocument | null {
	const meta = metaOf(ydoc);
	const ynodes = nodesOf(ydoc);
	const root: unknown = meta.get('root');
	if (!isNodeId(root)) return null;
	const yroot = ynodes.get(root);
	if (!(yroot instanceof Y.Map) || yroot.get('type') !== 'page') return null;
	const rawTitle: unknown = meta.get('title');
	const title = typeof rawTitle === 'string' ? rawTitle.slice(0, MAX_TITLE) : 'Sin título';

	const nodes: Record<string, EidosNode> = {};
	const seen = new Set<string>([root]);
	// Recorre desde la raíz: lo que no cuelga de ella (o se repite) se ignora.
	const visit = (id: string, ynode: YNode): EidosNode => {
		const type = ynode.get('type') as EidosNode['type'];
		const children: string[] = [];
		const ychildren: unknown = ynode.get('children');
		if (canHaveChildren(type) && ychildren instanceof Y.Array) {
			for (const child of ychildren.toArray() as unknown[]) {
				if (!isNodeId(child) || seen.has(child) || seen.size >= MAX_NODES) continue;
				const ychild = ynodes.get(child);
				if (!(ychild instanceof Y.Map)) continue;
				const childType: unknown = ychild.get('type');
				if (!isNodeType(childType) || childType === 'page') continue;
				seen.add(child);
				children.push(child);
				nodes[child] = visit(child, ychild);
			}
		}
		return {
			id,
			type,
			props: readProps(type, ynode.get('props')),
			style: readStyle(ynode.get('style')),
			children
		};
	};
	nodes[root] = visit(root, yroot);
	return {
		format: 'essia-eidos',
		version: CURRENT_VERSION,
		title,
		root,
		nextId: Object.keys(nodes).length + 1,
		nodes
	};
}
