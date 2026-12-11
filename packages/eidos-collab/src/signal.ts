/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Mensajes de señalización: lo que dos navegadores se dicen para abrir una
 * conexión WebRTC directa. Viajan cifrados por el servidor de señalización,
 * que solo los reparte entre quienes están en la misma sala.
 */

export type SignalKind = 'hello' | 'bye' | 'offer' | 'answer' | 'ice';

export interface Signal {
	from: string;
	/** Si falta, el mensaje es para todos en la sala. */
	to?: string;
	kind: SignalKind;
	sdp?: { type: 'offer' | 'answer'; sdp: string };
	candidate?: { candidate: string; sdpMid?: string | null; sdpMLineIndex?: number | null };
}

const PEER_ID = /^[a-z]{6}$/;
const KINDS: ReadonlySet<string> = new Set(['hello', 'bye', 'offer', 'answer', 'ice']);
const MAX_SDP = 64 * 1024;

/** Id corto de esta pestaña. También se usa como prefijo de los ids de bloque. */
export function createPeerId(): string {
	const letters = 'abcdefghijklmnopqrstuvwxyz';
	const bytes = crypto.getRandomValues(new Uint8Array(6));
	return Array.from(bytes, (b) => letters[b % 26]).join('');
}

export function isPeerId(value: unknown): value is string {
	return typeof value === 'string' && PEER_ID.test(value);
}

/**
 * Para que dos navegadores no se llamen a la vez, solo llama el de id menor.
 */
export function shouldInitiate(me: string, other: string): boolean {
	return me < other;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Valida un mensaje ya descifrado. Devuelve null si no tiene la forma esperada. */
export function parseSignal(value: unknown): Signal | null {
	if (!isRecord(value)) return null;
	const { from, to, kind, sdp, candidate } = value;
	if (!isPeerId(from) || typeof kind !== 'string' || !KINDS.has(kind)) return null;
	if (to !== undefined && !isPeerId(to)) return null;
	const signal: Signal = { from, kind: kind as SignalKind };
	if (to !== undefined) signal.to = to;
	if (kind === 'offer' || kind === 'answer') {
		if (
			!isRecord(sdp) ||
			sdp.type !== kind ||
			typeof sdp.sdp !== 'string' ||
			sdp.sdp.length > MAX_SDP
		) {
			return null;
		}
		signal.sdp = { type: kind, sdp: sdp.sdp };
	}
	if (kind === 'ice') {
		if (!isRecord(candidate) || typeof candidate.candidate !== 'string') return null;
		if (candidate.candidate.length > 4096) return null;
		signal.candidate = {
			candidate: candidate.candidate,
			sdpMid: typeof candidate.sdpMid === 'string' ? candidate.sdpMid : null,
			sdpMLineIndex: typeof candidate.sdpMLineIndex === 'number' ? candidate.sdpMLineIndex : null
		};
	}
	return signal;
}
