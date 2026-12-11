/** Elige la URL del servidor de señalización a partir de lo configurado al construir. */
export const DEFAULT_SIGNALING_URL = 'wss://senal.essia.ninidev20.dev';

export function resolveSignalingUrl(configured: unknown): string | undefined {
	if (configured === 'off') return undefined;
	if (typeof configured === 'string' && /^wss?:\/\//.test(configured)) return configured;
	return DEFAULT_SIGNALING_URL;
}
