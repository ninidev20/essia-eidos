import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import { defaultClientConditions, defaultServerConditions, defineConfig } from 'vite';

// Los paquetes del workspace exponen su código fuente con la condición
// `essia-source`; en npm se publica el JavaScript compilado (dist/).
const SOURCE = 'essia-source';

// Eidos se publica dos veces en el mismo Worker: en la raíz de su subdominio y en
// ninidev20.dev/eidos (decisión de Ricardo, 2026-12-16). scripts/build.ts arma las dos.
const BASE = process.env.EIDOS_BASE ?? '';
if (BASE !== '' && BASE !== '/eidos') throw new Error(`EIDOS_BASE inválida: ${BASE}`);

export default defineConfig({
	resolve: { conditions: [SOURCE, ...defaultClientConditions] },
	ssr: { resolve: { conditions: [SOURCE, ...defaultServerConditions] } },
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			adapter: adapter(),
			paths: { base: BASE }
		})
	]
});
