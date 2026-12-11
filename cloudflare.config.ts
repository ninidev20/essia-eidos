export default {
	worker: {
		name: 'essia-eidos',
		compatibilityDate: '2026-12-11',
		compatibilityFlags: ['nodejs_compat'],
		// Dominio propio (decisión de Ricardo, 2026-12-11). El certificado del Custom Domain
		// cubre el segundo nivel de subdominio, así que no hace falta Advanced Certificate Manager.
		domains: ['eidos.essia.ninidev20.dev']
	}
};
