// Service worker de Eidos: guarda la app al instalarla para que abra sin internet.
import { self } from '$app/service-worker';
import { version } from '$app/env';
import { assets, immutable } from '$app/manifest';
import { APP_SHELL, cacheName, strategyFor } from '../lib/pwa.ts';

const CACHE = cacheName(version);
const absolute = (path: string) => (path.startsWith('/') ? path : `/${path}`);
const PRECACHE = [
	APP_SHELL,
	...immutable.map((f) => absolute(f.path)),
	...assets.map((f) => absolute(f.path))
];
const PRECACHED = new Set(PRECACHE);

self.addEventListener('install', (event) => {
	event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)));
});

self.addEventListener('activate', (event) => {
	// Borra los cachés de versiones anteriores.
	event.waitUntil(
		caches
			.keys()
			.then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
	);
});

self.addEventListener('fetch', (event) => {
	const { request } = event;
	const strategy = strategyFor(request, self.location.origin, PRECACHED);
	if (strategy === 'ignore') return;

	event.respondWith(
		(async () => {
			const cache = await caches.open(CACHE);
			if (strategy === 'cache-first') {
				const hit = await cache.match(request);
				if (hit) return hit;
			}
			try {
				return await fetch(request);
			} catch (error) {
				// Sin conexión: el editor guardado al instalar, o lo que haya en el caché.
				const fallback =
					strategy === 'app-shell' ? await cache.match(APP_SHELL) : await cache.match(request);
				if (fallback) return fallback;
				throw error;
			}
		})()
	);
});
