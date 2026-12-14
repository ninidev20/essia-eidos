// Reglas del service worker de Eidos, sin APIs del navegador para poder probarlas con node --test.

/** Qué hace el service worker con una petición. */
export type Strategy = 'cache-first' | 'app-shell' | 'network-first' | 'ignore';

/** La página que se guarda al instalar y que abre el editor sin internet. */
export const APP_SHELL = '/';

export function cacheName(version: string): string {
	return `eidos-${version}`;
}

/**
 * Decide la estrategia para una petición.
 * - Lo que no es GET o no es de nuestro dominio (señalización, sitios ajenos) no se toca.
 * - Los archivos del build y de `static/` ya están guardados: se sirven del caché.
 * - Las navegaciones van a la red y, sin conexión, abren el editor guardado.
 */
export function strategyFor(
	request: { method: string; url: string; mode?: string },
	origin: string,
	precached: ReadonlySet<string>
): Strategy {
	if (request.method !== 'GET') return 'ignore';
	const url = new URL(request.url);
	if (url.origin !== origin) return 'ignore';
	if (precached.has(url.pathname) && url.pathname !== APP_SHELL) return 'cache-first';
	if (request.mode === 'navigate') return 'app-shell';
	return 'network-first';
}
