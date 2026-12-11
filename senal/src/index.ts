/* SPDX-License-Identifier: AGPL-3.0-or-later */

/**
 * Servidor de señalización de ESSIA (ADR 0001).
 *
 * Cada sala es un Durable Object. Recibe mensajes ya cifrados con la clave
 * de la sala y los reparte a las demás personas conectadas. No los lee, no
 * los guarda y no sabe quién es quién: solo ve el nombre de la sala y bytes.
 */

import { DurableObject } from 'cloudflare:workers';
import {
	MAX_PERSONAS,
	contar,
	cuentaNueva,
	mensajeValido,
	origenPermitido,
	salaDeRuta,
	type Cuenta
} from './reglas.ts';

// Cierres propios (rango 4000–4999 de WebSocket).
const CIERRE_LIMITE = 4008;
const CIERRE_MENSAJE = 4009;

export class Sala extends DurableObject {
	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env);
		// Los "ping" de los navegadores se contestan sin despertar la sala.
		ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
	}

	fetch(): Response {
		if (this.ctx.getWebSockets().length >= MAX_PERSONAS) {
			return new Response('La sala está llena.', { status: 429 });
		}
		const { 0: cliente, 1: servidor } = new WebSocketPair();
		this.ctx.acceptWebSocket(servidor);
		servidor.serializeAttachment(cuentaNueva(Date.now()));
		return new Response(null, { status: 101, webSocket: cliente });
	}

	webSocketMessage(ws: WebSocket, mensaje: string | ArrayBuffer): void {
		const { cuenta, excedido } = contar(ws.deserializeAttachment() as Cuenta, Date.now());
		ws.serializeAttachment(cuenta);
		if (excedido) {
			ws.close(CIERRE_LIMITE, 'Demasiados mensajes.');
			return;
		}
		if (!mensajeValido(mensaje)) {
			ws.close(CIERRE_MENSAJE, 'Mensaje no válido.');
			return;
		}
		for (const otro of this.ctx.getWebSockets()) {
			if (otro === ws) continue;
			try {
				otro.send(mensaje);
			} catch {
				// Esa conexión ya se cerró; la sala la suelta sola.
			}
		}
	}

	webSocketClose(ws: WebSocket, code: number): void {
		try {
			ws.close(code === 1005 ? 1000 : code, 'Adiós.');
		} catch {
			// Ya estaba cerrada.
		}
	}
}

export default {
	fetch(request, _env, ctx): Response | Promise<Response> {
		const url = new URL(request.url);
		if (url.pathname === '/') {
			return new Response(
				'Señalización de ESSIA. Solo reparte mensajes cifrados; no guarda nada.\n',
				{
					headers: { 'content-type': 'text/plain; charset=utf-8' }
				}
			);
		}
		const sala = salaDeRuta(url.pathname);
		if (!sala) return new Response('No existe.', { status: 404 });
		if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
			return new Response('Hace falta un WebSocket.', { status: 426 });
		}
		if (!origenPermitido(request.headers.get('Origin'))) {
			return new Response('Origen no permitido.', { status: 403 });
		}
		return ctx.exports.Sala.getByName(sala).fetch(request);
	}
} satisfies ExportedHandler;
