# Señalización P2P propia en Cloudflare

Para que dos computadoras distintas editen juntas, sus navegadores necesitan un punto de encuentro antes de hablar directo por WebRTC. Decidimos un Worker propio en Cloudflare con un Durable Object por sala, que solo reenvía mensajes de presentación cifrados con la clave de la sala y no guarda nada. Lo preferimos a los relés públicos (Trystero sobre Nostr, trackers o MQTT) porque esos dependen de terceros que pueden caerse o desaparecer sin aviso, y Eidos debe seguir funcionando aunque cambien. A cambio, mantenemos un servicio pequeño y vigilamos su costo.

**Decidido por Ricardo el 2026-12-11.**

## Consecuencias

- El servidor de señalización ve solo el nombre público de la sala y bytes cifrados; el documento nunca pasa por él.
- Con redes muy cerradas WebRTC puede no conectar sin un servidor TURN. Ricardo decidió el 2026-12-11 montarlo **después**, en su Oracle Cloud gratis, solo si alguien no logra conectar.
- Antes de construirlo hay que verificar los límites del plan gratis de Durable Objects y avisar si habría costo.
