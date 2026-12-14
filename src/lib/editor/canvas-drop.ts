import { canHaveChildren, type EidosDocument, type NodeType } from 'essia-eidos-core';
import { isColumnsContainer } from './compositions.ts';
import type { Spot } from './placement.ts';

/** Caja de un bloque en el lienzo, en píxeles de la página. */
export interface Box {
	x: number;
	y: number;
	w: number;
	h: number;
}

export type Layout = Record<string, Box>;

export interface CanvasDrop extends Spot {
	index: number;
	/** Línea que muestra dónde quedará el bloque. */
	line: Box;
	/** Contenedor que se resalta. */
	target: string;
}

const area = (b: Box) => b.w * b.h;
const inside = (b: Box, x: number, y: number) =>
	x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;

function subtree(doc: EidosDocument, id: string | null): Set<string> {
	const out = new Set<string>();
	if (!id || !doc.nodes[id]) return out;
	const stack = [id];
	while (stack.length) {
		const current = stack.pop() as string;
		out.add(current);
		stack.push(...doc.nodes[current].children);
	}
	return out;
}

/** ¿Los hijos van uno debajo del otro (ninguno comparte franja vertical)? */
function isVertical(boxes: Box[]): boolean {
	for (let i = 1; i < boxes.length; i++) {
		const a = boxes[i - 1];
		const b = boxes[i];
		if (b.y < a.y + a.h - 2 && a.y < b.y + b.h - 2) return false;
	}
	return true;
}

/**
 * Dónde caería un bloque si se suelta en (x, y). Solo hay destinos ordenados:
 * antes, después o dentro de un contenedor; nada de posiciones libres
 * (decisión de Ricardo, 2026-12-13). Una sección solo va entre secciones.
 */
function rootDrop(doc: EidosDocument, layout: Layout): CanvasDrop {
	const box = layout[doc.root] ?? { x: 0, y: 0, w: 0, h: 0 };
	const index = doc.nodes[doc.root].children.length;
	return {
		parent: doc.root,
		index,
		target: doc.root,
		line: { x: box.x + 24, y: box.y + 24, w: Math.max(box.w - 48, 0), h: 2 }
	};
}

export function canvasDrop(
	doc: EidosDocument,
	layout: Layout,
	x: number,
	y: number,
	dragged: { id: string | null; type: Exclude<NodeType, 'page'> }
): CanvasDrop | null {
	const excluded = subtree(doc, dragged.id);
	let target = doc.root;
	if (dragged.type !== 'section') {
		const containers = Object.keys(doc.nodes).filter(
			(id) =>
				id !== doc.root &&
				!excluded.has(id) &&
				canHaveChildren(doc.nodes[id].type) &&
				layout[id] !== undefined
		);
		// Página sin secciones: el bloque va a la página y placeNew le crea su
		// sección vertical (decisión de Ricardo, 2026-12-13).
		if (!containers.length) return rootDrop(doc, layout);
		let hits = containers.filter((id) => inside(layout[id], x, y));
		if (!hits.length) {
			// Entre secciones o fuera de ellas: la sección más cercana en vertical.
			const sections = doc.nodes[doc.root].children.filter((id) => containers.includes(id));
			const nearest = sections
				.map((id) => {
					const b = layout[id];
					return { id, d: y < b.y ? b.y - y : y > b.y + b.h ? y - b.y - b.h : 0 };
				})
				.sort((a, b) => a.d - b.d)[0];
			if (!nearest) return null;
			const b = layout[nearest.id];
			const cy = Math.min(Math.max(y, b.y + 1), b.y + b.h - 1);
			const cx = Math.min(Math.max(x, b.x + 1), b.x + b.w - 1);
			hits = containers.filter((id) => inside(layout[id], cx, cy));
			x = cx;
			y = cy;
		}
		if (!hits.length) return null;
		target = hits.sort((a, b) => area(layout[a]) - area(layout[b]))[0];
		// En una sección con columnas, nada va suelto: va a la columna más cercana.
		if (isColumnsContainer(doc, target)) {
			const columns = doc.nodes[target].children.filter((c) => layout[c] && !excluded.has(c));
			const nearest = columns
				.map((id) => {
					const b = layout[id];
					return {
						id,
						d: x < b.x ? b.x - x : x > b.x + b.w ? x - b.x - b.w : 0,
						dy: Math.abs(b.y + b.h / 2 - y)
					};
				})
				.sort((a, b) => a.d - b.d || a.dy - b.dy)[0];
			if (nearest) target = nearest.id;
		}
	}
	const children = doc.nodes[target].children.filter((c) => c !== dragged.id && layout[c]);
	const boxes = children.map((c) => layout[c]);
	const vertical = isVertical(boxes);
	let index = 0;
	for (const b of boxes) {
		const before = vertical ? b.y + b.h / 2 < y : b.y + b.h < y || (y >= b.y && b.x + b.w / 2 < x);
		if (before) index++;
	}
	const box = layout[target] ?? { x: 0, y: 0, w: 0, h: 0 };
	let line: Box;
	if (!boxes.length) {
		line = { x: box.x + 8, y: box.y + box.h / 2 - 1, w: Math.max(box.w - 16, 0), h: 2 };
	} else if (vertical) {
		const prev = boxes[index - 1];
		const next = boxes[index];
		const lineY =
			prev && next ? (prev.y + prev.h + next.y) / 2 : prev ? prev.y + prev.h + 4 : next.y - 4;
		const ref = next ?? prev;
		line = { x: ref.x, y: lineY - 1, w: ref.w, h: 2 };
	} else {
		const ref = boxes[index] ?? boxes[index - 1];
		const lineX = boxes[index] ? ref.x - 6 : ref.x + ref.w + 4;
		line = { x: lineX, y: ref.y, w: 2, h: ref.h };
	}
	return { parent: target, index, line, target };
}
