/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Los canales de datos de WebRTC aceptan mensajes de tamaño limitado
 * (en la práctica, unos 64 KB para que funcione en todos los navegadores).
 * Un documento con imágenes puede pesar megas, así que se parte en trozos.
 *
 * Cada trozo: 4 bytes id del mensaje + 2 bytes índice + 2 bytes total + datos.
 */

export const CHUNK_BYTES = 16 * 1024;
const HEADER = 8;
const MAX_PARTS = 1024; // 16 MB por mensaje
const MAX_PENDING = 8;

export function splitMessage(id: number, message: Uint8Array): Uint8Array<ArrayBuffer>[] {
	const total = Math.max(1, Math.ceil(message.length / CHUNK_BYTES));
	if (total > MAX_PARTS) throw new Error('Mensaje demasiado grande para enviarlo.');
	const parts: Uint8Array<ArrayBuffer>[] = [];
	for (let index = 0; index < total; index++) {
		const body = message.subarray(index * CHUNK_BYTES, (index + 1) * CHUNK_BYTES);
		const part = new Uint8Array(HEADER + body.length);
		const view = new DataView(part.buffer);
		view.setUint32(0, id >>> 0);
		view.setUint16(4, index);
		view.setUint16(6, total);
		part.set(body, HEADER);
		parts.push(part);
	}
	return parts;
}

/** Junta los trozos; devuelve el mensaje completo cuando llega el último. */
export class Reassembler {
	#pending = new Map<number, { total: number; parts: (Uint8Array | undefined)[]; got: number }>();

	push(part: Uint8Array): Uint8Array | null {
		if (part.length < HEADER) throw new Error('Trozo demasiado corto.');
		const view = new DataView(part.buffer, part.byteOffset, part.byteLength);
		const id = view.getUint32(0);
		const index = view.getUint16(4);
		const total = view.getUint16(6);
		if (total < 1 || total > MAX_PARTS || index >= total) throw new Error('Trozo no válido.');
		const body = part.subarray(HEADER);
		if (total === 1) return body;

		let entry = this.#pending.get(id);
		if (!entry) {
			if (this.#pending.size >= MAX_PENDING) {
				// Se descarta el mensaje incompleto más viejo.
				const oldest = this.#pending.keys().next().value as number;
				this.#pending.delete(oldest);
			}
			entry = { total, parts: new Array<Uint8Array | undefined>(total), got: 0 };
			this.#pending.set(id, entry);
		}
		if (entry.total !== total) throw new Error('Trozo no coincide con su mensaje.');
		if (!entry.parts[index]) {
			entry.parts[index] = body;
			entry.got++;
		}
		if (entry.got < total) return null;
		this.#pending.delete(id);
		const size = entry.parts.reduce((sum, p) => sum + (p?.length ?? 0), 0);
		const out = new Uint8Array(size);
		let offset = 0;
		for (const p of entry.parts as Uint8Array[]) {
			out.set(p, offset);
			offset += p.length;
		}
		return out;
	}
}
