import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import * as Y from 'yjs';
import { addNode, createDocument, updateProps } from '@essia/eidos-core';
import {
	applyDocument,
	CHUNK_BYTES,
	createRoomSecret,
	deriveRoom,
	isRoomSecret,
	linkDocument,
	open,
	parseSignal,
	readDocument,
	Reassembler,
	Room,
	seal,
	secretFromHash,
	shareUrl,
	shouldInitiate,
	splitMessage,
	writeDocument,
	type RoomState
} from '../src/index.ts';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function until(check: () => boolean, ms = 2000) {
	const start = Date.now();
	while (!check()) {
		if (Date.now() - start > ms) throw new Error('Se acabó el tiempo esperando.');
		await wait(10);
	}
}

void describe('sincronizar por un canal', async () => {
	await it('dos copias se ponen al día y siguen igual', () => {
		const a = new Y.Doc();
		const b = new Y.Doc();
		writeDocument(a, addNode(createDocument('x'), 'root', 'text').doc);
		const toB: Uint8Array[] = [];
		const toA: Uint8Array[] = [];
		const linkA = linkDocument(a, (m) => toB.push(m));
		const linkB = linkDocument(b, (m) => toA.push(m));
		const flush = () => {
			while (toA.length || toB.length) {
				for (const m of toB.splice(0)) linkB.receive(m);
				for (const m of toA.splice(0)) linkA.receive(m);
			}
		};
		flush();
		assert.deepEqual(readDocument(b), readDocument(a));
		const docB = readDocument(b)!;
		applyDocument(b, docB, updateProps(docB, 'n1', { text: 'desde B' }));
		flush();
		assert.equal(readDocument(a)!.nodes.n1.props.text, 'desde B');
	});

	await it('un mensaje roto no rompe nada', () => {
		const a = new Y.Doc();
		const errors: unknown[] = [];
		const link = linkDocument(
			a,
			() => {},
			(e) => errors.push(e)
		);
		link.receive(new Uint8Array([2, 255, 255, 255]));
		link.receive(new Uint8Array([9]));
		link.receive(new Uint8Array([]));
		assert.equal(errors.length, 3);
	});
});

void describe('trozos para WebRTC', async () => {
	await it('parte y junta un mensaje grande aunque lleguen desordenados', () => {
		const message = new Uint8Array(CHUNK_BYTES * 3 + 123).map((_, i) => i % 251);
		const parts = splitMessage(7, message);
		assert.equal(parts.length, 4);
		const r = new Reassembler();
		assert.equal(r.push(parts[2]), null);
		assert.equal(r.push(parts[0]), null);
		assert.equal(r.push(parts[3]), null);
		assert.deepEqual(r.push(parts[1]), message);
	});

	await it('un mensaje chico va en un solo trozo', () => {
		const parts = splitMessage(1, new Uint8Array([1, 2, 3]));
		assert.equal(parts.length, 1);
		assert.deepEqual(new Reassembler().push(parts[0]), new Uint8Array([1, 2, 3]));
	});

	await it('rechaza trozos inválidos', () => {
		const r = new Reassembler();
		assert.throws(() => r.push(new Uint8Array([1, 2])));
		const bad = new Uint8Array(8);
		new DataView(bad.buffer).setUint16(4, 5);
		new DataView(bad.buffer).setUint16(6, 2);
		assert.throws(() => r.push(bad));
	});
});

void describe('link y cifrado', async () => {
	await it('el secreto va en el # y se lee de vuelta', () => {
		const secret = createRoomSecret();
		assert.ok(isRoomSecret(secret));
		const url = shareUrl('https://eidos.ejemplo.dev/?x=1#otra', secret);
		assert.equal(new URL(url).hash, `#sala=${secret}`);
		assert.equal(secretFromHash(new URL(url).hash), secret);
		assert.equal(secretFromHash('#sala=corto'), null);
		assert.equal(secretFromHash(''), null);
	});

	await it('el mismo secreto da la misma sala; el servidor no ve el secreto', async () => {
		const secret = createRoomSecret();
		const one = await deriveRoom(secret);
		const two = await deriveRoom(secret);
		assert.equal(one.topic, two.topic);
		assert.equal(one.topic.length, 43);
		assert.ok(!one.topic.includes(secret));
		const other = await deriveRoom(createRoomSecret());
		assert.notEqual(other.topic, one.topic);
	});

	await it('solo quien tiene el link puede leer los mensajes', async () => {
		const mine = await deriveRoom(createRoomSecret());
		const stranger = await deriveRoom(createRoomSecret());
		const sealed = await seal(mine.key, new TextEncoder().encode('hola'));
		assert.equal(new TextDecoder().decode(await open(mine.key, sealed)), 'hola');
		await assert.rejects(open(stranger.key, sealed));
		sealed[20] ^= 1;
		await assert.rejects(open(mine.key, sealed));
	});
});

void describe('mensajes de señalización', async () => {
	await it('solo llama uno de los dos', () => {
		assert.notEqual(shouldInitiate('aaaaaa', 'bbbbbb'), shouldInitiate('bbbbbb', 'aaaaaa'));
	});

	await it('valida la forma de cada mensaje', () => {
		assert.deepEqual(parseSignal({ from: 'abcdef', kind: 'hello' }), {
			from: 'abcdef',
			kind: 'hello'
		});
		assert.equal(parseSignal({ from: 'ABC', kind: 'hello' }), null);
		assert.equal(parseSignal({ from: 'abcdef', kind: 'hack' }), null);
		assert.equal(parseSignal({ from: 'abcdef', kind: 'offer', sdp: { type: 'answer' } }), null);
		assert.equal(parseSignal({ from: 'abcdef', to: 'x', kind: 'hello' }), null);
		const offer = parseSignal({
			from: 'abcdef',
			to: 'ghijkl',
			kind: 'offer',
			sdp: { type: 'offer', sdp: 'v=0', extra: 1 }
		});
		assert.deepEqual(offer?.sdp, { type: 'offer', sdp: 'v=0' });
	});
});

void describe('sala entre pestañas del mismo navegador', async () => {
	await it('dos pestañas con el mismo link editan el mismo documento', async () => {
		const secret = createRoomSecret();
		const a = new Y.Doc();
		writeDocument(a, addNode(createDocument('Compartida'), 'root', 'heading').doc);
		const b = new Y.Doc();
		const states: RoomState[] = [];
		const roomA = new Room({ secret, ydoc: a, peerId: 'aaaaaa' });
		const roomB = new Room({
			secret,
			ydoc: b,
			peerId: 'bbbbbb',
			onState: (s) => states.push(s)
		});
		const stranger = new Room({ secret: createRoomSecret(), ydoc: new Y.Doc(), peerId: 'cccccc' });
		try {
			await roomA.start();
			await roomB.start();
			await stranger.start();
			await until(() => readDocument(b) !== null);
			assert.equal(readDocument(b)!.title, 'Compartida');
			assert.equal(roomA.state.peers, 1);
			assert.equal(roomB.state.peers, 1);
			assert.equal(stranger.state.peers, 0);
			assert.equal(roomB.state.signaling, 'off');

			const docB = readDocument(b)!;
			applyDocument(b, docB, updateProps(docB, 'n1', { text: 'Hola desde B' }));
			await until(() => readDocument(a)!.nodes.n1.props.text === 'Hola desde B');

			roomB.close();
			await until(() => roomA.state.peers === 0);
			assert.equal(states.at(-1)?.peers, 0);
		} finally {
			roomA.close();
			roomB.close();
			stranger.close();
		}
	});
});
