/**
 * Servidor de señalización: solo presenta a los navegadores entre sí, con
 * mensajes cifrados. Sin él, la colaboración funciona entre pestañas del
 * mismo navegador, pero no entre computadoras distintas.
 *
 * Se configura al construir: VITE_EIDOS_SIGNALING_URL=wss://…
 */
const configured: unknown = import.meta.env.VITE_EIDOS_SIGNALING_URL;

export const SIGNALING_URL: string | undefined =
	typeof configured === 'string' && /^wss?:\/\//.test(configured) ? configured : undefined;
