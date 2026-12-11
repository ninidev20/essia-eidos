# Señalización de ESSIA

Servidor pequeño que presenta entre sí a los navegadores de una sala para que
abran una conexión directa (WebRTC). Lo usa la colaboración de Eidos. Decisión
en [ADR 0001](../docs/adr/0001-senalizacion-propia.md).

- Cada sala es un Durable Object de Cloudflare.
- Los mensajes llegan cifrados con la clave de la sala. El servidor solo los
  reparte: no los lee y no guarda nada.
- El nombre de la sala es un hash del secreto del link; el secreto nunca sale
  del navegador.
- Límites: 16 personas por sala, 200 000 caracteres por mensaje y 120
  mensajes cada 10 segundos por conexión. Solo acepta conexiones desde Eidos o
  desde `localhost`.
- Los `ping` se contestan sin despertar la sala (WebSocket Hibernation), así
  que una sala tranquila no gasta tiempo de cómputo.

## Costo

En el plan gratis de Workers no cobra: hay 100 000 peticiones a Durable
Objects y 13 000 GB-s por día. Si se pasan, deja de aceptar conexiones hasta el
día siguiente. Cada mensaje WebSocket cuenta como una petición.

## Desarrollo

```sh
bun install
bun run dev      # servidor local en http://localhost:5173
bun run test
bun run check
```

## Despliegue

Con Workers Builds, conectado al repositorio con:

- Directorio raíz: `senal`
- Comando de build: `bun run build`
- Comando de despliegue: `bunx cf deploy --prebuilt`

Queda en `wss://senal.essia.ninidev20.dev/salas/<sala>`.
