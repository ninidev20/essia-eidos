import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_SIGNALING_URL, resolveSignalingUrl } from '../src/lib/collab/signaling-url.ts';

void describe('URL de señalización', () => {
	void it('usa el servidor de ESSIA si no se configuró nada', () => {
		assert.equal(resolveSignalingUrl(undefined), DEFAULT_SIGNALING_URL);
		assert.equal(resolveSignalingUrl(''), DEFAULT_SIGNALING_URL);
		assert.equal(resolveSignalingUrl('https://no-es-ws.ejemplo'), DEFAULT_SIGNALING_URL);
	});

	void it('usa la URL configurada', () => {
		assert.equal(resolveSignalingUrl('ws://localhost:5173'), 'ws://localhost:5173');
	});

	void it('se puede apagar', () => {
		assert.equal(resolveSignalingUrl('off'), undefined);
	});
});
