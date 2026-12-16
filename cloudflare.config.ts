import { triggers } from 'cf/config';

export default {
	worker: {
		name: 'essia-eidos',
		compatibilityDate: '2026-12-11',
		compatibilityFlags: ['nodejs_compat'],
		// Dominio propio (decisión de Ricardo, 2026-12-11). El certificado del Custom Domain
		// cubre el segundo nivel de subdominio, así que no hace falta Advanced Certificate Manager.
		domains: ['eidos.essia.ninidev20.dev'],
		// Eidos también se abre en ninidev20.dev/eidos (decisión de Ricardo, 2026-12-16).
		// Estas rutas mandan solo /eidos a este Worker; el resto de ninidev20.dev sigue en
		// el Worker del sitio, porque una ruta gana a un Custom Domain en el mismo nombre.
		triggers: [
			triggers.fetch({ pattern: 'ninidev20.dev/eidos', zone: 'ninidev20.dev' }),
			triggers.fetch({ pattern: 'ninidev20.dev/eidos/*', zone: 'ninidev20.dev' })
		]
	}
};
