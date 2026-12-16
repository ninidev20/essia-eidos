import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { webManifest } from '../src/lib/manifest.ts';
import {
	appShell,
	baseFromScript,
	cacheName,
	inBase,
	isOwnCache,
	strategyFor
} from '../src/lib/pwa.ts';

const root = new URL('..', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');

// Eidos se publica en la raíz de su subdominio y en ninidev20.dev/eidos.
const BASES = ['', '/eidos'];

void describe('app instalable', async () => {
	await it('el manifiesto abre el editor como app propia en cada copia', () => {
		for (const base of BASES) {
			const manifest = webManifest(base);
			assert.equal(manifest.name, 'ESSIA Eidos');
			assert.equal(manifest.start_url, `${base}/`);
			assert.equal(manifest.scope, `${base}/`);
			assert.equal(manifest.id, `${base}/`);
			assert.equal(manifest.display, 'standalone');
		}
	});

	await it('la copia de la raíz se sigue instalando igual que antes', () => {
		const manifest = webManifest('');
		assert.equal(manifest.id, '/');
		assert.equal(manifest.icons[0].src, '/icons/icon-192.png');
	});

	await it('trae íconos de 192 y 512, uno adaptable, y todos existen', () => {
		const manifest = webManifest('/eidos');
		const sizes = manifest.icons.map((i) => i.sizes);
		assert.ok(sizes.includes('192x192'));
		assert.ok(sizes.includes('512x512'));
		assert.ok(manifest.icons.some((i) => i.purpose === 'maskable'));
		for (const icon of manifest.icons) {
			assert.ok(icon.src.startsWith('/eidos/icons/'));
			assert.ok(existsSync(new URL(`static${icon.src.slice('/eidos'.length)}`, root)));
		}
	});

	await it('la página enlaza el manifiesto y el ícono de iPhone dentro de su base', () => {
		const html = read('src/app.html');
		assert.match(
			html,
			/<link rel="manifest" href="%sveltekit\.assets%\/manifest\.webmanifest" \/>/
		);
		assert.match(
			html,
			/<link rel="apple-touch-icon" href="%sveltekit\.assets%\/icons\/apple-touch-icon\.png" \/>/
		);
		assert.ok(existsSync(new URL('static/icons/apple-touch-icon.png', root)));
	});
});

void describe('service worker', async () => {
	const origin = 'https://eidos.essia.ninidev20.dev';
	const get = (path: string, mode = 'cors') => ({ method: 'GET', url: origin + path, mode });

	await it('sabe su base por dónde vive su archivo', () => {
		assert.equal(baseFromScript(`${origin}/service-worker.js`), '');
		assert.equal(baseFromScript('https://ninidev20.dev/eidos/service-worker.js'), '/eidos');
		assert.equal(inBase('', '_app/x.js'), '/_app/x.js');
		assert.equal(inBase('/eidos', '_app/x.js'), '/eidos/_app/x.js');
	});

	await it('sirve del caché los archivos guardados al instalar', () => {
		const precached = new Set([
			appShell(''),
			'/_app/immutable/entry/start.js',
			'/icons/icon-192.png'
		]);
		assert.equal(
			strategyFor(get('/_app/immutable/entry/start.js'), origin, precached),
			'cache-first'
		);
		assert.equal(strategyFor(get('/icons/icon-192.png'), origin, precached), 'cache-first');
	});

	await it('sin internet, cualquier navegación abre el editor guardado', () => {
		const precached = new Set([appShell('')]);
		assert.equal(strategyFor(get('/', 'navigate'), origin, precached), 'app-shell');
		assert.equal(strategyFor(get('/?sala=abc', 'navigate'), origin, precached), 'app-shell');
	});

	await it('no toca otros dominios ni lo que no es GET', () => {
		const precached = new Set([appShell('')]);
		assert.equal(strategyFor(get('/x'), origin, precached), 'network-first');
		assert.equal(
			strategyFor({ method: 'GET', url: 'https://senal.example/sala' }, origin, precached),
			'ignore'
		);
		assert.equal(strategyFor({ method: 'POST', url: origin + '/' }, origin, precached), 'ignore');
	});

	await it('en ninidev20.dev/eidos no toca las otras apps del sitio', () => {
		const site = 'https://ninidev20.dev';
		const precached = new Set([appShell('/eidos'), '/eidos/_app/immutable/entry/start.js']);
		const at = (path: string, mode = 'cors') => ({ method: 'GET', url: site + path, mode });
		assert.equal(strategyFor(at('/eidos/', 'navigate'), site, precached, '/eidos'), 'app-shell');
		assert.equal(
			strategyFor(at('/eidos/_app/immutable/entry/start.js'), site, precached, '/eidos'),
			'cache-first'
		);
		assert.equal(strategyFor(at('/myria/', 'navigate'), site, precached, '/eidos'), 'ignore');
		assert.equal(strategyFor(at('/', 'navigate'), site, precached, '/eidos'), 'ignore');
		assert.equal(strategyFor(at('/eidosx'), site, precached, '/eidos'), 'ignore');
	});

	await it('cada versión usa su propio caché y solo borra los suyos', () => {
		assert.notEqual(cacheName('1'), cacheName('2'));
		assert.notEqual(cacheName('1'), cacheName('1', '/eidos'));
		// La raíz conserva el nombre de antes, así su limpieza sigue igual.
		assert.equal(cacheName('1'), 'eidos-1');
		assert.ok(isOwnCache(cacheName('0'), ''));
		assert.ok(!isOwnCache(cacheName('0', '/eidos'), ''));
		assert.ok(isOwnCache(cacheName('0', '/eidos'), '/eidos'));
		assert.ok(!isOwnCache(cacheName('0'), '/eidos'));
		assert.ok(!isOwnCache('myria-1', '/eidos'));
		assert.ok(!isOwnCache('myria-1', ''));
	});
});
