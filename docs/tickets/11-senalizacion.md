# 11 · Servidor de señalización

**Estado:** hecho · en vivo en `senal.essia.ninidev20.dev` desde el 2026-12-11. Ricardo probó una sala entre su PC y su celular con datos móviles (redes distintas) y los cambios se sincronizan (2026-12-11). Ver [ADR 0001](../adr/0001-senalizacion-propia.md).

## Qué hacer

- [x] Verificar límites y costo del plan gratis de Durable Objects: no cobra (100 000 peticiones y 13 000 GB-s por día; si se pasa, deja de conectar hasta el día siguiente).
- [x] Worker propio en Cloudflare con un Durable Object por sala: WebSocket que reenvía los mensajes cifrados entre los navegadores de la sala, sin guardar nada. Propuesta de Klarihel: Worker `essia-senal` en `senal.essia.ninidev20.dev`, para que otras herramientas de ESSIA lo usen también.
- [x] Límites básicos contra abuso: 16 personas por sala, 200 000 caracteres por mensaje, 120 mensajes cada 10 s por conexión, solo desde Eidos o `localhost`. Cada conexión entra a una sola sala.
- [x] La app usa `wss://senal.essia.ninidev20.dev` por defecto; `VITE_EIDOS_SIGNALING_URL` solo hace falta para cambiarlo (o `off` para apagarlo).
- [x] Desplegar con el CLI `cf`, igual que la app: Workers Builds con directorio raíz `senal` (pasos en `senal/README.md`).

## Hecho cuando

Dos navegadores en redes distintas se encuentran por el link y luego hablan directo; el Worker no guarda nada. Si alguien no logra conectar, se abre el ticket de TURN en Oracle.
