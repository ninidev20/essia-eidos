/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * El link para compartir lleva un secreto en la parte que va después del #,
 * que el navegador nunca envía a ningún servidor. De ese secreto salen:
 *   - el nombre de la sala (un hash): lo único que ve el servidor de señalización;
 *   - la llave AES-GCM con la que se cifran los mensajes de señalización.
 * Quien no tenga el link no puede leer ni falsificar esos mensajes.
 */

const encoder = new TextEncoder();
const SECRET_PATTERN = /^[A-Za-z0-9_-]{22}$/;

function toBase64Url(bytes: Uint8Array): string {
	let binary = '';
	for (const byte of bytes) binary += String.fromCharCode(byte);
	return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

/** 16 bytes al azar (128 bits) en base64url: 22 caracteres. */
export function createRoomSecret(): string {
	return toBase64Url(crypto.getRandomValues(new Uint8Array(16)));
}

export function isRoomSecret(value: unknown): value is string {
	return typeof value === 'string' && SECRET_PATTERN.test(value);
}

export interface RoomKeys {
	/** Nombre público de la sala (43 caracteres base64url). */
	topic: string;
	key: CryptoKey;
}

export async function deriveRoom(secret: string): Promise<RoomKeys> {
	if (!isRoomSecret(secret)) throw new Error('El link de la sala no es válido.');
	const digest = await crypto.subtle.digest('SHA-256', encoder.encode(`eidos-sala:${secret}`));
	const base = await crypto.subtle.importKey('raw', encoder.encode(secret), 'HKDF', false, [
		'deriveKey'
	]);
	const key = await crypto.subtle.deriveKey(
		{
			name: 'HKDF',
			hash: 'SHA-256',
			salt: encoder.encode('essia-eidos'),
			info: encoder.encode('eidos-senalizacion-v1')
		},
		base,
		{ name: 'AES-GCM', length: 256 },
		false,
		['encrypt', 'decrypt']
	);
	return { topic: toBase64Url(new Uint8Array(digest)), key };
}

/** Cifra: 12 bytes de IV al azar + texto cifrado. */
export async function seal(key: CryptoKey, data: Uint8Array): Promise<Uint8Array> {
	const iv = crypto.getRandomValues(new Uint8Array(12));
	const cipher = new Uint8Array(
		await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data as Uint8Array<ArrayBuffer>)
	);
	const out = new Uint8Array(iv.length + cipher.length);
	out.set(iv);
	out.set(cipher, iv.length);
	return out;
}

/** Descifra; lanza un error si el mensaje no viene de alguien con el link. */
export async function open(key: CryptoKey, data: Uint8Array): Promise<Uint8Array> {
	if (data.length < 13) throw new Error('Mensaje cifrado demasiado corto.');
	const plain = await crypto.subtle.decrypt(
		{ name: 'AES-GCM', iv: data.subarray(0, 12) as Uint8Array<ArrayBuffer> },
		key,
		data.subarray(12) as Uint8Array<ArrayBuffer>
	);
	return new Uint8Array(plain);
}

export function bytesToBase64(bytes: Uint8Array): string {
	let binary = '';
	for (const byte of bytes) binary += String.fromCharCode(byte);
	return btoa(binary);
}

export function base64ToBytes(text: string): Uint8Array {
	const binary = atob(text);
	const bytes = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
	return bytes;
}
