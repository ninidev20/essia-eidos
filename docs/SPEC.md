# ESSIA Eidos · Spec v0

> Estado: borrador del 2026-12-11 (Claude). Lo marcado **Decidido** viene de Ricardo; lo marcado **Propuesta** espera su visto bueno. Las preguntas abiertas están al final.

## 1. Qué es

Eidos es un editor visual de páginas web que corre entero en el navegador. Una persona que no sabe programar arma su página con bloques, la ajusta para móvil, tablet y escritorio, y se lleva el código.

## 2. Decisiones de Ricardo

| Fecha      | Decisión                                                                                                                                                                                                                  |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-09 | Una sola app web de edición y prototipado visual de páginas, más un paquete npm que comparte el núcleo.                                                                                                                   |
| 2026-12-09 | Repos `essia-*` en la cuenta personal `ninidev20`, sin organización.                                                                                                                                                      |
| 2026-12-11 | Bun como gestor de paquetes (antes npm).                                                                                                                                                                                  |
| 2026-12-08 | Despliegue con Cloudflare Workers Builds: fusionar a `main` publica.                                                                                                                                                      |
| 2026-12-10 | Público: gente que **no sabe programar**. Exporta a HTML/CSS sin framework, y luego a React, Svelte u otros.                                                                                                              |
| 2026-12-11 | Licencias: la app `AGPL-3.0-or-later`; los paquetes npm `MPL-2.0`.                                                                                                                                                        |
| 2026-12-11 | Todo en Svelte y en el navegador del cliente. Cualquier herramienta se comparte por link para colaborar. Cada persona guarda en su PC el archivo en que trabaja. Todo lo de NiniDev20 es **peer to peer y sin registro**. |

## 3. Principios

1. **Sin cuenta.** Abres la página y trabajas. Nada pide correo ni contraseña.
2. **Tu archivo es tuyo.** El proyecto se guarda como archivo `.eidos` en tu equipo. El navegador guarda una copia de respaldo local.
3. **Nada sale de tu equipo sin que lo pidas.** Las imágenes se procesan en el navegador. La colaboración va directo entre navegadores (P2P).
4. **Código limpio y determinista.** El mismo documento da siempre el mismo HTML/CSS, sin IA en medio.
5. **Seguro al abrir archivos ajenos.** Un `.eidos` recibido se valida entero antes de usarlo; nada de lo que trae puede inyectar HTML, CSS o scripts.

## 4. Arquitectura

```
essia-eidos/
├── packages/eidos-core/   @essia/eidos-core · MPL-2.0 · sin dependencias
│   └── modelo, operaciones puras, exportar HTML/CSS, leer y validar .eidos
└── src/                   app SvelteKit · AGPL-3.0-or-later
    ├── lib/editor/        estado del editor, archivos, vista previa
    └── lib/components/    barra, paleta, capas, lienzo, propiedades
```

- **Modelo de documento (v1):** mapa plano de bloques por id (`nodes`), cada uno con `type`, `props`, `style` por tamaño de pantalla (`base`, `tablet` ≥ 768 px, `desktop` ≥ 1200 px) y `children`. El mapa plano está pensado para sincronizarse con un CRDT: cada cambio toca una entrada.
- **Bloques v0:** página, sección, columna, título, texto, botón, imagen.
- **Estilos:** lista cerrada de 17 propiedades CSS; los valores se validan para que no cierren la regla ni carguen recursos.
- **Exportación:** HTML semántico con clases `e-<id>` y CSS móvil primero con media queries. Un solo `index.html` con el CSS dentro.
- **Lienzo:** iframe con `sandbox="allow-scripts"` (sin mismo origen) y una política de contenido que bloquea la red. Muestra la misma exportación que se descarga, más un script que avisa qué bloque tocaste.
- **Despliegue:** `@sveltejs/adapter-cloudflare` + `cloudflare.config.ts` (Worker `essia-eidos`), listo para conectar Workers Builds.

## 5. Colaboración P2P por link (Propuesta)

Objetivo: compartir un link, que la otra persona lo abra y editen juntos, sin cuentas y sin que un servidor guarde ni lea el documento.

### Opciones comparadas

| Opción                                      | Cómo se encuentran los navegadores                                                 | A favor                                                                                                                                                   | En contra                                                                                  |
| ------------------------------------------- | ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| **A. Yjs + y-webrtc + señalización propia** | Worker pequeño en Cloudflare (WebSocket) que solo presenta a los pares de una sala | CRDT maduro y muy usado; `Y.Map` encaja con el mapa plano de bloques; y-webrtc cifra con la clave de la sala; la señalización es nuestra y no guarda nada | Hay que mantener un Worker mínimo; sin TURN, algunas redes estrictas no conectan           |
| **B. Yjs + Trystero**                       | Infraestructura pública (relés Nostr, trackers BitTorrent o MQTT)                  | Cero servidores propios                                                                                                                                   | Dependes de relés de terceros que pueden caerse o cambiar; los ids de sala pasan por ellos |
| **C. Automerge / Loro**                     | Adaptadores de red propios                                                         | Buen historial y formatos binarios                                                                                                                        | Menos ecosistema WebRTC listo; más trabajo de integración                                  |

**Recomendación (propuesta):** A. Yjs con y-webrtc y una señalización propia mínima en Cloudflare (Worker + Durable Object por sala, sin almacenamiento). El link lleva la sala y la clave en el fragmento (`#sala=…&clave=…`), que el navegador nunca envía a un servidor, así que la señalización no puede leer el documento. STUN público para conectar; TURN solo como respaldo opcional (ver servicios). B queda como plan sin servidores si Ricardo prefiere no mantener ni el Worker.

Versiones, límites y costos de y-webrtc, Durable Objects y TURN están **por verificar** antes de implementar.

### Cómo encaja con el modelo

- El documento pasa a vivir en un `Y.Doc` con un `Y.Map` de bloques; `eidos-core` sigue siendo puro y se usa para validar y exportar.
- Guardar en el PC sigue igual: se serializa el estado actual a `.eidos`.
- Deshacer pasa a `Y.UndoManager` (solo deshace tus propios cambios).

### Lo que se implementó (propuesta de Klarihel, 2026-12-11)

Ricardo aún no eligió entre A y B. Mientras tanto se construyó una base que sirve para ambas y que no depende de nadie:

- **Paquete `@essia/eidos-collab` (MPL-2.0).** Yjs 13 con un protocolo de sincronía propio y pequeño (vector de estado, lo que falta, cambios). No usa y-webrtc porque su dependencia simple-peer pide polyfills de Node en el navegador; el transporte WebRTC es propio, con `RTCPeerConnection` nativo y mensajes partidos en trozos de 16 KiB.
- **Link.** `#sala=<secreto>`: 16 bytes aleatorios en base64url. De ese secreto salen el nombre público de la sala (SHA-256) y una clave AES-GCM (HKDF). El fragmento nunca viaja al servidor.
- **Señalización cifrada.** Las ofertas, respuestas y candidatos WebRTC van cifrados con la clave de la sala, así que el servidor de señalización solo ve el nombre público de la sala y bytes cifrados. La URL se configura con `VITE_EIDOS_SIGNALING_URL` (`wss://…`); sin ella, solo se conectan pestañas del mismo navegador (`BroadcastChannel`).
- **Lo que llega de otros se limpia.** `readDocument` revisa ids, tipos, props, estilos, tamaños y ciclos antes de pintar nada.
- **Ids sin choques.** Cada persona crea bloques con su propio prefijo (`n<prefijo><número>`), así dos personas nunca crean el mismo id a la vez.
- **Deshacer.** `Y.UndoManager` con origen local: solo deshace lo tuyo.
- **Quien entra por link** ve la página compartida, no pisa su copia guardada en el navegador y al salir vuelve a su página. Guardar `.eidos` funciona para todos.

Falta: el servidor de señalización (Worker + Durable Object, decisión A) o los relés públicos (B), TURN, awareness (quién tiene qué bloque elegido) y probarlo entre dos computadoras reales.

## 6. Fuera de la v0

Colaboración P2P (ticket 03), exportar a Svelte y React (tickets 05 y 06), arrastrar y soltar, plantillas, formularios con backend, CMS, hosting, IA.

## 7. Preguntas abiertas para Ricardo

1. **Señalización P2P:** ¿Worker propio mínimo (A) o cero servidores con relés públicos (B)?
2. **Nombre del paquete npm:** `@essia/eidos-core` es provisional. El scope `@essia` no está verificado en npm.
3. **Dirección visual del editor:** hoy usa la paleta Atelier Crepuscular del sitio de forma sencilla. ¿Se diseña aparte o se sigue al sitio?
4. **Editar archivos existentes:** la investigación del 2026-12-10 dejó abierto si Eidos también abre HTML ya hecho o solo crea páginas desde cero. Esta v0 solo crea desde cero.
5. **Subdominio:** ¿`eidos.ninidev20.dev`, `essia.ninidev20.dev/eidos` u otro? Hay que conectar Workers Builds a este repo para publicarlo.
