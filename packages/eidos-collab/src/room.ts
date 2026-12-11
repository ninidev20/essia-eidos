/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Una sala de colaboración: conecta este navegador con los demás que abrieron
 * el mismo link y mantiene sus Y.Doc iguales.
 *
 * Dos caminos, sin cuentas ni base de datos:
 *   1. Pestañas del mismo navegador: BroadcastChannel (no necesita red).
 *   2. Otras computadoras: WebRTC directo. Para encontrarse usan un servidor de
 *      señalización que solo reparte mensajes cifrados; nunca ve el documento.
 */

import type * as Y from 'yjs';
import { Reassembler, splitMessage } from './chunks.ts';
import { base64ToBytes, bytesToBase64, deriveRoom, open, seal, type RoomKeys } from './crypto.ts';
import {
	createPeerId,
	isPeerId,
	parseSignal,
	shouldInitiate,
	type Signal,
	type SignalKind
} from './signal.ts';
import { linkDocument, type SyncLink } from './sync.ts';

export type SignalingState = 'off' | 'connecting' | 'on' | 'error';

export interface RoomState {
	/** Cuántas otras pestañas o personas están conectadas ahora. */
	peers: number;
	/** Estado del servidor de señalización (off si no hay uno configurado). */
	signaling: SignalingState;
}

export interface RoomOptions {
	secret: string;
	ydoc: Y.Doc;
	/** URL wss:// del servidor de señalización. Sin ella solo se ven pestañas del mismo navegador. */
	signalingUrl?: string;
	iceServers?: RTCIceServer[];
	peerId?: string;
	onState?: (state: RoomState) => void;
	onError?: (error: unknown) => void;
}

/** STUN público de Cloudflare: solo ayuda a cada navegador a saber su IP pública. */
export const DEFAULT_ICE_SERVERS: RTCIceServer[] = [{ urls: 'stun:stun.cloudflare.com:3478' }];

const MAX_PEERS = 16;

interface Peer {
	via: 'tab' | 'webrtc';
	link?: SyncLink;
	close(): void;
}

interface TabMessage {
	from: string;
	to?: string;
	kind: 'hello' | 'bye' | 'sync';
	data?: Uint8Array;
}

export class Room {
	readonly peerId: string;
	#options: RoomOptions;
	#keys?: RoomKeys;
	#peers = new Map<string, Peer>();
	#tab?: BroadcastChannel;
	#socket?: WebSocket;
	#signaling: SignalingState = 'off';
	#closed = false;
	#retry = 0;
	#timers = new Set<ReturnType<typeof setTimeout>>();
	#rtc = new Map<string, { pc: RTCPeerConnection; pending: RTCIceCandidateInit[] }>();

	constructor(options: RoomOptions) {
		this.#options = options;
		this.peerId = options.peerId ?? createPeerId();
		if (!isPeerId(this.peerId)) throw new Error('Id de pestaña no válido.');
	}

	get state(): RoomState {
		return { peers: this.#peers.size, signaling: this.#signaling };
	}

	async start() {
		this.#keys = await deriveRoom(this.#options.secret);
		if (this.#closed) return;
		this.#startTabs(this.#keys.topic);
		if (this.#options.signalingUrl) this.#connectSignaling();
		this.#emit();
	}

	close() {
		if (this.#closed) return;
		this.#closed = true;
		this.#tab?.postMessage({ from: this.peerId, kind: 'bye' } satisfies TabMessage);
		this.#tab?.close();
		if (this.#socket?.readyState === 1) void this.#signal({ kind: 'bye' });
		this.#socket?.close();
		for (const timer of this.#timers) clearTimeout(timer);
		for (const id of [...this.#peers.keys()]) this.#dropPeer(id);
		for (const { pc } of this.#rtc.values()) pc.close();
		this.#rtc.clear();
		this.#signaling = 'off';
		this.#emit();
	}

	#emit() {
		this.#options.onState?.(this.state);
	}

	#error(error: unknown) {
		this.#options.onError?.(error);
	}

	#addPeer(id: string, peer: Peer, send: (message: Uint8Array) => void) {
		this.#peers.set(id, peer);
		peer.link = linkDocument(this.#options.ydoc, send, (error) => this.#error(error));
		this.#emit();
	}

	#dropPeer(id: string) {
		const peer = this.#peers.get(id);
		if (!peer) return;
		this.#peers.delete(id);
		peer.link?.dispose();
		peer.close();
		this.#emit();
	}

	// ── Pestañas del mismo navegador ─────────────────────────────────────

	#startTabs(topic: string) {
		if (typeof BroadcastChannel === 'undefined') return;
		const tab = new BroadcastChannel(`essia-eidos:${topic}`);
		this.#tab = tab;
		tab.onmessage = (event: MessageEvent<unknown>) => this.#onTab(event.data);
		tab.postMessage({ from: this.peerId, kind: 'hello' } satisfies TabMessage);
	}

	#onTab(raw: unknown) {
		if (typeof raw !== 'object' || raw === null) return;
		const message = raw as Partial<TabMessage>;
		const from = message.from;
		if (!isPeerId(from) || from === this.peerId) return;
		if (message.to !== undefined && message.to !== this.peerId) return;
		const tab = this.#tab;
		if (!tab) return;
		switch (message.kind) {
			case 'hello': {
				if (!this.#peers.has(from) && this.#peers.size < MAX_PEERS) {
					// Responde a quien llegó para que también nos agregue.
					if (message.to === undefined) {
						tab.postMessage({ from: this.peerId, to: from, kind: 'hello' } satisfies TabMessage);
					}
					this.#addPeer(from, { via: 'tab', close: () => {} }, (data) =>
						tab.postMessage({
							from: this.peerId,
							to: from,
							kind: 'sync',
							data
						} satisfies TabMessage)
					);
				}
				break;
			}
			case 'sync': {
				const peer = this.#peers.get(from);
				if (peer?.via === 'tab' && message.data instanceof Uint8Array) {
					peer.link?.receive(message.data);
				}
				break;
			}
			case 'bye':
				if (this.#peers.get(from)?.via === 'tab') this.#dropPeer(from);
				break;
		}
	}

	// ── Señalización y WebRTC ───────────────────────────────────────────

	#setSignaling(state: SignalingState) {
		this.#signaling = state;
		this.#emit();
	}

	#connectSignaling() {
		const base = this.#options.signalingUrl;
		if (!base || !this.#keys || this.#closed) return;
		this.#setSignaling('connecting');
		let socket: WebSocket;
		try {
			socket = new WebSocket(`${base.replace(/\/$/, '')}/salas/${this.#keys.topic}`);
		} catch (error) {
			this.#error(error);
			this.#setSignaling('error');
			return;
		}
		this.#socket = socket;
		let ping: ReturnType<typeof setInterval> | undefined;
		socket.onopen = () => {
			this.#retry = 0;
			this.#setSignaling('on');
			void this.#signal({ kind: 'hello' });
			ping = setInterval(() => {
				if (socket.readyState === 1) socket.send('ping');
			}, 25_000);
		};
		socket.onmessage = (event: MessageEvent<unknown>) => {
			if (typeof event.data === 'string' && event.data !== 'pong') {
				void this.#onSignalText(event.data);
			}
		};
		socket.onclose = () => {
			if (ping) clearInterval(ping);
			if (this.#closed) return;
			this.#setSignaling('error');
			// Reintenta con espera creciente: 1 s, 2 s, 4 s… hasta 30 s.
			const wait = Math.min(30_000, 1000 * 2 ** this.#retry++);
			const timer = setTimeout(() => {
				this.#timers.delete(timer);
				this.#connectSignaling();
			}, wait);
			this.#timers.add(timer);
		};
	}

	async #signal(message: Omit<Signal, 'from'> & { kind: SignalKind }) {
		const socket = this.#socket;
		if (!socket || socket.readyState !== 1 || !this.#keys) return;
		const body = new TextEncoder().encode(JSON.stringify({ ...message, from: this.peerId }));
		const sealed = await seal(this.#keys.key, body);
		socket.send(JSON.stringify({ d: bytesToBase64(sealed) }));
	}

	async #onSignalText(text: string) {
		if (!this.#keys || text.length > 200_000) return;
		let signal: Signal | null;
		try {
			const envelope = JSON.parse(text) as { d?: unknown };
			if (typeof envelope.d !== 'string') return;
			const plain = await open(this.#keys.key, base64ToBytes(envelope.d));
			signal = parseSignal(JSON.parse(new TextDecoder().decode(plain)));
		} catch {
			return; // No viene de alguien con el link: se ignora.
		}
		if (!signal || signal.from === this.peerId) return;
		if (signal.to !== undefined && signal.to !== this.peerId) return;
		try {
			await this.#onSignal(signal);
		} catch (error) {
			this.#error(error);
		}
	}

	async #onSignal(signal: Signal) {
		const other = signal.from;
		switch (signal.kind) {
			case 'hello': {
				if (this.#peers.has(other) || this.#rtc.has(other)) return;
				if (this.#peers.size + this.#rtc.size >= MAX_PEERS) return;
				if (shouldInitiate(this.peerId, other)) await this.#call(other);
				else if (signal.to === undefined) await this.#signal({ kind: 'hello', to: other });
				break;
			}
			case 'offer': {
				if (this.#peers.has(other) || !signal.sdp) return;
				const { pc, pending } = this.#createConnection(other, false);
				await pc.setRemoteDescription(signal.sdp);
				for (const candidate of pending.splice(0)) await pc.addIceCandidate(candidate);
				await pc.setLocalDescription(await pc.createAnswer());
				const local = pc.localDescription;
				if (local) {
					await this.#signal({
						kind: 'answer',
						to: other,
						sdp: { type: 'answer', sdp: local.sdp }
					});
				}
				break;
			}
			case 'answer': {
				const entry = this.#rtc.get(other);
				if (!entry || !signal.sdp || entry.pc.signalingState !== 'have-local-offer') return;
				await entry.pc.setRemoteDescription(signal.sdp);
				for (const candidate of entry.pending.splice(0)) await entry.pc.addIceCandidate(candidate);
				break;
			}
			case 'ice': {
				const entry = this.#rtc.get(other);
				if (!entry || !signal.candidate) return;
				if (entry.pc.remoteDescription) await entry.pc.addIceCandidate(signal.candidate);
				else entry.pending.push(signal.candidate);
				break;
			}
			case 'bye':
				if (this.#peers.get(other)?.via === 'webrtc') this.#dropPeer(other);
				this.#closeConnection(other);
				break;
		}
	}

	async #call(other: string) {
		const { pc } = this.#createConnection(other, true);
		await pc.setLocalDescription(await pc.createOffer());
		const local = pc.localDescription;
		if (local) {
			await this.#signal({ kind: 'offer', to: other, sdp: { type: 'offer', sdp: local.sdp } });
		}
	}

	#closeConnection(other: string) {
		const entry = this.#rtc.get(other);
		if (!entry) return;
		this.#rtc.delete(other);
		entry.pc.close();
	}

	#createConnection(other: string, initiator: boolean) {
		this.#closeConnection(other);
		const pc = new RTCPeerConnection({
			iceServers: this.#options.iceServers ?? DEFAULT_ICE_SERVERS
		});
		const entry = { pc, pending: [] as RTCIceCandidateInit[] };
		this.#rtc.set(other, entry);
		pc.onicecandidate = (event) => {
			if (event.candidate) {
				const c = event.candidate.toJSON();
				void this.#signal({
					kind: 'ice',
					to: other,
					candidate: {
						candidate: c.candidate ?? '',
						sdpMid: c.sdpMid ?? null,
						sdpMLineIndex: c.sdpMLineIndex ?? null
					}
				});
			}
		};
		pc.onconnectionstatechange = () => {
			if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
				if (this.#peers.get(other)?.via === 'webrtc') this.#dropPeer(other);
				if (this.#rtc.get(other)?.pc === pc) this.#rtc.delete(other);
			}
		};
		const useChannel = (channel: RTCDataChannel) => {
			channel.binaryType = 'arraybuffer';
			const reassembler = new Reassembler();
			let messageId = 0;
			channel.onopen = () => {
				// Si ya está conectado por otra pestaña, no se duplica.
				if (this.#peers.has(other)) return;
				this.#addPeer(
					other,
					{ via: 'webrtc', close: () => this.#closeConnection(other) },
					(message) => {
						if (channel.readyState !== 'open') return;
						for (const part of splitMessage(messageId++, message)) channel.send(part);
					}
				);
			};
			channel.onmessage = (event: MessageEvent<unknown>) => {
				if (!(event.data instanceof ArrayBuffer)) return;
				try {
					const message = reassembler.push(new Uint8Array(event.data));
					if (message) this.#peers.get(other)?.link?.receive(message);
				} catch (error) {
					this.#error(error);
				}
			};
			channel.onclose = () => {
				if (this.#peers.get(other)?.via === 'webrtc') this.#dropPeer(other);
			};
		};
		if (initiator) useChannel(pc.createDataChannel('eidos', { ordered: true }));
		else pc.ondatachannel = (event) => useChannel(event.channel);
		return entry;
	}
}
