// Reglas del service worker de Eidos, sin APIs del navegador para poder probarlas con node --test.
//
// Eidos se publica dos veces desde el mismo Worker: en la raíz de su subdominio
// (base '') y en ninidev20.dev/eidos (base '/eidos'). En ninidev20.dev conviven
// otras apps, así que cada copia solo toca sus propias rutas y sus propios cachés.

/** Qué hace el service worker con una petición. */
export type Strategy = 'cache-first' | 'app-shell' | 'network-first' | 'ignore';

/** La base de la copia que sirve este service worker, sacada de dónde vive su archivo. */
export function baseFromScript(scriptUrl: string): string {
	return new URL('.', scriptUrl).pathname.replace(/\/$/, '');
}

/** La página que se guarda al instalar y que abre el editor sin internet. */
export function appShell(base: string): string {
	return `${base}/`;
}

/** Un archivo del manifiesto de SvelteKit (relativo a la base) como ruta absoluta. */
export function inBase(base: string, path: string): string {
	return `${base}/${path.replace(/^\//, '')}`;
}

/** Comienzo del nombre de los cachés de esta copia de Eidos. */
function cachePrefix(base: string): string {
	return base ? `eidos-ruta${base.replaceAll('/', '-')}-` : 'eidos-';
}

export function cacheName(version: string, base = ''): string {
	return `${cachePrefix(base)}${version}`;
}

/** Si un caché es de esta copia de Eidos (y no de otra app del mismo dominio). */
export function isOwnCache(key: string, base = ''): boolean {
	if (base) return key.startsWith(cachePrefix(base));
	return key.startsWith('eidos-') && !key.startsWith('eidos-ruta-');
}

/** Si una ruta cae dentro de la copia de Eidos con esta base. */
export function inScope(pathname: string, base: string): boolean {
	return !base || pathname === base || pathname.startsWith(`${base}/`);
}

/**
 * Decide la estrategia para una petición.
 * - Lo que no es GET, no es de nuestro dominio (señalización, sitios ajenos) o
 *   cae fuera de la base (otras apps de ninidev20.dev) no se toca.
 * - Los archivos del build y de `static/` ya están guardados: se sirven del caché.
 * - Las navegaciones van a la red y, sin conexión, abren el editor guardado.
 */
export function strategyFor(
	request: { method: string; url: string; mode?: string },
	origin: string,
	precached: ReadonlySet<string>,
	base = ''
): Strategy {
	if (request.method !== 'GET') return 'ignore';
	const url = new URL(request.url);
	if (url.origin !== origin) return 'ignore';
	if (!inScope(url.pathname, base)) return 'ignore';
	if (precached.has(url.pathname) && url.pathname !== appShell(base)) return 'cache-first';
	if (request.mode === 'navigate') return 'app-shell';
	return 'network-first';
}
