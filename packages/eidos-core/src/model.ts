/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/** Tipos de bloque que entiende Eidos. */
export const NODE_TYPES = [
	'page',
	'section',
	'stack',
	'heading',
	'text',
	'button',
	'image'
] as const;

export type NodeType = (typeof NODE_TYPES)[number];

/** Tamaños de pantalla. «base» aplica a todos (móvil primero). */
export const BREAKPOINTS = {
	base: 0,
	tablet: 768,
	desktop: 1200
} as const;

export type Breakpoint = keyof typeof BREAKPOINTS;

/** Propiedades CSS que se pueden editar. Lista cerrada a propósito. */
export const STYLE_PROPERTIES = [
	'color',
	'background-color',
	'font-size',
	'font-weight',
	'text-align',
	'line-height',
	'padding',
	'margin',
	'gap',
	'width',
	'max-width',
	'border-radius',
	'border',
	'display',
	'flex-direction',
	'align-items',
	'justify-content',
	'grid-template-columns',
	'font-family',
	'font-style',
	'letter-spacing',
	'text-transform',
	'opacity',
	'aspect-ratio',
	'object-fit',
	'height',
	'min-height'
] as const;

export type StyleProperty = (typeof STYLE_PROPERTIES)[number];

export type StyleMap = Partial<Record<StyleProperty, string>>;

export interface NodeProps {
	text?: string;
	href?: string;
	src?: string;
	alt?: string;
	level?: 1 | 2 | 3;
}

export interface EidosNode {
	id: string;
	type: NodeType;
	props: NodeProps;
	style: Partial<Record<Breakpoint, StyleMap>>;
	children: string[];
}

/**
 * Documento de Eidos. Los nodos viven en un mapa plano por id para que
 * cada cambio toque una sola entrada (pensado para sincronizar con un CRDT).
 */
export interface EidosDocument {
	format: 'essia-eidos';
	version: 1;
	title: string;
	root: string;
	nextId: number;
	nodes: Record<string, EidosNode>;
}

export const CURRENT_VERSION = 1;

const CONTAINERS: ReadonlySet<NodeType> = new Set(['page', 'section', 'stack']);

export function canHaveChildren(type: NodeType): boolean {
	return CONTAINERS.has(type);
}

/**
 * Un id de bloque es una letra seguida de letras o números (máximo 64).
 * Se usa como nombre de clase CSS y atributo HTML, así que no puede llevar
 * comillas, espacios ni símbolos.
 */
export function isNodeId(value: unknown): value is string {
	return typeof value === 'string' && /^[a-zA-Z][a-zA-Z0-9]{0,63}$/.test(value);
}

export function isNodeType(value: unknown): value is NodeType {
	return typeof value === 'string' && (NODE_TYPES as readonly string[]).includes(value);
}

export function isStyleProperty(value: unknown): value is StyleProperty {
	return typeof value === 'string' && (STYLE_PROPERTIES as readonly string[]).includes(value);
}

export function isBreakpoint(value: unknown): value is Breakpoint {
	return typeof value === 'string' && Object.hasOwn(BREAKPOINTS, value);
}

/**
 * Un valor CSS es válido si no puede cerrar la regla ni cargar recursos.
 * Se permiten letras, números, espacios, %, #, ., -, coma y paréntesis de
 * funciones de color (rgb, hsl, oklch).
 */
export function isSafeStyleValue(value: string): boolean {
	if (value.length > 120) return false;
	if (!/^[a-zA-Z0-9 #%.,()\-/]*$/.test(value)) return false;
	if (/(url|expression|image-set|attr)\s*\(/i.test(value)) return false;
	return true;
}
