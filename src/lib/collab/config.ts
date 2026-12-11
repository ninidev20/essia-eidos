/**
 * Servidor de señalización: solo presenta a los navegadores entre sí, con
 * mensajes cifrados. Sin él, la colaboración funciona entre pestañas del
 * mismo navegador, pero no entre computadoras distintas.
 *
 * Por defecto usa el servidor de ESSIA (carpeta `senal/`, ADR 0001). Se puede
 * cambiar al construir con VITE_EIDOS_SIGNALING_URL=wss://…, o apagar con
 * VITE_EIDOS_SIGNALING_URL=off.
 */
import { resolveSignalingUrl } from './signaling-url.ts';

export const SIGNALING_URL: string | undefined = resolveSignalingUrl(
	import.meta.env.VITE_EIDOS_SIGNALING_URL
);
