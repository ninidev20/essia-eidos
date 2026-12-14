# ESSIA Eidos · Spec v0

> Estado: borrador del 2026-12-11 (Claude). Lo marcado **Decidido** viene de Ricardo; lo marcado **Propuesta** espera su visto bueno. Las preguntas abiertas están al final.

## 1. Qué es

Eidos es un editor visual de páginas web que corre entero en el navegador. Una persona que no sabe programar arma su página con bloques, la ajusta para móvil, tablet y escritorio, y se lleva el código.

## 2. Decisiones de Ricardo

| Fecha      | Decisión                                                                                                                                                                                                                                                                         |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-09 | Una sola app web de edición y prototipado visual de páginas, más un paquete npm que comparte el núcleo.                                                                                                                                                                          |
| 2026-12-09 | Repos `essia-*` en la cuenta personal `ninidev20`, sin organización.                                                                                                                                                                                                             |
| 2026-12-11 | Bun como gestor de paquetes (antes npm).                                                                                                                                                                                                                                         |
| 2026-12-11 | Señalización P2P: Worker propio en Cloudflare con un Durable Object por sala, sin almacenamiento ([ADR 0001](adr/0001-senalizacion-propia.md)).                                                                                                                                  |
| 2026-12-11 | TURN: después, en el Oracle Cloud gratis de Ricardo, solo si alguien no logra conectar.                                                                                                                                                                                          |
| 2026-12-11 | Eidos solo crea páginas desde cero; no abre ni importa HTML ya hecho. Importar sería un proyecto aparte.                                                                                                                                                                         |
| 2026-12-11 | Prioridad: primero colaborar entre computadoras (Worker de señalización y probar el PR #2), antes que React o pulir el editor.                                                                                                                                                   |
| 2026-12-11 | Nombre npm del núcleo: `essia-eidos-core`, sin scope (libre en npm al 2026-12-11).                                                                                                                                                                                               |
| 2026-12-11 | Dirección visual: el editor tiene un diseño propio, neutro y sobrio, con detalles de la marca ESSIA; no copia la paleta del sitio.                                                                                                                                               |
| 2026-12-11 | Lo que la persona arma se llama **proyecto**; «página» es solo el bloque de más afuera. Glosario en [`CONTEXT.md`](../CONTEXT.md).                                                                                                                                               |
| 2026-12-11 | Dominio de la app: `eidos.essia.ninidev20.dev` (Custom Domain del Worker `essia-eidos`).                                                                                                                                                                                         |
| 2026-12-13 | Composiciones «En vertical», «Dos columnas» e «Imagen con texto»; «Añadir aquí» en lo vacío y + entre bloques. Tocar elige; en el celular solo se arrastra desde el asa. Al arrastrar se ve el espacio y la columna destino. Deshacer de un toque. Vistas Computadora y Celular. |
| 2026-12-13 | En el celular las columnas se apilan solas, de izquierda a derecha, sin un control para invertir. Solo se suelta en destinos ordenados (antes, después o dentro), nada encimado. Texto sobre imagen solo con la sección «Portada».                                               |
| 2026-12-13 | Soltar una imagen en el lienzo vacío crea una sección vertical. Pasar de una a dos columnas deja todo a la izquierda, en orden, y la derecha vacía con «Añadir aquí»; no se reparte solo.                                                                                        |
| 2026-12-14 | Rediseño «lienzo protagonista» con la imagen de referencia de Arais: lienzo a pantalla completa, controles flotantes, edición directa, barra contextual por tipo de bloque, barra de abajo para crear. El ejemplo Bruma se arma con bloques reales.                              |
| 2026-12-08 | Despliegue con Cloudflare Workers Builds: fusionar a `main` publica.                                                                                                                                                                                                             |
| 2026-12-10 | Público: gente que **no sabe programar**. Exporta a HTML/CSS sin framework, y luego a React, Svelte u otros.                                                                                                                                                                     |
| 2026-12-11 | Licencias: la app `AGPL-3.0-or-later`; los paquetes npm `MPL-2.0`.                                                                                                                                                                                                               |
| 2026-12-11 | Todo en Svelte y en el navegador del cliente. Cualquier herramienta se comparte por link para colaborar. Cada persona guarda en su PC el archivo en que trabaja. Todo lo de NiniDev20 es **peer to peer y sin registro**.                                                        |

## 3. Principios

1. **Sin cuenta.** Abres la página y trabajas. Nada pide correo ni contraseña.
2. **Tu archivo es tuyo.** El proyecto se guarda como archivo `.eidos` en tu equipo. El navegador guarda una copia de respaldo local.
3. **Nada sale de tu equipo sin que lo pidas.** Las imágenes se procesan en el navegador. La colaboración va directo entre navegadores (P2P).
4. **Código limpio y determinista.** El mismo documento da siempre el mismo HTML/CSS, sin IA en medio.
5. **Seguro al abrir archivos ajenos.** Un `.eidos` recibido se valida entero antes de usarlo; nada de lo que trae puede inyectar HTML, CSS o scripts.

## 4. Arquitectura

```
essia-eidos/
├── packages/eidos-core/   essia-eidos-core · MPL-2.0 · sin dependencias
│   └── modelo, operaciones puras, exportar HTML/CSS, leer y validar .eidos
└── src/                   app SvelteKit · AGPL-3.0-or-later
    ├── lib/editor/        estado del editor, composiciones, dónde cae cada bloque, archivos, lienzo
    └── lib/components/    barra de arriba, lienzo, barra contextual, barra de abajo, capas, propiedades
```

- **Modelo de documento (v1):** mapa plano de bloques por id (`nodes`), cada uno con `type`, `props`, `style` por tamaño de pantalla (`base`, `tablet` ≥ 768 px, `desktop` ≥ 1200 px) y `children`. El mapa plano está pensado para sincronizarse con un CRDT: cada cambio toca una entrada.
- **Bloques v0:** página, sección, columna, título, texto, botón, imagen.
- **Estilos:** lista cerrada de 27 propiedades CSS; los valores se validan para que no cierren la regla ni carguen recursos.
- **Exportación:** HTML semántico con clases `e-<id>` y CSS móvil primero con media queries. Un solo `index.html` con el CSS dentro.
- **Lienzo:** iframe con `sandbox="allow-scripts"` (sin mismo origen) y una política de contenido que bloquea la red. Muestra la misma exportación que se descarga, más un script que avisa qué bloque tocaste, dónde está cada bloque, el texto que escribes encima y las fotos que sueltas. La selección, la barra contextual y las líneas de destino se dibujan fuera del iframe, encima.
- **Despliegue:** `@sveltejs/adapter-cloudflare` + `cloudflare.config.ts` (Worker `essia-eidos`), listo para conectar Workers Builds.

## 5. Colaboración P2P por link (Decidido: opción A)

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

Abrir o importar HTML ya hecho (decisión de Ricardo, 2026-12-11), plantillas de página completa, formularios con backend, CMS, hosting, IA.

## 7. Lienzo protagonista (rediseño del 2026-12-14)

Pedido de Ricardo con la imagen de referencia de Arais. Detalle y lo que falta en el [ticket 13](tickets/13-lienzo-protagonista.md).

| Pedido                                              | Estado                                                                                                                                    |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Lienzo a pantalla completa, sin paneles fijos       | Hecho. Capas y «Más propiedades» son hojas temporales.                                                                                    |
| Barra de arriba                                     | Hecho: logo, deshacer, rehacer, Computadora/Celular, Vista previa, Exportar (dorado) y opciones del proyecto (compartir, capas, tableta). |
| Elegir con un toque, contorno violeta, clic afuera  | Hecho.                                                                                                                                    |
| Escribir directo en el lienzo                       | Hecho para títulos, textos y botones: doble clic o tocar otra vez; Enter guarda, Escape cancela.                                          |
| Barra contextual por tipo                           | Hecho para texto, imagen, botón, sección y columna. Lo avanzado va en menús cortos y en «Más propiedades».                                |
| Barra de abajo para crear (tocar o arrastrar)       | Hecho: Sección, Texto, Imagen, Botón, Columnas y Más.                                                                                     |
| Composiciones y secciones listas                    | Hecho: vertical, horizontal, 2 y 3 columnas, centrado, cuadrícula, imagen con texto, texto con imagen, portada y llamada a la acción.     |
| Arrastrar con destino visible, Escape cancela       | Hecho: línea violeta y contenedor resaltado; solo destinos ordenados.                                                                     |
| Celular                                             | Hecho: barra de arriba compacta, barra contextual abajo, menús como hojas, botones de 44 px, columnas apiladas.                           |
| Demo Bruma con bloques reales                       | Hecho (con una ilustración propia en WebP dentro del documento).                                                                          |
| Enlaces dentro de un texto, recorte libre de imagen | Falta: el modelo todavía no tiene enlaces dentro de un párrafo; el recorte es por proporción.                                             |

**Propuestas de Klarihel (esperan el visto bueno de Ricardo):**

- La primera vez que alguien abre Eidos ve el ejemplo Bruma; después, lo último que hizo en ese navegador. «Nuevo proyecto» muestra cómo empezar.
- Color, letra, bordes y alineación valen para todas las pantallas; tamaños y espacios, solo para la vista que se está mirando.
- La vista Celular mide 390 px en una pantalla grande y el ancho real en un celular. La tableta queda en el menú de opciones.

## 8. Preguntas abiertas para Ricardo

1. ~~**Señalización P2P**~~: decidido el 2026-12-11, Worker propio (A). Ver [ADR 0001](adr/0001-senalizacion-propia.md).
2. ~~**Nombre del paquete npm**~~: decidido el 2026-12-11, `essia-eidos-core`.
3. ~~**Dirección visual del editor**~~: decidido el 2026-12-11, sigue el estilo del sitio (Atelier Crepuscular).
4. ~~**Editar archivos existentes**~~: decidido el 2026-12-11, solo desde cero.
5. ~~**Subdominio**~~: decidido el 2026-12-11, `eidos.essia.ninidev20.dev`. Falta conectar Workers Builds a este repo para publicarlo.
