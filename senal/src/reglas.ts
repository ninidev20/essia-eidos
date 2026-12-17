/* SPDX-License-Identifier: AGPL-3.0-or-later */

/**
 * Reglas del servidor de señalización. Están aparte del Worker para poder
 * probarlas sin el runtime de Cloudflare.
 */

/** Personas a la vez en una sala. */
export const MAX_PERSONAS = 16;

/** Tamaño máximo de un mensaje, en caracteres. Una oferta WebRTC cifrada cabe de sobra. */
export const MAX_MENSAJE = 200_000;

/** Mensajes que una conexión puede mandar en cada ventana de tiempo. */
export const MAX_RAFAGA = 120;
export const VENTANA_MS = 10_000;

/**
 * La sala es el SHA-256 del secreto del link en base64url: 43 caracteres.
 * El servidor nunca ve el secreto, solo este nombre.
 */
const SALA = /^[A-Za-z0-9_-]{43}$/;

const RUTA = /^\/salas\/([^/]+)\/?$/;

/** Devuelve el nombre de la sala si la ruta es válida, o null. */
export function salaDeRuta(pathname: string): string | null {
	const match = RUTA.exec(pathname);
	if (!match) return null;
	const sala = match[1]!;
	return SALA.test(sala) ? sala : null;
}

/** Sitios desde los que se permite conectar: el subdominio y ninidev20.dev/eidos. */
const ORIGENES = new Set(['https://eidos.essia.ninidev20.dev', 'https://ninidev20.dev']);
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;

/**
 * Solo las herramientas de ESSIA pueden usar el servidor desde un navegador.
 * No es seguridad (cualquier programa puede mentir el origen), pero evita que
 * otra página use la señalización a costa nuestra.
 */
export function origenPermitido(origin: string | null): boolean {
	if (!origin) return false;
	return ORIGENES.has(origin) || LOCAL.test(origin);
}

/** Lo que el servidor recuerda de cada conexión mientras la sala duerme. */
export interface Cuenta {
	/** Inicio de la ventana actual, en ms. */
	desde: number;
	/** Mensajes en la ventana actual. */
	mensajes: number;
}

export function cuentaNueva(ahora: number): Cuenta {
	return { desde: ahora, mensajes: 0 };
}

/**
 * Suma un mensaje a la cuenta. Devuelve la cuenta nueva y si la conexión se
 * pasó del límite.
 */
export function contar(cuenta: Cuenta, ahora: number): { cuenta: Cuenta; excedido: boolean } {
	const vigente = ahora - cuenta.desde < VENTANA_MS ? cuenta : cuentaNueva(ahora);
	const siguiente = { desde: vigente.desde, mensajes: vigente.mensajes + 1 };
	return { cuenta: siguiente, excedido: siguiente.mensajes > MAX_RAFAGA };
}

/** Un mensaje se reenvía solo si es texto y no es demasiado grande. */
export function mensajeValido(mensaje: unknown): mensaje is string {
	return typeof mensaje === 'string' && mensaje.length > 0 && mensaje.length <= MAX_MENSAJE;
}
