/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Protocolo mínimo para que dos copias de un Y.Doc se pongan al día por
 * cualquier canal que lleve bytes (WebRTC, BroadcastChannel o uno de prueba).
 *
 * Mensajes: el primer byte dice el tipo.
 *   0 = «esto es lo que tengo» (vector de estado)
 *   1 = «te falta esto» (respuesta al 0)
 *   2 = cambio nuevo
 */

import * as Y from 'yjs';

const STATE = 0;
const MISSING = 1;
const UPDATE = 2;

/** Límite por mensaje ya armado: 16 MB. */
export const MAX_MESSAGE_BYTES = 16 * 1024 * 1024;

function frame(kind: number, payload: Uint8Array): Uint8Array {
	const out = new Uint8Array(payload.length + 1);
	out[0] = kind;
	out.set(payload, 1);
	return out;
}

export interface SyncLink {
	/** Entrega un mensaje recibido del otro lado. */
	receive(message: Uint8Array): void;
	/** Deja de escuchar el documento. */
	dispose(): void;
}

/**
 * Conecta un Y.Doc a un canal. Envía de inmediato su estado para que el otro
 * lado responda con lo que falte, y luego reenvía cada cambio.
 *
 * `onError` recibe mensajes rotos o maliciosos; nunca rompen el documento.
 */
export function linkDocument(
	ydoc: Y.Doc,
	send: (message: Uint8Array) => void,
	onError: (error: unknown) => void = () => {}
): SyncLink {
	const origin = Symbol('eidos-remote');
	const onUpdate = (update: Uint8Array, from: unknown) => {
		if (from !== origin) send(frame(UPDATE, update));
	};
	ydoc.on('update', onUpdate);
	send(frame(STATE, Y.encodeStateVector(ydoc)));

	return {
		receive(message) {
			try {
				if (message.length < 1 || message.length > MAX_MESSAGE_BYTES) {
					throw new Error('Mensaje vacío o demasiado grande.');
				}
				const payload = message.subarray(1);
				switch (message[0]) {
					case STATE:
						send(frame(MISSING, Y.encodeStateAsUpdate(ydoc, payload)));
						break;
					case MISSING:
					case UPDATE:
						Y.applyUpdate(ydoc, payload, origin);
						break;
					default:
						throw new Error(`Tipo de mensaje desconocido: ${message[0]}.`);
				}
			} catch (error) {
				onError(error);
			}
		},
		dispose() {
			ydoc.off('update', onUpdate);
		}
	};
}
