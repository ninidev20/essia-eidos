import { defineConfig, exports } from 'cf/config';
import * as entrypoint from './src/index.ts' with { type: 'cf-worker' };

export default defineConfig({
	worker: {
		name: 'essia-senal',
		entrypoint,
		compatibilityDate: '2026-12-11',
		compatibilityFlags: ['enable_ctx_exports'],
		exports: {
			// Una instancia por sala. No guarda nada, pero el plan gratis solo admite SQLite.
			Sala: exports.durableObject({ storage: 'sqlite' })
		},
		// Propuesta de Klarihel: un subdominio propio para que otras herramientas de ESSIA
		// puedan usar la misma señalización.
		domains: ['senal.essia.ninidev20.dev']
	}
});
