// Manifiesto de la app instalable. La base es '' en el subdominio y '/eidos' en
// ninidev20.dev/eidos: cada copia se instala como su propia app.

export interface WebManifestIcon {
	src: string;
	sizes: string;
	type: string;
	purpose: 'any' | 'maskable';
}

export function webManifest(base: string) {
	const home = `${base}/`;
	const icon = (file: string, sizes: string, purpose: WebManifestIcon['purpose']) => ({
		src: `${base}/icons/${file}`,
		sizes,
		type: 'image/png',
		purpose
	});
	return {
		id: home,
		name: 'ESSIA Eidos',
		short_name: 'Eidos',
		description: 'Diseña páginas web de forma visual en tu navegador y llévate el código.',
		lang: 'es',
		dir: 'ltr',
		start_url: home,
		scope: home,
		display: 'standalone',
		background_color: '#0b0718',
		theme_color: '#0b0718',
		categories: ['design', 'productivity', 'developer'],
		icons: [
			icon('icon-192.png', '192x192', 'any'),
			icon('icon-512.png', '512x512', 'any'),
			icon('icon-maskable-512.png', '512x512', 'maskable')
		] satisfies WebManifestIcon[]
	};
}
