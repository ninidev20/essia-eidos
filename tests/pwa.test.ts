import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { strategyFor, cacheName, APP_SHELL } from '../src/lib/pwa.ts';

const root = new URL('..', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');

interface Icon {
	src: string;
	sizes: string;
	purpose: string;
}
interface Manifest {
	name: string;
	start_url: string;
	display: string;
	icons: Icon[];
}

void describe('app instalable', async () => {
	const manifest = JSON.parse(read('static/manifest.webmanifest')) as Manifest;

	await it('el manifiesto abre el editor como app propia', () => {
		assert.equal(manifest.name, 'ESSIA Eidos');
		assert.equal(manifest.start_url, '/');
		assert.equal(manifest.display, 'standalone');
	});

	await it('trae íconos de 192 y 512, uno adaptable, y todos existen', () => {
		const sizes = manifest.icons.map((i) => i.sizes);
		assert.ok(sizes.includes('192x192'));
		assert.ok(sizes.includes('512x512'));
		assert.ok(manifest.icons.some((i) => i.purpose === 'maskable'));
		for (const icon of manifest.icons) assert.ok(existsSync(new URL(`static${icon.src}`, root)));
	});

	await it('la página enlaza el manifiesto y el ícono de iPhone', () => {
		const html = read('src/app.html');
		assert.match(html, /<link rel="manifest" href="\/manifest\.webmanifest" \/>/);
		assert.match(html, /<link rel="apple-touch-icon" href="\/icons\/apple-touch-icon\.png" \/>/);
		assert.ok(existsSync(new URL('static/icons/apple-touch-icon.png', root)));
	});
});

void describe('service worker', async () => {
	const origin = 'https://eidos.essia.ninidev20.dev';
	const precached = new Set([APP_SHELL, '/_app/immutable/entry/start.js', '/icons/icon-192.png']);
	const get = (path: string, mode = 'cors') => ({ method: 'GET', url: origin + path, mode });

	await it('sirve del caché los archivos guardados al instalar', () => {
		assert.equal(
			strategyFor(get('/_app/immutable/entry/start.js'), origin, precached),
			'cache-first'
		);
		assert.equal(strategyFor(get('/icons/icon-192.png'), origin, precached), 'cache-first');
	});

	await it('sin internet, cualquier navegación abre el editor guardado', () => {
		assert.equal(strategyFor(get('/', 'navigate'), origin, precached), 'app-shell');
		assert.equal(strategyFor(get('/?sala=abc', 'navigate'), origin, precached), 'app-shell');
	});

	await it('no toca otros dominios ni lo que no es GET', () => {
		assert.equal(strategyFor(get('/x'), origin, precached), 'network-first');
		assert.equal(
			strategyFor({ method: 'GET', url: 'https://senal.example/sala' }, origin, precached),
			'ignore'
		);
		assert.equal(strategyFor({ method: 'POST', url: origin + '/' }, origin, precached), 'ignore');
	});

	await it('cada versión usa su propio caché', () => {
		assert.notEqual(cacheName('1'), cacheName('2'));
	});
});
