# @essia/eidos-collab

Colaboración P2P por link para Eidos: Yjs, sincronía propia, WebRTC nativo y señalización cifrada con la clave de la sala.

- `createRoomSecret()`, `shareUrl()`, `secretFromHash()`: crear y leer el link `#sala=…`.
- `writeDocument()`, `applyDocument()`, `readDocument()`: pasar un documento de `@essia/eidos-core` a un `Y.Doc` y de vuelta, limpiando lo que llega de otros.
- `Room`: conecta pares por `BroadcastChannel` (mismo navegador) y por WebRTC cuando hay un servidor de señalización.

Licencia: [MPL-2.0](LICENSE).
