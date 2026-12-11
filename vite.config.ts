import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import { defaultClientConditions, defaultServerConditions, defineConfig } from 'vite';

// Los paquetes del workspace exponen su código fuente con la condición
// `essia-source`; en npm se publica el JavaScript compilado (dist/).
const SOURCE = 'essia-source';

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

			adapter: adapter()
		})
	]
});
