/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import {
	CURRENT_VERSION,
	isBreakpoint,
	isNodeId,
	isNodeType,
	isSafeStyleValue,
	isStyleProperty,
	type EidosDocument
} from './model.ts';

export const FILE_EXTENSION = '.eidos';
export const MIME_TYPE = 'application/vnd.essia.eidos+json';

export function serializeDocument(doc: EidosDocument): string {
	return JSON.stringify(doc, null, '\t') + '\n';
}

function fail(reason: string): never {
	throw new Error(`Este archivo no es un archivo de Eidos válido: ${reason}`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Lee un archivo .eidos y comprueba todo antes de confiar en él. */
export function parseDocument(text: string): EidosDocument {
	let data: unknown;
	try {
		data = JSON.parse(text);
	} catch {
		fail('no es JSON.');
	}
	if (!isRecord(data) || data.format !== 'essia-eidos') fail('no es un archivo de Eidos.');
	if (data.version !== CURRENT_VERSION) {
		throw new Error(
			`Este archivo usa la versión ${String(data.version)} del formato y esta versión de Eidos solo lee la ${CURRENT_VERSION}.`
		);
	}
	if (typeof data.title !== 'string') fail('falta el título.');
	if (typeof data.root !== 'string') fail('falta la raíz.');
	if (typeof data.nextId !== 'number' || !Number.isInteger(data.nextId)) fail('falta nextId.');
	if (!isRecord(data.nodes)) fail('faltan los bloques.');
	const nodes = data.nodes;
	for (const [id, raw] of Object.entries(nodes)) {
		if (!isNodeId(id)) fail('hay un bloque con un id no válido.');
		if (!isRecord(raw) || raw.id !== id) fail(`el bloque «${id}» está mal formado.`);
		if (!isNodeType(raw.type)) fail(`el bloque «${id}» tiene un tipo desconocido.`);
		if (!isRecord(raw.props)) fail(`el bloque «${id}» no tiene propiedades.`);
		for (const key of ['text', 'href', 'src', 'alt'] as const) {
			if (raw.props[key] !== undefined && typeof raw.props[key] !== 'string') {
				fail(`el bloque «${id}» tiene un texto o enlace que no es texto (${key}).`);
			}
		}
		if (raw.props.level !== undefined && ![1, 2, 3].includes(raw.props.level as number)) {
			fail(`el bloque «${id}» tiene un nivel de título no válido.`);
		}
		if (!Array.isArray(raw.children)) fail(`el bloque «${id}» no tiene lista de hijos.`);
		for (const child of raw.children) {
			if (typeof child !== 'string' || !Object.hasOwn(nodes, child)) {
				fail(`el bloque «${id}» apunta a «${String(child)}», que no existe.`);
			}
		}
		if (!isRecord(raw.style)) fail(`el bloque «${id}» no tiene estilos.`);
		for (const [bp, map] of Object.entries(raw.style)) {
			if (!isBreakpoint(bp) || !isRecord(map))
				fail(`el bloque «${id}» tiene un tamaño de pantalla desconocido.`);
			for (const [prop, value] of Object.entries(map)) {
				if (!isStyleProperty(prop)) fail(`propiedad CSS no permitida «${prop}».`);
				if (typeof value !== 'string' || !isSafeStyleValue(value)) {
					fail(`valor CSS no válido en «${id}».`);
				}
			}
		}
	}
	if (!isRecord(nodes[data.root])) fail('la raíz no existe.');
	return data as unknown as EidosDocument;
}
