// El manifiesto de la app instalable, con rutas que dependen de dónde se publica
// Eidos: la raíz de su subdominio o ninidev20.dev/eidos.
import { json } from '@sveltejs/kit';
import { webManifest } from '#lib/manifest.ts';
import type { RequestHandler } from './$types';

export const prerender = true;

export const GET: RequestHandler = ({ url }) => {
	const base = url.pathname.replace(/\/manifest\.webmanifest$/, '');
	return json(webManifest(base), {
		headers: { 'content-type': 'application/manifest+json' }
	});
};
