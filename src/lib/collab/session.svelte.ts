import {
	applyDocument,
	createPeerId,
	createRoomSecret,
	LOCAL_ORIGIN,
	readDocument,
	Room,
	secretFromHash,
	shareUrl,
	writeDocument,
	type SignalingState
} from '@essia/eidos-collab';
import type { EidosDocument } from '@essia/eidos-core';
import * as Y from 'yjs';
import type { CollabSink, Editor } from '#lib/editor/editor.svelte.ts';
import { SIGNALING_URL } from './config.ts';

export type Role = 'host' | 'guest';

/**
 * Une el editor con una sala P2P. Quien crea el link («host») pone su página
 * en la sala; quien entra con el link («guest») espera a recibirla.
 */
export class CollabSession implements CollabSink {
	role = $state<Role | null>(null);
	link = $state<string | null>(null);
	peers = $state(0);
	signaling = $state<SignalingState>('off');
	waiting = $state(false);
	canUndo = $state(false);
	canRedo = $state(false);
	readonly idPrefix = createPeerId();

	active = $derived(this.role !== null);

	#editor: Editor;
	#ydoc?: Y.Doc;
	#room?: Room;
	#undo?: Y.UndoManager;
	/** Página propia de quien entra como invitado, para devolvérsela al salir. */
	#ownDoc?: EidosDocument;

	constructor(editor: Editor) {
		this.#editor = editor;
	}

	/** Crea una sala nueva con la página actual y devuelve el link. */
	async share(): Promise<string> {
		const secret = createRoomSecret();
		const ydoc = new Y.Doc();
		writeDocument(ydoc, this.#editor.doc);
		await this.#start(secret, ydoc, 'host');
		return this.link ?? '';
	}

	/** Entra a la sala de un link. */
	async join(secret: string) {
		if (this.role) this.leave();
		this.#ownDoc = this.#editor.doc;
		this.waiting = true;
		await this.#start(secret, new Y.Doc(), 'guest');
	}

	/** Si la URL trae #sala=…, entra a esa sala. */
	async joinFromHash(hash: string) {
		const secret = secretFromHash(hash);
		if (secret && secret !== this.#secret) await this.join(secret);
	}

	leave() {
		if (!this.role) return;
		const wasGuest = this.role === 'guest';
		this.#room?.close();
		this.#undo?.destroy();
		this.#ydoc?.destroy();
		this.#room = undefined;
		this.#undo = undefined;
		this.#ydoc = undefined;
		this.#secret = undefined;
		this.role = null;
		this.link = null;
		this.peers = 0;
		this.signaling = 'off';
		this.waiting = false;
		if (wasGuest && this.#ownDoc) {
			this.#editor.detach(this.#ownDoc);
			this.#editor.message = {
				kind: 'info',
				text: 'Saliste de la sala y volviste a tu proyecto. El compartido sigue con las demás personas.'
			};
		} else {
			this.#editor.detach();
		}
		this.#ownDoc = undefined;
		if (location.hash) history.replaceState(null, '', location.pathname + location.search);
	}

	// ── CollabSink ──────────────────────────────────────────────────────

	push(before: EidosDocument, after: EidosDocument) {
		if (this.#ydoc) applyDocument(this.#ydoc, before, after, LOCAL_ORIGIN);
	}

	undo() {
		this.#undo?.undo();
	}

	redo() {
		this.#undo?.redo();
	}

	// ── Interno ─────────────────────────────────────────────────────────

	#secret?: string;

	async #start(secret: string, ydoc: Y.Doc, role: Role) {
		this.#secret = secret;
		this.#ydoc = ydoc;
		this.role = role;
		this.link = shareUrl(location.href, secret);
		const hash = this.link.slice(this.link.indexOf('#'));
		if (location.hash !== hash) history.replaceState(null, '', hash);

		const undo = new Y.UndoManager([ydoc.getMap('meta'), ydoc.getMap('nodes')], {
			// eslint-disable-next-line svelte/prefer-svelte-reactivity -- no es estado de la vista
			trackedOrigins: new Set([LOCAL_ORIGIN])
		});
		const refreshUndo = () => {
			this.canUndo = undo.canUndo();
			this.canRedo = undo.canRedo();
		};
		undo.on('stack-item-added', refreshUndo);
		undo.on('stack-item-popped', refreshUndo);
		undo.on('stack-cleared', refreshUndo);
		this.#undo = undo;

		ydoc.on('update', (_update: Uint8Array, origin: unknown) => {
			if (origin === LOCAL_ORIGIN) return;
			const doc = readDocument(ydoc);
			if (!doc) return;
			this.waiting = false;
			this.#editor.receive(doc);
		});

		this.#editor.sink = this;
		this.#room = new Room({
			secret,
			ydoc,
			peerId: this.idPrefix,
			signalingUrl: SIGNALING_URL,
			onState: (state) => {
				this.peers = state.peers;
				this.signaling = state.signaling;
			},
			onError: (error) => console.warn('[eidos] colaboración:', error)
		});
		await this.#room.start();
	}
}
