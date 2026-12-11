# 11 · Servidor de señalización

**Estado:** listo · va primero (Ricardo, 2026-12-11). Ver [ADR 0001](../adr/0001-senalizacion-propia.md).

## Qué hacer

- Verificar límites y costo del plan gratis de Durable Objects y avisar a Ricardo antes de construir si habría cobro.
- Worker propio en Cloudflare con un Durable Object por sala: WebSocket que reenvía los mensajes cifrados entre los navegadores de la sala, sin guardar nada.
- Límites básicos contra abuso: tamaño de mensaje, personas por sala y salas por conexión.
- Configurar `VITE_EIDOS_SIGNALING_URL` en la app del PR #2.
- Desplegar con el CLI `cf`, igual que la app.

## Hecho cuando

Dos navegadores en redes distintas se encuentran por el link y luego hablan directo; el Worker no guarda nada. Si alguien no logra conectar, se abre el ticket de TURN en Oracle.
